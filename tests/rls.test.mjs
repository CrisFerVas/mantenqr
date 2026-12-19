// Pruebas de permisos contra el Supabase local (npx supabase start).
// Uso: node tests/rls.test.mjs
import { createClient } from '@supabase/supabase-js';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';

const env = JSON.parse(execSync('npx supabase status -o json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString());
const URL = env.API_URL, KEY = env.ANON_KEY;
const nuevo = () => createClient(URL, KEY, { auth: { persistSession: false } });
const rnd = Math.random().toString(36).slice(2, 8);
async function usuario(nombre) {
  const c = nuevo();
  const { data, error } = await c.auth.signUp({ email: `${nombre}-${rnd}@prueba.pe`, password: 'clave-segura-123', options: { data: { nombre } } });
  if (error) throw error;
  assert.ok(data.session, 'sesión tras registrarse');
  return { c, id: data.user.id };
}
// Cuentas creadas por el administrador con la función «usuarios» (usuario + contraseña, sin correo)
async function crearCuenta(quien, body) {
  const { data, error } = await quien.c.functions.invoke('usuarios', { body: { accion: 'crear', password: 'clave-temporal-1', ...body } });
  if (error) { const m = await error.context?.json?.().catch(() => null); throw Object.assign(new Error(m?.error || error.message), { status: error.context?.status }); }
  return data;
}
async function entrar(usuario, slug, password = 'clave-temporal-1') {
  const c = nuevo();
  const { data, error } = await c.auth.signInWithPassword({ email: `${usuario}@${slug}.mantenqr.invalid`, password });
  if (error) throw error;
  return { c, id: data.user.id, meta: data.user.user_metadata };
}
const rechaza = async (p, msg) => { try { await p; } catch (e) { return e; } throw new Error('debía rechazarse: ' + msg); };
const ok = (r, msg) => { if (r.error) throw new Error(`${msg}: ${r.error.message}`); return r.data; };
let n = 0; const paso = (t) => console.log(`✓ ${++n}. ${t}`);

const admin = await usuario('admin');
const slug = 'frio-' + rnd;
assert.equal(ok(await admin.c.rpc('slug_disponible', { p_slug: slug }), 'slug'), true);
assert.ok((await admin.c.rpc('crear_empresa', { p_nombre: 'X', p_ruc: '', p_nombre_admin: 'Ana', p_slug: 'Mal Slug' })).error, 'identificador inválido');
const emp = ok(await admin.c.rpc('crear_empresa', { p_nombre: 'Frío Prueba SAC', p_ruc: '20123456789', p_nombre_admin: 'Ana Admin', p_slug: slug }), 'crear empresa');
assert.ok((await admin.c.rpc('crear_empresa', { p_nombre: 'Otra', p_ruc: '', p_nombre_admin: 'Ana', p_slug: 'otra-' + rnd })).error, 'una empresa por cuenta');
paso('el administrador crea su empresa');

const cli = ok(await admin.c.from('clientes').insert({ empresa_id: emp, nombre: 'Clínica A' }).select().single(), 'cliente');
const cliB = ok(await admin.c.from('clientes').insert({ empresa_id: emp, nombre: 'Banco B' }).select().single(), 'cliente B');
const eq1 = ok(await admin.c.from('equipos').insert({ empresa_id: emp, cliente_id: cli.id, tipo: 'split', capacidad: '24 000 BTU' }).select().single(), 'equipo');
const eq2 = ok(await admin.c.from('equipos').insert({ empresa_id: emp, cliente_id: cliB.id, tipo: 'vrf' }).select().single(), 'equipo 2');
assert.equal(eq1.codigo, 'EQ-0001'); assert.equal(eq2.codigo, 'EQ-0002');
paso('crea clientes y equipos con código automático EQ-0001, EQ-0002');

const creado = await crearCuenta(admin, { empresa_id: emp, nombre: 'Luis Técnico', usuario: 'Luis.Ramirez', rol: 'tecnico' });
assert.equal(creado.usuario, 'luis.ramirez');
const tec = await entrar('luis.ramirez', slug);
assert.equal(tec.meta.debe_cambiar, true, 'debe cambiar la contraseña al entrar');
assert.equal((await rechaza(crearCuenta(admin, { empresa_id: emp, nombre: 'Otro Luis', usuario: 'luis.ramirez', rol: 'tecnico' }), 'repetido')).status, 409);
assert.equal((await rechaza(crearCuenta(tec, { empresa_id: emp, nombre: 'Intruso', usuario: 'intruso', rol: 'admin' }), 'técnico crea')).status, 403);
await rechaza(crearCuenta(admin, { empresa_id: emp, nombre: 'X', usuario: 'a b', rol: 'tecnico' }), 'usuario inválido');
await rechaza(crearCuenta(admin, { empresa_id: emp, nombre: 'X', usuario: 'corto', rol: 'tecnico', password: '123' }), 'clave corta');
await rechaza(entrar('luis.ramirez', 'otra-empresa'), 'otra empresa no sirve');
assert.ok((await tec.c.rpc('crear_empresa', { p_nombre: 'Mía', p_ruc: '', p_nombre_admin: 'Luis', p_slug: 'mia-' + rnd })).error, 'un técnico no crea empresas');
paso('el administrador crea la cuenta del técnico (usuario, sin correo); el técnico entra con empresa + usuario y debe cambiar su contraseña');

ok(await admin.c.from('visitas').insert({ empresa_id: emp, equipo_id: eq1.id, tecnico_id: tec.id, fecha: new Date().toISOString().slice(0, 10), hora: '09:00' }), 'visita');
const r = await tec.c.from('equipos').insert({ empresa_id: emp, cliente_id: cli.id, tipo: 'split' });
assert.ok(r.error, 'técnico no puede crear equipos');
paso('el administrador asigna una visita; el técnico no puede crear equipos');

const srvId = crypto.randomUUID();
const foto = new Blob([Buffer.from('/9j/4AAQSkZJRgABAQ==', 'base64')], { type: 'image/jpeg' });
ok(await tec.c.storage.from('evidencias').upload(`${emp}/${srvId}/1.jpg`, foto, { contentType: 'image/jpeg' }), 'subir foto');
const s = { id: srvId, empresa_id: emp, equipo_id: eq1.id, items: ['Limpieza'], checks: [true], mediciones: { amperaje: '9.5' }, firmante: 'Cliente', fotos: [{ path: `${emp}/${srvId}/1.jpg`, lbl: 'Antes' }] };
ok(await tec.c.from('servicios').insert(s), 'servicio');
const dup = await tec.c.from('servicios').insert(s);
assert.equal(dup.error?.code, '23505', 'reintento no duplica');
const srv = ok(await tec.c.from('servicios').select().eq('id', srvId).single(), 'leer');
assert.equal(srv.numero, 1); assert.equal(srv.tecnico_nombre, 'Luis Técnico');
const eqAct = ok(await tec.c.from('equipos').select().eq('id', eq1.id).single(), 'eq');
assert.equal(eqAct.ultimo_servicio, srv.fecha);
const vis = ok(await tec.c.from('visitas').select().eq('equipo_id', eq1.id), 'vis');
assert.equal(vis[0].estado, 'hecho');
paso('el técnico sube foto y servicio: número 1, equipo y visita actualizados, reintento sin duplicar');

await crearCuenta(admin, { empresa_id: emp, nombre: 'Rosa Cliente', usuario: 'rosa', rol: 'cliente', cliente_id: cli.id });
const cu = await entrar('rosa', slug);
const eqC = ok(await cu.c.from('equipos').select(), 'eq cliente');
assert.deepEqual(eqC.map((e) => e.codigo), ['EQ-0001']);
const srvC = ok(await cu.c.from('servicios').select(), 'srv cliente');
assert.equal(srvC.length, 1);
ok(await cu.c.storage.from('evidencias').createSignedUrl(`${emp}/${srvId}/1.jpg`, 60), 'foto cliente');
const empC = ok(await cu.c.from('empresas').select('id,nombre'), 'empresa del cliente');
assert.equal(empC[0].nombre, 'Frío Prueba SAC');
assert.ok((await tec.c.from('miembros').update({ user_id: cu.id }).eq('user_id', tec.id)).error, 'nadie cambia user_id');
const tecs = ok(await cu.c.from('miembros').select(), 'miembros');
assert.equal(tecs.length, 0);
assert.ok((await cu.c.from('servicios').insert({ ...s, id: crypto.randomUUID() })).error, 'cliente no crea servicios');
paso('el cliente ve solo su equipo, su informe y su foto; no ve técnicos ni puede registrar');

const otro = await usuario('otro');
const emp2 = ok(await otro.c.rpc('crear_empresa', { p_nombre: 'Otra SAC', p_ruc: '', p_nombre_admin: 'Otro', p_slug: 'otra-' + rnd }), 'emp2');
await rechaza(crearCuenta(otro, { empresa_id: emp, nombre: 'Espía', usuario: 'espia', rol: 'admin' }), 'admin ajeno crea cuentas');
await rechaza(crearCuenta(otro, { empresa_id: emp2, nombre: 'X', usuario: 'xcli', rol: 'cliente', cliente_id: cli.id }), 'cliente ajeno');
await rechaza(otro.c.functions.invoke('usuarios', { body: { accion: 'clave', empresa_id: emp2, user_id: tec.id, password: 'nueva-clave-99' } }).then((r) => { if (r.error) throw r.error; }), 'cambia clave ajena');
for (const t of ['empresas', 'clientes', 'equipos', 'servicios', 'visitas', 'miembros']) {
  const d = ok(await otro.c.from(t).select(t === 'empresas' ? 'id' : '*'), t);
  assert.ok(d.every((x) => (x.empresa_id ?? x.id) === emp2), `otra empresa no ve ${t} ajenos`);
}
assert.ok((await otro.c.storage.from('evidencias').createSignedUrl(`${emp}/${srvId}/1.jpg`, 60)).error, 'no ve fotos ajenas');
const bad = await otro.c.from('equipos').insert({ empresa_id: emp2, cliente_id: cli.id, tipo: 'split' });
assert.ok(bad.error, 'no puede usar clientes ajenos');
assert.ok((await otro.c.from('servicios').insert({ ...s, id: crypto.randomUUID(), empresa_id: emp2 })).error, 'no registra en equipos ajenos');
paso('otra empresa no ve nada ajeno (tablas y fotos) ni puede usar clientes o equipos ajenos');

const hoyS = new Date().toISOString().slice(0, 10), en7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
const cond = async () => ok(await admin.c.from('equipos').select('condicion').eq('id', eq1.id).single(), 'condición').condicion;
ok(await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq1.id, tipo: 'Correctivo', resultado: 'falla', observaciones: 'Compresor no arranca' }), 'servicio con falla');
assert.equal(await cond(), 'falla');
assert.ok((await tec.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq1.id, proveedor: 'Taller', retorno_estimado: en7 })).error, 'técnico no envía a taller');
const rep = ok(await admin.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq1.id, proveedor: 'Rebobinados SAC', retorno_estimado: en7 }).select().single(), 'reparación');
assert.equal(await cond(), 'reparacion');
assert.equal((await admin.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq1.id, proveedor: 'Otro', retorno_estimado: en7 })).error?.code, '23505', 'una sola reparación abierta');
assert.ok((await admin.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq2.id, proveedor: 'X', enviado: en7, retorno_estimado: hoyS })).error, 'retorno antes del envío');
ok(await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq1.id, resultado: 'operativo' }), 'servicio en taller');
assert.equal(await cond(), 'reparacion', 'un servicio no saca al equipo del taller');
assert.equal(ok(await cu.c.from('reparaciones').select(), 'rep cliente tabla').length, 0, 'el cliente no lee la tabla interna');
const rpCli = ok(await cu.c.rpc('reparaciones_portal'), 'rep cliente');
assert.equal(rpCli.length, 1);
assert.ok(!('costo' in rpCli[0]) && !('proveedor' in rpCli[0]) && !('notas' in rpCli[0]), 'sin costos, proveedor ni notas');
assert.equal(ok(await otro.c.rpc('reparaciones_portal'), 'rep otro portal').length, 0);
assert.equal(ok(await otro.c.from('reparaciones').select(), 'rep otro').length, 0);
assert.ok((await otro.c.from('reparaciones').insert({ empresa_id: emp2, equipo_id: eq1.id, proveedor: 'X', retorno_estimado: en7 })).error, 'no envía equipos ajenos');
ok(await admin.c.from('reparaciones').update({ retornado: hoyS, costo: 350 }).eq('id', rep.id), 'retorno');
assert.equal(await cond(), 'operativo');
paso('condición del equipo: falla → taller externo → operativo; solo el admin envía a taller; el cliente ve el estado sin costos ni proveedor');

