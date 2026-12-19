// Prueba completa en navegador (teléfono simulado) contra el Supabase local.
// Requisitos: npx supabase start · python3 build.py
// Uso: node tests/e2e.test.mjs   (capturas en tests/capturas/)
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright'); // Playwright instalado globalmente
import { execSync, spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const env = JSON.parse(execSync('npx supabase status -o json', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString());
const PORT = 8790, BASE = `http://localhost:${PORT}/`;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: ROOT, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const SHOTS = path.join(ROOT, 'tests/capturas'); mkdirSync(SHOTS, { recursive: true });
const rnd = Math.random().toString(36).slice(2, 7);
const browser = await chromium.launch();
const errores = [];
let n = 0; const paso = (t) => console.log(`✓ ${++n}. ${t}`);

async function telefono(nombre) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(([url, key]) => localStorage.setItem('mantenqr.backend', JSON.stringify({ url, key })), [env.API_URL, env.ANON_KEY]);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  p.on('dialog', (d) => d.dismiss());
  await p.goto(BASE);
  return { ctx, p };
}
const shot = (p, f) => p.screenshot({ path: path.join(SHOTS, f) });
const toastHas = async (p, txt) => p.waitForFunction((t) => document.querySelector('#toast').textContent.includes(t), txt, { timeout: 15000 });
async function registrar(p, nombre, email) {
  await p.getByRole('button', { name: 'Registrar mi empresa' }).first().click();
  await p.fill('#l_nombre', nombre); await p.fill('#l_email', email); await p.fill('#l_pass', 'clave-segura-123');
  await p.click('#l_go');
  await p.waitForSelector('text=Registra tu empresa');
}
// El administrador crea una cuenta desde la app; devuelve la contraseña temporal
async function crearUsuarioUI(p, nombre, rol) {
  if (nombre) await p.fill('#u_nombre', nombre);
  if (rol) await p.locator(`input[name=u_rol][value=${rol}]`).check();
  const usuario = await p.inputValue('#u_user'), clave = await p.inputValue('#u_pass');
  await p.locator('#sheet').getByRole('button', { name: /Crear usuario/ }).click();
  await p.waitForSelector('#sheet >> text=Usuario creado', { timeout: 20000 });
  return { usuario, clave };
}
async function entrarUI(p, empresa, usuario, clave, nueva) {
  await p.fill('#l_emp', empresa); await p.fill('#l_user', usuario); await p.fill('#l_pass', clave);
  await p.click('#l_go');
  await p.waitForSelector('text=Crea tu contraseña');
  await p.fill('#cc1', nueva); await p.fill('#cc2', nueva);
  await p.click('#cc_go');
}
const tap = (p, txt) => p.locator('#app').getByText(txt, { exact: false }).first().click();

try {
  // ---------- administrador ----------
  const A = await telefono('admin');
  await shot(A.p, '01-login.png');
  await registrar(A.p, 'Ana Admin', `admin-${rnd}@prueba.pe`);
  await shot(A.p, '02-onboarding.png');
  await A.p.fill('#o_emp', 'Frío Prueba SAC'); await A.p.fill('#o_ruc', '20123456789');
  assert.equal(await A.p.inputValue('#o_slug'), 'frio-prueba'); // sugerido a partir del nombre
  const SLUG = 'frio-' + rnd;
  await A.p.fill('#o_slug', SLUG);
  await A.p.getByRole('button', { name: 'Crear empresa' }).click();
  await A.p.waitForSelector('text=Configura tu empresa en 3 pasos');
  await shot(A.p, '03-panel-vacio.png');
  paso('el administrador crea su cuenta y su empresa');

  await tap(A.p, '1. Registra tus clientes');
  await A.p.locator('.hdr .iconbtn').last().click();
  await A.p.fill('#c_nombre', 'Clínica Prueba'); await A.p.fill('#c_contacto', 'Ing. Rosa Quispe'); await A.p.fill('#c_direccion', 'Av. Siempre Viva 123');
  await A.p.locator('#sheet').getByRole('button', { name: 'Guardar' }).click();
  await A.p.waitForSelector('text=Accesos al portal del cliente');
  await A.p.getByRole('button', { name: /Crear acceso para el cliente/ }).click();
  assert.equal(await A.p.inputValue('#u_user'), 'rosa.quispe'); // sin el «Ing.»
  const accCli = await crearUsuarioUI(A.p);
  await A.p.locator('#sheet').getByRole('button', { name: 'Listo' }).click();
  await A.p.waitForSelector('text=Usuario: rosa.quispe');
  await A.p.getByRole('button', { name: 'Equipo', exact: true }).click();
  await A.p.fill('#f_marca', 'Midea'); await A.p.fill('#f_capacidad', '24 000 BTU'); await A.p.fill('#f_ubicacion', 'Consultorio 204');
  await A.p.selectOption('#f_frecuencia_meses', '3');
  await A.p.getByRole('button', { name: /Guardar y generar QR/ }).click();
  await A.p.waitForSelector('text=Etiqueta QR');
  await shot(A.p, '04-etiqueta.png');
  paso('crea un cliente con su acceso al portal (usuario rosa.quispe) y un equipo con su etiqueta QR');

  await A.p.evaluate(() => { S.stack = [{ n: 'importar' }]; render('tab'); });
  await A.p.setInputFiles('input[type=file]', path.join(ROOT, 'tests/fixtures/equipos.xlsx'));
  await A.p.waitForSelector('text=3 equipos · 1 cliente(s) nuevo(s)');
  await shot(A.p, '05-importar.png');
  await A.p.getByRole('button', { name: /Importar 3 equipos/ }).click();
  await toastHas(A.p, '3 equipos importados');
  assert.equal(await A.p.evaluate(() => DB.equipos.length), 4);
  assert.ok(await A.p.evaluate(() => DB.equipos.some((e) => e.codigo === 'BP-01' && e.tipo === 'vrf' && e.frecuencia_meses === 6)));
  await shot(A.p, '06-equipos.png');
  paso('importa 3 equipos desde Excel (crea el cliente que faltaba y reconoce «VRV» como VRF)');

  await A.p.evaluate(() => { S.stack = [{ n: 'mas' }]; render('tab'); });
  await A.p.getByText('Usuarios', { exact: true }).click();
  await A.p.getByRole('button', { name: /Nuevo usuario/ }).first().click();
  const accTec = await crearUsuarioUI(A.p, 'Luis Técnico', 'tecnico');
  assert.equal(accTec.usuario, 'luis.tecnico');
  await shot(A.p, '07-usuario-creado.png');
  await A.p.locator('#sheet').getByRole('button', { name: 'Listo' }).click();
  await A.p.waitForSelector('text=Usuario: luis.tecnico');
  paso(`crea la cuenta del técnico: empresa ${SLUG}, usuario ${accTec.usuario}, contraseña temporal`);

  await A.p.evaluate(() => { S.stack = [{ n: 'mas' }]; render('tab'); });
  await A.p.getByText('Plantillas de mantenimiento').click();
  await A.p.waitForSelector('text=criterio de aceptación de tu empresa');
  await tap(A.p, 'Split');
  await A.p.locator('button.item:has-text("Presión de succión")').click();
  await A.p.fill('#pp_min', '110'); await A.p.fill('#pp_max', '140'); await A.p.selectOption('#pp_foto', 'req');
  await A.p.locator('#sheet').getByRole('button', { name: /Aplicar cambios/ }).click();
  await A.p.getByRole('button', { name: /Agregar parámetro/ }).click();
  await A.p.fill('#pp_l', 'Estado del aislamiento'); await A.p.selectOption('#pp_t', 'opc');
  await A.p.fill('#pp_op', 'Bueno, Regular, Malo'); await A.p.fill('#pp_ok', 'bueno');
  await A.p.locator('#pp_req').uncheck();
  await shot(A.p, '07b-parametro.png');
  await A.p.locator('#sheet').getByRole('button', { name: /Agregar parámetro/ }).click();
  await A.p.waitForSelector('text=Lista de opciones · aceptable: Bueno · si no: observación');
  await shot(A.p, '07c-plantilla.png');
  await A.p.getByRole('button', { name: /Guardar plantilla/ }).click();
  await toastHas(A.p, 'versión 2');
  assert.equal(await A.p.evaluate(() => TIPOS.split.params.find((x) => x.k === 'psi_succion').max), 140);
  paso('el administrador ajusta la plantilla Split a su criterio (110–140 psi con foto obligatoria, nuevo parámetro de opciones): versión 2');

  // ---------- técnico ----------
  const T = await telefono('tecnico');
  await shot(T.p, '01-login.png');
  await entrarUI(T.p, SLUG, accTec.usuario, accTec.clave, 'clave-de-luis-1');
  await T.p.waitForSelector('text=Mi agenda');
  paso('el técnico entra con empresa + usuario + contraseña temporal y crea su propia contraseña');

  await A.p.evaluate(() => refresh(true));
  await A.p.waitForFunction(() => DB.miembros.length === 2);
  const eqId = await A.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'EQ-0001').id);
  await A.p.evaluate((id) => { S.stack = [{ n: 'agenda' }]; render('tab'); visitaForm(id); }, eqId);
  await A.p.selectOption('#v_tec', { label: 'Luis Técnico' });
  await A.p.locator('#sheet').getByRole('button', { name: 'Guardar' }).click();
  await toastHas(A.p, 'Visita programada para Luis Técnico');
  await shot(A.p, '08-agenda.png');
  paso('el administrador le programa una visita');

  await T.p.evaluate(() => refresh(true));
  await T.p.waitForSelector('text=EQ-0001');
  await shot(T.p, '09-tecnico-hoy.png');
  await tap(T.p, 'EQ-0001');
  await T.p.getByRole('button', { name: /Registrar servicio/ }).click();
  await T.p.getByText('Marcar todo').click();
  await T.p.getByRole('button', { name: 'Siguiente' }).click();
  const meds = T.p.locator('.par input[inputmode=decimal]');
  for (const [i, v] of ['125', '9,8', '220', '24.5', '12.8'].entries()) await meds.nth(i).fill(v);
  await T.p.waitForFunction(() => document.querySelector('#pv_dt_aire').textContent === '11.7');
  await T.p.locator('#par_filtros').getByRole('button', { name: 'Regular' }).click();
  await T.p.locator('#par_estado_del_aislamiento').getByRole('button', { name: 'Malo' }).click();
  await T.p.waitForSelector('#ps_estado_del_aislamiento >> text=Observación');
  await T.p.waitForSelector('#ps_psi_succion >> text=Cumple');
  await T.p.getByRole('button', { name: 'Siguiente' }).click();
  await toastHas(T.p, 'Falta la foto de «Presión de succión»');
  await T.p.setInputFiles('#par_psi_succion label.pfadd >> nth=1 >> input', path.join(ROOT, 'tests/fixtures/foto.jpg'));
  await T.p.waitForSelector('#par_psi_succion .pf img');
  await shot(T.p, '10-parametros.png');
  await T.p.getByRole('button', { name: 'Siguiente' }).click();
  await T.p.setInputFiles('label.foto.add >> nth=0 >> input', path.join(ROOT, 'tests/fixtures/foto.jpg'));
  await T.p.waitForSelector('.foto img');
  await T.p.setInputFiles('label.foto.add >> nth=0 >> input', path.join(ROOT, 'tests/fixtures/foto.jpg'));
  await T.p.waitForFunction(() => document.querySelectorAll('.foto img').length === 2);
  await shot(T.p, '11-fotos.png');
  await T.p.getByRole('button', { name: 'Siguiente' }).click();
  await T.p.waitForSelector('text=Estado del aislamiento (Malo)');
  const bb = await T.p.locator('#firma').boundingBox();
  await T.p.mouse.move(bb.x + 30, bb.y + 90); await T.p.mouse.down();
  for (let i = 0; i < 25; i++) await T.p.mouse.move(bb.x + 30 + i * 10, bb.y + 90 + Math.sin(i / 3) * 40);
  await T.p.mouse.up();
  await T.p.getByRole('button', { name: /Guardar informe/ }).click();
  await T.p.waitForFunction(() => DB.outbox.length === 0 && DB.servicios.length === 1, null, { timeout: 20000 });
  const num = await T.p.evaluate(() => DB.servicios[0].numero);
  assert.equal(num, 1);
  await T.p.waitForSelector('.hdr h2:has-text("INF-0001")');
  await T.p.waitForFunction(() => { const i = [...document.querySelectorAll('.rep .ph img')]; return i.length === 3 && i.every((x) => x.naturalWidth > 0); });
  const ev = await T.p.evaluate(() => DB.servicios[0].evaluacion);
  assert.equal(ev.psi_succion, 'ok'); assert.equal(ev.dt_aire, 'ok'); assert.equal(ev.estado_del_aislamiento, 'obs'); assert.equal(ev.amperaje, 'na');
  await T.p.waitForSelector('.rep .evres:has-text("1 observación")');
  await T.p.waitForSelector('.rep td:has-text("110 – 140 psi")');
  await T.p.waitForSelector('.rep figcaption:has-text("Presión de succión: 125 psi")');
  await shot(T.p, '12-informe.png');
  await T.p.locator('.rep h4:has-text("criterio")').scrollIntoViewIfNeeded();
  await shot(T.p, '12b-informe-parametros.png');
  paso('el técnico mide con la plantilla v2: semáforo por parámetro, foto obligatoria exigida, ΔT calculado; el informe muestra criterio, resultado y la foto de cada parámetro (INF-0001)');

  await T.ctx.setOffline(true);
  await T.p.evaluate(() => window.dispatchEvent(new Event('offline')));
  const eq2 = await T.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'BP-01').id);
  await T.p.evaluate((id) => { S.stack = [{ n: 'equipos' }, { n: 'equipo', a: id }]; render('push'); }, eq2);
  await T.p.getByRole('button', { name: /Registrar servicio/ }).click();
  await T.p.getByRole('button', { name: 'Correctivo' }).click();
  await T.p.getByText('Marcar todo').click();
  for (let i = 0; i < 3; i++) await T.p.getByRole('button', { name: 'Siguiente' }).click();
  await T.p.getByRole('button', { name: 'Con falla' }).click();
  await T.p.getByRole('button', { name: /Guardar informe/ }).click();
  await T.p.waitForSelector('text=Describe la falla');
  await T.p.fill('textarea', 'Fuga en la válvula de servicio; queda fuera de servicio.');
  await T.p.getByRole('button', { name: /Guardar informe/ }).click();
  await T.p.locator('#sheet').getByRole('button', { name: 'Guardar sin firma' }).click();
  await T.p.waitForSelector('text=Se enviará cuando haya señal');
  assert.equal(await T.p.evaluate(() => DB.outbox.length), 1);
  await T.p.reload();
  await T.p.waitForSelector('.syncpill');
  assert.equal(await T.p.evaluate(() => DB.outbox.length), 1);
  await shot(T.p, '13-sin-conexion.png');
  paso('sin conexión: guarda el informe en el teléfono, la app abre igual tras recargar y queda «por enviar»');

  await T.ctx.setOffline(false);
  await T.p.evaluate(() => window.dispatchEvent(new Event('online')));
  await T.p.waitForFunction(() => DB.outbox.length === 0 && DB.servicios.length === 2, null, { timeout: 20000 });
  paso('al volver la conexión se envía solo (INF-0002)');

  // ---------- cliente ----------
  const C = await telefono('cliente');
  await entrarUI(C.p, SLUG, accCli.usuario, accCli.clave, 'clave-de-rosa-1');
  await C.p.waitForSelector('.hero:has-text("Clínica Prueba")');
  const visibles = await C.p.evaluate(() => DB.equipos.map((e) => e.codigo).sort());
  assert.deepEqual(visibles, ['EQ-0001', 'EQ-0003']); // el chiller del Excel es de la misma clínica
  await shot(C.p, '14-cliente.png');
  await C.p.evaluate(() => tab('c_informes'));
  await C.p.getByText('INF-0001').click();
  await C.p.waitForFunction(() => { const i = [...document.querySelectorAll('.rep .ph img')]; return i.length === 3 && i.every((x) => x.naturalWidth > 0); }, null, { timeout: 15000 });
  await C.p.waitForSelector('.rep .sign img');
  await shot(C.p, '15-cliente-informe.png');
  paso('el cliente entra con su usuario: ve solo sus 2 equipos y el informe con fotos y firma');

  // ---------- administrador ve todo ----------
  await A.p.evaluate(() => refresh(true));
  await A.p.evaluate(() => tab('panel'));
  await A.p.waitForSelector('.kpi .n');
  assert.equal(await A.p.evaluate(() => DB.servicios.length), 2);
  assert.equal(await A.p.evaluate(() => DB.visitas[0].estado), 'hecho');
  await shot(A.p, '16-panel.png');
  paso('el administrador ve los 2 informes en su panel y la visita marcada como hecha');

  // ---------- condición del equipo y reparación externa ----------
  const ind = async () => A.p.evaluate(() => Object.fromEntries(indicadores().map((x) => [x.id, x.v + '|' + x.k])));
  assert.equal((await ind()).disp, '75%|bad'); // 3 de 4 operativos (BP-01 quedó con falla)
  await A.p.waitForSelector('.kpi.ind.bad');
  await A.p.waitForSelector('text=Equipos fuera de servicio');
  await shot(A.p, '17-indicadores.png');
  await A.p.locator('.kpi.ind').first().click();
  await A.p.waitForSelector('#sheet >> text=Equipos operativos ÷ equipos activos');
  await A.p.locator('#sheet').getByRole('button', { name: 'Entendido' }).click();
  await A.p.getByText('BP-01', { exact: false }).first().click();
  await A.p.waitForSelector('text=Equipo con falla');
  await A.p.getByRole('button', { name: /Enviar a taller/ }).click();
  await A.p.fill('#r_prov', 'Taller Prueba SAC');
  await A.p.fill('#r_mot', 'Cambio de válvula');
  await A.p.locator('#sheet').getByRole('button', { name: /Guardar/ }).click();
  await A.p.waitForSelector('text=En taller externo');
  await A.p.waitForFunction(() => DB.equipos.find((e) => e.codigo === 'BP-01').condicion === 'reparacion');
  await A.p.evaluate(() => refresh(true));
  assert.equal(await A.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'BP-01').condicion), 'reparacion'); // lo confirma el servidor
  await shot(A.p, '18-en-taller.png');
  const bp = () => A.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'BP-01').condicion);
  await A.p.getByRole('button', { name: /Recibir/ }).click();
  await A.p.locator('#t_chk .chk').first().click();
  await A.p.locator('#sheet').getByRole('button', { name: /No apto/ }).click();
  await A.p.waitForSelector('text=Anota qué encontraste');
  await A.p.fill('#t_not', 'La válvula sigue goteando');
  await shot(A.p, '19-inspeccion.png');
  await A.p.locator('#sheet').getByRole('button', { name: /No apto/ }).click();
  await A.p.waitForSelector('text=Equipo con falla');
  await A.p.evaluate(() => refresh(true));
  assert.equal(await bp(), 'falla'); // el servidor también lo deja con falla
  await A.p.getByRole('button', { name: /Enviar a taller/ }).click();
  await A.p.fill('#r_prov', 'Taller Prueba SAC');
  await A.p.fill('#r_mot', 'Garantía');
  await A.p.locator('#sheet').getByRole('button', { name: /Guardar/ }).click();
  await A.p.waitForSelector('text=En taller externo');
  await A.p.getByRole('button', { name: /Recibir/ }).click();
  await A.p.fill('#t_cos', '250');
  await A.p.locator('#t_chk .chk').first().click();
  await A.p.locator('#sheet').getByRole('button', { name: /^.*Apto$/ }).last().click();
  await A.p.waitForSelector('#sheet >> text=Hay puntos de la inspección sin marcar');
  await A.p.locator('#sheet').getByRole('button', { name: 'Sí, está apto' }).click();
  await A.p.waitForSelector('text=Reparaciones externas');
  await A.p.waitForSelector('.pill.bad:has-text("No apto")');
  await A.p.evaluate(() => refresh(true));
  assert.equal(await A.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'BP-01').condicion), 'operativo');
  assert.equal((await ind()).disp, '100%|ok');
  assert.match((await ind()).rep, /^0\|ok/);
  paso('indicadores con semáforo; taller externo; inspección al recibir: «no apto» → reenvío por garantía → «apto» (disponibilidad 75 % → 100 %)');

  // enlace directo de un equipo (lo que abre el QR con la cámara normal)
  await A.p.goto(BASE + '#/e/' + eqId);
  await A.p.waitForSelector('.hdr h2:has-text("EQ-0001")');
  paso('el enlace del QR abre directamente la ficha del equipo');

  // ---------- codificación por familias ----------
  await A.p.evaluate(() => { S.stack = [{ n: 'mas' }]; render('tab'); });
  await A.p.getByText('Codificación de equipos').click();
  await A.p.getByRole('button', { name: /Usar prefijos sugeridos/ }).click();
  await A.p.waitForSelector('text=Siguiente: SPL-0001');
  await A.p.getByRole('button', { name: /^.*Guardar$/ }).click();
  await A.p.waitForSelector('text=no siguen los prefijos actuales');
  await shot(A.p, '20-codificacion.png');
  await A.p.getByRole('button', { name: /Recodificar/ }).click();
  await A.p.locator('#sheet').getByRole('button', { name: 'Recodificar' }).click();
  await A.p.waitForSelector('text=equipos recodificados');
  const codigos = await A.p.evaluate(() => DB.equipos.map((e) => e.codigo).sort());
  assert.deepEqual(codigos, ['BP-01', 'CHL-0001', 'SPL-0001', 'SPL-0002']);
  await A.p.goto(BASE + '#/e/' + eqId); // la etiqueta ya pegada sigue abriendo el mismo equipo
  await A.p.waitForSelector('.hdr h2:has-text("SPL-0001")');
  paso(`codificación por familias: recodifica a ${codigos.join(', ')} sin tocar los códigos propios; el QR pegado sigue funcionando`);

  // ---------- auditoría: un informe rechazado no bloquea la cola ----------
  await T.p.evaluate(() => refresh(true));
  const eqT = await T.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'SPL-0001').id);
  await T.p.evaluate((id) => {
    const base = { empresa_id: S.empresaId, equipo_id: id, tecnico_id: S.uid, tecnico_nombre: S.nombre, fecha: iso(today()), hora: '10:00', tipo: 'Inspección', resultado: 'operativo', items: [], checks: [], mediciones: {}, observaciones: 'ok', firmante: '', fotos: [] };
    DB.outbox.push({ ...base, id: crypto.randomUUID(), firma: 'firma-dañada' }, { ...base, id: crypto.randomUUID(), firma: null });
    return persist();
  }, eqT);
  const nSrv = await T.p.evaluate(() => DB.servicios.length);
  await T.p.evaluate(() => sync());
  await T.p.waitForFunction((n) => DB.servicios.length === n + 1 && DB.outbox.length === 1 && DB.outbox[0]._error, nSrv, { timeout: 20000 });
  await T.p.waitForSelector('.syncpill:has-text("1 con error")');
  await T.p.locator('.syncpill').click();
  await T.p.waitForSelector('#sheet >> text=El servidor rechazó');
  await shot(T.p, '21-informe-rechazado.png');
  await T.p.locator('#sheet').getByRole('button', { name: 'Descartar' }).click();
  await T.p.locator('#sheet').getByRole('button', { name: 'Descartar' }).click();
  await T.p.waitForFunction(() => DB.outbox.length === 0);
  paso('un informe rechazado por el servidor se aparta (se puede reintentar o descartar) y no bloquea el envío de los demás');

  // ---------- dar de baja conserva el historial ----------
  await A.p.goto(BASE + '#/e/' + eqId);
  await A.p.waitForSelector('.hdr h2:has-text("SPL-0001")');
  await A.p.getByRole('button', { name: 'Editar' }).click();
  await A.p.getByRole('button', { name: /Dar de baja/ }).click();
  await A.p.locator('#sheet').getByRole('button', { name: 'Dar de baja' }).click();
  await A.p.waitForSelector('text=Equipo dado de baja');
  await A.p.evaluate(() => refresh(true));
  assert.equal(await A.p.evaluate(() => indicadores()[0].sub), '3 de 3 operativos');
  assert.ok(await A.p.evaluate(() => srvOf(DB.equipos.find((e) => e.codigo === 'SPL-0001').id).length) >= 1, 'conserva sus informes');
  await A.p.getByRole('button', { name: /Reactivar/ }).click();
  await A.p.waitForSelector('text=Registrar servicio');
  assert.equal(await A.p.evaluate(() => DB.equipos.find((e) => e.codigo === 'SPL-0001').activo), true);
  paso('dar de baja un equipo conserva sus informes, lo saca de los indicadores y se puede reactivar');

  // ---------- supervisor y restablecer contraseña ----------
  await A.p.evaluate(() => { S.stack = [{ n: 'mas' }, { n: 'usuarios' }]; render('push'); });
  await A.p.getByRole('button', { name: /Nuevo usuario/ }).first().click();
  const accSup = await crearUsuarioUI(A.p, 'Sara Supervisora', 'supervisor');
  await A.p.locator('#sheet').getByRole('button', { name: 'Listo' }).click();
  const Sp = await telefono('supervisor');
  await entrarUI(Sp.p, SLUG, accSup.usuario, accSup.clave, 'clave-de-sara-1');
  await Sp.p.waitForSelector('.hdr h2:has-text("Panel")');
  await Sp.p.evaluate(() => tab('mas'));
  await Sp.p.waitForSelector('text=Importar equipos desde Excel');
  assert.equal(await Sp.p.getByText('Datos de la empresa').count(), 0, 'el supervisor no configura la empresa');
  await Sp.p.getByText('Usuarios', { exact: true }).click();
  assert.equal(await Sp.p.getByRole('button', { name: /Nuevo usuario/ }).count(), 0, 'el supervisor no crea usuarios');
  await shot(Sp.p, '22-supervisor-usuarios.png');
  paso('el supervisor entra al panel; ve el equipo pero no crea usuarios ni configura la empresa');

  await A.p.getByText('Luis Técnico').first().click();
  await A.p.locator('#sheet').getByText('Restablecer contraseña').click();
  await A.p.locator('#sheet').getByRole('button', { name: 'Restablecer' }).click();
  await A.p.waitForSelector('#sheet >> text=Contraseña restablecida', { timeout: 20000 });
  const nuevaTemp = (await A.p.locator('#sheet dd').nth(2).textContent()).trim();
  const T2 = await telefono('tecnico-2');
  await entrarUI(T2.p, SLUG, accTec.usuario, nuevaTemp, 'otra-clave-luis-2');
  await T2.p.waitForSelector('text=Mi agenda');
  paso('el administrador restablece la contraseña del técnico, que entra y crea otra nueva');

  // demo sigue funcionando
  const D = await browser.newPage();
  await D.goto(BASE);
  await D.locator('.rolecard').first().click(); // sin servidor configurado: solo demostración
  await D.waitForSelector('text=Mi agenda');
  await D.evaluate(() => { S.stack = [{ n: 'equipos' }]; startSrv('d5'); });
  await D.getByRole('button', { name: 'Siguiente' }).click();
  const dm = D.locator('.par input[inputmode=decimal]');
  for (const [i, v] of ['45', '160', '180', '380', '12', '6.5'].entries()) await dm.nth(i).fill(v);
  await D.locator('#par_alarmas').getByRole('button', { name: 'Sí' }).click();
  await D.waitForSelector('#ps_alarmas >> text=Falla');
  await D.getByRole('button', { name: 'Siguiente' }).click();
  await D.getByRole('button', { name: 'Siguiente' }).click();
  await D.waitForSelector('text=Fuera de lo aceptable');
  assert.ok(await D.getByRole('button', { name: 'Operativo' }).isDisabled(), 'no se puede dejar operativo');
  await shot(D, '23-falla-por-criterio.png');
  paso('el modo demostración sigue disponible; un parámetro de falla fuera de lo aceptable obliga a dejar el equipo «con falla»');

  assert.deepEqual(errores, [], 'sin errores de JavaScript');
  console.log('\nTodas las pruebas de la app pasaron. Capturas en tests/capturas/');
} catch (e) {
  console.error('✗ FALLÓ:', e.message);
  console.error('Errores JS:', errores);
  process.exitCode = 1;
} finally {
  await browser.close(); srv.kill();
}
