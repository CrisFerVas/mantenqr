-- MantenQR · inspección al recibir un equipo del taller y codificación por familias

-- ============ inspección de recepción ============
-- Al volver del taller se revisa con un checklist corto. Si no está apto, el equipo
-- queda «con falla» (no vuelve a figurar como operativo) para reclamar la garantía.
alter table public.reparaciones
  add column apto boolean,                              -- null = sin inspección (se toma como apto)
  add column inspeccion jsonb not null default '[]',    -- [{t: texto, ok: true/false}]
  add column inspeccion_obs text;

create or replace function public.recalcular_condicion(eq uuid) returns void
language plpgsql security definer set search_path = public as $$
declare ultimo boolean;
begin
  if exists (select 1 from reparaciones where equipo_id = eq and retornado is null) then
    update equipos set condicion = 'reparacion' where id = eq and condicion <> 'reparacion';
    return;
  end if;
  select apto into ultimo from reparaciones where equipo_id = eq and retornado is not null
    order by retornado desc, creado desc limit 1;
  update equipos set condicion = case when ultimo is false then 'falla' else 'operativo' end
    where id = eq and condicion = 'reparacion';
end $$;
revoke execute on function public.recalcular_condicion(uuid) from public, anon, authenticated;

-- ============ codificación por familias ============
-- prefijos: {"split": "SPL", "chiller": "CHL", ...}. Un tipo sin prefijo usa «EQ».
alter table public.empresas add column prefijos jsonb not null default '{}';
grant select (prefijos) on public.empresas to authenticated;   -- se cambia solo con guardar_prefijos()

create or replace function public.prefijo_de(emp uuid, tipo text) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(upper(trim((select prefijos from empresas where id = emp) ->> tipo)), ''), 'EQ')
$$;
revoke execute on function public.prefijo_de(uuid, text) from public, anon, authenticated;

create or replace function public.tg_equipo_codigo() returns trigger
language plpgsql security definer set search_path = public as $$
declare p text;
begin
  if new.codigo is null or trim(new.codigo) = '' then
    p := prefijo_de(new.empresa_id, new.tipo);
    loop
      -- «EQ» conserva el contador original para no saltar números en empresas existentes
      new.codigo := p || '-' || lpad(siguiente(new.empresa_id, case when p = 'EQ' then 'equipo' else 'equipo:' || p end)::text, 4, '0');
      exit when not exists (select 1 from equipos where empresa_id = new.empresa_id and codigo = new.codigo and id <> new.id);
    end loop;
  else
    new.codigo := upper(trim(new.codigo));
  end if;
  if not exists (select 1 from clientes where id = new.cliente_id and empresa_id = new.empresa_id) then
    raise exception 'El cliente no pertenece a esta empresa';
  end if;
  return new;
end $$;

create or replace function public.guardar_prefijos(emp uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; v text; limpio jsonb := '{}';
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

-- Recodifica los equipos con código automático (PREFIJO-0001); respeta los códigos propios (p. ej. «BP-01»).
-- El QR pegado sigue funcionando (apunta al equipo, no al código), pero conviene reimprimir la etiqueta.
create or replace function public.recodificar_equipos(emp uuid) returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  if not es_admin(emp) then raise exception 'Solo el administrador'; end if;
  update equipos set codigo = 'TMP-' || id where empresa_id = emp and codigo ~ '^[A-Z][A-Z0-9]*(-[A-Z0-9]+)?-[0-9]{4,}$';
  get diagnostics n = row_count;
  delete from contadores where empresa_id = emp and (clave = 'equipo' or clave like 'equipo:%');
  for r in select id from equipos where empresa_id = emp and codigo like 'TMP-%' order by creado, id loop
    update equipos set codigo = null where id = r.id;
  end loop;
  return n;
end $$;
revoke execute on all functions in schema public from anon;
