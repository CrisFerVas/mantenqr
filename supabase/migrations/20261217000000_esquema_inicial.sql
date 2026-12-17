-- MantenQR · esquema inicial
-- Cada empresa de mantenimiento ve solo sus datos (RLS). Roles:
--   admin   : gestiona clientes, equipos, agenda y su equipo de técnicos
--   tecnico : ve todo lo de su empresa y registra servicios
--   cliente : (usuario del cliente final) ve sus equipos e informes, solo lectura

-- ============ tablas ============
create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  ruc text,
  telefono text,
  email text,
  codigo_tecnicos text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
  plan text not null default 'piloto',
  creado timestamptz not null default now()
);

create table public.miembros (
  empresa_id uuid not null references public.empresas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  rol text not null check (rol in ('admin', 'tecnico')),
  nombre text not null,
  activo boolean not null default true,
  creado timestamptz not null default now(),
  primary key (empresa_id, user_id)
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  ruc text,
  direccion text,
  contacto text,
  email text,
  telefono text,
  codigo_portal text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  creado timestamptz not null default now()
);
create index on public.clientes (empresa_id);

create table public.cliente_usuarios (
  cliente_id uuid not null references public.clientes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  nombre text,
  creado timestamptz not null default now(),
  primary key (cliente_id, user_id)
);

create table public.equipos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas on delete cascade,
  cliente_id uuid not null references public.clientes on delete restrict,
  codigo text,
  tipo text not null default 'split',
  marca text,
  modelo text,
  capacidad text,
  refrigerante text,
  ubicacion text,
  frecuencia_meses int not null default 3 check (frecuencia_meses between 1 and 24),
  ultimo_servicio date,
  activo boolean not null default true,
  notas text,
  creado timestamptz not null default now(),
  unique (empresa_id, codigo)
);
create index on public.equipos (empresa_id);
create index on public.equipos (cliente_id);

create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas on delete cascade,
  equipo_id uuid not null references public.equipos on delete cascade,
  tecnico_id uuid references auth.users on delete set null,
  fecha date not null,
  hora text,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'hecho', 'cancelada')),
  creado timestamptz not null default now()
);
create index on public.visitas (empresa_id, fecha);

create table public.servicios (
  id uuid primary key default gen_random_uuid(),   -- lo genera el teléfono: reintentar no duplica
  empresa_id uuid not null references public.empresas on delete cascade,
  equipo_id uuid not null references public.equipos on delete cascade,
  tecnico_id uuid references auth.users on delete set null default auth.uid(),
  tecnico_nombre text,
  numero int,
  fecha date not null default current_date,
  hora text,
  tipo text not null default 'Preventivo',
  items jsonb not null default '[]',        -- tareas del checklist (texto), copia al momento del servicio
  checks jsonb not null default '[]',       -- true/false por tarea
  mediciones jsonb not null default '{}',
  observaciones text,
  firmante text,
  firma text,                               -- imagen PNG de la firma (data URL)
  fotos jsonb not null default '[]',        -- [{path, lbl}] en el bucket «evidencias»
  creado timestamptz not null default now(),
  unique (empresa_id, numero)
);
create index on public.servicios (empresa_id, fecha desc);
create index on public.servicios (equipo_id, fecha desc);

create table public.contadores (
  empresa_id uuid not null references public.empresas on delete cascade,
  clave text not null,
  valor int not null default 0,
  primary key (empresa_id, clave)
);

-- ============ funciones de acceso ============
create or replace function public.mis_empresas() returns setof uuid
language sql stable security definer set search_path = public as $$
  select empresa_id from miembros where user_id = auth.uid() and activo
$$;

create or replace function public.es_admin(emp uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where empresa_id = emp and user_id = auth.uid() and rol = 'admin' and activo)
$$;

create or replace function public.mis_clientes() returns setof uuid
language sql stable security definer set search_path = public as $$
  select cliente_id from cliente_usuarios where user_id = auth.uid()
$$;

create or replace function public.siguiente(emp uuid, k text) returns int
language sql volatile security definer set search_path = public as $$
  insert into contadores (empresa_id, clave, valor) values (emp, k, 1)
  on conflict (empresa_id, clave) do update set valor = contadores.valor + 1
  returning valor