// inspección de recepción: no apto → con falla; nuevo envío por garantía → apto → operativo
const rep2 = ok(await admin.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq1.id, proveedor: 'Rebobinados SAC', retorno_estimado: en7 }).select().single(), 'rep2');
ok(await admin.c.from('reparaciones').update({ retornado: hoyS, apto: false, inspeccion: [{ t: 'Funciona', ok: false }], inspeccion_obs: 'Sigue sin arrancar' }).eq('id', rep2.id), 'no apto');
assert.equal(await cond(), 'falla');
const rep3 = ok(await admin.c.from('reparaciones').insert({ empresa_id: emp, equipo_id: eq1.id, proveedor: 'Rebobinados SAC', motivo: 'Garantía', retorno_estimado: en7 }).select().single(), 'rep3');
assert.equal(await cond(), 'reparacion');
ok(await admin.c.from('reparaciones').update({ retornado: hoyS, apto: true }).eq('id', rep3.id), 'apto');
assert.equal(await cond(), 'operativo');
paso('inspección al recibir del taller: «no apto» deja el equipo con falla; tras la garantía, «apto» lo deja operativo');

// codificación por familias
assert.ok((await tec.c.rpc('guardar_prefijos', { emp, p: { split: 'SPL' } })).error, 'técnico no cambia prefijos');
assert.ok((await admin.c.from('empresas').update({ prefijos: { split: 'X' } }).eq('id', emp)).error, 'prefijos solo por la función');
assert.ok((await admin.c.rpc('guardar_prefijos', { emp, p: { split: 'spl 1' } })).error, 'prefijo no válido');
const pf = ok(await admin.c.rpc('guardar_prefijos', { emp, p: { split: 'spl', vrf: 'aa-vrf', chiller: '' } }), 'prefijos');
assert.deepEqual(pf, { split: 'SPL', vrf: 'AA-VRF' });
assert.equal(ok(await tec.c.from('empresas').select('prefijos').eq('id', emp).single(), 'ver').prefijos.split, 'SPL');
const nv = ok(await admin.c.from('equipos').insert([{ empresa_id: emp, cliente_id: cli.id, tipo: 'split' }, { empresa_id: emp, cliente_id: cli.id, tipo: 'chiller' }, { empresa_id: emp, cliente_id: cli.id, tipo: 'split', codigo: 'propio-1' }]).select('codigo'), 'nuevos');
assert.deepEqual(nv.map((x) => x.codigo), ['SPL-0001', 'EQ-0003', 'PROPIO-1']);
assert.ok((await tec.c.rpc('recodificar_equipos', { emp })).error, 'técnico no recodifica');
assert.equal(ok(await admin.c.rpc('recodificar_equipos', { emp }), 'recod'), 4);
const cods = ok(await admin.c.from('equipos').select('id,codigo').eq('empresa_id', emp).order('creado'), 'cods');
assert.deepEqual(cods.map((x) => x.codigo).sort(), ['AA-VRF-0001', 'EQ-0001', 'PROPIO-1', 'SPL-0001', 'SPL-0002']);
assert.equal(cods[0].id, eq1.id); // mismo equipo: el QR (que apunta al id) sigue sirviendo
assert.equal(ok(await admin.c.from('equipos').insert({ empresa_id: emp, cliente_id: cliB.id, tipo: 'split' }).select('codigo').single(), 'otro').codigo, 'SPL-0003');
paso('codificación por familias: prefijos solo del admin y validados; equipos nuevos y recodificados (SPL-0001, AA-VRF-0001…); códigos propios intactos');

