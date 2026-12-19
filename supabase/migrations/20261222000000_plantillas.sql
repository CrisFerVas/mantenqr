-- MantenQR · plantillas de mantenimiento configurables por empresa
-- - Cada empresa define, por tipo de equipo, sus tareas y sus parámetros a medir con su propio criterio
--   de aceptación (rango o respuestas aceptables), qué pasa si no se cumple (observación o falla),
--   si es obligatorio y si exige foto de evidencia.
-- - Cada cambio crea una nueva versión; el informe guarda qué versión usó, así un informe antiguo sigue
--   mostrando el criterio con el que se aprobó.
-- - El servidor vuelve a evaluar cada parámetro al recibir el informe: no se puede dejar «operativo»
--   un equipo con un parámetro de falla fuera de lo aceptable, ni omitir lo obligatorio.

-- ============ plantillas ============
create table public.plantillas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas on delete cascade,
  tipo text not null check (tipo ~ '^[a-z0-9_]{2,24}$'),          -- clave fija (equipos.tipo)
  nombre text not null check (length(btrim(nombre)) between 1 and 40),
  icono text not null default 'snow' check (icono in ('snow', 'cube', 'drop', 'fan', 'wind', 'box', 'gauge')),
  tareas jsonb not null default '[]',
  parametros jsonb not null default '[]',
  activo boolean not null default true,                            -- inactiva: no se ofrece para equipos nuevos
  version int not null default 1,
  actualizado timestamptz not null default now(),
  unique (empresa_id, tipo)
);

create table public.plantilla_versiones (
  plantilla_id uuid not null references public.plantillas on delete cascade,
  version int not null,
  empresa_id uuid not null references public.empresas on delete cascade,
  contenido jsonb not null,
  creado timestamptz not null default now(),
  primary key (plantilla_id, version)
);
create index plantilla_versiones_empresa_idx on public.plantilla_versiones (empresa_id);

