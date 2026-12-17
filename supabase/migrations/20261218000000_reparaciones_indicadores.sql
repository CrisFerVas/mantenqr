-- MantenQR · condición de los equipos y reparaciones externas
-- Idea tomada del diagnóstico de mantenimiento: los equipos que se mandan a reparar
-- fuera "no tienen fecha estimada de retorno". Aquí cada envío la tiene, y el panel
-- calcula la disponibilidad (equipos operativos / equipos activos).

-- Condición actual del equipo:
--   operativo  : funciona
--   falla      : el técnico lo dejó con falla en su último servicio
--   reparacion : está en un taller externo (lo fija el sistema según las reparaciones abiertas)
alter table public.equipos add column condicion text not null default 'operativo'
  check (condicion in ('operativo', 'falla', 'reparacion'));

-- Cómo quedó el equipo al terminar el servicio
alter table public.servicios add column resultado text not null default 'operativo'
  check (resultado in ('operativo', 'falla'));

create table public.reparaciones (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas on delete cascade,
  equipo_id uuid not null references public.equipos on delete cascade,
  proveedor text not null check (length(trim(proveedor)) > 0),
  motivo text,
  enviado date not null default current_date,
  retorno_estimado date not null,
  retornado date,
  costo numeric(12, 2) check (costo is null or costo >= 0),
  notas text,
  creado_por uuid references auth.users on delete set null default auth.uid(),
  creado timestamptz not null default now(),
  check (retorno_estimado >= enviado),
  check (retornado is null or retornado >= enviado)
);
create index on public.reparaciones (empresa_id, retornado);
create index on public.reparaciones (equipo_id, enviado desc);
-- un equipo no puede estar en dos talleres a la vez
create unique index reparacion_abierta_unica on public.reparaciones (equipo_id) where retornado is null;

-- Recalcula la condición del equipo a partir de sus reparaciones abiertas y su último servicio
create or replace function public.recalcular_condicion(eq uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from reparaciones where equipo_id = eq and retornado is null) then
    update equipos set condicion = 'reparacion' where id = eq and condicion <> 'reparacion';
    return;
  end if;
  update equipos set condicion = 'operativo' where id = eq and condicion = 'reparacion';
end $$;
revoke execute on function public.recalcular_condicion(uuid) from public, anon, authenticated;

create or replace function public.tg_reparacion_valida() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from equipos where id = new.equipo_id and empresa_id = new.empresa_id) then
    raise exception 'El equipo no pertenece a esta empresa';
  end if;
  return new;
end $$;
create trigger reparacion_valida before insert or update on public.reparaciones
  for each row execute function public.tg_reparacion_valida();

create or replace function public.tg_reparacion_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform recalcular_condicion(old.equipo_id); return old; end if;
  perform recalcular_condicion(new.equipo_id);
  if tg_op = 'UPDATE' and old.equipo_id <> new.equipo_id then perform recalcular_condicion(old.equipo_id); end if;
  return new;
end $$;
create trigger reparacion_despues after insert or update or delete on public.reparaciones
  for each row execute function public.tg_reparacion_despues();

-- El servicio deja el equipo operativo o con falla (salvo que esté en un taller externo)
create or replace function public.tg_servicio_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update equipos set ultimo_servicio = greatest(coalesce(ultimo_servicio, new.fecha), new.fecha) where id = new.equipo_id;
  update visitas set estado = 'hecho' where equipo_id = new.equipo_id and estado = 'pendiente' and fecha <= new.fecha;
  update equipos set condicion = new.resultado
    where id = new.equipo_id and condicion <> 'reparacion'
      and not exists (select 1 from servicios s where s.equipo_id = new.equipo_id and s.id <> new.id
                      and (s.fecha > new.fecha or (s.fecha = new.fecha and s.creado > new.creado)));
  return new;
end $$;

alter table public.reparaciones enable row level security;
create policy ver on public.reparaciones for select to authenticated using (
  empresa_id in (select mis_empresas())
  or equipo_id in (select id from equipos where cliente_id in (select mis_clientes())));
create policy crear on public.reparaciones for insert to authenticated with check (es_admin(empresa_id));
create policy editar on public.reparaciones for update to authenticated using (es_admin(empresa_id)) with check (es_admin(empresa_id));
create policy borrar on public.reparaciones for delete to authenticated using (es_admin(empresa_id));
revoke execute on all functions in schema public from anon;