// auditoría: enlace de procesos e integridad de los informes
const ultimo = async () => ok(await admin.c.from('equipos').select('ultimo_servicio').eq('id', eq2.id).single(), 'ult').ultimo_servicio;
const antes = await ultimo();
const sid2 = crypto.randomUUID();
ok(await tec.c.from('servicios').insert({ id: sid2, empresa_id: emp, equipo_id: eq2.id, tipo: 'Correctivo', tecnico_nombre: 'Nombre falso', creado: '2000-01-01T00:00:00Z' }), 'correctivo');
assert.equal(await ultimo(), antes, 'un correctivo no aplaza el preventivo');
const s2 = ok(await admin.c.from('servicios').select('tecnico_nombre,creado').eq('id', sid2).single(), 's2');
assert.equal(s2.tecnico_nombre, 'Luis Técnico', 'el nombre lo fija el servidor');
assert.ok(s2.creado > '2020', 'la hora de registro la fija el servidor');
ok(await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, tipo: 'Preventivo' }), 'preventivo');
assert.equal(await ultimo(), hoyS, 'el preventivo sí reinicia el plazo');
assert.ok((await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, fecha: '2099-01-01' })).error, 'sin fechas futuras');
assert.ok((await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, tipo: 'Otro' })).error, 'tipo válido');
assert.ok((await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, firma: 'x" onerror="alert(1)' })).error, 'firma inválida');
ok(await tec.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, firma: 'data:image/png;base64,iVBORw0KGgo=' }), 'firma válida');
const ed = await admin.c.from('servicios').update({ observaciones: 'cambiado' }).eq('id', sid2).select();
assert.ok(ed.error || ed.data.length === 0, 'nadie edita un informe');
const bo = await admin.c.from('servicios').delete().eq('id', sid2).select();
assert.ok(bo.error || bo.data.length === 0, 'nadie borra un informe');
assert.ok(ok(await admin.c.from('servicios').select('id').eq('id', sid2), 'sigue').length === 1);
await crearCuenta(admin, { empresa_id: emp, nombre: 'Pedro Baja', usuario: 'pedro', rol: 'tecnico' });
const tec2 = await entrar('pedro', slug);
ok(await admin.c.from('miembros').update({ activo: false }).eq('empresa_id', emp).eq('user_id', tec2.id), 'desactivar');
assert.ok((await admin.c.from('visitas').insert({ empresa_id: emp, equipo_id: eq2.id, tecnico_id: tec2.id, fecha: hoyS })).error, 'sin visitas a técnicos desactivados');
assert.ok((await tec2.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq2.id, tecnico_id: tec2.id })).error, 'el técnico desactivado no registra');
paso('auditoría: un correctivo no aplaza el preventivo; autor, hora, tipo, fecha y firma validados por el servidor; informes inmutables; técnicos desactivados sin acceso');

