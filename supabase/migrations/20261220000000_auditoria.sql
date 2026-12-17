-- MantenQR · correcciones de la auditoría interna
-- 1. Enlace de procesos: solo un preventivo (o la instalación) reinicia el plazo del preventivo.
-- 2. Informes inmutables: nadie los edita ni borra por separado (trazabilidad); datos del autor fijados por el servidor.
-- 3. Firma validada (evita insertar código en el informe).
-- 4. El cliente ve el estado de sus reparaciones, pero no costos, proveedor ni notas internas.
-- 5. Visitas solo para técnicos activos.
-- 6. Rendimiento: índices para las consultas de permisos y claves foráneas; auth.uid() evaluado una vez.

-- ============ 1. plazo del preventivo ============
-- «ultimo_servicio» del equipo = último preventivo (o instalación). Un correctivo o una inspección
-- no deben aplazar el próximo preventivo.
create or replace function public.tg_servicio_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tipo in ('Preventivo', 'Instalación') then
    update equipos set ultimo_servicio = greatest(coalesce(ultimo_servicio, new.fecha), new.fecha) where id = new.equipo_id;
  end if;
  update visitas set estado = 'hecho' where equipo_id = new.equipo_id and estado = 'pendiente' and fecha <= new.fecha;
  update equipos set condicion = new.resultado
    where id = new.equipo_id and condicion <> 'reparacion'
      and not exists (select 1 from servicios s where s.equipo_id = new.equipo_id and s.id <> new.id
                      and (s.fecha > new.fecha or (s.fecha = new.fecha and s.creado > new.creado)));
  return new;
end $$;

-- ============ 2. informes: autor y fecha los fija el servidor; sin edición ============
alter table public.servicios add constraint servicios_tipo_valido
  check (tipo in ('Preventivo', 'Correctivo', 'Instalación', 'Inspección')) not valid;

create or replace function public.tg_servicio_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from equipos where id = new.equipo_id and empresa_id = new.empresa_id) then
    raise exception 'El equipo no pertenece a esta empresa';
  end if;
  if new.fecha > current_date + 1 then
    raise exception 'La fecha del servicio no puede ser futura';
  end if;
  new.numero := siguiente(new.empresa_id, 'servicio');
  new.creado := now();
  -- el nombre del técnico sale de su ficha, no de lo que envíe el teléfono
  new.tecnico_nombre := coalesce((select nombre from miembros where empresa_id = new.empresa_id and user_id = new.tecnico_id), new.tecnico_nombre);
  return new;
end $$;

drop policy if exists editar on public.servicios;
drop policy if exists borrar on public.servicios;
revoke update, delete on public.servicios from anon, authenticated;
-- (al eliminar un equipo, sus informes se borran en cascada; la app ofrece «dar de baja» para conservarlos)

-- ============ 3. firma ============
alter table public.servicios add constraint servicios_firma_valida
  check (firma is null or firma ~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$') not valid;

-- ============ 4. reparaciones: vista para el portal del cliente ============
drop policy if exists ver on public.reparaciones;
create policy ver on public.reparaciones for select to authenticated using (empresa_id in (select mis_empresas()));

-- Función (y no vista) para que no salte el aviso de «vista con privilegios del dueño»
create or replace function public.reparaciones_portal()
returns table (id uuid, equipo_id uuid, motivo text, enviado date, retorno_estimado date, retornado date, apto boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.equipo_id, r.motivo, r.enviado, r.retorno_estimado, r.retornado, r.apto
  from reparaciones r join equipos e on e.id = r.equipo_id
  where e.cliente_id in (select mis_clientes())
  order by r.enviado desc
$$;

-- ============ 5. visitas ============
create or replace function public.tg_visita_valida() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from equipos where id = new.equipo_id and empresa_id = new.empresa_id) then
    raise exception 'El equipo no pertenece a esta empresa';
  end if;
  if new.tecnico_id is not null and (tg_op = 'INSERT' or new.tecnico_id is distinct from old.tecnico_id)
     and not exists (select 1 from miembros where empresa_id = new.empresa_id and user_id = new.tecnico_id and activo) then
    raise exception 'El técnico no pertenece a esta empresa o está desactivado';
  end if;
  return new;
end $$;

-- ============ prefijos: tipo explícito (aviso del analizador) ============
create or replace function public.guardar_prefijos(emp uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; v text; limpio jsonb := '{}'::jsonb;
begin
  if not es_admin(emp) then raise exception 'Solo el administrador'; end if;
  if jsonb_typeof(p) <> 'object' then raise exception 'Formato no válido'; end if;
  for k, v in select key, value from jsonb_each_text(p) loop
    v := upper(trim(v));
    continue when v = '';
    if v !~ '^[A-Z][A-Z0-9]{0,7}(-[A-Z0-9]{1,8})?$' then
      raise exception 'Prefijo no válido: % (usa letras y números, p. ej. SPL o AA-SPL)', v;
    end if;
    limpio := limpio || jsonb_build_object(k, v);
  end loop;
  update empresas set prefijos = limpio where id = emp;
  return limpio;
end $$;

-- ============ 6. rendimiento ============
create index if not exists miembros_user_id_idx on public.miembros (user_id) where activo;  -- mis_empresas(), en cada consulta
create index if not exists cliente_usuarios_user_id_idx on public.cliente_usuarios (user_id); -- mis_clientes()
create index if not exists visitas_equipo_id_idx on public.visitas (equipo_id);
create index if not exists visitas_tecnico_id_idx on public.visitas (tecnico_id);
create index if not exists servicios_tecnico_id_idx on public.servicios (tecnico_id);
create index if not exists reparaciones_creado_por_idx on public.reparaciones (creado_por);

drop policy if exists borrar on public.miembros;
create policy borrar on public.miembros for delete to authenticated using (es_admin(empresa_id) and user_id <> (select auth.uid()));
drop policy if exists ver on public.cliente_usuarios;
create policy ver on public.cliente_usuarios for select to authenticated using (
  user_id = (select auth.uid()) or cliente_id in (select id from clientes where empresa_id in (select mis_empresas())));
drop policy if exists crear on public.servicios;
create policy crear on public.servicios for insert to authenticated with check (
  empresa_id in (select mis_empresas()) and tecnico_id = (select auth.uid()));

revoke execute on all functions in schema public from anon;