-- Parámetro: {k, l, u?, t: num|opc|sino|txt|dif, min?, max?, a?, b? (dif = a − b), op? (opciones),
--             ok? (respuestas aceptables), sev: obs|falla, req: bool, foto: opc|req}
create or replace function public.validar_plantilla(tareas jsonb, params jsonb) returns void
language plpgsql immutable set search_path = public as $$
declare p jsonb; ks text[] := '{}'::text[]; nums text[] := '{}'::text[]; k text; t text; l text;
begin
  if jsonb_typeof(tareas) is distinct from 'array'
     or exists (select 1 from jsonb_array_elements(tareas) x where jsonb_typeof(x) <> 'string' or btrim(x #>> '{}') = '') then
    raise exception 'Las tareas deben ser textos no vacíos';
  end if;
  if jsonb_array_length(tareas) > 60 then raise exception 'Máximo 60 tareas por tipo de equipo'; end if;
  if jsonb_typeof(params) is distinct from 'array' then raise exception 'Parámetros con formato no válido'; end if;
  if jsonb_array_length(params) > 40 then raise exception 'Máximo 40 parámetros por tipo de equipo'; end if;
  select coalesce(array_agg(x ->> 'k'), '{}') into nums from jsonb_array_elements(params) x where x ->> 't' = 'num';
  for p in select x from jsonb_array_elements(params) x loop
    if jsonb_typeof(p) <> 'object' then raise exception 'Parámetros con formato no válido'; end if;
    k := p ->> 'k'; t := p ->> 't'; l := btrim(coalesce(p ->> 'l', ''));
    if l = '' or length(l) > 60 then raise exception 'Cada parámetro necesita un nombre (hasta 60 letras)'; end if;
    if k is null or k !~ '^[a-z][a-z0-9_]{0,29}$' then raise exception 'Clave no válida en «%»', l; end if;
    if k = any(ks) then raise exception 'Parámetro repetido: «%»', l; end if;
    if t is null or t not in ('num', 'opc', 'sino', 'txt', 'dif') then raise exception 'Tipo de dato no válido en «%»', l; end if;
    if coalesce(p ->> 'sev', 'obs') not in ('obs', 'falla') then raise exception 'Consecuencia no válida en «%»', l; end if;
    if coalesce(p ->> 'foto', 'opc') not in ('opc', 'req') then raise exception 'Opción de foto no válida en «%»', l; end if;
    if p ? 'req' and jsonb_typeof(p -> 'req') <> 'boolean' then raise exception 'Obligatorio no válido en «%»', l; end if;
    if length(coalesce(p ->> 'u', '')) > 12 then raise exception 'Unidad demasiado larga en «%»', l; end if;
    if t in ('num', 'dif') then
      if (p ? 'min' and jsonb_typeof(p -> 'min') not in ('number', 'null')) or (p ? 'max' and jsonb_typeof(p -> 'max') not in ('number', 'null')) then
        raise exception 'Rango no válido en «%»', l;
      end if;
      if jsonb_typeof(p -> 'min') = 'number' and jsonb_typeof(p -> 'max') = 'number' and (p ->> 'min')::numeric > (p ->> 'max')::numeric then
        raise exception 'En «%» el mínimo es mayor que el máximo', l;
      end if;
    end if;
    if t = 'dif' and (p ->> 'a' is null or p ->> 'b' is null or p ->> 'a' = p ->> 'b' or not (p ->> 'a' = any(nums)) or not (p ->> 'b' = any(nums))) then
      raise exception '«%» debe restar dos parámetros numéricos distintos', l;
    end if;
    if t = 'opc' and (jsonb_typeof(p -> 'op') is distinct from 'array' or jsonb_array_length(p -> 'op') < 2
        or exists (select 1 from jsonb_array_elements(p -> 'op') o where jsonb_typeof(o) <> 'string' or btrim(o #>> '{}') = '')
        or (select count(distinct o) from jsonb_array_elements_text(p -> 'op') o) < jsonb_array_length(p -> 'op')) then
      raise exception '«%» necesita al menos dos opciones distintas', l;
    end if;
    if t in ('opc', 'sino') and p ? 'ok' then
      if jsonb_typeof(p -> 'ok') <> 'array' or exists (select 1 from jsonb_array_elements_text(p -> 'ok') o
           where not (case when t = 'sino' then o in ('Sí', 'No') else (p -> 'op') ? o end)) then
        raise exception 'Las respuestas aceptables de «%» deben ser opciones del parámetro', l;
      end if;
    end if;
    ks := ks || k;
  end loop;
end $$;

-- Resultado de un parámetro: ok, obs, falla, o «na» si no tiene criterio de aceptación
create or replace function public.evaluar_parametro(p jsonb, v text) returns text
language plpgsql immutable set search_path = public as $$
declare n numeric; t text := p ->> 't';
begin
  if v is null or btrim(v) = '' then return null; end if;
  if t in ('num', 'dif') then
    if coalesce(jsonb_typeof(p -> 'min'), '') <> 'number' and coalesce(jsonb_typeof(p -> 'max'), '') <> 'number' then
      return 'na';
    end if;
    n := v::numeric;
    if (jsonb_typeof(p -> 'min') = 'number' and n < (p ->> 'min')::numeric)
       or (jsonb_typeof(p -> 'max') = 'number' and n > (p ->> 'max')::numeric) then
      return coalesce(p ->> 'sev', 'obs');
    end if;
    return 'ok';
  elsif t in ('opc', 'sino') and jsonb_typeof(p -> 'ok') = 'array' and jsonb_array_length(p -> 'ok') > 0 then
    return case when (p -> 'ok') ? v then 'ok' else coalesce(p ->> 'sev', 'obs') end;
  end if;
  return 'na';
end $$;

create or replace function public.tg_plantilla() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform validar_plantilla(new.tareas, new.parametros);
  new.nombre := btrim(new.nombre);
  if tg_op = 'UPDATE' then
    if new.tipo <> old.tipo or new.empresa_id <> old.empresa_id then
      raise exception 'El tipo de equipo de una plantilla no se puede cambiar';
    end if;
    if (new.nombre, new.icono, new.tareas, new.parametros) is distinct from (old.nombre, old.icono, old.tareas, old.parametros) then
      new.version := old.version + 1;
      new.actualizado := now();
    else
      new.version := old.version;
    end if;
  else
    new.version := 1;
    new.actualizado := now();
  end if;
  return new;
end $$;
create trigger plantilla_antes before insert or update on public.plantillas
  for each row execute function public.tg_plantilla();

create or replace function public.tg_plantilla_version() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into plantilla_versiones (plantilla_id, version, empresa_id, contenido)
  values (new.id, new.version, new.empresa_id,
          jsonb_build_object('tipo', new.tipo, 'nombre', new.nombre, 'icono', new.icono, 'tareas', new.tareas, 'parametros', new.parametros))
  on conflict do nothing;
  return new;
end $$;
create trigger plantilla_version after insert or update on public.plantillas
  for each row execute function public.tg_plantilla_version();

alter table public.plantillas enable row level security;
alter table public.plantilla_versiones enable row level security;
-- La ven el equipo de la empresa y sus clientes (el portal muestra informes y nombres de tipos)
create policy ver on public.plantillas for select to authenticated using (
  empresa_id in (select mis_empresas()) or empresa_id in (select empresa_id from clientes where id in (select mis_clientes())));
create policy crear on public.plantillas for insert to authenticated with check (es_gestor(empresa_id));
create policy editar on public.plantillas for update to authenticated using (es_gestor(empresa_id)) with check (es_gestor(empresa_id));
-- sin borrar: se desactiva (los equipos e informes la siguen usando)
create policy ver on public.plantilla_versiones for select to authenticated using (
  empresa_id in (select mis_empresas()) or empresa_id in (select empresa_id from clientes where id in (select mis_clientes())));
-- plantilla_versiones: solo la escribe el disparador
revoke insert, update, delete on public.plantilla_versiones from anon, authenticated;
revoke delete on public.plantillas from anon, authenticated;
-- versión, tipo y empresa los controla el disparador tg_plantilla

-- ============ plantillas iniciales (las mismas de src/plantillas-base.json) ============
create or replace function public.plantillas_base(emp uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into plantillas (empresa_id, tipo, nombre, icono, tareas, parametros)
  select emp, x ->> 'tipo', x ->> 'nombre', x ->> 'icono', x -> 'tareas', x -> 'parametros'
  from jsonb_array_elements($json$[{"tipo":"split","nombre":"Split","icono":"snow","tareas":["Limpieza de filtros","Limpieza de serpentín evaporador","Limpieza de bandeja y drenaje","Lavado de serpentín condensador","Ajuste de conexiones eléctricas","Revisión de aislamiento de tuberías","Prueba de funcionamiento y control remoto"],"parametros":[{"k":"psi_succion","l":"Presión de succión","u":"psi","t":"num","min":100,"max":145,"sev":"obs","req":true,"foto":"opc"},{"k":"amperaje","l":"Corriente del compresor","u":"A","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"voltaje","l":"Voltaje de alimentación","u":"V","t":"num","min":198,"max":242,"sev":"obs","req":false,"foto":"opc"},{"k":"t_retorno","l":"Temperatura de retorno","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"t_suministro","l":"Temperatura de suministro","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"dt_aire","l":"ΔT del aire","u":"°C","t":"dif","a":"t_retorno","b":"t_suministro","min":8,"max":14,"sev":"obs"},{"k":"filtros","l":"Estado de filtros","t":"opc","op":["Bueno","Regular","Malo"],"ok":["Bueno","Regular"],"sev":"obs","req":false,"foto":"opc"}]},{"tipo":"vrf","nombre":"VRF","icono":"cube","tareas":["Limpieza de serpentín condensador","Revisión de ventiladores y motores","Lectura de códigos de error en tarjeta","Ajuste de borneras y contactores","Revisión de aislamiento y soportes","Prueba de funcionamiento en modo frío"],"parametros":[{"k":"psi_succion","l":"Presión de succión","u":"psi","t":"num","min":100,"max":145,"sev":"obs","req":true,"foto":"opc"},{"k":"psi_descarga","l":"Presión de descarga","u":"psi","t":"num","min":300,"max":450,"sev":"obs","req":true,"foto":"opc"},{"k":"amperaje","l":"Corriente","u":"A","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"voltaje","l":"Voltaje de alimentación","u":"V","t":"num","min":342,"max":418,"sev":"obs","req":false,"foto":"opc"},{"k":"errores","l":"Códigos de error en la tarjeta","t":"sino","ok":["No"],"sev":"falla","req":true,"foto":"opc"}]},{"tipo":"cassette","nombre":"Cassette","icono":"snow","tareas":["Limpieza de filtros y panel","Limpieza de serpentín","Prueba de bomba de condensado","Limpieza de bandeja y drenaje","Revisión de control y sensores"],"parametros":[{"k":"t_retorno","l":"Temperatura de retorno","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"t_suministro","l":"Temperatura de suministro","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"dt_aire","l":"ΔT del aire","u":"°C","t":"dif","a":"t_retorno","b":"t_suministro","min":8,"max":14,"sev":"obs"},{"k":"amperaje","l":"Corriente","u":"A","t":"num","sev":"obs","req":false,"foto":"opc"},{"k":"bomba","l":"Bomba de condensado funciona","t":"sino","ok":["Sí"],"sev":"falla","req":true,"foto":"opc"}]},{"tipo":"chiller","nombre":"Chiller","icono":"drop","tareas":["Revisión de alarmas e historial del controlador","Inspección de fugas en circuitos","Revisión de nivel y estado de aceite","Limpieza de serpentines / tubos","Ajuste eléctrico y termografía de tablero","Verificación de bombas y flujo de agua"],"parametros":[{"k":"psi_succion","l":"Presión de succión","u":"psi","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"psi_descarga","l":"Presión de descarga","u":"psi","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"amperaje","l":"Corriente","u":"A","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"voltaje","l":"Voltaje de alimentación","u":"V","t":"num","min":342,"max":418,"sev":"obs","req":false,"foto":"opc"},{"k":"t_agua_in","l":"Agua helada: entrada","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"t_agua_out","l":"Agua helada: salida","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"dt_agua","l":"ΔT del agua helada","u":"°C","t":"dif","a":"t_agua_in","b":"t_agua_out","min":4,"max":7,"sev":"obs"},{"k":"alarmas","l":"Alarmas activas en el controlador","t":"sino","ok":["No"],"sev":"falla","req":true,"foto":"opc"}]},{"tipo":"fancoil","nombre":"Fan coil","icono":"fan","tareas":["Cambio o limpieza de filtros","Limpieza de serpentín","Revisión de válvula de 2/3 vías","Limpieza de bandeja y drenaje","Revisión de motor ventilador"],"parametros":[{"k":"t_retorno","l":"Temperatura de retorno","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"t_suministro","l":"Temperatura de suministro","u":"°C","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"dt_aire","l":"ΔT del aire","u":"°C","t":"dif","a":"t_retorno","b":"t_suministro","min":8,"max":14,"sev":"obs"},{"k":"amperaje","l":"Corriente","u":"A","t":"num","sev":"obs","req":false,"foto":"opc"},{"k":"fuga","l":"Fuga en válvula o bandeja","t":"sino","ok":["No"],"sev":"falla","req":true,"foto":"opc"}]},{"tipo":"extractor","nombre":"Extractor","icono":"wind","tareas":["Limpieza de rodete y carcasa","Revisión y tensión de fajas","Lubricación de rodamientos","Ajuste de conexiones eléctricas","Revisión de dampers y ductos"],"parametros":[{"k":"amperaje","l":"Corriente","u":"A","t":"num","sev":"obs","req":true,"foto":"opc"},{"k":"voltaje","l":"Voltaje de alimentación","u":"V","t":"num","min":198,"max":242,"sev":"obs","req":false,"foto":"opc"},{"k":"rpm","l":"Velocidad","u":"RPM","t":"num","sev":"obs","req":false,"foto":"opc"},{"k":"fajas","l":"Estado de fajas","t":"opc","op":["Bueno","Regular","Malo"],"ok":["Bueno","Regular"],"sev":"obs","req":true,"foto":"opc"}]}]$json$::jsonb) x
  on conflict (empresa_id, tipo) do nothing;
end $$;
revoke execute on function public.plantillas_base(uuid) from public, anon, authenticated;

create or replace function public.tg_empresa_plantillas() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform plantillas_base(new.id);
  return new;
end $$;
create trigger empresa_plantillas after insert on public.empresas
  for each row execute function public.tg_empresa_plantillas();

select public.plantillas_base(id) from public.empresas;

-- ============ equipos: el tipo debe tener plantilla ============
create or replace function public.tg_equipo_tipo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from plantillas where empresa_id = new.empresa_id and tipo = new.tipo) then
    raise exception 'Tipo de equipo no configurado: %', new.tipo;
  end if;
  return new;
end $$;
create trigger equipo_tipo before insert or update of tipo on public.equipos
  for each row execute function public.tg_equipo_tipo();

-- ============ servicios: plantilla usada y evaluación ============
alter table public.servicios
  add column plantilla_id uuid references public.plantillas on delete set null,
  add column plantilla_version int,
  add column evaluacion jsonb;          -- {clave: ok|obs|falla|na}, calculada por el servidor
create index servicios_plantilla_idx on public.servicios (plantilla_id, plantilla_version);

create or replace function public.tg_servicio_parametros() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c jsonb; p jsonb; k text; v text; st text; a numeric; b numeric;
  meds jsonb := coalesce(new.mediciones, '{}'); limpio jsonb := '{}'; ev jsonb := '{}';
  exige boolean := new.tipo in ('Preventivo', 'Inspección'); fallas text[] := '{}'::text[];
begin
  if new.plantilla_id is null then          -- informes de la versión anterior de la app
    new.plantilla_version := null; new.evaluacion := null;
    return new;
  end if;
  if jsonb_typeof(meds) <> 'object' then raise exception 'Mediciones con formato no válido'; end if;
  if jsonb_typeof(new.fotos) is distinct from 'array' then raise exception 'Fotos con formato no válido'; end if;
  select pv.contenido into c from plantilla_versiones pv
   where pv.plantilla_id = new.plantilla_id and pv.version = new.plantilla_version and pv.empresa_id = new.empresa_id;
  if c is null then raise exception 'La plantilla usada no existe en esta empresa'; end if;

  for p in select x from jsonb_array_elements(c -> 'parametros') x loop
    k := p ->> 'k';
    if p ->> 't' = 'dif' then           -- el cálculo lo hace el servidor, no se confía en el teléfono
      a := null; b := null;
      if coalesce(meds ->> (p ->> 'a'), '') ~ '^-?[0-9]+([.][0-9]+)?$' and coalesce(meds ->> (p ->> 'b'), '') ~ '^-?[0-9]+([.][0-9]+)?$' then
        a := (meds ->> (p ->> 'a'))::numeric; b := (meds ->> (p ->> 'b'))::numeric;
      end if;
      v := case when a is null or b is null then null else trim_scale(round(a - b, 1))::text end;
    else
      v := nullif(btrim(meds ->> k), '');
    end if;
    if v is null then
      if exige and coalesce((p ->> 'req')::boolean, false) and p ->> 't' <> 'dif' then
        raise exception 'Falta el parámetro obligatorio «%»', p ->> 'l';
      end if;
      continue;
    end if;
    if p ->> 't' = 'num' and v !~ '^-?[0-9]+([.][0-9]+)?$' then raise exception 'El valor de «%» debe ser un número', p ->> 'l'; end if;
    if p ->> 't' = 'opc' and not (p -> 'op') ? v then raise exception 'Respuesta no válida en «%»', p ->> 'l'; end if;
    if p ->> 't' = 'sino' and v not in ('Sí', 'No') then raise exception 'Respuesta no válida en «%»', p ->> 'l'; end if;
    if length(v) > 300 then raise exception 'Texto demasiado largo en «%»', p ->> 'l'; end if;
    if p ->> 't' <> 'dif' and p ->> 'foto' = 'req'
       and not exists (select 1 from jsonb_array_elements(new.fotos) f where f ->> 'param' = k) then
      raise exception 'Falta la foto de «%»', p ->> 'l';
    end if;
    st := evaluar_parametro(p, v);
    limpio := limpio || jsonb_build_object(k, v);
    ev := ev || jsonb_build_object(k, st);
    if st = 'falla' then fallas := fallas || (p ->> 'l'); end if;
  end loop;

  if cardinality(fallas) > 0 and new.resultado <> 'falla' then
    raise exception '«%» fuera de lo aceptable: el equipo debe quedar «con falla»', array_to_string(fallas, '», «');
  end if;
  new.mediciones := limpio;
  new.evaluacion := ev;
  return new;
end $$;
create trigger servicio_parametros before insert on public.servicios
  for each row execute function public.tg_servicio_parametros();

revoke execute on function public.tg_plantilla(), public.tg_plantilla_version(), public.tg_empresa_plantillas(),
  public.tg_equipo_tipo(), public.tg_servicio_parametros() from public, anon, authenticated;
