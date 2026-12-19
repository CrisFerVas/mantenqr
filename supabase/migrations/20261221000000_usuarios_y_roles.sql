-- MantenQR · cuentas creadas por la empresa y rol supervisor
-- - El dueño se registra con su correo y crea la empresa (con un identificador corto, p. ej. «climaserv»).
-- - Las demás cuentas (administradores, supervisores, técnicos y usuarios de clientes) las crea un
--   administrador desde la app, con usuario y contraseña: no necesitan correo. Las crea la función
--   del servidor «usuarios» (supabase/functions/usuarios), porque crear cuentas requiere la clave secreta.
-- - Se quitan los códigos de invitación.
-- - Supervisor: gestiona la operación (clientes, equipos, agenda, reparaciones), pero no usuarios ni empresa.
-- - empresas.max_usuarios: límite de usuarios internos activos según el plan (null = sin límite).

-- ============ empresa: identificador para entrar ============
alter table public.empresas add column slug text;
update public.empresas set slug = 'e' || substr(replace(id::text, '-', ''), 1, 9) where slug is null;
alter table public.empresas alter column slug set not null,
  add constraint empresas_slug_formato check (slug ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  add constraint empresas_slug_unico unique (slug);
alter table public.empresas add column max_usuarios int check (max_usuarios is null or max_usuarios > 0);
grant select (slug, max_usuarios) on public.empresas to authenticated;   -- ninguno se edita desde la app

-- ============ roles y usuarios ============
alter table public.miembros drop constraint if exists miembros_rol_check;
alter table public.miembros add constraint miembros_rol_check check (rol in ('admin', 'supervisor', 'tecnico'));
alter table public.miembros add column usuario text;
alter table public.cliente_usuarios add column usuario text;
create unique index miembros_usuario_unico on public.miembros (empresa_id, usuario) where usuario is not null;

create or replace function public.es_gestor(emp uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where empresa_id = emp and user_id = auth.uid() and rol in ('admin', 'supervisor') and activo)
$$;

-- Límite de usuarios activos y la empresa nunca se queda sin un administrador activo
create or replace function public.tg_miembro_valida() returns trigger
language plpgsql security definer set search_path = public as $$
declare lim int; n int;
begin
  if new.activo and (tg_op = 'INSERT' or not old.activo) then
    select max_usuarios into lim from empresas where id = new.empresa_id;
    if lim is not null then
      select count(*) into n from miembros where empresa_id = new.empresa_id and activo and user_id <> new.user_id;
      if n >= lim then raise exception 'Tu plan permite hasta % usuarios activos. Desactiva uno o mejora tu plan.', lim; end if;
    end if;
  end if;
  if tg_op = 'UPDATE' and old.rol = 'admin' and old.activo and (new.rol <> 'admin' or not new.activo)
     and not exists (select 1 from miembros where empresa_id = new.empresa_id and rol = 'admin' and activo and user_id <> new.user_id) then
    raise exception 'La empresa debe tener al menos un administrador activo';
  end if;
  return new;
end $$;
create trigger miembro_valida before insert or update on public.miembros
  for each row execute function public.tg_miembro_valida();

-- ============ permisos: el supervisor gestiona la operación ============
drop policy if exists crear on public.clientes;   create policy crear on public.clientes for insert to authenticated with check (es_gestor(empresa_id));
drop policy if exists editar on public.clientes;  create policy editar on public.clientes for update to authenticated using (es_gestor(empresa_id)) with check (es_gestor(empresa_id));
drop policy if exists borrar on public.clientes;  create policy borrar on public.clientes for delete to authenticated using (es_gestor(empresa_id));
drop policy if exists crear on public.equipos;    create policy crear on public.equipos for insert to authenticated with check (es_gestor(empresa_id));
drop policy if exists editar on public.equipos;   create policy editar on public.equipos for update to authenticated using (es_gestor(empresa_id)) with check (es_gestor(empresa_id));
drop policy if exists borrar on public.equipos;   create policy borrar on public.equipos for delete to authenticated using (es_gestor(empresa_id));
drop policy if exists crear on public.visitas;    create policy crear on public.visitas for insert to authenticated with check (es_gestor(empresa_id));
drop policy if exists editar on public.visitas;   create policy editar on public.visitas for update to authenticated using (es_gestor(empresa_id)) with check (es_gestor(empresa_id));
drop policy if exists borrar on public.visitas;   create policy borrar on public.visitas for delete to authenticated using (es_gestor(empresa_id));
drop policy if exists crear on public.reparaciones;  create policy crear on public.reparaciones for insert to authenticated with check (es_gestor(empresa_id));
drop policy if exists editar on public.reparaciones; create policy editar on public.reparaciones for update to authenticated using (es_gestor(empresa_id)) with check (es_gestor(empresa_id));
drop policy if exists borrar on public.reparaciones; create policy borrar on public.reparaciones for delete to authenticated using (es_gestor(empresa_id));
-- miembros, empresa, prefijos, recodificar y accesos de clientes: solo el administrador (sin cambios)

-- ============ crear empresa: solo cuentas con correo (dueños) ============
drop function if exists public.crear_empresa(text, text, text);
create or replace function public.crear_empresa(p_nombre text, p_ruc text, p_nombre_admin text, p_slug text) returns uuid
language plpgsql security definer set search_path = public as $$
declare emp uuid; s text := lower(trim(p_slug));
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if coalesce(auth.jwt() ->> 'email', '') like '%.mantenqr.invalid' then
    raise exception 'Las cuentas de usuario de una empresa no pueden crear otra empresa';
  end if;
  if exists (select 1 from miembros where user_id = auth.uid()) then raise exception 'Tu cuenta ya pertenece a una empresa'; end if;
  if s !~ '^[a-z0-9][a-z0-9-]{2,29}$' then
    raise exception 'Identificador no válido: usa de 3 a 30 letras minúsculas, números o guiones (p. ej. climaserv)';
  end if;
  if exists (select 1 from empresas where slug = s) then raise exception 'El identificador «%» ya está en uso: elige otro', s; end if;
  insert into empresas (nombre, ruc, slug) values (trim(p_nombre), nullif(trim(p_ruc), ''), s) returning id into emp;
  insert into miembros (empresa_id, user_id, rol, nombre) values (emp, auth.uid(), 'admin', trim(p_nombre_admin));
  return emp;
end $$;

create or replace function public.slug_disponible(p_slug text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from empresas where slug = lower(trim(p_slug)))
$$;

-- ============ sin códigos de invitación ============
drop function if exists public.unirse_como_tecnico(text, text);
drop function if exists public.unirse_como_cliente(text, text);
drop function if exists public.codigo_tecnicos(uuid);
drop function if exists public.nuevo_codigo_tecnicos(uuid);
alter table public.empresas drop column if exists codigo_tecnicos;
alter table public.clientes drop column if exists codigo_portal;

-- Quitar el acceso de un usuario de cliente (el administrador)
drop policy if exists borrar on public.cliente_usuarios;
create policy borrar on public.cliente_usuarios for delete to authenticated using (
  cliente_id in (select id from clientes where es_admin(empresa_id)));

revoke execute on all functions in schema public from anon;