// supervisor, restablecer contraseña, límite de usuarios, último administrador
await crearCuenta(admin, { empresa_id: emp, nombre: 'Sara Supervisora', usuario: 'sara', rol: 'supervisor' });
const sup = await entrar('sara', slug);
ok(await sup.c.from('clientes').insert({ empresa_id: emp, nombre: 'Cliente del supervisor' }), 'supervisor crea clientes');
ok(await sup.c.from('visitas').insert({ empresa_id: emp, equipo_id: eq2.id, tecnico_id: tec.id, fecha: hoyS }), 'supervisor programa');
assert.equal((await rechaza(crearCuenta(sup, { empresa_id: emp, nombre: 'X', usuario: 'xsup', rol: 'tecnico' }), 'supervisor crea usuarios')).status, 403);
const upd = await sup.c.from('miembros').update({ rol: 'admin' }).eq('user_id', sup.id).select();
assert.ok(upd.error || upd.data.length === 0, 'supervisor no se sube a admin');
assert.ok((await sup.c.rpc('guardar_prefijos', { emp, p: {} })).error, 'supervisor no cambia la codificación');
ok(await admin.c.functions.invoke('usuarios', { body: { accion: 'clave', empresa_id: emp, user_id: tec.id, password: 'nueva-clave-99' } }), 'restablecer');
const tecN = await entrar('luis.ramirez', slug, 'nueva-clave-99');
assert.equal(tecN.meta.debe_cambiar, true);
ok(await tecN.c.auth.updateUser({ password: 'mi-clave-propia', data: { debe_cambiar: false } }), 'cambia su clave');
assert.equal((await entrar('luis.ramirez', slug, 'mi-clave-propia')).meta.debe_cambiar, false);
await rechaza(admin.c.functions.invoke('usuarios', { body: { accion: 'clave', empresa_id: emp, user_id: admin.id, password: 'nueva-clave-99' } }).then((r) => { if (r.error) throw r.error; }), 'la cuenta con correo no se cambia aquí');
assert.ok((await admin.c.from('miembros').update({ rol: 'tecnico' }).eq('user_id', admin.id).eq('empresa_id', emp)).error, 'no quedarse sin administrador');
const { execSync: sh } = await import('node:child_process');
const activos = ok(await admin.c.from('miembros').select('user_id').eq('empresa_id', emp).eq('activo', true), 'activos').length;
sh(`npx supabase db query "update empresas set max_usuarios = ${activos} where id = '${emp}'"`, { stdio: 'ignore' });
const lleno = await rechaza(crearCuenta(admin, { empresa_id: emp, nombre: 'Uno Más', usuario: 'unomas', rol: 'tecnico' }), 'límite');
assert.match(lleno.message, /hasta \d+ usuarios/);
await rechaza(entrar('unomas', slug), 'no quedó la cuenta a medias');
assert.ok((await admin.c.from('miembros').update({ activo: true }).eq('user_id', tec2.id).eq('empresa_id', emp)).error, 'reactivar respeta el límite');
paso('supervisor gestiona la operación pero no usuarios ni configuración; contraseñas restablecidas por el admin; límite de usuarios por plan; siempre queda un administrador');