$$;
revoke execute on function public.siguiente(uuid, text) from public, anon, authenticated;

-- ============ disparadores ============
create or replace function public.tg_equipo_codigo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.codigo is null or trim(new.codigo) = '' then
    loop
      new.codigo := 'EQ-' || lpad(siguiente(new.empresa_id, 'equipo')::text, 4, '0');
      exit when not exists (select 1 from equipos where empresa_id = new.empresa_id and codigo = new.codigo);
    end loop;
  else
    new.codigo := upper(trim(new.codigo));
  end if;
  -- el cliente debe ser de la misma empresa
  if not exists (select 1 from clientes where id = new.cliente_id and empresa_id = new.empresa_id) then
    raise exception 'El cliente no pertenece a esta empresa';
  end if;
  return new;
end $$;
create trigger equipo_codigo before insert or update of codigo, cliente_id on public.equipos
  for each row execute function public.tg_equipo_codigo();

create or replace function public.tg_servicio_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from equipos where id = new.equipo_id and empresa_id = new.empresa_id) then
    raise exception 'El equipo no pertenece a esta empresa';
  end if;
  new.numero := siguiente(new.empresa_id, 'servicio');
  if new.tecnico_nombre is null then
    select nombre into new.tecnico_nombre from miembros where empresa_id = new.empresa_id and user_id = new.tecnico_id;
  end if;
  return new;
end $$;
create trigger servicio_antes before insert on public.servicios
  for each row execute function public.tg_servicio_antes();

create or replace function public.tg_servicio_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update equipos set ultimo_servicio = greatest(coalesce(ultimo_servicio, new.fecha), new.fecha) where id = new.equipo_id;
  update visitas set estado = 'hecho' where equipo_id = new.equipo_id and estado = 'pendiente' and fecha <= new.fecha;
  return new;
end $$;
create trigger servicio_despues after insert on public.servicios
  for each row execute function public.tg_servicio_despues();

create or replace function public.tg_visita_valida() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from equipos where id = new.equipo_id and empresa_id = new.empresa_id) then
    raise exception 'El equipo no pertenece a esta empresa';
  end if;
  if new.tecnico_id is not null and not exists (select 1 from miembros where empresa_id = new.empresa_id and user_id = new.tecnico_id) then
    raise exception 'El técnico no pertenece a esta empresa';
  end if;
  return new;
end $$;
create trigger visita_valida before insert or update on public.visitas
  for each row execute function public.tg_visita_valida();

-- ============ acciones (RPC) ============
create or replace function public.crear_empresa(p_nombre text, p_ruc text, p_nombre_admin text) returns uuid
language plpgsql security definer set search_path = public as $$
declare emp uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  insert into empresas (nombre, ruc) values (trim(p_nombre), nullif(trim(p_ruc), '')) returning id into emp;
  insert into miembros (empresa_id, user_id, rol, nombre) values (emp, auth.uid(), 'admin', trim(p_nombre_admin));
  return emp;
end $$;