// plantillas configurables: criterios de la empresa, versiones y validación del informe en el servidor
const { readFileSync } = await import('node:fs');
const base = JSON.parse(readFileSync(new globalThis.URL('../src/plantillas-base.json', import.meta.url)));
const pls = ok(await tec.c.from('plantillas').select('*').eq('empresa_id', emp).order('tipo'), 'plantillas');
assert.deepEqual(pls.map((x) => x.tipo), base.map((x) => x.tipo).sort(), 'cada empresa nueva recibe las plantillas iniciales');
assert.deepEqual(pls.find((x) => x.tipo === 'split').parametros, base.find((x) => x.tipo === 'split').parametros, 'iguales a src/plantillas-base.json');
const plS = pls.find((x) => x.tipo === 'split');
const ed1 = await tec.c.from('plantillas').update({ nombre: 'Hackeado' }).eq('id', plS.id).select();
assert.ok(ed1.error || ed1.data.length === 0, 'el técnico no edita plantillas');
assert.ok((await tec.c.from('plantillas').insert({ empresa_id: emp, tipo: 'camara', nombre: 'Cámara' })).error, 'el técnico no crea tipos');
const params = [
  { k: 'psi', l: 'Presión de succión', u: 'psi', t: 'num', min: 110, max: 140, sev: 'obs', req: true, foto: 'req' },
  { k: 't_ret', l: 'Retorno', u: '°C', t: 'num', sev: 'obs', req: true, foto: 'opc' },
  { k: 't_sum', l: 'Suministro', u: '°C', t: 'num', sev: 'obs', req: true, foto: 'opc' },
  { k: 'dt', l: 'ΔT', u: '°C', t: 'dif', a: 't_ret', b: 't_sum', min: 8, max: 14, sev: 'falla' },
  { k: 'ruido', l: 'Ruido anormal', t: 'sino', ok: ['No'], sev: 'falla', req: false, foto: 'opc' },
  { k: 'aisl', l: 'Aislamiento', t: 'opc', op: ['Bueno', 'Regular', 'Malo'], ok: ['Bueno', 'Regular'], sev: 'obs', req: false, foto: 'opc' },
  { k: 'nota', l: 'Nota', t: 'txt', req: false, foto: 'opc' },
];
const plV2 = ok(await sup.c.from('plantillas').update({ parametros: params, version: 99 }).eq('id', plS.id).select().single(), 'supervisor edita');
assert.equal(plV2.version, 2, 'cada cambio sube una versión (la fija el servidor)');
assert.equal(ok(await sup.c.from('plantillas').update({ activo: true }).eq('id', plS.id).select().single(), 'sin cambio').version, 2, 'activar/desactivar no crea versión');
for (const [mal, msg] of [
  [[{ k: 'a', l: 'A', t: 'num', min: 5, max: 1 }], 'mínimo > máximo'],
  [[{ k: 'a', l: 'A', t: 'dif', a: 'x', b: 'y' }], 'diferencia sin parámetros'],
  [[{ k: 'a', l: 'A', t: 'opc', op: ['Uno'] }], 'una sola opción'],
  [[{ k: 'a', l: 'A', t: 'opc', op: ['Uno', 'Dos'], ok: ['Tres'] }], 'aceptable fuera de las opciones'],
  [[{ k: 'a', l: 'A', t: 'num' }, { k: 'a', l: 'B', t: 'num' }], 'clave repetida'],
  [[{ k: 'Mal Clave', l: 'A', t: 'num' }], 'clave inválida'],
  [[{ k: 'a', l: 'A', t: 'fecha' }], 'tipo de dato desconocido'],
]) assert.ok((await sup.c.from('plantillas').update({ parametros: mal }).eq('id', plS.id)).error, msg);
assert.ok((await sup.c.from('plantillas').update({ tipo: 'otro' }).eq('id', plS.id)).error, 'el tipo no cambia');
assert.ok((await sup.c.from('plantillas').delete().eq('id', plS.id).select()).data?.length !== 1, 'no se borran');
const vers = ok(await tec.c.from('plantilla_versiones').select('version,contenido').eq('plantilla_id', plS.id).order('version'), 'versiones');
assert.deepEqual(vers.map((v) => v.version), [1, 2]);
assert.equal(vers[0].contenido.parametros[0].k, 'psi_succion', 'la versión 1 se conserva tal cual');
assert.ok((await tec.c.from('plantilla_versiones').insert({ plantilla_id: plS.id, version: 3, empresa_id: emp, contenido: {} })).error, 'nadie escribe versiones a mano');
const camara = ok(await sup.c.from('plantillas').insert({ empresa_id: emp, tipo: 'camara_frio', nombre: 'Cámara de frío', icono: 'box', tareas: ['Revisar puerta'], parametros: [{ k: 't', l: 'Temperatura', u: '°C', t: 'num', max: -15, sev: 'falla', req: true, foto: 'opc' }] }).select().single(), 'nuevo tipo');
ok(await admin.c.from('equipos').insert({ empresa_id: emp, cliente_id: cli.id, tipo: 'camara_frio' }), 'equipo de un tipo nuevo');
assert.ok((await admin.c.from('equipos').insert({ empresa_id: emp, cliente_id: cli.id, tipo: 'inventado' })).error, 'tipo sin plantilla');
assert.ok((await otro.c.from('plantillas').select().eq('empresa_id', emp)).data.length === 0, 'otra empresa no ve plantillas ajenas');
assert.ok(ok(await cu.c.from('plantillas').select('tipo'), 'cliente').length > 0, 'el cliente ve los tipos (para sus informes)');
paso('plantillas: cada empresa recibe las iniciales; el supervisor las edita (versión 2), el técnico no; estructura validada; versiones guardadas e intocables; tipos nuevos');

const sv = (extra) => ({ id: crypto.randomUUID(), empresa_id: emp, equipo_id: eq1.id, tipo: 'Preventivo', resultado: 'operativo', plantilla_id: plS.id, plantilla_version: 2, ...extra });
const medOk = { psi: '125', t_ret: '24.5', t_sum: '12.8', aisl: 'Malo', ruido: 'No', nota: 'ok', basura: 'x', dt: '999' };
const fotoPsi = [{ path: `${emp}/x/1.jpg`, lbl: 'Presión de succión', param: 'psi' }];
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: { ...medOk, t_ret: '' }, fotos: fotoPsi }))).error.message, /obligatorio «Retorno»/);
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: medOk }))).error.message, /foto de «Presión de succión»/);
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: { ...medOk, psi: 'alto' }, fotos: fotoPsi }))).error.message, /debe ser un número/);
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: { ...medOk, aisl: 'Pésimo' }, fotos: fotoPsi }))).error.message, /no válida en «Aislamiento»/);
assert.ok((await tec.c.from('servicios').insert(sv({ plantilla_version: 7, mediciones: medOk, fotos: fotoPsi }))).error, 'versión inexistente');
const cliO = ok(await otro.c.from('clientes').insert({ empresa_id: emp2, nombre: 'Cliente O' }).select().single(), 'cliO');
const eqO = ok(await otro.c.from('equipos').insert({ empresa_id: emp2, cliente_id: cliO.id, tipo: 'split' }).select().single(), 'eqO');
assert.match((await otro.c.from('servicios').insert({ id: crypto.randomUUID(), empresa_id: emp2, equipo_id: eqO.id, tipo: 'Correctivo', plantilla_id: camara.id, plantilla_version: 1 })).error.message, /no existe en esta empresa/, 'plantilla de otra empresa');
const sOk = sv({ mediciones: medOk, fotos: fotoPsi });
ok(await tec.c.from('servicios').insert(sOk), 'servicio con plantilla');
const leido = ok(await admin.c.from('servicios').select('mediciones,evaluacion').eq('id', sOk.id).single(), 'leer');
assert.equal(leido.mediciones.dt, '11.7', 'la diferencia la calcula el servidor');
assert.ok(!('basura' in leido.mediciones), 'solo se guardan los parámetros de la plantilla');
assert.deepEqual(leido.evaluacion, { psi: 'ok', t_ret: 'na', t_sum: 'na', dt: 'ok', ruido: 'ok', aisl: 'obs', nota: 'na' });
const falla = { ...medOk, t_sum: '20' }; // ΔT 4.5 < 8 → falla
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: falla, fotos: fotoPsi }))).error.message, /«ΔT» fuera de lo aceptable: el equipo debe quedar «con falla»/);
assert.match((await tec.c.from('servicios').insert(sv({ mediciones: { ...medOk, ruido: 'Sí' }, fotos: fotoPsi }))).error.message, /Ruido anormal/);
const sF = sv({ mediciones: falla, fotos: fotoPsi, resultado: 'falla', observaciones: 'Baja transferencia' });
ok(await tec.c.from('servicios').insert(sF), 'con falla declarada');
assert.equal(ok(await admin.c.from('equipos').select('condicion').eq('id', eq1.id).single(), 'cond').condicion, 'falla');
ok(await tec.c.from('servicios').insert(sv({ tipo: 'Correctivo', mediciones: {}, fotos: [] })), 'en un correctivo los parámetros son opcionales');
ok(await sup.c.from('plantillas').update({ parametros: params.map((x) => (x.k === 'psi' ? { ...x, max: 120 } : x)) }).eq('id', plS.id), 'cambia el criterio');
assert.equal(ok(await admin.c.from('servicios').select('evaluacion').eq('id', sOk.id).single(), 'conserva').evaluacion.psi, 'ok', 'los informes anteriores conservan su evaluación');
paso('informe con plantilla: el servidor exige obligatorios y fotos, valida valores, calcula ΔT, evalúa cada parámetro y obliga a declarar «con falla»; cambiar el criterio no altera informes anteriores');

const anon = nuevo();
assert.equal((await anon.from('equipos').select()).data?.length ?? 0, 0);
paso('sin sesión no se ve nada');
console.log('\nTodas las pruebas de permisos pasaron.');