create or replace function public.unirse_como_tecnico(p_codigo text, p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare emp uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select id into emp from empresas where codigo_tecnicos = upper(trim(p_codigo));
  if emp is null then raise exception 'Código de empresa no válido'; end if;
  insert into miembros (empresa_id, user_id, rol, nombre) values (emp, auth.uid(), 'tecnico', trim(p_nombre))
  on conflict (empresa_id, user_id) do nothing;
  return emp;
end $$;

create or replace function public.unirse_como_cliente(p_codigo text, p_nombre text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cli uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select id into cli from clientes where codigo_portal = upper(trim(p_codigo));
  if cli is null then raise exception 'Código de cliente no válido'; end if;
  insert into cliente_usuarios (cliente_id, user_id, nombre) values (cli, auth.uid(), trim(p_nombre))
  on conflict do nothing;
  return cli;
end $$;

create or replace function public.nuevo_codigo_tecnicos(emp uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
begin
  if not es_admin(emp) then raise exception 'Solo el administrador'; end if;
  update empresas set codigo_tecnicos = c where id = emp;
  return c;
end $$;

create or replace function public.codigo_tecnicos(emp uuid) returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin(emp) then raise exception 'Solo el administrador'; end if;
  return (select codigo_tecnicos from empresas where id = emp);
end $$;

revoke execute on all functions in schema public from anon;

-- El código para unir técnicos solo lo ve el administrador (con codigo_tecnicos()).
revoke select on public.empresas from anon, authenticated;
grant select (id, nombre, ruc, telefono, email, plan, creado) on public.empresas to authenticated;
revoke update on public.empresas from anon, authenticated;
grant update (nombre, ruc, telefono, email) on public.empresas to authenticated;
-- Los demás campos de miembros los fija el sistema; el admin solo cambia rol, nombre y activo.
revoke update on public.miembros from anon, authenticated;
grant update (rol, nombre, activo) on public.miembros to authenticated;

-- ============ seguridad por filas ============
alter table public.empresas enable row level security;
alter table public.miembros enable row level security;
alter table public.clientes enable row level security;
alter table public.cliente_usuarios enable row level security;
alter table public.equipos enable row level security;
alter table public.visitas enable row level security;
alter table public.servicios enable row level security;
alter table public.contadores enable row level security;

create policy ver on public.empresas for select to authenticated using (
  id in (select mis_empresas()) or id in (select empresa_id from clientes where id in (select mis_clientes())));
create policy editar on public.empresas for update to authenticated using (es_admin(id)) with check (es_admin(id));

create policy ver on public.miembros for select to authenticated using (empresa_id in (select mis_empresas()));
create policy editar on public.miembros for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.miembros for delete to authenticated using (es_admin(empresa_id) and user_id <> auth.uid());

create policy ver on public.clientes for select to authenticated using (
  empresa_id in (select mis_empresas()) or id in (select mis_clientes()));
create policy crear on public.clientes for insert to authenticated with check (es_admin(empresa_id));
create policy editar on public.clientes for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.clientes for delete to authenticated using (es_admin(empresa_id));

create policy ver on public.cliente_usuarios for select to authenticated using (
  user_id = auth.uid() or cliente_id in (select id from clientes where empresa_id in (select mis_empresas())));
create policy borrar on public.cliente_usuarios for delete to authenticated using (
  cliente_id in (select id from clientes where es_admin(empresa_id)));

create policy ver on public.equipos for select to authenticated using (
  empresa_id in (select mis_empresas()) or cliente_id in (select mis_clientes()));
create policy crear on public.equipos for insert to authenticated with check (es_admin(empresa_id));
create policy editar on public.equipos for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.equipos for delete to authenticated using (es_admin(empresa_id));

create policy ver on public.visitas for select to authenticated using (empresa_id in (select mis_empresas()));
create policy crear on public.visitas for insert to authenticated with check (es_admin(empresa_id));
create policy editar on public.visitas for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.visitas for delete to authenticated using (es_admin(empresa_id));

create policy ver on public.servicios for select to authenticated using (
  empresa_id in (select mis_empresas())
  or equipo_id in (select id from equipos where cliente_id in (select mis_clientes())));
create policy crear on public.servicios for insert to authenticated with check (
  empresa_id in (select mis_empresas()) and tecnico_id = auth.uid());
create policy editar on public.servicios for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.servicios for delete to authenticated using (es_admin(empresa_id));
-- contadores: sin políticas (solo los usan las funciones internas)

-- ============ fotos (Storage) ============
-- Ruta: <empresa_id>/<servicio_id>/<archivo>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencias', 'evidencias', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.puede_ver_evidencia(ruta text) returns boolean
language sql stable security definer set search_path = public as $$
  select
    split_part(ruta, '/', 1) in (select mis_empresas()::text)
    or exists (
      select 1 from servicios s join equipos e on e.id = s.equipo_id
      where s.id::text = split_part(ruta, '/', 2)
        and s.empresa_id::text = split_part(ruta, '/', 1)
        and e.cliente_id in (select mis_clientes()))
$$;

create policy "evidencias ver" on storage.objects for select to authenticated
  using (bucket_id = 'evidencias' and public.puede_ver_evidencia(name));
create policy "evidencias subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidencias' and split_part(name, '/', 1) in (select public.mis_empresas()::text));
create policy "evidencias borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'evidencias' and public.es_admin(split_part(name, '/', 1)::uuid));
