"use strict";
/* =====================================================================
   MantenQR · app para pilotos
   Modo demo (datos de ejemplo en el navegador) y modo con cuenta
   (Supabase: cuentas, datos por empresa, fotos y sincronización).
   ===================================================================== */

/* ================= utilidades ================= */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const DAY = 864e5;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const addDays = (d, n) => new Date(+d + n * DAY);
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const iso = (d) => { const x = new Date(d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const parseISO = (s) => new Date(s + "T00:00");
const fdate = (d, o) => (typeof d === "string" ? parseISO(d) : new Date(d)).toLocaleDateString("es-PE", o || { day: "2-digit", month: "short", year: "numeric" });
const fshort = (d) => fdate(d, { day: "numeric", month: "short" });
const pad = (n, l = 4) => String(n).padStart(l, "0");
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
const APP_URL = location.origin + location.pathname;
const iniciales = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
const infNum = (s) => (s.numero ? "INF-" + pad(s.numero) : "Por sincronizar");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

const I = {
  back: '<path d="M15 18l-6-6 6-6"/>', chev: '<path d="M9 18l6-6-6-6"/>',
  scan: '<path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2"/><path d="M7 12h10"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  box: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 21h10M8 9h8M8 13h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  doc: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  snow: '<path d="M12 2v20M4.9 6l14.2 12M4.9 18L19.1 6"/><path d="M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7 2 0 3 2 2 4l-4 3M14 12c4 0 7 1 7 4 0 2-2 3-4 2l-3-4M12 14c0 4-1 7-4 7-2 0-3-2-2-4l4-3M10 12c-4 0-7-1-7-4 0-2 2-3 4-2l3 4"/>',
  drop: '<path d="M12 3s7 7.5 7 12a7 7 0 01-14 0c0-4.5 7-12 7-12z"/>',
  wind: '<path d="M3 8h11a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h7"/>',
  cube: '<path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/>',
  check: '<path d="M5 12l5 5L20 7"/>', cam: '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 011 1v11a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1z"/><circle cx="12" cy="13" r="4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', share: '<path d="M4 12v8h16v-8M12 3v13M7 8l5-5 5 5"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', wifi: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0"/><circle cx="12" cy="19.5" r="1"/>',
  off: '<path d="M2 2l20 20M8.5 16a5 5 0 017 0M5 12.5a10 10 0 015-2.8M14.5 9.8A10 10 0 0119 12.5M2 9a15 15 0 014.5-2.9M10.5 5.1A15 15 0 0122 9"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.5 0 4 1.5 4.5 4"/>',
  bldg: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', refresh: '<path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7"/>',
  bell: '<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 004 0"/>', gauge: '<path d="M12 14l4-4"/><path d="M3.5 18a10 10 0 1117 0"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>', print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3"/>',
  logout: '<path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l-5-5 5-5M5 12h12"/>', sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
};
const ic = (n, s = 20, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[n] || ""}</svg>`;

/* ================= plantillas de mantenimiento ================= */
// Etiquetas de las mediciones de informes anteriores a las plantillas configurables
const MED = {
  psi_succion: { l: "Presión succión", u: "psi" }, psi_descarga: { l: "Presión descarga", u: "psi" },
  amperaje: { l: "Corriente", u: "A" }, voltaje: { l: "Voltaje", u: "V" },
  t_retorno: { l: "Temp. retorno aire", u: "°C" }, t_suministro: { l: "Temp. suministro", u: "°C" },
  t_agua_in: { l: "Agua helada entrada", u: "°C" }, t_agua_out: { l: "Agua helada salida", u: "°C" },
  rpm: { l: "Velocidad", u: "RPM" },
};
const ICONOS = ["snow", "cube", "drop", "fan", "wind", "box", "gauge"];
const TIPO_DATO = { num: "Número", opc: "Lista de opciones", sino: "Sí / No", txt: "Texto", dif: "Diferencia de dos números (calculado)" };
// En estos servicios los parámetros obligatorios no se pueden omitir (igual que tg_servicio_parametros)
const EXIGE_TODO = ["Preventivo", "Inspección"];
const NUM_RE = /^-?\d+(\.\d+)?$/;
const EST = { ok: ["✓ Cumple", "okc", "ok"], obs: ["⚠ Observación", "warnc", "warn"], falla: ["✗ Falla", "badc", "bad"] };
// Tipos de equipo de la empresa (plantillas); sin datos aún, las plantillas iniciales
let TIPOS = {};
function syncTipos() {
  const src = DB.plantillas && DB.plantillas.length ? DB.plantillas : PLANTILLAS_BASE;
  TIPOS = {};
  src.forEach((p) => { TIPOS[p.tipo] = { id: p.id || null, n: p.nombre, icon: p.icono, items: p.tareas, params: p.parametros, version: p.version || 1, activo: p.activo !== false }; });
}
const tipoOf = (e) => TIPOS[e && e.tipo] || TIPOS.split || { n: "Equipo", icon: "box", items: [], params: [], version: 0, activo: false };
const clon = (x) => JSON.parse(JSON.stringify(x));
// Valor de un parámetro (la diferencia se calcula; el servidor la vuelve a calcular)
function valorPar(p, med) {
  if (p.t === "dif") { const a = String(med[p.a] ?? ""), b = String(med[p.b] ?? ""); return NUM_RE.test(a) && NUM_RE.test(b) ? String(Math.round((a - b) * 10) / 10) : ""; }
  return String(med[p.k] ?? "").trim();
}
// ok | obs | falla | na (sin criterio) | null (vacío): igual que evaluar_parametro() en el servidor
function evalPar(p, v) {
  if (v == null || String(v).trim() === "") return null;
  if (p.t === "num" || p.t === "dif") {
    const mn = typeof p.min === "number", mx = typeof p.max === "number";
    if (!mn && !mx) return "na";
    return (mn && +v < p.min) || (mx && +v > p.max) ? p.sev || "obs" : "ok";
  }
  if ((p.t === "opc" || p.t === "sino") && p.ok && p.ok.length) return p.ok.includes(v) ? "ok" : p.sev || "obs";
  return "na";
}
function evalMeds(params, med) { const ev = {}; params.forEach((p) => { const st = evalPar(p, valorPar(p, med)); if (st) ev[p.k] = st; }); return ev; }
function rangoTxt(p) {
  const u = p.u ? " " + p.u : "", mn = typeof p.min === "number", mx = typeof p.max === "number";
  if (p.t === "num" || p.t === "dif") return mn && mx ? `${p.min} – ${p.max}${u}` : mn ? `≥ ${p.min}${u}` : mx ? `≤ ${p.max}${u}` : "Sin criterio";
  if ((p.t === "opc" || p.t === "sino") && p.ok && p.ok.length) return p.ok.join(" / ");
  return "Sin criterio";
}
const valTxt = (p, v) => (p && p.u ? `${v} ${p.u}` : String(v));
// Plantilla con la que se hizo un informe (la versión exacta de ese día)
function plOf(s) {
  if (s.plantilla_id) { const v = (DB.plVers || []).find((x) => x.plantilla_id === s.plantilla_id && x.version === s.plantilla_version); if (v) return v.contenido; }
  return s._params ? { nombre: "", parametros: s._params } : null;
}
const TIPOS_SERVICIO = ["Preventivo", "Correctivo", "Instalación", "Inspección"];
// Solo estos tipos reinician el plazo del preventivo (igual que en el servidor: tg_servicio_despues)
const REINICIA_PREVENTIVO = ["Preventivo", "Instalación"];
const ROL = { admin: "Administrador", supervisor: "Supervisor", tecnico: "Técnico", cliente: "Cliente" };
const ROL_DESC = { admin: "Todo, incluidos usuarios y datos de la empresa", supervisor: "Agenda, clientes, equipos, reparaciones e indicadores", tecnico: "Su agenda, escanear y registrar servicios" };
// Cuentas sin correo: usuario@<empresa>.mantenqr.invalid (dominio reservado, nunca recibe correos)
const DOMINIO_USUARIOS = "mantenqr.invalid";
const USUARIO_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/; // igual que la función «usuarios»
const SLUG_RE = /^[a-z0-9][a-z0-9-]{2,29}$/;     // igual que empresas_slug_formato
const emailDeUsuario = (usuario, empresa) => `${usuario}@${empresa}.${DOMINIO_USUARIOS}`;
const esCuentaUsuario = (email) => String(email || "").endsWith("." + DOMINIO_USUARIOS);
const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const TITULOS = ["ing", "sr", "sra", "srta", "dr", "dra", "lic", "arq", "tec", "don", "dona"];
const sugerirUsuario = (nombre) => { const p = sinTildes(nombre).replace(/[^a-z0-9 ]/g, "").split(/\s+/).filter((x) => x && !TITULOS.includes(x)); return p.length ? (p[0] + (p[1] ? "." + p[1] : "")).slice(0, 30) : ""; };
const sugerirSlug = (nombre) => sinTildes(nombre).replace(/\b(s\.?a\.?c|s\.?a|e\.?i\.?r\.?l|s\.?r\.?l)\b\.?/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
function claveTemporal() { const a = "abcdefghjkmnpqrstuvwxyz23456789", r = crypto.getRandomValues(new Uint8Array(8)); return "Mqr-" + [...r].map((x) => a[x % a.length]).join(""); }

/* ================= configuración del servidor ================= */
const CFG = (() => {
  let c = typeof MANTENQR_CONFIG === "object" ? MANTENQR_CONFIG : {};
  try { const o = JSON.parse(localStorage.getItem("mantenqr.backend") || "null"); if (o && o.url) c = { supabaseUrl: o.url, supabaseAnonKey: o.key }; } catch (e) {}
  return c;
})();
const CLOUD = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
const sb = CLOUD ? supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "mantenqr.auth" } }) : null;
const SRV_COLS = "id,numero,empresa_id,equipo_id,tecnico_id,tecnico_nombre,fecha,hora,tipo,resultado,items,checks,mediciones,observaciones,firmante,fotos,creado,plantilla_id,plantilla_version,evaluacion";

/* ================= almacenamiento local (IndexedDB) ================= */
const idb = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open("mantenqr", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (m, f) => open().then((db) => new Promise((res, rej) => { const t = db.transaction("kv", m); const q = f(t.objectStore("kv")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return { get: (k) => tx("readonly", (s) => s.get(k)), set: (k, v) => tx("readwrite", (s) => s.put(v, k)), del: (k) => tx("readwrite", (s) => s.delete(k)) };
})();

/* ================= estado ================= */
const S = { mode: null, role: null, uid: null, email: "", nombre: "", empresaId: null, clienteId: null, stack: [], draft: null, filter: "", cli: "all", syncing: false, syncErr: "", loading: false, authTab: "login", pending: null, lastLoad: 0, srvFilter: "" };
const emptyDB = () => ({ empresa: null, miembros: [], cliUsers: [], plantillas: [], plVers: [], clientes: [], equipos: [], visitas: [], servicios: [], reparaciones: [], outbox: [] });
let DB = emptyDB();

const eqById = (id) => DB.equipos.find((e) => e.id === id);
const cliById = (id) => DB.clientes.find((c) => c.id === id) || { nombre: "—" };
const miembro = (id) => DB.miembros.find((m) => m.user_id === id);
const allSrv = () => DB.outbox.map((s) => ({ ...s, _pending: true })).concat(DB.servicios);
const srvById = (id) => allSrv().find((s) => s.id === id);
const sortSrv = (a, b) => b.fecha.localeCompare(a.fecha) || (b.numero || 1e9) - (a.numero || 1e9);
const srvOf = (eqId) => allSrv().filter((s) => s.equipo_id === eqId).sort(sortSrv);
// Gestiona la operación (clientes, equipos, agenda, reparaciones): administrador o supervisor
const isAdmin = () => S.role === "admin" || S.role === "supervisor";
// Configura la empresa (usuarios, datos, codificación): solo el administrador
const esAdmin = () => S.role === "admin";
const myEquipos = () => (S.role === "cliente" ? DB.equipos.filter((e) => S.mode === "cloud" || e.cliente_id === S.clienteId) : DB.equipos.filter((e) => e.activo !== false));

function estado(e) {
  if (!e.ultimo_servicio) return { k: "info", t: "Sin historial", prox: today(), d: 0 };
  const prox = addMonths(parseISO(e.ultimo_servicio), e.frecuencia_meses || 3);
  const d = Math.round((prox - today()) / DAY);
  if (d < 0) return { k: "bad", t: `Vencido hace ${-d} d`, prox, d };
  if (d <= 14) return { k: "warn", t: d === 0 ? "Toca hoy" : `En ${d} días`, prox, d };
  return { k: "ok", t: "Al día", prox, d };
}
const COND = { operativo: { k: "ok", t: "Operativo" }, falla: { k: "bad", t: "Con falla" }, reparacion: { k: "warn", t: "En taller externo" } };
const cond = (e) => COND[(e && e.condicion) || "operativo"] || COND.operativo;
const repAbierta = (eqId) => (DB.reparaciones || []).find((r) => r.equipo_id === eqId && !r.retornado);
const repOf = (eqId) => (DB.reparaciones || []).filter((r) => r.equipo_id === eqId).sort((a, b) => b.enviado.localeCompare(a.enviado));
function repEstado(r) {
  if (r.retornado && r.apto === false) return { k: "bad", t: "No apto" };
  if (r.retornado) return { k: "ok", t: `Devuelto ${fshort(r.retornado)}` };
  const d = Math.round((parseISO(r.retorno_estimado) - today()) / DAY);
  if (d < 0) return { k: "bad", t: `Retraso de ${-d} d`, d };
  return { k: "warn", t: d === 0 ? "Vuelve hoy" : `Vuelve en ${d} d`, d };
}
function recalcCond(eqId) {
  const e = eqById(eqId); if (!e) return;
  if (repAbierta(eqId)) e.condicion = "reparacion";
  else if (e.condicion === "reparacion") { const u = repOf(eqId).filter((r) => r.retornado).sort((a, b) => b.retornado.localeCompare(a.retornado))[0]; e.condicion = u && u.apto === false ? "falla" : "operativo"; }
}
/* Codificación por familias: prefijo por tipo de equipo (sin prefijo = EQ) */
const PREF_SUG = { split: "SPL", vrf: "VRF", cassette: "CAS", chiller: "CHL", fancoil: "FCU", extractor: "EXT" };
const AUTO_RE = /^[A-Z][A-Z0-9]*(-[A-Z0-9]+)?-\d{4,}$/;
const PREF_RE = /^[A-Z][A-Z0-9]{0,7}(-[A-Z0-9]{1,8})?$/; // igual que guardar_prefijos()
const FIRMA_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/; // igual que servicios_firma_valida
const prefijo = (tipo) => (((DB.empresa || {}).prefijos || {})[tipo] || "EQ").toUpperCase();
function nextCodigo(tipo, usados, pref) {
  const p = pref || prefijo(tipo), re = new RegExp("^" + p.replace(/-/g, "\\-") + "-(\\d{4,})$");
  const codes = usados || DB.equipos.map((e) => String(e.codigo));
  return p + "-" + pad(Math.max(0, ...codes.map((c) => +((c.match(re) || [])[1] || 0))) + 1);
}
const color = { ok: "var(--ok)", warn: "var(--warn)", bad: "var(--bad)", info: "var(--navy2)" };
const bgcolor = { ok: "var(--okbg)", warn: "var(--warnbg)", bad: "var(--badbg)", info: "#E6EEF6" };

function errMsg(e) {
  const m = (e && (e.message || e.error_description || e.msg)) || String(e);
  if (e && e.code === "23505") return "Ya existe un registro con ese código";
  if (e && e.code === "23514") {
    const k = (m.match(/constraint "([^"]+)"/) || [])[1] || "";
    return { servicios_firma_valida: "La firma está dañada: vuelve a registrar el servicio", servicios_tipo_valido: "Tipo de servicio no válido", reparaciones_check: "Las fechas no son coherentes" }[k] || "Algún dato no es válido";
  }
  if (e && e.code === "23503") return "No se puede eliminar: tiene datos relacionados (p. ej. equipos de este cliente)";
  if (/failed to fetch|network|load failed/i.test(m)) return "Sin conexión con el servidor";
  if (/invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos";
  if (/already registered|already been registered/i.test(m)) return "Ese correo ya tiene una cuenta: entra con tu contraseña";
  if (/password should be at least/i.test(m)) return "La contraseña debe tener al menos 6 caracteres";
  if (/email not confirmed/i.test(m)) return "Confirma tu correo primero (revisa tu bandeja de entrada)";
  if (/row-level security|permission denied/i.test(m)) return "No tienes permiso para esta acción";
  return m;
}

/* ================= datos de demostración ================= */
const DEMO_KEY = "mantenqr-demo-v5";
function seedDemo() {
  const T = today();
  const empresa = { id: "demo", nombre: "ClimaServ Demo S.A.C.", ruc: "20000000000", telefono: "999 000 000", email: "contacto@climaserv-demo.pe", slug: "climaserv", max_usuarios: null };
  const miembros = [
    { user_id: "A1", nombre: "Carmen Salas", rol: "admin", activo: true, usuario: null },
    { user_id: "T1", nombre: "Luis Ramírez", rol: "tecnico", activo: true, usuario: "luis.ramirez" },
    { user_id: "T2", nombre: "Miguel Torres", rol: "tecnico", activo: true, usuario: "miguel.torres" },
    { user_id: "T3", nombre: "Ana Huamán", rol: "tecnico", activo: true, usuario: "ana.huaman" },
    { user_id: "S1", nombre: "Jorge Díaz", rol: "supervisor", activo: true, usuario: "jorge.diaz" },
  ];
  const cliUsers = [{ cliente_id: "c1", user_id: "CU1", nombre: "Ing. Rosa Quispe", usuario: "rosa.quispe" }];
  const clientes = [
    { id: "c1", empresa_id: "demo", nombre: "Clínica Demo Miraflores", direccion: "Av. Ejemplo 123, Miraflores", contacto: "Ing. Rosa Quispe", telefono: "", email: "", ruc: "" },
    { id: "c2", empresa_id: "demo", nombre: "Banco Demo – Agencia San Isidro", direccion: "Calle Muestra 456, San Isidro", contacto: "Sr. Jorge Paredes", telefono: "", email: "", ruc: "" },
    { id: "c3", empresa_id: "demo", nombre: "Centro Comercial Demo Surco", direccion: "Av. Prueba 789, Santiago de Surco", contacto: "Ing. Carla Medina", telefono: "", email: "", ruc: "" },
  ];
  const E = (n, tipo, marca, modelo, cap, ref, cli, ubi, freq, hace) => ({ id: "d" + n, empresa_id: "demo", codigo: "EQ-" + pad(n), tipo, marca, modelo, capacidad: cap, refrigerante: ref, cliente_id: cli, ubicacion: ubi, frecuencia_meses: freq, ultimo_servicio: iso(addDays(T, -hace)), activo: true, condicion: "operativo" });
  const equipos = [
    E(1, "split", "Midea", "MSAFB-24", "24 000 BTU", "R-410A", "c1", "Piso 2 · Consultorio 204", 3, 80),
    E(2, "split", "LG", "S4-W18KL", "18 000 BTU", "R-32", "c1", "Piso 1 · Recepción", 3, 98),
    E(3, "vrf", "Daikin", "RXYQ20", "20 HP", "R-410A", "c1", "Azotea · Condensadora 1", 3, 45),
    E(4, "fancoil", "Carrier", "42CE-036", "3 TR", "Agua helada", "c3", "Tienda ancla 2", 3, 118),
    E(5, "chiller", "Carrier", "30XA-120", "120 TR", "R-134a", "c3", "Sótano 2 · Cuarto de máquinas", 1, 26),
    E(6, "extractor", "Soler & Palau", "CMP-1840", "3 HP", "—", "c3", "Patio de comidas", 6, 176),
    E(7, "split", "York", "YHFE36", "36 000 BTU", "R-410A", "c2", "Hall de atención", 3, 84),
    E(8, "split", "Midea", "MSAFA-12", "12 000 BTU", "R-410A", "c2", "Gerencia", 3, 12),
    E(9, "fancoil", "Trane", "FCD-24", "2 TR", "Agua helada", "c3", "Pasillo central · Nivel 1", 3, 104),
    E(10, "cassette", "Daikin", "FXFQ63", "24 000 BTU", "R-410A", "c1", "Sala de espera", 3, 88),
  ];
  const plantillas = PLANTILLAS_BASE.map((p) => ({ ...clon(p), id: "pl_" + p.tipo, empresa_id: "demo", activo: true, version: 1 }));
  const plVers = plantillas.map((p) => ({ plantilla_id: p.id, version: 1, contenido: { tipo: p.tipo, nombre: p.nombre, icono: p.icono, tareas: p.tareas, parametros: p.parametros } }));
  const plDe = (e) => plantillas.find((p) => p.tipo === e.tipo);
  const vals = { psi_succion: [118, 132], psi_descarga: [350, 410], amperaje: [6, 14], voltaje: [218, 229], t_retorno: [23, 26], t_suministro: [11, 14], t_agua_in: [11, 13], t_agua_out: [6, 7.5], rpm: [880, 960] };
  const r = (a, b) => Math.round((a + Math.random() * (b - a)) * 10) / 10;
  const servicios = []; let n = 1;
  for (let k = 2; k >= 0; k--) equipos.forEach((e) => {
    const pl = plDe(e), tec = miembros[1 + (k % 3)], med = {};
    pl.parametros.forEach((p) => { if (p.t === "num") med[p.k] = String(r(...(vals[p.k] || [p.min ?? 1, p.max ?? 9]))); else if (p.t === "opc" || p.t === "sino") med[p.k] = (p.ok && p.ok[0]) || (p.op || ["Sí"])[0]; });
    if (k === 0 && e.id === "d3") med.psi_descarga = "468";
    pl.parametros.filter((p) => p.t === "dif").forEach((p) => { const v = valorPar(p, med); if (v) med[p.k] = v; });
    servicios.push({ id: "s" + n, numero: n++, empresa_id: "demo", equipo_id: e.id, tecnico_id: tec.user_id, tecnico_nombre: tec.nombre, fecha: iso(addMonths(parseISO(e.ultimo_servicio), -e.frecuencia_meses * k)), hora: "10:" + pad(10 + k * 7, 2), tipo: "Preventivo", items: pl.tareas, checks: pl.tareas.map(() => true), mediciones: med, plantilla_id: pl.id, plantilla_version: 1, evaluacion: evalMeds(pl.parametros, med), observaciones: k === 0 && e.id === "d7" ? "Se recomienda cambiar capacitor del ventilador en la próxima visita." : k === 0 && e.id === "d3" ? "Presión de descarga alta: se recomienda limpieza química del condensador." : "Equipo operando con normalidad.", firmante: clientes.find((c) => c.id === e.cliente_id).contacto, firma: null, fotos: [] });
  });
  const corr = (eq, hace, obs, tec) => { const e = equipos.find((x) => x.id === eq); servicios.push({ id: "s" + n, numero: n++, empresa_id: "demo", equipo_id: eq, tecnico_id: tec.user_id, tecnico_nombre: tec.nombre, fecha: iso(addDays(T, -hace)), hora: "16:20", tipo: "Correctivo", resultado: "falla", items: ["Diagnóstico de la falla"], checks: [true], mediciones: {}, plantilla_id: plDe(e).id, plantilla_version: 1, evaluacion: {}, observaciones: obs, firmante: clientes.find((c) => c.id === e.cliente_id).contacto, firma: null, fotos: [] }); e.condicion = "falla"; };
  servicios.forEach((x) => (x.resultado = "operativo"));
  corr("d4", 5, "El motor del ventilador no arranca: bobinado quemado. Se envía a rebobinar en taller.", miembros[2]);
  corr("d9", 2, "Fuga en la válvula de dos vías del agua helada. Queda fuera de servicio hasta cambiar la válvula.", miembros[3]);
  const reparaciones = [
    { id: "r1", empresa_id: "demo", equipo_id: "d4", proveedor: "Rebobinados Demo E.I.R.L.", motivo: "Rebobinado del motor del ventilador", enviado: iso(addDays(T, -4)), retorno_estimado: iso(addDays(T, -1)), retornado: null, costo: null, notas: "" },
    { id: "r2", empresa_id: "demo", equipo_id: "d6", proveedor: "Taller Electromecánico Demo", motivo: "Cambio de rodamientos del motor", enviado: iso(addDays(T, -40)), retorno_estimado: iso(addDays(T, -33)), retornado: iso(addDays(T, -30)), costo: 380, notas: "Garantía de 3 meses" },
  ];
  equipos.find((e) => e.id === "d4").condicion = "reparacion";
  const visitas = [["d2", "08:30"], ["d10", "10:00"], ["d1", "11:30"], ["d7", "15:00"]].map(([eq, h], i) => ({ id: "v" + i, empresa_id: "demo", equipo_id: eq, tecnico_id: "T1", fecha: iso(T), hora: h, estado: "pendiente" }));
  return { empresa, miembros, cliUsers, plantillas, plVers, clientes, equipos, visitas, servicios, reparaciones, outbox: [], fecha: iso(T) };
}
function loadDemo() {
  try { const d = JSON.parse(localStorage.getItem(DEMO_KEY)); if (d && d.fecha === iso(today())) return d; } catch (e) {}
  return seedDemo();
}
function saveDemo() { try { localStorage.setItem(DEMO_KEY, JSON.stringify({ ...DB, fecha: iso(today()) })); } catch (e) { toast("Memoria del navegador llena: las fotos de la demo no se guardarán"); } }

/* ================= persistencia y escritura ================= */
async function persist() {
  if (S.mode === "demo") return saveDemo();
  if (S.mode !== "cloud" || !S.uid) return;
  const { outbox, ...rest } = DB;
  try {
    await idb.set("cache:" + S.uid, { DB: rest, role: S.role, empresaId: S.empresaId, clienteId: S.clienteId, nombre: S.nombre });
    await idb.set("outbox:" + S.uid, outbox);
  } catch (e) { console.warn("No se pudo guardar en el dispositivo", e); }
}
function needOnline() { if (S.mode === "cloud" && !navigator.onLine) throw new Error("Sin conexión: esta acción necesita internet"); }

async function save(table, row) {
  const exists = row.id && DB[table].some((x) => x.id === row.id);
  let saved;
  if (S.mode === "demo") {
    saved = { ...(exists ? DB[table].find((x) => x.id === row.id) : {}), ...row, id: row.id || "d" + uuid().slice(0, 8), empresa_id: "demo" };
    if (table === "equipos" && !saved.codigo) saved.codigo = nextCodigo(saved.tipo);
  } else {
    needOnline();
    const r = { ...row };
    if (!exists) { delete r.id; r.empresa_id = S.empresaId; }
    const q = exists ? sb.from(table).update(r).eq("id", row.id).select().single() : sb.from(table).insert(r).select().single();
    const { data, error } = await q;
    if (error) throw error;
    saved = data;
  }
  const i = DB[table].findIndex((x) => x.id === saved.id);
  if (i >= 0) DB[table][i] = saved; else DB[table].push(saved);
  await persist();
  return saved;
}
async function removeRow(table, id) {
  if (S.mode === "cloud") { needOnline(); const { error } = await sb.from(table).delete().eq("id", id); if (error) throw error; }
  DB[table] = DB[table].filter((x) => x.id !== id);
  await persist();
}
function afterServicioLocal(s) {
  const e = eqById(s.equipo_id);
  if (e && REINICIA_PREVENTIVO.includes(s.tipo) && (!e.ultimo_servicio || e.ultimo_servicio < s.fecha)) e.ultimo_servicio = s.fecha;
  if (e && e.condicion !== "reparacion") e.condicion = s.resultado || "operativo";
  DB.visitas.forEach((v) => { if (v.equipo_id === s.equipo_id && v.estado === "pendiente" && v.fecha <= s.fecha) v.estado = "hecho"; });
}
async function saveServicio(s) {
  if (S.mode === "demo") {
    s.numero = Math.max(0, ...DB.servicios.map((x) => x.numero || 0)) + 1;
    DB.servicios.push(s); afterServicioLocal(s); saveDemo(); return;
  }
  DB.outbox.push(s); afterServicioLocal(s);
  await persist();
  sync();
}

/* ================= sincronización ================= */
function dataURLtoBlob(u) {
  const [h, b] = u.split(","); const bin = atob(b); const a = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
  return new Blob([a], { type: (h.match(/:(.*?);/) || [])[1] || "image/jpeg" });
}
async function sync(manual) {
  if (S.mode !== "cloud" || S.syncing || !S.role) return;
  if (!navigator.onLine) { if (manual) toast("Sin conexión: se enviará al recuperar señal"); return; }
  S.syncing = true; S.syncErr = ""; refreshSyncUI();
  let sent = 0;
  try {
    for (const item of [...DB.outbox]) {
      if (item._error && !manual) continue; // los rechazados se reintentan solo a mano
      try {
      const fotos = [];
      for (let i = 0; i < item.fotos.length; i++) {
        const f = item.fotos[i];
        const extra = f.param ? { param: f.param } : {};
        if (f.path) { fotos.push({ path: f.path, lbl: f.lbl, ...extra }); continue; }
        const path = `${item.empresa_id}/${item.id}/${i + 1}.jpg`;
        const { error } = await sb.storage.from("evidencias").upload(path, dataURLtoBlob(f.src), { contentType: "image/jpeg", upsert: false });
        if (error && !/exists|duplicate/i.test(error.message)) throw error;
        fotos.push({ path, lbl: f.lbl, ...extra });
      }
      const row = Object.fromEntries(Object.entries(item).filter(([k]) => !k.startsWith("_"))); // _error, _params… solo viven en el teléfono
      const { error } = await sb.from("servicios").insert({ ...row, fotos });
      if (error && error.code !== "23505") throw error;
      DB.outbox = DB.outbox.filter((x) => x.id !== item.id);
      await persist(); sent++;
      } catch (e) {
        if (!esRechazo(e)) throw e; // sin señal o servidor caído: se corta y se reintenta luego
        item._error = errMsg(e); await persist(); // rechazo definitivo: se aparta para no bloquear a los demás
      }
    }
    if (sent) { await loadCloud(); toast(sent === 1 ? "Informe sincronizado y disponible para el cliente" : `${sent} informes sincronizados`); }
  } catch (e) { S.syncErr = errMsg(e); if (manual) toast("No se pudo sincronizar: " + S.syncErr); }
  finally { S.syncing = false; refreshSyncUI(sent > 0); }
}
// Error que no se arregla reintentando (permiso, dato inválido, equipo eliminado…), a diferencia de un corte de red
function esRechazo(e) {
  const st = +(e && (e.statusCode || e.status)) || 0;
  return !!(e && ((typeof e.code === "string" && /^[0-9A-Z]{5}$/.test(e.code)) || (st >= 400 && st < 500 && st !== 401 && st !== 408 && st !== 429)));
}
function outboxSheet() {
  const mal = DB.outbox.filter((x) => x._error);
  openSheet(`<h3 style="margin:0 0 4px">Informes sin enviar</h3><div class="t2" style="margin-bottom:12px;white-space:normal">El servidor rechazó ${mal.length === 1 ? "este informe" : "estos informes"}. Los demás se siguen enviando con normalidad.</div>
   <div class="card list">${mal.map((x) => { const e = eqById(x.equipo_id); return `<div class="item"><div class="grow"><div class="t1">${esc(e ? e.codigo : "Equipo eliminado")} · ${fshort(x.fecha)} ${esc(x.hora || "")}</div><div class="t2" style="white-space:normal;color:var(--bad)">${esc(x._error)}</div></div>
     <button class="iconbtn" aria-label="Descartar" onclick="busy(this,()=>descartarOutbox('${x.id}'))">${ic("trash", 18)}</button></div>`; }).join("")}</div>
   <button class="btn pri mt" onclick="closeSheet();sync(true)">${ic("refresh")} Reintentar</button>`);
}
async function descartarOutbox(id) {
  if (!(await confirmar("¿Descartar este informe? Se borrará del teléfono y no se podrá recuperar.", "Descartar", true))) return outboxSheet();
  DB.outbox = DB.outbox.filter((x) => x.id !== id); await persist(); refreshSyncUI(true);
  if (DB.outbox.some((x) => x._error)) outboxSheet(); else closeSheet();
}
function refreshSyncUI(full) {
  if (full) return rerender();
  const el = $("#syncslot"); if (el) el.innerHTML = syncBadge();
}
function syncBadge() {
  if (S.mode !== "cloud") return "";
  if (!navigator.onLine) return `<span class="syncpill off">${ic("off", 14)} Sin conexión${DB.outbox.length ? " · " + DB.outbox.length : ""}</span>`;
  if (S.syncing) return `<span class="syncpill"><span class="spin" style="width:12px;height:12px;border-width:2px"></span> Enviando</span>`;
  const mal = DB.outbox.filter((x) => x._error).length;
  if (mal) return `<button class="syncpill off" onclick="outboxSheet()">${ic("x", 14)} ${mal} con error</button>`;
  if (DB.outbox.length) return `<button class="syncpill" onclick="sync(true)">${ic("refresh", 14)} ${DB.outbox.length} por enviar</button>`;
  return "";
}
async function refresh(quiet) {
  if (S.mode !== "cloud" || !navigator.onLine || !S.role) return;
  try { await loadCloud(); if (!S.draft) rerender(); if (!quiet) toast("Datos actualizados"); }
  catch (e) { if (!quiet) toast(errMsg(e)); }
}
window.addEventListener("online", () => { refreshSyncUI(); sync(); });
window.addEventListener("offline", () => refreshSyncUI());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.mode === "cloud" && Date.now() - S.lastLoad > 60000) { sync(); refresh(true); } });
setInterval(() => { if (DB.outbox.some((x) => !x._error)) sync(); }, 30000);

/* ================= servidor: carga y sesión ================= */
async function loadCloud() {
  const uid = S.uid;
  const [mi, cu] = await Promise.all([
    sb.from("miembros").select("empresa_id,rol,nombre,activo").eq("user_id", uid).eq("activo", true),
    sb.from("cliente_usuarios").select("cliente_id,nombre").eq("user_id", uid),
  ]);
  if (mi.error) throw mi.error;
  if (mi.data.length) { const m = mi.data[0]; S.role = m.rol; S.empresaId = m.empresa_id; S.nombre = m.nombre; S.clienteId = null; }
  else if (cu.data && cu.data.length) { S.role = "cliente"; S.clienteId = cu.data[0].cliente_id; S.nombre = cu.data[0].nombre || S.nombre; }
  else { S.role = null; return false; }
  const since = iso(addDays(today(), -90));
  const q = [
    sb.from("empresas").select("id,nombre,ruc,telefono,email,plan,prefijos,slug,max_usuarios"),
    sb.from("clientes").select("*").order("nombre"),
    sb.from("equipos").select("*").order("codigo"),
    sb.from("servicios").select(SRV_COLS).order("fecha", { ascending: false }).order("numero", { ascending: false }).limit(3000),
    S.role === "cliente" ? sb.rpc("reparaciones_portal") : sb.from("reparaciones").select("*").order("enviado", { ascending: false }).limit(2000),
    sb.from("plantillas").select("*").order("nombre"),
    sb.from("plantilla_versiones").select("plantilla_id,version,contenido"),
  ];
  if (S.role !== "cliente") q.push(sb.from("miembros").select("user_id,rol,nombre,activo,usuario").order("nombre"), sb.from("visitas").select("*").gte("fecha", since).order("fecha"));
  if (isAdmin()) q.push(sb.from("cliente_usuarios").select("cliente_id,user_id,nombre,usuario").order("nombre"));
  const r = await Promise.all(q);
  for (const x of r) if (x.error) throw x.error;
  if (S.role === "cliente") S.empresaId = (r[1].data.find((c) => c.id === S.clienteId) || {}).empresa_id;
  DB.empresa = r[0].data.find((e) => e.id === S.empresaId) || r[0].data[0] || null;
  DB.clientes = r[1].data; DB.equipos = r[2].data;
  const firmas = new Map(DB.servicios.filter((s) => s.firma !== undefined).map((s) => [s.id, s.firma]));
  DB.servicios = r[3].data.map((s) => (firmas.has(s.id) ? { ...s, firma: firmas.get(s.id) } : s));
  DB.reparaciones = r[4].data;
  DB.plantillas = r[5].data; DB.plVers = r[6].data;
  DB.miembros = r[7] ? r[7].data : []; DB.visitas = r[8] ? r[8].data : []; DB.cliUsers = r[9] ? r[9].data : [];
  S.lastLoad = Date.now();
  await persist();
  return true;
}
async function enterCloud(user) {
  const meta = user.user_metadata || {};
  S.mode = "cloud"; S.uid = user.id; S.email = user.email; S.nombre = meta.nombre || "";
  S.usuario = meta.usuario || null; S.mustChange = !!meta.debe_cambiar;
  DB = emptyDB();
  const cache = await idb.get("cache:" + user.id).catch(() => null);
  DB.outbox = (await idb.get("outbox:" + user.id).catch(() => null)) || [];
  if (cache && cache.role) {
    Object.assign(DB, cache.DB); S.role = cache.role; S.empresaId = cache.empresaId; S.clienteId = cache.clienteId; S.nombre = cache.nombre || S.nombre;
    startRole();
  } else { S.loading = true; render(); }
  try {
    const ok = await loadCloud();
    S.loading = false;
    if (!ok) { S.stack = []; render(); return; }
    if (!(cache && cache.role)) startRole(); else if (!S.draft) rerender();
    sync();
  } catch (e) {
    S.loading = false;
    if (!(cache && cache.role)) { S.mode = null; render(); toast("No se pudo conectar: " + errMsg(e)); }
  }
}
function startRole() {
  S.stack = [{ n: TABS[S.role][0][0] }];
  render("tab");
  openPending();
}
function openPending() {
  const p = S.pending; if (!p) return;
  S.pending = null;
  if (p.n === "equipo" && eqById(p.a)) go("equipo", p.a);
  else if (p.n === "informe" && srvById(p.a)) go("informe", p.a);
  else if (p.n === "equipo" || p.n === "informe") toast("No tienes acceso a ese " + (p.n === "equipo" ? "equipo" : "informe"));
}
function readHash() {
  const h = location.hash;
  let m = h.match(/^#\/e\/([\w-]+)/); if (m) S.pending = { n: "equipo", a: m[1] };
  m = h.match(/^#\/i\/([\w-]+)/); if (m) S.pending = { n: "informe", a: m[1] };
  if (S.pending) history.replaceState(null, "", APP_URL);
}
window.addEventListener("hashchange", () => { readHash(); if (S.role) openPending(); });

/* ================= cuenta ================= */
async function doLogin() {
  let email, password = $("#l_pass").value;
  if (S.authTab === "dueno") {
    email = $("#l_email").value.trim();
    if (!email || !password) return toast("Escribe tu correo y contraseña");
  } else {
    const emp = $("#l_emp").value.trim().toLowerCase(), usuario = $("#l_user").value.trim().toLowerCase();
    if (!emp || !usuario || !password) return toast("Escribe la empresa, tu usuario y tu contraseña");
    email = emailDeUsuario(usuario, emp);
    try { localStorage.setItem("mantenqr.empresa", emp); } catch (e) {}
  }
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) { if (/invalid login credentials/i.test(error.message) && S.authTab !== "dueno") throw new Error("Empresa, usuario o contraseña incorrectos"); throw error; }
  await enterCloud(data.user);
}
async function doSignup() {
  const nombre = $("#l_nombre").value.trim(), email = $("#l_email").value.trim(), password = $("#l_pass").value;
  if (!nombre || !email || !password) return toast("Completa nombre, correo y contraseña");
  if (password.length < 8) return toast("La contraseña debe tener al menos 8 caracteres");
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { nombre }, emailRedirectTo: APP_URL } });
  if (error) throw error;
  if (!data.session) { openSheet(`<h3 style="margin:0 0 8px">Revisa tu correo</h3><p style="font-size:14px;line-height:1.6;margin:0 0 14px">Te enviamos un enlace a <b>${esc(email)}</b> para confirmar tu cuenta. Ábrelo desde este teléfono y luego entra con tu contraseña.</p><button class="btn pri" onclick="closeSheet()">Entendido</button>`); return; }
  await enterCloud(data.user);
}
async function doForgot() {
  if (S.authTab !== "dueno") return openSheet(`<h3 style="margin:0 0 8px">¿Olvidaste tu contraseña?</h3><p style="font-size:14px;line-height:1.6;margin:0 0 14px">Pídele al administrador de tu empresa que te asigne una contraseña nueva desde <b>Más → Usuarios</b>. Al entrar te pedirá crear la tuya.</p><button class="btn pri" onclick="closeSheet()">Entendido</button>`);
  const email = $("#l_email").value.trim();
  if (!email) return toast("Escribe tu correo arriba y vuelve a tocar «¿Olvidaste tu contraseña?»");
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: APP_URL });
  if (error) throw error;
  toast("Te enviamos un correo para crear una nueva contraseña");
}
function askNewPassword() {
  openSheet(`<h3 style="margin:0 0 12px">Nueva contraseña</h3>
    <div class="field"><input class="input" id="np" type="password" placeholder="Mínimo 8 caracteres" autocomplete="new-password"></div>
    <button class="btn pri" onclick="busy(this,setNewPassword)">Guardar contraseña</button>`);
}
async function setNewPassword() {
  if ($("#np").value.length < 8) return toast("La contraseña debe tener al menos 8 caracteres");
  const { error } = await sb.auth.updateUser({ password: $("#np").value });
  if (error) throw error;
  closeSheet(); toast("Contraseña actualizada");
}
async function logout() {
  if (S.mode === "cloud") {
    if (DB.outbox.length && !(await confirmar(`Tienes ${DB.outbox.length} informe(s) sin enviar. Si cierras sesión se quedarán guardados en este teléfono y se enviarán cuando vuelvas a entrar. ¿Cerrar sesión?`, "Cerrar sesión"))) return;
    await sb.auth.signOut().catch(() => {});
  }
  S.mode = null; S.role = null; S.uid = null; S.stack = []; S.draft = null; DB = emptyDB();
  render();
}
function enterDemo(role) {
  S.mode = "demo"; DB = loadDemo(); S.role = role; S.mustChange = false;
  S.uid = { admin: "A1", supervisor: "S1", tecnico: "T1" }[role] || null;
  S.clienteId = role === "cliente" ? "c1" : null;
  S.empresaId = "demo"; S.nombre = role === "cliente" ? "Ing. Rosa Quispe" : (miembro(S.uid) || {}).nombre;
  S.email = "demo@mantenqr.pe"; S.usuario = (miembro(S.uid) || {}).usuario || (role === "cliente" ? "rosa.quispe" : null); S.filter = ""; S.cli = "all";
  closeSheet();
  startRole();
}
async function crearEmpresa() {
  const n = $("#o_emp").value.trim(), ruc = $("#o_ruc").value.trim(), yo = $("#o_yo").value.trim(), slug = $("#o_slug").value.trim().toLowerCase();
  if (!n || !yo) return toast("Escribe el nombre de la empresa y el tuyo");
  if (!SLUG_RE.test(slug)) return toast("Identificador no válido: de 3 a 30 letras minúsculas, números o guiones");
  const { error } = await sb.rpc("crear_empresa", { p_nombre: n, p_ruc: ruc, p_nombre_admin: yo, p_slug: slug }); if (error) throw error;
  await enterAfterJoin("¡Empresa creada! Empieza agregando tus clientes y equipos.");
}
async function cambiarClaveInicial() {
  const a = $("#cc1").value, b = $("#cc2").value;
  if (a.length < 8) return toast("La contraseña debe tener al menos 8 caracteres");
  if (a !== b) return toast("Las contraseñas no coinciden");
  const { error } = await sb.auth.updateUser({ password: a, data: { debe_cambiar: false } });
  if (error) throw error;
  S.mustChange = false; startRole(); toast("Listo: ya tienes tu propia contraseña");
}
async function enterAfterJoin(msg) {
  const ok = await loadCloud();
  if (ok) { startRole(); toast(msg); } else render();
}

/* ================= navegación ================= */
const TABS_GESTION = [["panel", "Panel", "grid"], ["agenda", "Agenda", "cal"], ["escanear", "Escanear", "scan"], ["equipos", "Equipos", "box"], ["mas", "Más", "more"]];
const TABS = {
  supervisor: TABS_GESTION,
  tecnico: [["hoy", "Hoy", "home"], ["equipos", "Equipos", "box"], ["escanear", "Escanear", "scan"], ["historial", "Informes", "doc"], ["perfil", "Perfil", "user"]],
  admin: TABS_GESTION,
  cliente: [["c_equipos", "Mis equipos", "box"], ["c_informes", "Informes", "doc"], ["perfil", "Perfil", "user"]],
};
function go(n, a) { S.stack.push({ n, a }); render("push"); }
function back() { if (S.stack.length > 1) { S.stack.pop(); render("pop"); } }
function tab(n) { S.stack = [{ n }]; render("tab"); }
function rerender() { render(null); }

let cleanup = null;
function render(anim) {
  closeSheet(); syncTipos();
  if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
  const app = $("#app");
  const prevScroll = anim === null && $("#content") ? $("#content").scrollTop : 0;
  if (!S.mode) { app.innerHTML = Login(); return; }
  if (S.loading) { app.innerHTML = `<div class="splash"><div><span class="spin" style="width:28px;height:28px"></span>Cargando tus datos…</div></div>`; return; }
  if (S.mustChange && S.mode === "cloud") { app.innerHTML = CambioClave(); return; }
  if (!S.role) { app.innerHTML = Onboarding(); return; }
  if (!S.stack.length) S.stack = [{ n: TABS[S.role][0][0] }];
  const cur = S.stack[S.stack.length - 1];
  let v;
  try { v = SCR[cur.n](cur.a); } catch (e) { console.error(e); v = { t: "Error", h: `<div class="empty">No se pudo mostrar esta pantalla.<br><small>${esc(e.message)}</small></div>` }; }
  const tabs = TABS[S.role], root = S.stack[0].n;
  app.innerHTML = `
  <div class="hdr">${S.stack.length > 1 ? `<button class="iconbtn" onclick="back()" aria-label="Volver">${ic("back", 22)}</button>` : ""}
   <h2>${esc(v.t)}</h2><span id="syncslot">${syncBadge()}</span>${v.right || ""}</div>
  <div class="content ${anim ? "enter-" + anim : ""}" id="content">${v.h}</div>
  ${v.noTabs ? "" : `<nav class="tabbar">${tabs.map(([k, l, i]) => k === "escanear"
    ? `<button onclick="tab('escanear')" class="${root === k ? "on" : ""}"><span class="scan">${ic(i, 24)}</span>${l}</button>`
    : `<button onclick="tab('${k}')" class="${root === k ? "on" : ""}">${ic(i, 22)}${l}</button>`).join("")}</nav>`}`;
  if (prevScroll) $("#content").scrollTop = prevScroll;
  if (v.after) v.after();
}

/* ================= componentes ================= */
function eqItem(e, onclick) {
  const st = estado(e), t = tipoOf(e);
  return `<button class="item" onclick="${onclick || `go('equipo','${e.id}')`}">
  <div class="ico">${ic(t.icon)}</div>
  <div class="grow"><div class="t1">${esc(t.n)} ${esc(e.capacidad || "")} · ${esc(e.codigo)}</div><div class="t2">${esc(cliById(e.cliente_id).nombre)} · ${esc(e.ubicacion || "Sin ubicación")}</div></div>
  ${e.activo === false ? `<span class="pill info">De baja</span>` : e.condicion && e.condicion !== "operativo" ? `<span class="pill ${cond(e).k}">${cond(e).t}</span>` : `<span class="pill ${st.k}">${st.t}</span>`}</button>`;
}
function srvItem(s) {
  const e = eqById(s.equipo_id) || { codigo: "?", tipo: "split" };
  return `<button class="item" onclick="go('informe','${s.id}')">
  <div class="ico" style="background:#E6EEF6;color:var(--navy2)">${ic("doc")}</div>
  <div class="grow"><div class="t1">${infNum(s)} · ${esc(tipoOf(e).n)} ${esc(e.capacidad || "")}</div>
  <div class="t2">${fdate(s.fecha)} · ${esc(e.codigo)} · ${esc(cliById(e.cliente_id).nombre)}</div></div>
  ${s._pending ? `<span class="pill warn">Por enviar</span>` : `<span class="chev">${ic("chev", 18)}</span>`}</button>`;
}
function qrSvg(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
const qrText = (e) => (S.mode === "cloud" ? APP_URL + "#/e/" + e.id : "MQR:" + e.codigo);
const listOr = (items, empty) => (items.length ? `<div class="card list">${items.join("")}</div>` : `<div class="card"><div class="empty">${empty}</div></div>`);
async function busy(btn, fn) {
  if (!btn || btn.disabled) return;
  const html = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try { return await fn(); } catch (e) { console.error(e); toast(errMsg(e)); }
  finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
}
let confirmCb = null;
function confirmar(msg, ok = "Aceptar", danger) {
  return new Promise((res) => {
    confirmCb = res;
    openSheet(`<p style="font-size:15px;line-height:1.55;margin:4px 2px 16px">${esc(msg)}</p>
      <div class="btns"><button class="btn sec2" onclick="closeSheet()">Cancelar</button><button class="btn ${danger ? "danger" : "pri"}" onclick="const c=confirmCb;confirmCb=null;closeSheet();c&&c(true)">${esc(ok)}</button></div>`, () => { if (confirmCb) { const c = confirmCb; confirmCb = null; c(false); } });
  });
}
async function compartir(title, text) {
  if (navigator.share) { try { await navigator.share({ title, text }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast("Copiado: pégalo en WhatsApp o en un correo"); }
  catch (e) { openSheet(`<h3 style="margin:0 0 10px">${esc(title)}</h3><textarea class="input" style="min-height:140px" readonly>${esc(text)}</textarea>`); }
}

/* ================= pantallas: acceso ================= */
function Login() {
  const demo = `<div class="or">o</div><button class="btn sec2" onclick="demoSheet()">${ic("grid")} Ver la demostración</button>`;
  if (!CLOUD) return `<div class="login enter-tab">
    <div class="brand"><i>${ic("qr", 26)}</i>MantenQR</div>
    <p>Escanea el equipo, registra el mantenimiento y entrega el informe con fotos y firma en un minuto.</p>
    ${installBanner()}
    <div style="font-size:13px;color:#9FB4C4;margin:0 0 10px 4px">Entrar como (demostración)</div>
    ${demoCards()}
    <div style="text-align:center;font-size:12px;color:#8AA2B5;margin-top:10px">Modo demostración · el servidor de cuentas aún no está configurado</div></div>`;
  const tab = S.authTab === "signup" || S.authTab === "dueno" ? S.authTab : "login";
  let empGuardada = ""; try { empGuardada = localStorage.getItem("mantenqr.empresa") || ""; } catch (e) {}
  const enter = `onkeydown="if(event.key==='Enter')$('#l_go').click()"`;
  const form = tab === "login" ? `
    <div class="field"><label>Empresa</label><input class="input" id="l_emp" value="${esc(empGuardada)}" autocapitalize="none" autocomplete="organization" spellcheck="false" placeholder="Ej.: climaserv"></div>
    <div class="field"><label>Usuario</label><input class="input" id="l_user" autocapitalize="none" autocomplete="username" spellcheck="false" placeholder="Ej.: luis.ramirez"></div>
    <div class="field"><label>Contraseña</label><input class="input" id="l_pass" type="password" autocomplete="current-password" ${enter}></div>
    <button class="btn pri" id="l_go" onclick="busy(this,doLogin)">Entrar</button>
    <button class="link" onclick="doForgot()">¿Olvidaste tu contraseña?</button>
    <button class="link" onclick="S.authTab='dueno';render()">¿Eres el dueño? Entra con tu correo</button>`
  : tab === "dueno" ? `
    <div class="field"><label>Correo del dueño</label><input class="input" id="l_email" type="email" autocomplete="email" placeholder="tu@empresa.pe"></div>
    <div class="field"><label>Contraseña</label><input class="input" id="l_pass" type="password" autocomplete="current-password" ${enter}></div>
    <button class="btn pri" id="l_go" onclick="busy(this,doLogin)">Entrar</button>
    <button class="link" onclick="busy(this,doForgot)">¿Olvidaste tu contraseña?</button>
    <button class="link" onclick="S.authTab='login';render()">Entrar con usuario de empresa</button>`
  : `<p style="font-size:13px;margin:0 4px 12px">Para el dueño o gerente. Después tú crearás las cuentas de tu equipo y de tus clientes: ellos no necesitan correo.</p>
    <div class="field"><label>Tu nombre</label><input class="input" id="l_nombre" autocomplete="name" placeholder="Nombre y apellido"></div>
    <div class="field"><label>Correo</label><input class="input" id="l_email" type="email" autocomplete="email" placeholder="tu@empresa.pe"></div>
    <div class="field"><label>Contraseña</label><input class="input" id="l_pass" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" ${enter}></div>
    <button class="btn pri" id="l_go" onclick="busy(this,doSignup)">Continuar</button>`;
  return `<div class="login scroll enter-tab">
    <div class="brand"><i>${ic("qr", 26)}</i>MantenQR</div>
    <p>Mantenimiento con código QR: checklist, fotos, firma e informe para tu cliente.</p>
    ${installBanner()}
    <div class="seg"><button class="${tab === "signup" ? "" : "on"}" onclick="S.authTab='login';render()">Entrar</button><button class="${tab === "signup" ? "on" : ""}" onclick="S.authTab='signup';render()">Registrar mi empresa</button></div>
    ${form}
    ${demo}
    <div style="text-align:center;font-size:11.5px;color:#7C95A8;margin-top:16px">v${esc(MANTENQR_VERSION)}</div></div>`;
}
function demoCards() {
  return [["tecnico", "Técnico", "Agenda del día, checklist y firma", "scan"], ["supervisor", "Supervisor", "Agenda, equipos e indicadores", "cal"], ["admin", "Administrador", "Todo, incluidos los usuarios", "grid"], ["cliente", "Cliente", "Sus equipos e informes", "bldg"]]
    .map(([r, t, d, i]) => `<button class="rolecard" onclick="enterDemo('${r}')"><div class="ico">${ic(i)}</div><div class="grow"><div class="t1">${t}</div><div class="t2">${d}</div></div>${ic("chev", 18)}</button>`).join("");
}
function demoSheet() {
  openSheet(`<h3 style="margin:0 0 4px">Demostración</h3><p class="t2" style="white-space:normal;margin:0 0 12px">Datos de ejemplo guardados solo en este navegador. Elige cómo verla:</p>
    <div style="background:var(--navy);padding:12px;border-radius:18px">${demoCards()}</div>`);
}
function Onboarding() {
  if (esCuentaUsuario(S.email)) return `<div class="login scroll enter-tab">
   <div class="brand"><i>${ic("qr", 26)}</i>Hola${S.nombre ? ", " + esc(S.nombre.split(" ")[0]) : ""}</div>
   <p>Tu usuario no tiene acceso en este momento. Pídele al administrador de tu empresa que lo active.</p>
   <button class="btn sec2" onclick="busy(this,async()=>{if(await loadCloud())startRole();else{render();toast('Aún sin acceso')}})">${ic("refresh")} Volver a intentar</button>
   <button class="link" onclick="logout()">Cerrar sesión</button></div>`;
  return `<div class="login scroll enter-tab">
   <div class="brand"><i>${ic("qr", 26)}</i>Hola${S.nombre ? ", " + esc(S.nombre.split(" ")[0]) : ""}</div>
   <p>Registra tu empresa. Luego crearás las cuentas de tus técnicos, supervisores y clientes.</p>
   <div class="field"><label>Nombre de la empresa</label><input class="input" id="o_emp" placeholder="Ej.: Frío Técnico S.A.C." oninput="const s=$('#o_slug');if(!s.dataset.edit){s.value=sugerirSlug(this.value);slugFix(s)}"></div>
   <div class="field"><label>Identificador para entrar</label><input class="input" id="o_slug" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="ej.: frio-tecnico"
     oninput="this.dataset.edit=1;slugFix(this)"></div>
   <div class="t2" id="o_slughint" style="margin:-6px 4px 12px;white-space:normal;color:#9FB4C4"></div>
   <div class="field"><label>RUC (opcional)</label><input class="input" id="o_ruc" inputmode="numeric" maxlength="11"></div>
   <div class="field"><label>Tu nombre</label><input class="input" id="o_yo" value="${esc(S.nombre)}"></div>
   <button class="btn pri" onclick="busy(this,crearEmpresa)">Crear empresa</button>
   <button class="link" onclick="logout()">Cerrar sesión</button></div>`;
}
function slugFix(el) {
  el.value = el.value.toLowerCase().replace(/[^a-z0-9-]/g, "");
  $("#o_slughint").textContent = el.value ? `Tu equipo entrará con la empresa «${el.value}».` : "";
}
function CambioClave() {
  return `<div class="login scroll enter-tab">
   <div class="brand"><i>${ic("key", 26)}</i>Crea tu contraseña</div>
   <p>Hola${S.nombre ? " " + esc(S.nombre.split(" ")[0]) : ""}: entraste con una contraseña temporal. Crea una que solo tú conozcas.</p>
   <div class="field"><label>Nueva contraseña</label><input class="input" id="cc1" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres"></div>
   <div class="field"><label>Repítela</label><input class="input" id="cc2" type="password" autocomplete="new-password" onkeydown="if(event.key==='Enter')$('#cc_go').click()"></div>
   <button class="btn pri" id="cc_go" onclick="busy(this,cambiarClaveInicial)">Guardar y entrar</button>
   <button class="link" onclick="logout()">Cerrar sesión</button></div>`;
}

/* ================= pantallas ================= */
const SCR = {};

SCR.hoy = () => {
  const hoy = iso(today());
  const mine = DB.visitas.filter((v) => v.tecnico_id === S.uid && v.estado !== "cancelada" && (v.fecha === hoy || (v.fecha < hoy && v.estado === "pendiente")))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || String(a.hora).localeCompare(String(b.hora)));
  const hoyV = mine.filter((v) => v.fecha === hoy), done = hoyV.filter((v) => v.estado === "hecho").length;
  const p = hoyV.length ? done / hoyV.length : 0, C = 2 * Math.PI * 26;
  const venc = DB.equipos.filter((e) => e.activo !== false && e.condicion !== "reparacion" && estado(e).k === "bad" && !mine.some((v) => v.equipo_id === e.id)).sort((a, b) => estado(a).d - estado(b).d).slice(0, 5);
  return { t: "Hoy", h: `
  <div class="hero"><div class="row">
   <div class="grow"><div class="sm">${fdate(today(), { weekday: "long", day: "numeric", month: "long" })}</div>
    <div class="big">Hola, ${esc((S.nombre || "").split(" ")[0])}</div><div class="sm">${hoyV.length ? `${done} de ${hoyV.length} servicios de hoy completados` : "Sin visitas programadas para hoy"}</div>
    <div class="netchip">${ic(navigator.onLine ? "wifi" : "off", 14)} ${navigator.onLine ? "En línea" : "Sin conexión: puedes seguir trabajando"}</div></div>
   <svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" stroke="rgba(255,255,255,.18)" stroke-width="7" fill="none"/>
    <circle cx="32" cy="32" r="26" stroke="#5FE0CF" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 32 32)" style="transition:stroke-dashoffset .8s"/>
    <text x="32" y="37" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${Math.round(p * 100)}%</text></svg></div></div>
  <div class="sec">Mi agenda</div>
  ${listOr(mine.map((v) => {
    const e = eqById(v.equipo_id); if (!e) return "";
    const hecho = v.estado === "hecho", atr = v.fecha < hoy;
    return `<button class="item" onclick="go('equipo','${e.id}')">
     <div style="width:50px;text-align:center"><div style="font-weight:700;font-size:15px">${esc(v.hora || "—")}</div>${atr ? `<div style="font-size:10.5px;color:var(--bad);font-weight:650">${fshort(v.fecha)}</div>` : ""}</div>
     <div class="dot" style="background:${hecho ? "var(--ok)" : atr ? "var(--bad)" : "var(--warn)"}"></div>
     <div class="grow"><div class="t1">${esc(tipoOf(e).n)} ${esc(e.capacidad || "")} · ${esc(e.codigo)}</div><div class="t2">${esc(cliById(e.cliente_id).nombre)} · ${esc(e.ubicacion || "")}</div>${!hecho && e.condicion && e.condicion !== "operativo" ? `<span class="pill ${cond(e).k}" style="margin-top:4px">${cond(e).t}</span>` : ""}</div>
     ${hecho ? `<span class="pill ok">${ic("check", 12, 3)} Hecho</span>` : `<span class="chev">${ic("chev", 18)}</span>`}</button>`;
  }), "Tu administrador aún no te asignó visitas para hoy.<br>Puedes escanear cualquier equipo para registrar un servicio.")}
  <div class="mt2"><button class="btn pri" onclick="tab('escanear')">${ic("scan")} Escanear equipo</button></div>
  ${venc.length ? `<div class="sec">Preventivos vencidos</div><div class="card list">${venc.map((e) => eqItem(e)).join("")}</div>` : ""}` };
};

SCR.escanear = () => {
  const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const sample = DB.equipos[0];
  return { t: "Escanear QR", h: `
  <div class="cam" id="cam"><video id="vid" playsinline muted></video>
   ${sample ? `<div class="fakeqr" id="fakeqr">${qrSvg(qrText(sample))}</div>` : ""}
   <div class="frame"></div><div class="line"></div><div class="msg" id="cammsg">Toca «Usar cámara» y apunta al QR del equipo</div></div>
  <div class="btns mt">${camOK ? `<button class="btn pri" onclick="startCam()">${ic("cam")} Usar cámara</button>` : ""}
   <button class="btn sec2" onclick="manualCode()">${ic("qr")} Escribir código</button></div>
  ${S.mode === "demo" ? `<div class="sec">Simular escaneo (demo)</div><div class="card list">${DB.equipos.slice(0, 4).map((e) => eqItem(e, `fakeScan('${e.id}')`)).join("")}</div>` : ""}`,
  after() { cleanup = stopCam; if (S.mode !== "demo" && camOK && sessionStorage.getItem("mantenqr.cam") === "1") startCam(); } };
};
let stream = null, scanTimer = null;
async function startCam() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    const v = $("#vid"); if (!v) return stopCam();
    v.srcObject = stream; await v.play(); const f = $("#fakeqr"); if (f) f.style.display = "none";
    sessionStorage.setItem("mantenqr.cam", "1");
    if (!("BarcodeDetector" in window)) { $("#cammsg").textContent = "Este navegador no lee QR: usa «Escribir código» o la cámara del teléfono"; return; }
    const det = new BarcodeDetector({ formats: ["qr_code"] });
    $("#cammsg").textContent = "Buscando código QR…";
    const loop = async () => { if (!stream) return; try { const r = await det.detect(v); if (r.length) { handleCode(r[0].rawValue); return; } } catch (e) {} scanTimer = setTimeout(loop, 200); };
    loop();
  } catch (e) { sessionStorage.removeItem("mantenqr.cam"); toast("No se pudo abrir la cámara: revisa el permiso del navegador"); }
}
function stopCam() { clearTimeout(scanTimer); if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
function handleCode(raw) {
  raw = String(raw || "").trim();
  let e = null; const m = raw.match(/#\/e\/([\w-]+)/);
  if (m) e = eqById(m[1]);
  if (!e) { const c = raw.replace(/^MQR:/i, "").trim().toUpperCase(); e = DB.equipos.find((x) => String(x.codigo).toUpperCase() === c || x.id === raw); }
  if (e) { stopCam(); if (navigator.vibrate) navigator.vibrate(40); go("equipo", e.id); }
  else toast(m ? "Ese equipo no es de tu empresa o aún no se ha sincronizado" : "Código no reconocido: " + raw);
}
function fakeScan(id) { const l = $(".line"); if (l) l.style.animationDuration = ".6s"; $("#cammsg").textContent = "Leyendo…"; setTimeout(() => handleCode(qrText(eqById(id))), 600); }
function manualCode() {
  openSheet(`<h3 style="margin:0 0 12px">Código del equipo</h3>
   <div class="field"><input class="input" id="mc" placeholder="Ej.: EQ-0003" autocapitalize="characters" onkeydown="if(event.key==='Enter'){closeSheet();handleCode(this.value)}"></div>
   <button class="btn pri" onclick="const v=$('#mc').value;closeSheet();handleCode(v)">Buscar</button>`);
  setTimeout(() => $("#mc") && $("#mc").focus(), 300);
}

SCR.equipos = () => {
  const f = norm(S.filter);
  const bajas = isAdmin() || S.role === "tecnico" ? DB.equipos.filter((e) => e.activo === false) : [];
  if (!bajas.length) S.verBaja = false;
  const base = S.verBaja ? bajas : myEquipos();
  const list = base.filter((e) => (S.cli === "all" || e.cliente_id === S.cli) && (!f || norm([e.codigo, e.marca, e.modelo, e.ubicacion, tipoOf(e).n, e.capacidad, cliById(e.cliente_id).nombre].join(" ")).includes(f)));
  const clis = DB.clientes.filter((c) => base.some((e) => e.cliente_id === c.id));
  return { t: "Equipos", right: isAdmin() ? `<button class="iconbtn" onclick="go('importar')" aria-label="Importar">${ic("upload", 20)}</button><button class="iconbtn" onclick="go('eqform')" aria-label="Nuevo equipo">${ic("plus", 22)}</button>` : "", h: `
  <div class="search">${ic("scan", 18)}<input placeholder="Buscar por código, marca, ubicación…" value="${esc(S.filter)}" oninput="S.filter=this.value;filterEq()"></div>
  ${clis.length > 1 ? `<div class="chips"><button class="chip ${S.cli === "all" ? "on" : ""}" onclick="S.cli='all';rerender()">Todos</button>
   ${clis.map((c) => `<button class="chip ${S.cli === c.id ? "on" : ""}" onclick="S.cli='${c.id}';rerender()">${esc(c.nombre)}</button>`).join("")}</div>` : ""}
  <div class="sec row" style="justify-content:space-between">${list.length} equipo${list.length === 1 ? "" : "s"}${S.verBaja ? " de baja" : ""}${bajas.length ? `<button style="color:var(--teal);font-weight:600;font-size:13px;text-transform:none;letter-spacing:0" onclick="S.verBaja=!S.verBaja;rerender()">${S.verBaja ? "Ver activos" : `Ver ${bajas.length} de baja`}</button>` : ""}</div>
  ${base.length ? listOr(list.map((e) => eqItem(e)), "Sin resultados") : `<div class="card pad" style="text-align:center"><p style="color:var(--muted);font-size:14px">Aún no hay equipos registrados.</p>
   ${isAdmin() ? `<div class="btns"><button class="btn pri" onclick="go('eqform')">${ic("plus")} Agregar equipo</button><button class="btn sec2" onclick="go('importar')">${ic("sheet")} Desde Excel</button></div>` : ""}</div>`}` };
};
function filterEq() { const i0 = $(".search input"), pos = i0.selectionStart; rerender(); const i = $(".search input"); i.focus(); i.setSelectionRange(pos, pos); }

SCR.equipo = (id) => {
  const e = eqById(id);
  if (!e) return { t: "Equipo", h: `<div class="empty">Equipo no encontrado</div>` };
  const t = tipoOf(e), c = cliById(e.cliente_id), st = estado(e), h = srvOf(id);
  const vis = DB.visitas.filter((v) => v.equipo_id === id && v.estado === "pendiente").sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  return { t: e.codigo, right: isAdmin() ? `<button class="iconbtn" onclick="go('eqform','${id}')" aria-label="Editar">${ic("edit", 20)}</button><button class="iconbtn" onclick="go('etiqueta','${id}')" aria-label="Etiqueta QR">${ic("qr", 20)}</button>` : "", h: `
  <div class="card pad"><div class="row"><div class="ico" style="width:52px;height:52px;border-radius:16px">${ic(t.icon, 26)}</div>
   <div class="grow"><div class="t1" style="font-size:17px">${esc(t.n)} ${esc(e.capacidad || "")}</div><div class="t2">${esc([e.marca, e.modelo].filter(Boolean).join(" ") || "Marca no registrada")}</div></div></div>
   <div class="row mt" style="justify-content:space-between;padding:10px 12px;border-radius:12px;background:${bgcolor[st.k]}">
    <div style="font-size:13px"><b style="color:${color[st.k]}">${st.t}</b><div style="color:var(--muted);font-size:12px">${e.ultimo_servicio ? `Próximo preventivo: ${fdate(st.prox)} · ` : ""}cada ${e.frecuencia_meses} ${e.frecuencia_meses === 1 ? "mes" : "meses"}${vis ? ` · Visita: ${fshort(vis.fecha)} ${esc(vis.hora || "")}` : ""}</div></div>${ic("bell", 20)}</div>
   ${condCard(e)}
   <dl class="kv mt"><dt>Cliente</dt><dd>${esc(c.nombre)}</dd><dt>Ubicación</dt><dd>${esc(e.ubicacion || "—")}</dd><dt>Refrigerante</dt><dd>${esc(e.refrigerante || "—")}</dd><dt>Último preventivo</dt><dd>${e.ultimo_servicio ? fdate(e.ultimo_servicio) : "—"}</dd>${e.notas ? `<dt>Notas</dt><dd>${esc(e.notas)}</dd>` : ""}</dl></div>
  ${e.activo === false ? `<div class="card pad mt" style="background:#E6EEF6"><b>Equipo dado de baja.</b> <span class="t2">Se conserva su historial, pero no se programa ni cuenta en los indicadores.</span>${isAdmin() ? `<button class="btn sec2 mt" onclick="busy(this,()=>setActivo('${id}',true))">${ic("refresh")} Reactivar</button>` : ""}</div>` : ""}
  ${S.role !== "cliente" && e.activo !== false ? `<div class="mt"><button class="btn pri" onclick="startSrv('${id}')">${ic("check")} Registrar servicio</button></div>` : ""}
  ${isAdmin() && e.activo !== false ? `<div class="mt"><button class="btn sec2" onclick="visitaForm('${id}')">${ic("cal")} Programar visita</button></div>` : ""}
  ${repOf(id).length ? `<div class="sec">Reparaciones externas</div>${listOr(repOf(id).map(repItem), "")}` : ""}
  <div class="sec">Historial · ${h.length} servicio${h.length === 1 ? "" : "s"}</div>
  ${listOr(h.map(srvItem), "Sin servicios registrados")}
  ${tendencias(h, t)}` };
};
function condCard(e) {
  const cd = cond(e), r = repAbierta(e.id), adm = isAdmin();
  if (r) { const re = repEstado(r);
    return `<div class="card pad mt" style="border:1.5px solid ${color[re.k]};box-shadow:none">
     <div class="row" style="justify-content:space-between"><b style="color:${color.warn}">En taller externo</b><span class="pill ${re.k}">${re.t}</span></div>
     <div class="t2" style="margin-top:4px">${esc([r.proveedor, r.motivo].filter(Boolean).join(" · "))}<br>Enviado ${fdate(r.enviado)} · retorno estimado ${fdate(r.retorno_estimado)}</div>
     ${adm ? `<div class="btns mt"><button class="btn sec2" onclick="repForm('${e.id}','${r.id}')">${ic("edit")} Editar</button><button class="btn pri" onclick="retornoForm('${r.id}')">${ic("check")} Recibir</button></div>` : ""}</div>`; }
  if (e.condicion === "falla") return `<div class="card pad mt" style="border:1.5px solid var(--bad);box-shadow:none">
     <div class="row" style="justify-content:space-between"><b style="color:var(--bad)">Equipo con falla</b><span class="pill bad">${cd.t}</span></div>
     <div class="t2" style="margin-top:4px">Lo reportó el último servicio. Repáralo en sitio (registra un servicio correctivo) o envíalo a un taller.</div>
     ${adm ? `<div class="btns mt"><button class="btn sec2" onclick="repForm('${e.id}')">${ic("upload")} Enviar a taller</button><button class="btn sec2" onclick="busy(this,()=>marcarOperativo('${e.id}'))">${ic("check")} Ya funciona</button></div>` : ""}</div>`;
  return adm ? `<button class="btn ghost mt" onclick="repForm('${e.id}')">${ic("upload")} Enviar a reparación externa</button>` : "";
}
function repItem(r) {
  const re = repEstado(r);
  return `<button class="item" ${isAdmin() ? `onclick="repForm('${r.equipo_id}','${r.id}')"` : ""}><div class="ico" style="background:${bgcolor[re.k]};color:${color[re.k]}">${ic("upload")}</div>
   <div class="grow"><div class="t1">${esc(r.proveedor || r.motivo || "Reparación externa")}</div><div class="t2">${esc(r.proveedor ? r.motivo || "Reparación" : "Taller externo")} · ${fshort(r.enviado)}${r.retornado ? " → " + fshort(r.retornado) : ""}${r.costo != null ? " · S/ " + Number(r.costo).toFixed(2) : ""}</div></div>
   <span class="pill ${re.k}">${re.t}</span></button>`;
}
function repForm(eqId, rid) {
  const e = eqById(eqId), r = rid ? DB.reparaciones.find((x) => x.id === rid) : null, hoy = iso(today());
  const provs = [...new Set(DB.reparaciones.map((x) => x.proveedor))].sort();
  openSheet(`<h3 style="margin:0 0 4px">${r ? "Reparación externa" : "Enviar a reparación externa"}</h3><div class="t2" style="margin-bottom:12px">${esc(e.codigo)} · ${esc(tipoOf(e).n)} ${esc(e.capacidad || "")}</div>
   <div class="field"><label>Taller o proveedor</label><input class="input" id="r_prov" list="r_provs" value="${esc(r ? r.proveedor : "")}" placeholder="Ej.: Rebobinados Lima"><datalist id="r_provs">${provs.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></div>
   <div class="field"><label>Motivo</label><input class="input" id="r_mot" value="${esc(r ? r.motivo || "" : "")}" placeholder="Ej.: Rebobinado de compresor"></div>
   <div class="btns"><div class="field" style="flex:1"><label>Enviado</label><input class="input" type="date" id="r_env" value="${r ? r.enviado : hoy}" max="${hoy}"></div>
    <div class="field" style="flex:1"><label>Retorno estimado</label><input class="input" type="date" id="r_est" value="${r ? r.retorno_estimado : iso(addDays(today(), 7))}"></div></div>
   ${r && r.retornado ? `<div class="btns"><div class="field" style="flex:1"><label>Devuelto</label><input class="input" type="date" id="r_ret" value="${r.retornado}" max="${hoy}"></div><div class="field" style="flex:1"><label>Costo (S/)</label><input class="input" id="r_cos" inputmode="decimal" value="${r.costo ?? ""}"></div></div>` : ""}
   ${r && r.retornado && r.inspeccion && r.inspeccion.length ? `<div class="field"><label>Inspección de recepción · ${r.apto === false ? '<b style="color:var(--bad)">No apto</b>' : '<b style="color:var(--ok)">Apto</b>'}</label><div class="card pad" style="font-size:13.5px;line-height:1.7">${r.inspeccion.map((x) => `${x.ok ? "✓" : "✗"} ${esc(x.t)}`).join("<br>")}</div></div>` : ""}
   <div class="field"><label>Notas</label><input class="input" id="r_not" value="${esc(r ? r.notas || "" : "")}" placeholder="Garantía, n.º de orden…"></div>
   <button class="btn pri" onclick="busy(this,()=>saveRep('${eqId}',${r ? `'${r.id}'` : "null"}))">${ic("check")} Guardar</button>
   ${r ? `<button class="btn danger mt" onclick="busy(this,()=>delRep('${r.id}'))">${ic("trash")} Eliminar registro</button>` : ""}`);
}
async function saveRep(eqId, rid) {
  const g = (k) => ($("#r_" + k) ? $("#r_" + k).value.trim() : undefined);
  const row = { equipo_id: eqId, proveedor: g("prov"), motivo: g("mot") || null, enviado: g("env"), retorno_estimado: g("est"), notas: g("not") || null };
  if (!row.proveedor) return toast("Escribe el taller o proveedor");
  if (!row.enviado || !row.retorno_estimado) return toast("Completa las fechas");
  if (row.retorno_estimado < row.enviado) return toast("El retorno estimado no puede ser antes del envío");
  if (g("ret") !== undefined) { row.retornado = g("ret") || null; const c = (g("cos") || "").replace(",", "."); row.costo = c === "" ? null : +c; if (c !== "" && !(row.costo >= 0)) return toast("Costo no válido"); }
  if (rid) row.id = rid; else row.retornado = null;
  await save("reparaciones", row); recalcCond(eqId); await persist();
  closeSheet(); rerender(); toast(rid ? "Cambios guardados" : "Registrado: el equipo figura en taller externo");
}
const INSP = ["Funciona bien en la prueba de arranque", "Sin daños, fugas ni piezas faltantes", "Se hizo el trabajo solicitado", "Entregaron comprobante y garantía"];
function retornoForm(rid) {
  const r = DB.reparaciones.find((x) => x.id === rid), hoy = iso(today());
  openSheet(`<h3 style="margin:0 0 4px">Recibir del taller</h3><div class="t2" style="margin-bottom:12px">${esc(r.proveedor)} · enviado ${fdate(r.enviado)}</div>
   <div class="btns"><div class="field" style="flex:1"><label>Fecha de retorno</label><input class="input" type="date" id="t_ret" value="${hoy}" min="${r.enviado}" max="${hoy}"></div>
    <div class="field" style="flex:1"><label>Costo (S/)</label><input class="input" id="t_cos" inputmode="decimal" placeholder="Opcional"></div></div>
   <div class="field"><label>Inspección de recepción</label><div class="card" id="t_chk">${INSP.map((t) => `<button class="chk" onclick="this.classList.toggle('on')"><span class="box">${ic("check", 14, 3.2)}</span><span>${esc(t)}</span></button>`).join("")}</div></div>
   <div class="field"><label>Observaciones</label><input class="input" id="t_not" value="${esc(r.notas || "")}" placeholder="Trabajo realizado, n.º de garantía…"></div>
   <div class="btns"><button class="btn danger" onclick="busy(this,()=>saveRetorno('${rid}',false))">${ic("x")} No apto</button>
    <button class="btn pri" onclick="busy(this,()=>saveRetorno('${rid}',true))">${ic("check")} Apto</button></div>`);
}
async function saveRetorno(rid, apto) {
  const r = DB.reparaciones.find((x) => x.id === rid), c = $("#t_cos").value.trim().replace(",", "."), ret = $("#t_ret").value, obs = $("#t_not").value.trim();
  const insp = [...document.querySelectorAll("#t_chk .chk")].map((b, i) => ({ t: INSP[i], ok: b.classList.contains("on") }));
  if (!ret || ret < r.enviado) return toast("Fecha de retorno no válida");
  if (c !== "" && !(+c >= 0)) return toast("Costo no válido");
  if (!apto && !obs) return toast("Anota qué encontraste para reclamar la garantía");
  if (apto && insp.some((x) => !x.ok) && !(await confirmar("Hay puntos de la inspección sin marcar. ¿Darlo por apto igual?", "Sí, está apto"))) return retornoForm(rid);
  await save("reparaciones", { id: rid, retornado: ret, costo: c === "" ? null : +c, notas: obs || null, apto, inspeccion: insp, inspeccion_obs: obs || null });
  recalcCond(r.equipo_id); await persist();
  closeSheet(); rerender(); toast(apto ? "Recibido apto: equipo operativo" : "No apto: el equipo queda con falla. Puedes reenviarlo al taller por garantía.");
}
async function delRep(rid) {
  const r = DB.reparaciones.find((x) => x.id === rid);
  if (!(await confirmar("¿Eliminar este registro de reparación?", "Eliminar", true))) return;
  await removeRow("reparaciones", rid); recalcCond(r.equipo_id); await persist(); closeSheet(); rerender(); toast("Registro eliminado");
}
async function marcarOperativo(id) {
  await save("equipos", { id, condicion: "operativo" }); rerender(); toast("Equipo marcado como operativo");
}
// Gráfico del primer parámetro numérico con historial (presión, corriente…)
function tendencias(h, t) {
  if (h.length < 2) return "";
  const p = t.params.find((x) => (x.t === "num" || x.t === "dif") && h.filter((s) => s.mediciones && NUM_RE.test(String(s.mediciones[x.k] ?? ""))).length > 1);
  if (!p) return "";
  return `<div class="sec">Tendencia · ${esc(p.l)}${p.u ? " (" + esc(p.u) + ")" : ""}</div>${trend(h, p.k, p)}`;
}
function trend(h, m, p) {
  const pts = h.slice().reverse().filter((s) => s.mediciones && NUM_RE.test(String(s.mediciones[m] ?? ""))); if (pts.length < 2) return "";
  const vs = pts.map((s) => +s.mediciones[m]), mn = Math.min(...vs), mx = Math.max(...vs), rng = mx - mn || 1;
  const W = 320, H = 80, x = (i) => 14 + i * (W - 28) / (pts.length - 1), y = (v) => H - 16 - (v - mn) / rng * (H - 36);
  return `<div class="card pad"><svg viewBox="0 0 ${W} ${H}" width="100%">${p && typeof p.max === "number" && p.max <= mx && p.max >= mn ? `<line x1="0" x2="${W}" y1="${y(p.max)}" y2="${y(p.max)}" stroke="var(--bad)" stroke-dasharray="4 4" opacity=".5"/>` : ""}${p && typeof p.min === "number" && p.min <= mx && p.min >= mn ? `<line x1="0" x2="${W}" y1="${y(p.min)}" y2="${y(p.min)}" stroke="var(--bad)" stroke-dasharray="4 4" opacity=".5"/>` : ""}
   <polyline fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-linejoin="round" points="${vs.map((v, i) => x(i) + "," + y(v)).join(" ")}"/>
   ${vs.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#fff" stroke="var(--teal)" stroke-width="2"/><text x="${x(i)}" y="${y(v) - 9}" font-size="10" text-anchor="middle" fill="#334">${v}</text><text x="${x(i)}" y="${H - 2}" font-size="9" text-anchor="middle" fill="#889">${fshort(pts[i].fecha)}</text>`).join("")}
  </svg></div>`;
}

/* ----- formulario de equipo ----- */
SCR.eqform = (id) => {
  const e = id ? eqById(id) : { tipo: TIPOS.split && TIPOS.split.activo ? "split" : Object.keys(TIPOS).find((k) => TIPOS[k].activo), frecuencia_meses: 3, cliente_id: S.cli !== "all" ? S.cli : "" };
  if (!DB.clientes.length) return { t: "Nuevo equipo", h: `<div class="card pad" style="text-align:center"><p style="font-size:14px;color:var(--muted)">Primero registra al menos un cliente (el dueño del local donde están los equipos).</p><button class="btn pri" onclick="clienteForm()">${ic("plus")} Nuevo cliente</button></div>` };
  const v = (k) => esc(e[k] ?? "");
  return { t: id ? "Editar " + e.codigo : "Nuevo equipo", noTabs: true, h: `
  <div class="field"><label>Cliente</label><select class="input" id="f_cliente_id">${DB.clientes.map((c) => `<option value="${c.id}" ${c.id === e.cliente_id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></div>
  <div class="field"><label>Tipo de equipo</label><select class="input" id="f_tipo">${Object.entries(TIPOS).filter(([k, t]) => t.activo || k === e.tipo).map(([k, t]) => `<option value="${k}" ${k === e.tipo ? "selected" : ""}>${esc(t.n)}</option>`).join("")}</select></div>
  <div class="btns"><div class="field" style="flex:1"><label>Marca</label><input class="input" id="f_marca" value="${v("marca")}" placeholder="Midea"></div><div class="field" style="flex:1"><label>Modelo</label><input class="input" id="f_modelo" value="${v("modelo")}"></div></div>
  <div class="btns"><div class="field" style="flex:1"><label>Capacidad</label><input class="input" id="f_capacidad" value="${v("capacidad")}" placeholder="18 000 BTU"></div><div class="field" style="flex:1"><label>Refrigerante</label><input class="input" id="f_refrigerante" value="${v("refrigerante")}" placeholder="R-410A"></div></div>
  <div class="field"><label>Ubicación</label><input class="input" id="f_ubicacion" value="${v("ubicacion")}" placeholder="Piso 3 · Sala de reuniones"></div>
  <div class="btns"><div class="field" style="flex:1"><label>Preventivo cada</label><select class="input" id="f_frecuencia_meses">${[1, 2, 3, 4, 6, 12].map((n) => `<option value="${n}" ${+e.frecuencia_meses === n ? "selected" : ""}>${n} ${n === 1 ? "mes" : "meses"}</option>`).join("")}</select></div>
   <div class="field" style="flex:1"><label>Último preventivo</label><input class="input" type="date" id="f_ultimo_servicio" value="${v("ultimo_servicio")}" max="${iso(today())}"></div></div>
  <div class="field"><label>Código${id ? "" : " (vacío = automático)"}</label><input class="input" id="f_codigo" value="${v("codigo")}" placeholder="EQ-0001" autocapitalize="characters"></div>
  <div class="field"><label>Notas</label><textarea class="input" id="f_notas">${v("notas")}</textarea></div>
  <button class="btn pri mt" onclick="busy(this,()=>saveEq(${id ? `'${id}'` : "null"}))">${ic("check")} Guardar${id ? "" : " y generar QR"}</button>
  ${id && e.activo !== false && srvOf(id).length ? `<button class="btn sec2 mt" onclick="busy(this,()=>setActivo('${id}',false))">${ic("box")} Dar de baja (conserva el historial)</button>` : ""}
  ${id ? `<button class="btn danger mt" onclick="busy(this,()=>delEq('${id}'))">${ic("trash")} Eliminar equipo</button>` : ""}` };
};
async function saveEq(id) {
  const g = (k) => $("#f_" + k).value.trim();
  const row = { cliente_id: g("cliente_id"), tipo: g("tipo"), marca: g("marca") || null, modelo: g("modelo") || null, capacidad: g("capacidad") || null, refrigerante: g("refrigerante") || null, ubicacion: g("ubicacion") || null, frecuencia_meses: +g("frecuencia_meses"), ultimo_servicio: g("ultimo_servicio") || null, codigo: g("codigo").toUpperCase() || null, notas: g("notas") || null };
  if (id) row.id = id;
  const saved = await save("equipos", row);
  S.stack.pop();
  if (id) { render("pop"); toast("Cambios guardados"); } else { go("etiqueta", saved.id); toast("Equipo " + saved.codigo + " creado"); }
}
async function setActivo(id, activo) {
  if (!activo && !(await confirmar(`¿Dar de baja ${eqById(id).codigo}? Se conserva su historial y puedes reactivarlo cuando quieras.`, "Dar de baja"))) return;
  await save("equipos", { id, activo });
  if (!activo) S.stack = S.stack.filter((x) => x.n !== "eqform");
  rerender(); toast(activo ? "Equipo reactivado" : "Equipo dado de baja");
}
async function delEq(id) {
  const n = srvOf(id).length;
  if (!(await confirmar(`¿Eliminar ${eqById(id).codigo}?${n ? ` Se borrarán también sus ${n} informes, que el cliente ya no podrá ver. Si el equipo se retiró, mejor «Dar de baja».` : ""}`, "Eliminar", true))) return;
  await removeRow("equipos", id);
  S.stack = S.stack.filter((x) => x.a !== id); if (!S.stack.length) S.stack = [{ n: "equipos" }];
  render("pop"); toast("Equipo eliminado");
}

/* ----- registro de servicio ----- */
function startSrv(id) {
  const e = eqById(id), t = tipoOf(e);
  S.draft = { id: uuid(), equipo_id: id, step: 0, tipo: "Preventivo", resultado: "operativo", items: t.items.slice(), checks: t.items.map(() => false), med: {}, fotos: [], obs: "", firma: null, firmante: cliById(e.cliente_id).contacto || "",
    plantilla_id: t.id, plantilla_version: t.version, params: clon(t.params) };
  go("servicio", id);
}
const STEPS = ["Checklist", "Parámetros", "Fotos", "Firma"];
SCR.servicio = (id) => {
  const d = S.draft, e = eqById(id), t = tipoOf(e);
  if (!d) { setTimeout(back); return { t: "", h: "" }; }
  let body = "";
  if (d.step === 0) {
    const n = d.checks.filter(Boolean).length;
    body = `<div class="tipo-chips">${TIPOS_SERVICIO.map((x) => `<button class="chip ${d.tipo === x ? "on" : ""}" onclick="S.draft.tipo='${x}';rerender()">${x}</button>`).join("")}</div>
   <div class="row" style="justify-content:space-between;margin:0 4px 8px"><span class="sec" id="chkcount" style="margin:0">Tareas · ${n}/${d.checks.length}</span>
    <button style="color:var(--teal);font-size:13px;font-weight:600" onclick="S.draft.checks=S.draft.checks.map(()=>true);rerender()">Marcar todo</button></div>
   <div class="card">${d.items.map((it, i) => `<button class="chk ${d.checks[i] ? "on" : ""}" onclick="toggleChk(${i},this)"><span class="box">${ic("check", 14, 3.2)}</span><span>${esc(it)}</span></button>`).join("")}</div>
   <button class="btn ghost mt" onclick="addTarea()">${ic("plus")} Agregar tarea</button>`;
  } else if (d.step === 1) {
    body = `${d.params.length ? d.params.map(parHTML).join("") : `<div class="card"><div class="empty">Este tipo de equipo no tiene parámetros. ${isAdmin() ? "Agrégalos en Más → Plantillas." : "Pide a tu supervisor que los configure."}</div></div>`}
    <p style="font-size:12.5px;color:var(--muted);margin:12px 4px">${EXIGE_TODO.includes(d.tipo) ? `<b style="color:var(--bad)">*</b> Obligatorio en un servicio ${esc(d.tipo.toLowerCase())}.` : `En un servicio ${esc(d.tipo.toLowerCase())} los parámetros son opcionales.`} El criterio de aceptación lo define tu empresa y el informe lo muestra junto a cada valor.</p>`;
  } else if (d.step === 2) {
    const nPar = d.fotos.filter((f) => f.param).length;
    body = `${nPar ? `<p style="font-size:12.5px;color:var(--muted);margin:0 4px 10px">${nPar} foto${nPar === 1 ? "" : "s"} de parámetros ya adjunta${nPar === 1 ? "" : "s"}. Aquí van las fotos generales (antes y después).</p>` : ""}<div class="fotos">${d.fotos.map((f, i) => (f.param ? "" : `<div class="foto"><img src="${f.src}" alt=""><span class="lbl">${esc(f.lbl)}</span><button class="x" onclick="S.draft.fotos.splice(${i},1);rerender()">${ic("x", 14, 2.6)}</button></div>`)).join("")}
    <label class="foto add">${ic("cam", 26)}<div>Tomar foto<br><b>${generales(d) % 2 ? "Después" : "Antes"}</b></div>
     <input type="file" accept="image/*" capture="environment" hidden onchange="addFoto(this)"></label>
    <label class="foto add">${ic("upload", 24)}<div>Desde la galería</div><input type="file" accept="image/*" multiple hidden onchange="addFoto(this)"></label></div>
    ${S.mode === "demo" ? `<button class="btn sec2 mt" onclick="sampleFoto()">${ic("plus")} Usar foto de ejemplo</button>` : ""}
    <p style="font-size:12.5px;color:var(--muted);margin:12px 4px">Las fotos se reducen para gastar pocos datos. Sin señal se guardan en el teléfono y se envían después.</p>`;
  } else {
    const ev = evalMeds(d.params, d.med), fuera = (st) => d.params.filter((p) => ev[p.k] === st).map((p) => `${esc(p.l)} (${esc(valTxt(p, valorPar(p, d.med)))})`);
    const fallas = fuera("falla"), obs = fuera("obs");
    if (fallas.length) d.resultado = "falla";
    body = `${fallas.length ? `<div class="card pad" style="background:var(--badbg);font-size:13px;margin-bottom:12px"><b>Fuera de lo aceptable:</b> ${fallas.join(", ")}.<br>Según el criterio de tu empresa, el equipo queda <b>con falla</b>. Describe la falla en las observaciones.</div>` : ""}
    ${obs.length ? `<div class="card pad" style="background:var(--warnbg);font-size:13px;margin-bottom:12px"><b>Observaciones:</b> ${obs.join(", ")} fuera del rango aceptable. Anota tu recomendación.</div>` : ""}
    <div class="field"><label>¿Cómo queda el equipo?</label><div class="tipo-chips" style="margin:0">${[["operativo", "Operativo"], ["falla", "Con falla"]].map(([k, l]) => `<button class="chip ${d.resultado === k ? "on" : ""}${k === "falla" ? " chipbad" : ""}" ${k === "operativo" && fallas.length ? "disabled" : ""} onclick="S.draft.resultado='${k}';rerender()">${l}</button>`).join("")}</div></div>
    <div class="field"><label>Observaciones y recomendaciones</label><textarea class="input" placeholder="Ej.: se recomienda cambiar capacitor…" oninput="S.draft.obs=this.value">${esc(d.obs)}</textarea></div>
    <div class="field"><label>Nombre de quien recibe</label><input class="input" value="${esc(d.firmante)}" oninput="S.draft.firmante=this.value"></div>
    <div class="field"><label style="display:flex;justify-content:space-between">Firma del cliente <a style="color:var(--teal);font-weight:600;cursor:pointer" onclick="clearFirma()">Borrar</a></label>
    <canvas class="firma" id="firma"></canvas></div>`;
  }
  const last = d.step === 3;
  return { t: STEPS[d.step], noTabs: true, h: `
   <div class="t2" style="margin:0 4px 8px">${esc(e.codigo)} · ${esc(t.n)} ${esc(e.capacidad || "")} · ${esc(cliById(e.cliente_id).nombre)}</div>
   <div class="steps">${STEPS.map((_, i) => `<div class="${i <= d.step ? "on" : ""}"></div>`).join("")}</div>
   ${body}
   <div class="btns mt2">${d.step > 0 ? `<button class="btn sec2" onclick="S.draft.step--;render('pop')">Atrás</button>` : `<button class="btn sec2" onclick="cancelSrv()">Cancelar</button>`}
    <button class="btn pri" onclick="${last ? "busy(this,finishSrv)" : "nextStep()"}">${last ? ic("doc") + " Guardar informe" : "Siguiente"}</button></div>`,
   after() { if (d.step === 3) initFirma(); } };
};
async function cancelSrv() { if (await confirmar("¿Descartar este servicio? Se perderá lo que llenaste.", "Descartar", true)) { S.draft = null; back(); } }
function toggleChk(i, el) { S.draft.checks[i] = !S.draft.checks[i]; el.classList.toggle("on"); $("#chkcount").textContent = `Tareas · ${S.draft.checks.filter(Boolean).length}/${S.draft.checks.length}`; }
function addTarea() {
  openSheet(`<h3 style="margin:0 0 12px">Agregar tarea</h3><div class="field"><input class="input" id="nt" placeholder="Ej.: Cambio de capacitor"></div>
   <button class="btn pri" onclick="const v=$('#nt').value.trim();if(v){S.draft.items.push(v);S.draft.checks.push(true)}rerender()">Agregar</button>`);
  setTimeout(() => $("#nt") && $("#nt").focus(), 300);
}
const generales = (d) => d.fotos.filter((f) => !f.param).length;
function parHTML(p) {
  const d = S.draft, v = String(d.med[p.k] ?? ""), req = p.req && p.t !== "dif" && EXIGE_TODO.includes(d.tipo);
  let inp;
  if (p.t === "num") inp = `<div class="iw"><input inputmode="decimal" placeholder="—" value="${esc(v)}" oninput="setPar('${p.k}',this.value)" aria-label="${esc(p.l)}"><span>${esc(p.u || "")}</span></div>`;
  else if (p.t === "txt") inp = `<input class="input" value="${esc(v)}" maxlength="300" oninput="setPar('${p.k}',this.value)" aria-label="${esc(p.l)}">`;
  else if (p.t === "dif") inp = `<div class="iw"><b id="pv_${p.k}" class="calc">${esc(valorPar(p, d.med) || "—")}</b><span>${esc(p.u || "")} · calculado</span></div>`;
  else inp = `<div class="tipo-chips" style="margin:0">${(p.t === "sino" ? ["Sí", "No"] : p.op).map((o) => `<button class="chip ${v === o ? "on" : ""}" data-v="${esc(o)}" onclick="setOpc('${p.k}',this)">${esc(o)}</button>`).join("")}</div>`;
  const fotos = d.fotos.map((f, i) => [f, i]).filter(([f]) => f.param === p.k);
  return `<div class="card pad par mb" id="par_${p.k}">
   <div class="row" style="align-items:flex-start"><div class="grow"><div class="t1">${esc(p.l)}${req ? ' <b style="color:var(--bad)">*</b>' : ""}</div><div class="t2" style="white-space:normal">Aceptable: ${esc(rangoTxt(p))}${p.sev === "falla" && rangoTxt(p) !== "Sin criterio" ? " · si no cumple, el equipo queda con falla" : ""}</div></div><span id="ps_${p.k}">${estPill(p)}</span></div>
   <div class="parin">${inp}</div>
   ${p.t === "dif" ? "" : `<div class="parfotos">${fotos.map(([f, i]) => `<div class="pf"><img src="${f.src}" alt="Foto de ${esc(p.l)}"><button class="x" onclick="S.draft.fotos.splice(${i},1);rerender()" aria-label="Quitar foto">${ic("x", 12, 2.6)}</button></div>`).join("")}
    <label class="pfadd">${ic("cam", 18)}<span>Foto</span><input type="file" accept="image/*" capture="environment" hidden onchange="addFoto(this,'${p.k}')"></label>
    <label class="pfadd">${ic("upload", 16)}<span>Galería</span><input type="file" accept="image/*" multiple hidden onchange="addFoto(this,'${p.k}')"></label>
    ${S.mode === "demo" ? `<button class="pfadd" onclick="sampleFoto('${p.k}')">${ic("plus", 16)}<span>Ejemplo</span></button>` : ""}
    ${p.foto === "req" ? `<span class="t2" style="font-weight:600;color:${fotos.length ? "var(--ok)" : "var(--bad)"}">Foto obligatoria</span>` : ""}</div>`}
  </div>`;
}
function estPill(p) {
  const st = evalPar(p, valorPar(p, S.draft.med));
  return st && EST[st] ? `<span class="pill ${EST[st][2]}">${st === "ok" ? "Cumple" : st === "obs" ? "Observación" : "Falla"}</span>` : "";
}
function refreshPars() {
  S.draft.params.forEach((p) => {
    const s1 = $("#ps_" + p.k); if (s1) s1.innerHTML = estPill(p);
    const s2 = $("#pv_" + p.k); if (s2) s2.textContent = valorPar(p, S.draft.med) || "—";
  });
}
function setPar(k, v) { const p = S.draft.params.find((x) => x.k === k); S.draft.med[k] = p && p.t === "num" ? v.replace(",", ".").trim() : v; refreshPars(); }
function setOpc(k, el) {
  const v = el.dataset.v, igual = S.draft.med[k] === v;
  S.draft.med[k] = igual ? "" : v; // tocar otra vez la misma opción la desmarca
  el.parentNode.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", !igual && c === el));
  refreshPars();
}
// Lo mismo que exige el servidor: obligatorios, números válidos y fotos obligatorias
function faltante(d) {
  for (const p of d.params) {
    if (p.t === "dif") continue;
    const v = String(d.med[p.k] ?? "").trim();
    if (!v) { if (p.req && EXIGE_TODO.includes(d.tipo)) return { k: p.k, msg: `Falta «${p.l}»` }; continue; }
    if (p.t === "num" && !NUM_RE.test(v)) return { k: p.k, msg: `«${p.l}» debe ser un número` };
    if (p.foto === "req" && !d.fotos.some((f) => f.param === p.k)) return { k: p.k, msg: `Falta la foto de «${p.l}»` };
  }
  return null;
}
function nextStep() {
  const d = S.draft;
  if (d.step === 1) { const f = faltante(d); if (f) { toast(f.msg); const el = $("#par_" + f.k); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); return; } }
  d.step++; render("push");
}
function addFoto(inp, param) {
  const files = [...(inp.files || [])]; if (!files.length) return;
  let left = files.length;
  files.forEach((f) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"), k = Math.min(1, 1280 / Math.max(img.width, img.height));
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const x = c.getContext("2d"); x.drawImage(img, 0, 0, c.width, c.height);
      const now = new Date(); x.font = `${Math.round(c.width / 40)}px sans-serif`; x.fillStyle = "rgba(0,0,0,.45)";
      const txt = now.toLocaleString("es-PE"); const tw = x.measureText(txt).width;
      x.fillRect(c.width - tw - 24, c.height - c.width / 40 - 18, tw + 16, c.width / 40 + 12); x.fillStyle = "#fff"; x.fillText(txt, c.width - tw - 16, c.height - 14);
      const p = param && S.draft.params.find((x) => x.k === param);
      S.draft.fotos.push(p ? { src: c.toDataURL("image/jpeg", 0.72), lbl: p.l, param } : { src: c.toDataURL("image/jpeg", 0.72), lbl: generales(S.draft) % 2 ? "Después" : "Antes" });
      URL.revokeObjectURL(img.src); if (--left === 0) rerender();
    };
    img.onerror = () => { if (--left === 0) rerender(); toast("No se pudo leer una imagen"); };
    img.src = URL.createObjectURL(f);
  });
}
function sampleFoto(param) {
  const p = param && S.draft.params.find((x) => x.k === param), antes = !p && generales(S.draft) % 2 === 0, c = document.createElement("canvas"); c.width = 640; c.height = 480; const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 640, 480); g.addColorStop(0, antes ? "#8a7b66" : "#cfd8de"); g.addColorStop(1, antes ? "#4f463a" : "#93a4b0"); x.fillStyle = g; x.fillRect(0, 0, 640, 480);
  x.fillStyle = antes ? "#3b342b" : "#eef3f6"; x.fillRect(120, 110, 400, 230);
  x.strokeStyle = antes ? "#2b261f" : "#b9c6cf"; x.lineWidth = 6; for (let i = 0; i < 22; i++) { x.beginPath(); x.moveTo(140 + i * 17, 130); x.lineTo(140 + i * 17, 320); x.stroke(); }
  if (antes) { x.fillStyle = "rgba(90,80,60,.6)"; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(140 + Math.random() * 360, 130 + Math.random() * 190, 3 + Math.random() * 7, 0, 7); x.fill(); } }
  x.fillStyle = "rgba(0,0,0,.5)"; x.fillRect(0, 420, 640, 60); x.fillStyle = "#fff"; x.font = "bold 26px sans-serif"; x.fillText(p ? `${p.l}: ${valTxt(p, valorPar(p, S.draft.med) || "—")} (ejemplo)` : (antes ? "ANTES" : "DESPUÉS") + " · Serpentín (ejemplo)", 20, 460);
  S.draft.fotos.push(p ? { src: c.toDataURL("image/jpeg", 0.7), lbl: p.l, param } : { src: c.toDataURL("image/jpeg", 0.7), lbl: antes ? "Antes" : "Después" }); rerender();
}
function initFirma() {
  const c = $("#firma"), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = r.width * dpr; c.height = r.height * dpr;
  const x = c.getContext("2d"); x.scale(dpr, dpr); x.lineWidth = 2.4; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#0F2A44";
  if (S.draft.firma) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0, r.width, r.height); im.src = S.draft.firma; }
  else { x.fillStyle = "#B5C0C8"; x.font = "14px sans-serif"; x.textAlign = "center"; x.fillText("Firme aquí con el dedo o el mouse", r.width / 2, r.height / 2 + 5); }
  let d = false, first = !S.draft.firma; const p = (e) => { const b = c.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  c.onpointerdown = (e) => { if (first) { x.clearRect(0, 0, r.width, r.height); first = false; } d = true; c.setPointerCapture(e.pointerId); const q = p(e); x.beginPath(); x.moveTo(q.x, q.y); };
  c.onpointermove = (e) => { if (!d) return; const q = p(e); x.lineTo(q.x, q.y); x.stroke(); };
  c.onpointerup = c.onpointercancel = () => { if (d) { d = false; S.draft.firma = c.toDataURL("image/png"); } };
}
function clearFirma() { S.draft.firma = null; rerender(); }
async function finishSrv() {
  const d = S.draft, f = faltante(d);
  if (f) { toast(f.msg); d.step = 1; render("pop"); return; }
  const ev = evalMeds(d.params, d.med);
  if (Object.values(ev).includes("falla")) d.resultado = "falla";
  if (d.resultado === "falla" && !d.obs.trim()) { toast("Describe la falla en las observaciones"); return; }
  const mediciones = {};
  d.params.forEach((p) => { const v = valorPar(p, d.med); if (v !== "") mediciones[p.k] = v; });
  const fotos = d.fotos.filter((x) => !x.param || mediciones[x.param] !== undefined); // foto de un parámetro sin valor: no va al informe
  if (!d.firma && !(await confirmar("El cliente no ha firmado. ¿Guardar el informe sin firma?", "Guardar sin firma"))) return;
  const now = new Date();
  const s = { id: d.id, empresa_id: S.empresaId, equipo_id: d.equipo_id, tecnico_id: S.uid, tecnico_nombre: S.nombre, fecha: iso(today()), hora: now.toTimeString().slice(0, 5), tipo: d.tipo, resultado: d.resultado || "operativo",
    items: d.items, checks: d.checks, mediciones, evaluacion: ev, plantilla_id: d.plantilla_id, plantilla_version: d.plantilla_version, _params: d.params,
    observaciones: d.obs.trim() || "Sin observaciones.", firmante: d.firmante.trim(), firma: d.firma, fotos };
  await saveServicio(s);
  S.draft = null;
  S.stack = [S.stack[0], { n: "informe", a: s.id }]; render("push");
  toast(S.mode === "demo" ? "Informe generado" : navigator.onLine ? "Informe guardado; enviándolo…" : "Guardado en el teléfono: se enviará al recuperar señal");
}

/* ----- informe ----- */
const urlCache = new Map();
function reportHTML(s) {
  const e = eqById(s.equipo_id) || { codigo: "?", tipo: "split" }, t = tipoOf(e), c = cliById(e.cliente_id), emp = DB.empresa || {};
  const prev = srvOf(e.id).filter((x) => x.id !== s.id && (x.fecha < s.fecha || (x.fecha === s.fecha && (x.numero || 1e9) < (s.numero || 1e9))))[0];
  const items = s.items && s.items.length ? s.items : t.items;
  return `<div class="rep">
   <div class="top"><div><div class="logo"><i></i>${esc(emp.nombre || "")}</div><div style="color:#778;margin-top:3px">${emp.ruc ? "RUC " + esc(emp.ruc) : ""}${emp.telefono ? " · " + esc(emp.telefono) : ""}</div></div>
    <div style="text-align:right"><h3>Informe de servicio ${esc(String(s.tipo || "").toLowerCase())}</h3><div><b>${infNum(s)}</b> · ${fdate(s.fecha)} ${esc(s.hora || "")}</div></div></div>
   <div class="g2"><table><tr><th colspan="2">Cliente</th></tr><tr><td>Razón social</td><td>${esc(c.nombre)}</td></tr><tr><td>Dirección</td><td>${esc(c.direccion || "—")}</td></tr><tr><td>Contacto</td><td>${esc(c.contacto || "—")}</td></tr></table>
    <table><tr><th colspan="2">Equipo ${esc(e.codigo)}</th></tr><tr><td>Tipo</td><td>${esc(t.n)} ${esc(e.capacidad || "")}</td></tr><tr><td>Marca / modelo</td><td>${esc([e.marca, e.modelo].filter(Boolean).join(" ") || "—")}</td></tr><tr><td>Ubicación</td><td>${esc(e.ubicacion || "—")}</td></tr><tr><td>Refrigerante</td><td>${esc(e.refrigerante || "—")}</td></tr></table></div>
   <h4>Actividades realizadas</h4><table>${items.map((it, i) => `<tr><td>${esc(it)}</td><td style="width:70px">${s.checks && s.checks[i] ? '<span class="okc">✓ Hecho</span>' : '<span class="badc">✗ No</span>'}</td></tr>`).join("")}</table>
   ${parametrosHTML(s, prev)}
   ${(s.fotos || []).some((f) => !f.param) ? `<h4>Registro fotográfico</h4><div class="ph">${s.fotos.filter((f) => !f.param).map((f) => figura(f, f.lbl)).join("")}</div>` : ""}
   <h4>Observaciones</h4><div>${esc(s.observaciones || "—")}</div>
   <div style="margin-top:8px">Estado del equipo al terminar: ${s.resultado === "falla" ? '<b class="badc">Con falla</b>' : '<b class="okc">Operativo</b>'}</div>
   <div class="sign"><div>${esc(s.tecnico_nombre || "")}<br>Técnico responsable</div><div>${s.firma && FIRMA_RE.test(s.firma) ? `<img src="${esc(s.firma)}" alt="">` : s.firma === undefined ? `<i style="color:#9aa">…</i><br>` : `<i style="color:#9aa">Sin firma</i><br>`}${esc(s.firmante || "")}<br>Recibido por el cliente</div></div>
   <div class="foot"><div>Próximo mantenimiento preventivo: <b>${fdate(REINICIA_PREVENTIVO.includes(s.tipo) ? addMonths(parseISO(s.fecha), e.frecuencia_meses || 3) : estado(e).prox)}</b><br>Escanee el QR para ver el historial completo del equipo.<br>Generado con MantenQR</div>${qrSvg(qrText(e))}</div></div>`;
}
const figura = (f, cap) => `<figure style="margin:0"><img ${f.src ? `src="${f.src}"` : `data-path="${esc(f.path)}" src="${urlCache.get(f.path) || "data:image/gif;base64,R0lGODlhAQABAAAAACw="}"`} alt=""><figcaption>${esc(cap)}</figcaption></figure>`;
// Parámetros con su criterio de aceptación (el de la versión de la plantilla que se usó ese día) y su evidencia
function parametrosHTML(s, prev) {
  const med = s.mediciones || {}, pm = (prev && prev.mediciones) || {}, pl = plOf(s);
  if (!pl) { // informes anteriores a las plantillas
    const ks = Object.keys(med).filter((k) => med[k] !== "" && med[k] != null);
    return ks.length ? `<h4>Mediciones</h4><table><tr><th>Parámetro</th><th>Actual</th><th>Anterior</th></tr>${ks.map((k) => { const m = MED[k] || { l: k, u: "" }; return `<tr><td>${esc(m.l)}</td><td><b>${esc(valTxt(m, med[k]))}</b></td><td>${pm[k] ? esc(valTxt(m, pm[k])) : "—"}</td></tr>`; }).join("")}</table>` : "";
  }
  const ps = pl.parametros.filter((p) => med[p.k] != null && med[p.k] !== "");
  if (!ps.length) return "";
  const ev = s.evaluacion || evalMeds(pl.parametros, med), con = ps.filter((p) => EST[ev[p.k]]);
  const n = (st) => con.filter((p) => ev[p.k] === st).length, nObs = n("obs"), nF = n("falla");
  const fotos = (s.fotos || []).filter((f) => f.param);
  return `<h4>Parámetros${pl.nombre ? ` · criterio «${esc(pl.nombre)}» v${s.plantilla_version || 1}` : ""}</h4>
   ${con.length ? `<div class="evres ${nF ? "bad" : nObs ? "warn" : "ok"}">${n("ok")} de ${con.length} parámetros dentro de lo aceptable${nObs ? ` · ${nObs} observación${nObs === 1 ? "" : "es"}` : ""}${nF ? ` · ${nF} falla${nF === 1 ? "" : "s"}` : ""}</div>` : ""}
   <table><tr><th>Parámetro</th><th>Valor</th><th>Aceptable</th><th>Resultado</th><th>Anterior</th></tr>${ps.map((p) => { const e = EST[ev[p.k]];
     return `<tr><td>${esc(p.l)}${fotos.some((f) => f.param === p.k) ? ' <span title="Con foto">📷</span>' : ""}</td><td><b>${esc(valTxt(p, med[p.k]))}</b></td><td>${esc(rangoTxt(p))}</td><td>${e ? `<span class="${e[1]}">${e[0]}</span>` : "—"}</td><td>${pm[p.k] ? esc(valTxt(p, pm[p.k])) : "—"}</td></tr>`; }).join("")}</table>
   ${fotos.length ? `<h4>Evidencia de los parámetros</h4><div class="ph">${fotos.map((f) => { const p = pl.parametros.find((x) => x.k === f.param); return figura(f, p ? `${p.l}: ${valTxt(p, med[p.k] ?? "—")}` : f.lbl); }).join("")}</div>` : ""}`;
}
async function hydrate(root) {
  if (S.mode !== "cloud") return;
  const imgs = [...root.querySelectorAll("img[data-path]")];
  const need = [...new Set(imgs.map((i) => i.dataset.path).filter((p) => !urlCache.has(p)))];
  if (need.length && navigator.onLine) {
    const { data } = await sb.storage.from("evidencias").createSignedUrls(need, 3600 * 6);
    (data || []).forEach((d) => { if (d.signedUrl) urlCache.set(d.path, d.signedUrl); });
  }
  imgs.forEach((i) => { const u = urlCache.get(i.dataset.path); if (u) i.src = u; });
  await Promise.all(imgs.map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); }))));
}
async function loadFirma(s) {
  if (S.mode !== "cloud" || s._pending || s.firma !== undefined || !navigator.onLine) return false;
  const { data } = await sb.from("servicios").select("firma").eq("id", s.id).single();
  const x = DB.servicios.find((y) => y.id === s.id); if (x) x.firma = data ? data.firma : null;
  return true;
}
SCR.informe = (id) => {
  const s = srvById(id);
  if (!s) return { t: "Informe", h: `<div class="empty">Informe no encontrado</div>` };
  return { t: infNum(s), h: `
   ${s._error ? `<button class="card pad row" style="background:var(--badbg);margin-bottom:12px;width:100%;text-align:left" onclick="outboxSheet()">${ic("off")}<div class="grow" style="font-size:13px"><b>El servidor rechazó este informe:</b> ${esc(s._error)}<br>Toca para reintentar o descartarlo.</div></button>` : s._pending ? `<div class="card pad row" style="background:var(--warnbg);margin-bottom:12px">${ic(navigator.onLine ? "refresh" : "off")}<div class="grow" style="font-size:13px">Guardado en este teléfono. ${navigator.onLine ? "Se está enviando…" : "Se enviará cuando haya señal."} El número se asigna al sincronizar.</div></div>` : ""}
   <div class="rep-wrap" id="repwrap">${reportHTML(s)}</div>
   <div class="btns mt"><button class="btn pri" onclick="busy(this,()=>printRep('${id}'))">${ic("dl")} Descargar PDF</button>
    <button class="btn sec2" onclick="shareRep('${id}')">${ic("share")} Compartir</button></div>`,
   after() {
     const w = $("#repwrap"); hydrate(w).catch(() => {});
     loadFirma(s).then((ch) => { const cur = S.stack[S.stack.length - 1]; if (ch && cur.n === "informe" && cur.a === id) { w.innerHTML = reportHTML(srvById(id)); hydrate(w).catch(() => {}); } }).catch(() => {});
   } };
};
async function printRep(id) {
  const s = srvById(id); await loadFirma(s).catch(() => {});
  const pa = $("#print-area"); pa.innerHTML = reportHTML(srvById(id));
  await hydrate(pa).catch(() => {});
  window.print();
}
function shareRep(id) {
  const s = srvById(id), e = eqById(s.equipo_id) || {};
  const txt = `Informe ${infNum(s)} · ${tipoOf(e).n} ${e.capacidad || ""} (${e.codigo}) · ${cliById(e.cliente_id).nombre} · ${fdate(s.fecha)}` + (S.mode === "cloud" && !s._pending ? `\nVer informe: ${APP_URL}#/i/${s.id}` : "");
  compartir("Informe " + infNum(s), txt);
}

SCR.historial = () => {
  const f = norm(S.srvFilter);
  const l = allSrv().filter((s) => { if (!f) return true; const e = eqById(s.equipo_id) || {}; return norm([infNum(s), e.codigo, cliById(e.cliente_id).nombre, s.tecnico_nombre, e.ubicacion].join(" ")).includes(f); }).sort(sortSrv).slice(0, 200);
  return { t: "Informes", h: `
   ${DB.outbox.length ? `<div class="card pad row" style="margin-bottom:12px"><div class="ico" style="background:var(--warnbg);color:var(--warn)">${ic("refresh")}</div><div class="grow"><div class="t1">${DB.outbox.length} por enviar</div><div class="t2" style="white-space:normal">${S.syncErr ? esc(S.syncErr) : navigator.onLine ? "Se envían solos" : "Sin conexión: se enviarán solos"}</div></div><button class="btn sm pri" onclick="busy(this,()=>sync(true))">Enviar</button></div>` : ""}
   <div class="search">${ic("doc", 18)}<input placeholder="Buscar por N.º, equipo, cliente, técnico…" value="${esc(S.srvFilter)}" oninput="S.srvFilter=this.value;filterSrv()"></div><div class="mt"></div>
   ${listOr(l.map(srvItem), "Aún no hay informes")}` };
};
function filterSrv() { const i0 = $(".search input"), pos = i0.selectionStart; rerender(); const i = $(".search input"); i.focus(); i.setSelectionRange(pos, pos); }

/* ----- administrador ----- */
SCR.panel = () => {
  const T = today(), mes = iso(T).slice(0, 7), srv = allSrv(), eqs = DB.equipos.filter((e) => e.activo !== false);
  const delMes = srv.filter((s) => s.fecha.startsWith(mes)).length;
  const est = eqs.map(estado), venc = est.filter((x) => x.k === "bad").length, prox = est.filter((x) => x.k === "warn").length, sinh = est.filter((x) => x.k === "info").length;
  const cumpl = eqs.length ? Math.round(100 * (eqs.length - venc - sinh) / eqs.length) : 0;
  const weeks = [...Array(6)].map((_, i) => { const a = addDays(T, -7 * (5 - i) - 6), b = addDays(T, -7 * (5 - i)); return { l: fshort(b), n: srv.filter((s) => { const d = parseISO(s.fecha); return d >= a && d <= b; }).length }; });
  const mx = Math.max(1, ...weeks.map((w) => w.n));
  const urg = eqs.filter((e) => estado(e).k === "bad" || estado(e).k === "warn").sort((a, b) => estado(a).d - estado(b).d).slice(0, 8);
  const hoy = iso(T), tecs = DB.miembros.filter((m) => m.activo && m.rol === "tecnico");
  if (!eqs.length) return { t: "Panel", h: `
   <div class="hero"><div class="sm">${esc(DB.empresa ? DB.empresa.nombre : "")}</div><div class="big">Bienvenido a MantenQR</div><div class="sm">Configura tu empresa en 3 pasos</div></div>
   <div class="card list mt">
    ${[["1. Registra tus clientes", "Los locales donde atiendes equipos", "bldg", "go('clientes')", DB.clientes.length], ["2. Carga los equipos", "Uno por uno o desde Excel", "box", "go('importar')", eqs.length], ["3. Crea las cuentas de tu equipo", "Técnicos y supervisores, con usuario y contraseña", "team", "go('usuarios')", tecs.length > 0]]
      .map(([a, b, i, f, done]) => `<button class="item" onclick="${f}"><div class="ico" style="${done ? "background:var(--okbg);color:var(--ok)" : ""}">${ic(done ? "check" : i)}</div><div class="grow"><div class="t1">${a}</div><div class="t2">${b}</div></div><span class="chev">${ic("chev", 18)}</span></button>`).join("")}</div>` };
  return { t: "Panel", right: `<button class="iconbtn" onclick="busy(this,()=>refresh())" aria-label="Actualizar">${ic("refresh", 20)}</button>`, h: `
  <div class="hero"><div class="sm">${esc(DB.empresa ? DB.empresa.nombre : "")}</div><div class="big">${cumpl}% al día</div><div class="sm">de los equipos tienen su preventivo vigente</div></div>
  <div class="kpis mt">
   <div class="card kpi"><div class="n">${delMes}</div><div class="l">Informes este mes</div></div>
   <div class="card kpi" onclick="tab('agenda')" style="cursor:pointer"><div class="n" style="color:var(--bad)">${venc}</div><div class="l">Preventivos vencidos</div></div>
   <div class="card kpi" onclick="tab('agenda')" style="cursor:pointer"><div class="n" style="color:var(--warn)">${prox}</div><div class="l">Vencen en 14 días</div></div>
   <div class="card kpi"><div class="n">${eqs.length}</div><div class="l">Equipos en ${DB.clientes.length} cliente${DB.clientes.length === 1 ? "" : "s"}</div></div></div>
  <div class="sec row" style="justify-content:space-between">Indicadores <small style="font-weight:500;text-transform:none;letter-spacing:0">Toca uno para ver cómo se calcula</small></div>
  <div class="kpis">${indicadores().map((x) => `<button class="card kpi ind ${x.k}" onclick="indSheet('${x.id}')"><div class="row" style="justify-content:space-between"><span class="l">${x.n}</span><i class="sem"></i></div><div class="n">${x.v}</div><div class="l">${x.sub}</div></button>`).join("")}</div>
  ${repAbiertasHTML()}
  <div class="sec">Informes por semana</div>
  <div class="card pad"><div class="bars">${weeks.map((w) => `<div><span style="font-weight:650;color:var(--ink)">${w.n}</span><b style="height:${w.n / mx * 62 + 3}px"></b>${w.l}</div>`).join("")}</div></div>
  <div class="sec">Requieren atención</div>
  ${listOr(urg.map((e) => eqItem(e)), "Todo al día")}
  <div class="sec">Técnicos hoy</div>
  ${listOr(tecs.map((t) => { const v = DB.visitas.filter((x) => x.tecnico_id === t.user_id && x.fecha === hoy && x.estado !== "cancelada"), h = v.filter((x) => x.estado === "hecho").length;
    return `<div class="item"><div class="ico" style="border-radius:50%;font-weight:700;font-size:13px">${esc(iniciales(t.nombre))}</div><div class="grow"><div class="t1">${esc(t.nombre)}</div><div class="t2">${v.length ? `${h}/${v.length} visitas de hoy` : "Sin visitas hoy"}</div></div>${v.length ? `<span class="pill ${h === v.length ? "ok" : "warn"}">${h === v.length ? "Completo" : "En curso"}</span>` : ""}</div>`; }), "Sin técnicos")}` };
};
/* Indicadores con semáforo (metas de referencia del diagnóstico de mantenimiento) */
const IND = {
  disp: { n: "Disponibilidad", f: "Equipos operativos ÷ equipos activos", meta: "Verde ≥ 90 % · ámbar 80–89 % · rojo < 80 %", por: "Un equipo deja de estar disponible cuando un técnico lo reporta con falla o cuando está en un taller externo." },
  prev: { n: "Preventivo al día", f: "Equipos con su preventivo vigente ÷ equipos activos", meta: "Verde ≥ 90 % · ámbar 70–89 % · rojo < 70 %", por: "Se vence cuando pasa la frecuencia del equipo (p. ej. cada 3 meses) sin un servicio registrado. Los equipos sin historial cuentan como no vigentes." },
  corr: { n: "Índice de correctivo", f: "Servicios correctivos ÷ total de servicios (últimos 90 días)", meta: "Verde ≤ 5 % · ámbar 6–10 % · rojo > 10 %", por: "Si sube, el preventivo no está evitando las fallas: revisa frecuencias y checklists." },
  fuera: { n: "Parámetros fuera de rango", f: "Parámetros que no cumplen el criterio de tu plantilla ÷ parámetros medidos que tienen criterio (últimos 90 días)", meta: "Verde ≤ 5 % · ámbar 6–15 % · rojo > 15 %", por: "Muestra equipos que trabajan fuera de su punto óptimo aunque todavía no fallen: es una alerta temprana para anticipar correctivos. Los criterios se configuran en Más → Plantillas." },
  rep: { n: "Taller externo", f: "Reparaciones abiertas cuyo retorno estimado ya pasó", meta: "Verde: ninguna con retraso · rojo: una o más", por: "Cada envío a taller lleva una fecha estimada de retorno. Aquí ves cuáles se pasaron para reclamar al proveedor." },
};
function indicadores() {
  const T = today(), eqs = DB.equipos.filter((e) => e.activo !== false), n = eqs.length || 1;
  const op = eqs.filter((e) => (e.condicion || "operativo") === "operativo").length, disp = Math.round(100 * op / n);
  const vig = eqs.filter((e) => ["ok", "warn"].includes(estado(e).k)).length, prev = Math.round(100 * vig / n);
  const desde = iso(addDays(T, -90)), srv = allSrv().filter((x) => x.fecha >= desde), nc = srv.filter((x) => x.tipo === "Correctivo").length, corr = srv.length ? Math.round(100 * nc / srv.length) : 0;
  const ab = (DB.reparaciones || []).filter((r) => !r.retornado && eqById(r.equipo_id)), tarde = ab.filter((r) => repEstado(r).k === "bad").length;
  const cerr = (DB.reparaciones || []).filter((r) => r.retornado), prom = cerr.length ? Math.round(cerr.reduce((a, r) => a + (parseISO(r.retornado) - parseISO(r.enviado)) / DAY, 0) / cerr.length) : null;
  const evs = srv.flatMap((x) => Object.values(x.evaluacion || {})).filter((x) => EST[x]), nfu = evs.filter((x) => x !== "ok").length, fu = evs.length ? Math.round(100 * nfu / evs.length) : 0;
  const sem = (v, g, a, inv) => (inv ? (v <= g ? "ok" : v <= a ? "warn" : "bad") : v >= g ? "ok" : v >= a ? "warn" : "bad");
  return [
    { id: "disp", n: IND.disp.n, v: disp + "%", k: sem(disp, 90, 80), sub: `${op} de ${eqs.length} operativos` },
    { id: "prev", n: IND.prev.n, v: prev + "%", k: sem(prev, 90, 70), sub: `${vig} de ${eqs.length} vigentes` },
    { id: "corr", n: IND.corr.n, v: srv.length ? corr + "%" : "—", k: srv.length ? sem(corr, 5, 10, true) : "info", sub: `${nc} de ${srv.length} servicios (90 d)` },
    { id: "fuera", n: IND.fuera.n, v: evs.length ? fu + "%" : "—", k: evs.length ? sem(fu, 5, 15, true) : "info", sub: `${nfu} de ${evs.length} parámetros (90 d)` },
    { id: "rep", n: IND.rep.n, v: String(tarde), k: tarde ? "bad" : "ok", sub: `con retraso · ${ab.length} en taller${prom != null ? ` · prom. ${prom} d` : ""}` },
  ];
}
function indSheet(id) {
  const d = IND[id], x = indicadores().find((i) => i.id === id);
  openSheet(`<h3 style="margin:0 0 4px">${d.n}: <span style="color:${color[x.k]}">${x.v}</span></h3><div class="t2" style="margin-bottom:12px">${esc(x.sub)}</div>
   <dl class="kv"><dt>Cálculo</dt><dd>${d.f}</dd><dt>Metas</dt><dd>${d.meta}</dd></dl><p style="font-size:13.5px;color:var(--muted)">${d.por}</p>
   <button class="btn sec2" onclick="closeSheet()">Entendido</button>`);
}
function repAbiertasHTML() {
  const ab = (DB.reparaciones || []).filter((r) => !r.retornado && eqById(r.equipo_id)).sort((a, b) => a.retorno_estimado.localeCompare(b.retorno_estimado));
  const fal = DB.equipos.filter((e) => e.activo !== false && e.condicion === "falla");
  if (!ab.length && !fal.length) return "";
  return `<div class="sec">Equipos fuera de servicio</div>${listOr(ab.map((r) => { const e = eqById(r.equipo_id), re = repEstado(r);
    return `<button class="item" onclick="go('equipo','${e.id}')"><div class="dot" style="background:${color[re.k]}"></div><div class="grow"><div class="t1">${esc(e.codigo)} · ${esc(r.proveedor)}</div><div class="t2">${esc(cliById(e.cliente_id).nombre)} · retorno ${fshort(r.retorno_estimado)}</div></div><span class="pill ${re.k}">${re.t}</span></button>`; })
    .concat(fal.map((e) => eqItem(e))), "")}`;
}
SCR.agenda = () => {
  const T = today(), hoy = iso(T), lim = addDays(T, 30);
  const prog = DB.visitas.filter((v) => v.estado === "pendiente" && eqById(v.equipo_id)).sort((a, b) => a.fecha.localeCompare(b.fecha) || String(a.hora).localeCompare(String(b.hora)));
  const porProg = DB.equipos.filter((e) => e.activo !== false && e.condicion !== "reparacion" && estado(e).prox <= lim && !prog.some((v) => v.equipo_id === e.id)).sort((a, b) => estado(a).d - estado(b).d);
  const byDay = {}; prog.forEach((v) => (byDay[v.fecha < hoy ? "atrasadas" : v.fecha] ||= []).push(v));
  const dayTitle = (k) => (k === "atrasadas" ? "Atrasadas" : k === hoy ? "Hoy" : fdate(k, { weekday: "long", day: "numeric", month: "long" }));
  return { t: "Agenda", h: `
   <div class="sec">Visitas programadas</div>
   ${prog.length ? Object.keys(byDay).sort((a, b) => (a === "atrasadas" ? -1 : b === "atrasadas" ? 1 : a.localeCompare(b))).map((k) => `<div class="t2" style="margin:12px 6px 6px;font-weight:650;text-transform:capitalize;color:${k === "atrasadas" ? "var(--bad)" : "var(--muted)"}">${dayTitle(k)}</div>
     <div class="card list">${byDay[k].map((v) => { const e = eqById(v.equipo_id), m = miembro(v.tecnico_id);
       return `<button class="item" onclick="visitaSheet('${v.id}')"><div style="width:46px;font-weight:700;font-size:14px;text-align:center">${esc(v.hora || "—")}</div>
        <div class="grow"><div class="t1">${esc(e.codigo)} · ${esc(tipoOf(e).n)} ${esc(e.capacidad || "")}</div><div class="t2">${esc(cliById(e.cliente_id).nombre)} · ${esc(m ? m.nombre : "Sin técnico")}${k === "atrasadas" ? " · " + fshort(v.fecha) : ""}</div></div><span class="chev">${ic("chev", 18)}</span></button>`; }).join("")}</div>`).join("") : `<div class="card"><div class="empty">No hay visitas programadas</div></div>`}
   <div class="sec">Por programar (próximos 30 días)</div>
   ${listOr(porProg.map((e) => { const st = estado(e); return `<div class="item"><div class="dot" style="background:${color[st.k]}"></div>
     <div class="grow" onclick="go('equipo','${e.id}')" style="cursor:pointer"><div class="t1">${esc(e.codigo)} · ${esc(tipoOf(e).n)} ${esc(e.capacidad || "")}</div><div class="t2">${esc(cliById(e.cliente_id).nombre)} · ${st.k === "ok" ? fdate(st.prox) : st.t}</div></div>
     <button class="pill info" onclick="visitaForm('${e.id}')">Programar</button></div>`; }), "Nada pendiente en los próximos 30 días")}` };
};
function visitaForm(eqId, visitaId) {
  const e = eqById(eqId), v = visitaId ? DB.visitas.find((x) => x.id === visitaId) : null;
  const tecs = DB.miembros.filter((m) => m.activo);
  const st = estado(e), def = v ? v.fecha : iso(st.prox > today() ? st.prox : today());
  openSheet(`<h3 style="margin:0 0 4px">${v ? "Reprogramar" : "Programar"} ${esc(e.codigo)}</h3><div class="t2" style="margin-bottom:12px">${esc(tipoOf(e).n)} ${esc(e.capacidad || "")} · ${esc(cliById(e.cliente_id).nombre)}</div>
   <div class="field"><label>Técnico</label><select class="input" id="v_tec">${tecs.map((t) => `<option value="${t.user_id}" ${v && v.tecnico_id === t.user_id ? "selected" : ""}>${esc(t.nombre)}${t.rol !== "tecnico" ? ` (${ROL[t.rol].toLowerCase()})` : ""}</option>`).join("")}</select></div>
   <div class="btns"><div class="field" style="flex:1"><label>Fecha</label><input class="input" type="date" id="v_fecha" value="${def}"></div><div class="field" style="flex:1"><label>Hora</label><input class="input" type="time" id="v_hora" value="${esc(v ? v.hora : "09:00")}"></div></div>
   <button class="btn pri" onclick="busy(this,()=>saveVisita('${eqId}',${v ? `'${v.id}'` : "null"}))">${ic("check")} Guardar</button>`);
}
async function saveVisita(eqId, id) {
  const row = { equipo_id: eqId, tecnico_id: $("#v_tec").value, fecha: $("#v_fecha").value, hora: $("#v_hora").value, estado: "pendiente" };
  if (!row.fecha) return toast("Elige una fecha");
  if (id) row.id = id;
  await save("visitas", row);
  closeSheet(); rerender(); toast("Visita programada para " + (miembro(row.tecnico_id) || {}).nombre);
}
function visitaSheet(id) {
  const v = DB.visitas.find((x) => x.id === id), e = eqById(v.equipo_id);
  openSheet(`<h3 style="margin:0 0 4px">${esc(e.codigo)} · ${fdate(v.fecha)} ${esc(v.hora || "")}</h3><div class="t2" style="margin-bottom:14px">${esc(cliById(e.cliente_id).nombre)} · ${esc((miembro(v.tecnico_id) || {}).nombre || "Sin técnico")}</div>
   <div class="card list"><button class="item" onclick="go('equipo','${e.id}')"><div class="ico">${ic("box")}</div><div class="grow"><div class="t1">Ver equipo</div></div></button>
    <button class="item" onclick="visitaForm('${e.id}','${id}')"><div class="ico">${ic("cal")}</div><div class="grow"><div class="t1">Reprogramar o cambiar técnico</div></div></button>
    <button class="item" onclick="busy(this,()=>delVisita('${id}'))"><div class="ico" style="background:var(--badbg);color:var(--bad)">${ic("trash")}</div><div class="grow"><div class="t1">Cancelar visita</div></div></button></div>`);
}
async function delVisita(id) { await removeRow("visitas", id); closeSheet(); rerender(); toast("Visita cancelada"); }

SCR.mas = () => ({ t: "Más", h: `
  <div class="card list">
   ${[["Clientes", `${DB.clientes.length} cliente${DB.clientes.length === 1 ? "" : "s"} · acceso al portal`, "bldg", "go('clientes')"],
      ["Usuarios", `${DB.miembros.filter((m) => m.activo).length} activo(s) · cuentas de tu equipo`, "team", "go('usuarios')"],
      ["Importar equipos desde Excel", "Carga masiva con plantilla", "sheet", "go('importar')"],
      ["Imprimir etiquetas QR", "Hoja A4 lista para pegar", "print", "go('etiquetas')"],
      ["Exportar informes a Excel", "Todos los servicios registrados", "dl", "busy(this,exportar)"],
      esAdmin() && ["Datos de la empresa", "Nombre, RUC y teléfono del informe", "edit", "go('empresa')"],
      esAdmin() && ["Codificación de equipos", Object.keys((DB.empresa || {}).prefijos || {}).length ? "Por familia: " + Object.values(DB.empresa.prefijos).slice(0, 3).join(", ") + "…" : "Todos como EQ-0001 · activar por familia", "qr", "go('codificacion')"],
      ["Plantillas de mantenimiento", `${Object.values(TIPOS).filter((t) => t.activo).length} tipos de equipo · tareas, parámetros y criterios`, "check", "S.pl=null;go('plantillas')"]]
     .filter(Boolean).map(([a, b, i, f]) => `<button class="item" onclick="${f}"><div class="ico">${ic(i)}</div><div class="grow"><div class="t1">${a}</div><div class="t2">${b}</div></div><span class="chev">${ic("chev", 18)}</span></button>`).join("")}
  </div>
  <div class="card list mt">${installItem()}${cuentaItems()}</div>` });
const cuentaTxt = () => (S.usuario ? `Usuario ${S.usuario} · empresa ${(DB.empresa || {}).slug || ""}` : S.email);
function cuentaItems() {
  return S.mode === "demo"
    ? `<button class="item" onclick="logout()"><div class="ico">${ic("swap")}</div><div class="grow"><div class="t1">Cambiar de rol / salir de la demo</div><div class="t2">Ver como técnico, administrador o cliente</div></div></button>
       <button class="item" onclick="resetDemo()"><div class="ico" style="background:var(--badbg);color:var(--bad)">${ic("refresh")}</div><div class="grow"><div class="t1">Reiniciar datos de demo</div></div></button>`
    : `<button class="item" onclick="busy(this,()=>refresh())"><div class="ico">${ic("refresh")}</div><div class="grow"><div class="t1">Actualizar datos</div><div class="t2">Última carga: ${S.lastLoad ? new Date(S.lastLoad).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" }) : "—"}</div></div></button>
       <button class="item" onclick="askNewPassword()"><div class="ico">${ic("key")}</div><div class="grow"><div class="t1">Cambiar contraseña</div></div></button>
       <button class="item" onclick="logout()"><div class="ico" style="background:var(--badbg);color:var(--bad)">${ic("logout")}</div><div class="grow"><div class="t1">Cerrar sesión</div><div class="t2">${esc(cuentaTxt())}</div></div></button>`;
}
function resetDemo() { localStorage.removeItem(DEMO_KEY); enterDemo(S.role); toast("Datos de demo reiniciados"); }

SCR.clientes = () => ({ t: "Clientes", right: `<button class="iconbtn" onclick="clienteForm()" aria-label="Nuevo">${ic("plus", 22)}</button>`, h:
  listOr(DB.clientes.map((c) => `<button class="item" onclick="go('cliente','${c.id}')"><div class="ico">${ic("bldg")}</div>
   <div class="grow"><div class="t1">${esc(c.nombre)}</div><div class="t2">${DB.equipos.filter((e) => e.cliente_id === c.id).length} equipos${c.contacto ? " · " + esc(c.contacto) : ""}</div></div><span class="chev">${ic("chev", 18)}</span></button>`),
   `Aún no hay clientes.<br><br><button class="btn pri" style="width:auto;margin:0 auto" onclick="clienteForm()">${ic("plus")} Nuevo cliente</button>`) });
SCR.cliente = (id) => {
  const c = DB.clientes.find((x) => x.id === id); if (!c) return { t: "Cliente", h: `<div class="empty">No encontrado</div>` };
  const n = DB.equipos.filter((e) => e.cliente_id === id).length;
  return { t: c.nombre, right: `<button class="iconbtn" onclick="clienteForm('${id}')" aria-label="Editar">${ic("edit", 20)}</button>`, h: `
   <div class="card pad"><dl class="kv"><dt>RUC</dt><dd>${esc(c.ruc || "—")}</dd><dt>Dirección</dt><dd>${esc(c.direccion || "—")}</dd><dt>Contacto</dt><dd>${esc(c.contacto || "—")}</dd><dt>Teléfono</dt><dd>${esc(c.telefono || "—")}</dd><dt>Correo</dt><dd>${esc(c.email || "—")}</dd></dl></div>
   <div class="btns mt"><button class="btn sec2" onclick="S.cli='${id}';S.filter='';go('equipos')">${ic("box")} ${n} equipos</button><button class="btn sec2" onclick="S.cli='${id}';S.filter='';go('eqform')">${ic("plus")} Equipo</button></div>
   <div class="sec">Accesos al portal del cliente</div>
   <p style="font-size:12.5px;color:var(--muted);margin:0 4px 8px">Ven sus equipos, su estado e informes, sin poder modificar nada.</p>
   ${listOr(DB.cliUsers.filter((u) => u.cliente_id === id).map((u) => `<button class="item" ${esAdmin() ? `onclick="accesoSheet('${u.user_id}')"` : ""}><div class="ico" style="border-radius:50%;font-weight:700;font-size:13px">${esc(iniciales(u.nombre))}</div>
     <div class="grow"><div class="t1">${esc(u.nombre || "—")}</div><div class="t2">Usuario: ${esc(u.usuario || "—")}</div></div>${esAdmin() ? `<span class="chev">${ic("chev", 18)}</span>` : ""}</button>`), "Aún no tiene accesos")}
   ${esAdmin() ? `<button class="btn pri mt" onclick="usuarioForm('cliente','${id}')">${ic("plus")} Crear acceso para el cliente</button>` : ""}
   <button class="btn danger mt2" onclick="busy(this,()=>delCliente('${id}'))">${ic("trash")} Eliminar cliente</button>` };
};
function clienteForm(id) {
  const c = id ? DB.clientes.find((x) => x.id === id) : {}; const v = (k) => esc(c[k] || "");
  openSheet(`<h3 style="margin:0 0 12px">${id ? "Editar cliente" : "Nuevo cliente"}</h3>
   <div class="field"><label>Nombre o razón social</label><input class="input" id="c_nombre" value="${v("nombre")}" placeholder="Clínica San Juan"></div>
   <div class="btns"><div class="field" style="flex:1"><label>RUC</label><input class="input" id="c_ruc" value="${v("ruc")}" inputmode="numeric" maxlength="11"></div><div class="field" style="flex:1"><label>Teléfono</label><input class="input" id="c_telefono" value="${v("telefono")}" inputmode="tel"></div></div>
   <div class="field"><label>Dirección</label><input class="input" id="c_direccion" value="${v("direccion")}"></div>
   <div class="field"><label>Persona de contacto</label><input class="input" id="c_contacto" value="${v("contacto")}" placeholder="Ing. Rosa Quispe"></div>
   <div class="field"><label>Correo</label><input class="input" id="c_email" value="${v("email")}" type="email"></div>
   <button class="btn pri" onclick="busy(this,()=>saveCliente(${id ? `'${id}'` : "null"}))">${ic("check")} Guardar</button>`);
}
async function saveCliente(id) {
  const g = (k) => $("#c_" + k).value.trim() || null;
  const row = { nombre: g("nombre"), ruc: g("ruc"), telefono: g("telefono"), direccion: g("direccion"), contacto: g("contacto"), email: g("email") };
  if (!row.nombre) return toast("Escribe el nombre del cliente");
  if (id) row.id = id;
  const c = await save("clientes", row);
  closeSheet();
  const cur = S.stack[S.stack.length - 1];
  if (!id && cur.n !== "eqform") go("cliente", c.id); else rerender();
  toast(id ? "Cliente actualizado" : "Cliente creado");
}
async function delCliente(id) {
  if (DB.equipos.some((e) => e.cliente_id === id)) return toast("Primero elimina o mueve los equipos de este cliente");
  if (!(await confirmar("¿Eliminar este cliente?", "Eliminar", true))) return;
  await removeRow("clientes", id); S.stack.pop(); render("pop"); toast("Cliente eliminado");
}

/* ----- usuarios: las cuentas las crea el administrador (sin correo) ----- */
SCR.usuarios = () => {
  const emp = DB.empresa || {}, activos = DB.miembros.filter((m) => m.activo).length;
  const orden = { admin: 0, supervisor: 1, tecnico: 2 };
  const lista = DB.miembros.slice().sort((a, b) => (b.activo - a.activo) || orden[a.rol] - orden[b.rol] || a.nombre.localeCompare(b.nombre));
  return { t: "Usuarios", right: esAdmin() ? `<button class="iconbtn" onclick="usuarioForm()" aria-label="Nuevo usuario">${ic("plus", 22)}</button>` : "", h: `
  <div class="card pad"><div class="t2" style="white-space:normal">Tu equipo entra en MantenQR con:</div>
   <div class="row" style="justify-content:space-between;margin-top:6px"><div><div style="font-size:12px;color:var(--muted)">Empresa</div><b style="font-size:18px">${esc(emp.slug || "")}</b></div>
   <div style="text-align:right"><div style="font-size:12px;color:var(--muted)">Usuarios activos</div><b style="font-size:18px">${activos}${emp.max_usuarios ? " de " + emp.max_usuarios : ""}</b></div></div>
   ${emp.max_usuarios && activos >= emp.max_usuarios ? `<p style="font-size:12.5px;color:var(--bad);margin:8px 0 0">Llegaste al máximo de usuarios de tu plan. Desactiva uno o mejora tu plan.</p>` : ""}</div>
  ${esAdmin() ? `<button class="btn pri mt" onclick="usuarioForm()">${ic("plus")} Nuevo usuario</button>` : ""}
  <div class="sec">Equipo de trabajo</div>
  ${listOr(lista.map((m) => `<button class="item" ${esAdmin() && m.user_id !== S.uid ? `onclick="miembroSheet('${m.user_id}')"` : ""}><div class="ico" style="border-radius:50%;font-weight:700;font-size:13px;${m.activo ? "" : "opacity:.4"}">${esc(iniciales(m.nombre))}</div>
   <div class="grow"><div class="t1" style="${m.activo ? "" : "opacity:.5"}">${esc(m.nombre)}${m.user_id === S.uid ? " (tú)" : ""}</div><div class="t2">${m.usuario ? "Usuario: " + esc(m.usuario) : "Entra con su correo (dueño)"}</div></div>
   ${m.activo ? `<span class="pill ${m.rol === "admin" ? "info" : m.rol === "supervisor" ? "warn" : "ok"}">${ROL[m.rol]}</span>` : `<span class="pill bad">Sin acceso</span>`}</button>`), "Sin usuarios")}
  <p style="font-size:12.5px;color:var(--muted);margin:12px 4px">Los accesos de tus clientes se crean desde la ficha de cada cliente.</p>` };
};
function usuarioForm(rol, clienteId) {
  const cli = rol === "cliente", c = cli ? DB.clientes.find((x) => x.id === clienteId) : null;
  openSheet(`<h3 style="margin:0 0 4px">${cli ? "Acceso para " + esc(c.nombre) : "Nuevo usuario"}</h3><div class="t2" style="margin-bottom:12px;white-space:normal">Entrará con la empresa <b>${esc(DB.empresa.slug)}</b>, su usuario y la contraseña temporal.</div>
   <div class="field"><label>Nombre y apellido</label><input class="input" id="u_nombre" value="${esc(cli ? c.contacto || "" : "")}" oninput="const u=$('#u_user');if(!u.dataset.edit)u.value=sugerirUsuario(this.value)"></div>
   <div class="field"><label>Usuario</label><input class="input" id="u_user" value="${esc(cli ? sugerirUsuario(c.contacto || "") : "")}" autocapitalize="none" spellcheck="false" maxlength="30" placeholder="ej.: luis.ramirez" oninput="this.dataset.edit=1;this.value=this.value.toLowerCase().replace(/[^a-z0-9._-]/g,'')"></div>
   ${cli ? "" : `<div class="field"><label>Tipo de usuario</label>${["tecnico", "supervisor", "admin"].map((r, i) => `<label class="radio"><input type="radio" name="u_rol" value="${r}" ${i === 0 ? "checked" : ""}><span><b>${ROL[r]}</b><br><small>${ROL_DESC[r]}</small></span></label>`).join("")}</div>`}
   <div class="field"><label>Contraseña temporal</label><input class="input" id="u_pass" value="${claveTemporal()}" autocapitalize="none" spellcheck="false"></div>
   <button class="btn pri" onclick="busy(this,()=>crearUsuario(${cli ? `'${clienteId}'` : "null"}))">${ic("check")} Crear usuario</button>`);
}
async function crearUsuario(clienteId) {
  const nombre = $("#u_nombre").value.trim(), usuario = $("#u_user").value.trim().toLowerCase(), password = $("#u_pass").value;
  const rol = clienteId ? "cliente" : (document.querySelector("input[name=u_rol]:checked") || {}).value;
  if (!nombre) return toast("Escribe el nombre");
  if (!USUARIO_RE.test(usuario)) return toast("Usuario no válido: de 3 a 30 letras minúsculas, números, punto o guion");
  if (password.length < 8) return toast("La contraseña temporal debe tener al menos 8 caracteres");
  let user_id;
  if (S.mode === "cloud") {
    needOnline();
    const data = await llamarUsuarios({ accion: "crear", empresa_id: S.empresaId, nombre, usuario, rol, cliente_id: clienteId, password });
    user_id = data.user_id;
  } else {
    if (DB.miembros.some((m) => m.usuario === usuario) || DB.cliUsers.some((u) => u.usuario === usuario)) return toast(`El usuario «${usuario}» ya existe en tu empresa`);
    user_id = "U" + uuid().slice(0, 8);
  }
  if (clienteId) DB.cliUsers.push({ cliente_id: clienteId, user_id, nombre, usuario });
  else DB.miembros.push({ user_id, nombre, rol, activo: true, usuario });
  await persist(); rerender();
  credenciales(nombre, usuario, password, true);
}
// Llama a la función del servidor «usuarios» y traduce sus errores
async function llamarUsuarios(body) {
  const { data, error } = await sb.functions.invoke("usuarios", { body });
  if (error) {
    let m = null; try { m = await error.context.json(); } catch (e) {}
    if (!m && /failed to send|fetch/i.test(error.message)) throw new Error("No se pudo contactar al servidor de usuarios. ¿Está instalada la función «usuarios»? (ver CONFIGURAR-SERVIDOR.md)");
    throw new Error((m && m.error) || error.message);
  }
  return data;
}
function credenciales(nombre, usuario, password, nuevo) {
  const txt = `Hola ${nombre.split(" ")[0]}: ${nuevo ? "este es tu acceso" : "tu contraseña fue restablecida"} a MantenQR de ${DB.empresa.nombre}.\n1. Abre ${APP_URL} (puedes instalarla como app).\n2. Empresa: ${DB.empresa.slug}\n   Usuario: ${usuario}\n   Contraseña temporal: ${password}\n3. Al entrar te pedirá crear tu propia contraseña.`;
  S.cred = txt;
  openSheet(`<h3 style="margin:0 0 4px">${nuevo ? "Usuario creado" : "Contraseña restablecida"}</h3><div class="t2" style="margin-bottom:12px;white-space:normal">Envíale estos datos a ${esc(nombre)}. La contraseña temporal no se vuelve a mostrar.</div>
   <div class="card pad"><dl class="kv"><dt>Empresa</dt><dd><b>${esc(DB.empresa.slug)}</b></dd><dt>Usuario</dt><dd><b>${esc(usuario)}</b></dd><dt>Contraseña</dt><dd><b>${esc(password)}</b></dd></dl></div>
   <button class="btn pri mt" onclick="compartir('Acceso a MantenQR', S.cred)">${ic("share")} Enviar por WhatsApp u otra app</button>
   <button class="btn sec2 mt" onclick="closeSheet()">Listo</button>`);
}
function miembroSheet(uid) {
  const m = miembro(uid);
  openSheet(`<h3 style="margin:0 0 4px">${esc(m.nombre)}</h3><div class="t2" style="margin-bottom:12px">${ROL[m.rol]} · ${m.usuario ? "usuario " + esc(m.usuario) : "entra con correo"}</div>
   <div class="field"><label>Tipo de usuario</label><div class="tipo-chips" style="margin:0">${["tecnico", "supervisor", "admin"].map((r) => `<button class="chip ${m.rol === r ? "on" : ""}" onclick="busy(this,()=>setMiembro('${uid}',{rol:'${r}'}))">${ROL[r]}</button>`).join("")}</div></div>
   <div class="card list">
    ${m.usuario ? `<button class="item" onclick="busy(this,()=>restablecer('${uid}'))"><div class="ico">${ic("key")}</div><div class="grow"><div class="t1">Restablecer contraseña</div><div class="t2">Genera una temporal para enviársela</div></div></button>` : ""}
    <button class="item" onclick="busy(this,()=>setMiembro('${uid}',{activo:${!m.activo}}))"><div class="ico" style="${m.activo ? "background:var(--badbg);color:var(--bad)" : ""}">${ic(m.activo ? "x" : "check")}</div><div class="grow"><div class="t1">${m.activo ? "Quitar acceso" : "Devolver acceso"}</div><div class="t2">${m.activo ? "Ya no podrá entrar; sus informes se conservan" : "Podrá volver a entrar con su usuario"}</div></div></button></div>`);
}
async function setMiembro(uid, patch) {
  if (S.mode === "cloud") { needOnline(); const { error } = await sb.from("miembros").update(patch).eq("empresa_id", S.empresaId).eq("user_id", uid); if (error) throw error; }
  else if (patch.rol && patch.rol !== "admin" && !DB.miembros.some((m) => m.user_id !== uid && m.rol === "admin" && m.activo)) return toast("La empresa debe tener al menos un administrador activo");
  Object.assign(miembro(uid), patch); await persist(); closeSheet(); rerender(); toast("Cambios guardados");
}
async function restablecer(uid) {
  const u = miembro(uid) || DB.cliUsers.find((x) => x.user_id === uid), password = claveTemporal();
  if (!(await confirmar(`¿Restablecer la contraseña de ${u.nombre}? La actual dejará de funcionar.`, "Restablecer"))) return;
  if (S.mode === "cloud") { needOnline(); await llamarUsuarios({ accion: "clave", empresa_id: S.empresaId, user_id: uid, password }); }
  credenciales(u.nombre, u.usuario, password, false);
}
function accesoSheet(uid) {
  const u = DB.cliUsers.find((x) => x.user_id === uid);
  openSheet(`<h3 style="margin:0 0 4px">${esc(u.nombre)}</h3><div class="t2" style="margin-bottom:12px">Acceso al portal · usuario ${esc(u.usuario || "—")}</div>
   <div class="card list">
    ${u.usuario ? `<button class="item" onclick="busy(this,()=>restablecer('${uid}'))"><div class="ico">${ic("key")}</div><div class="grow"><div class="t1">Restablecer contraseña</div></div></button>` : ""}
    <button class="item" onclick="busy(this,()=>quitarAcceso('${uid}'))"><div class="ico" style="background:var(--badbg);color:var(--bad)">${ic("trash")}</div><div class="grow"><div class="t1">Quitar acceso</div><div class="t2">Ya no podrá ver los equipos ni informes</div></div></button></div>`);
}
async function quitarAcceso(uid) {
  const u = DB.cliUsers.find((x) => x.user_id === uid);
  if (!(await confirmar(`¿Quitar el acceso de ${u.nombre}?`, "Quitar", true))) return accesoSheet(uid);
  if (S.mode === "cloud") { needOnline(); const { error } = await sb.from("cliente_usuarios").delete().eq("cliente_id", u.cliente_id).eq("user_id", uid); if (error) throw error; }
  DB.cliUsers = DB.cliUsers.filter((x) => x.user_id !== uid); await persist(); closeSheet(); rerender(); toast("Acceso quitado");
}

SCR.empresa = () => { const e = DB.empresa || {}; const v = (k) => esc(e[k] || ""); return { t: "Datos de la empresa", h: `
  <p style="font-size:13px;color:var(--muted);margin:0 4px 12px">Estos datos aparecen en la cabecera de cada informe.</p>
  <div class="field"><label>Nombre o razón social</label><input class="input" id="e_nombre" value="${v("nombre")}"></div>
  <div class="field"><label>RUC</label><input class="input" id="e_ruc" value="${v("ruc")}" inputmode="numeric" maxlength="11"></div>
  <div class="field"><label>Teléfono</label><input class="input" id="e_telefono" value="${v("telefono")}" inputmode="tel"></div>
  <div class="field"><label>Correo</label><input class="input" id="e_email" value="${v("email")}" type="email"></div>
  <button class="btn pri mt" onclick="busy(this,saveEmpresa)">${ic("check")} Guardar</button>` }; };
async function saveEmpresa() {
  const g = (k) => $("#e_" + k).value.trim() || null;
  const row = { nombre: g("nombre"), ruc: g("ruc"), telefono: g("telefono"), email: g("email") };
  if (!row.nombre) return toast("El nombre es obligatorio");
  if (S.mode === "cloud") { needOnline(); const { error } = await sb.from("empresas").update(row).eq("id", S.empresaId); if (error) throw error; }
  Object.assign(DB.empresa, row); await persist(); back(); toast("Datos guardados");
}
SCR.codificacion = () => {
  const pf = (DB.empresa || {}).prefijos || {}, auto = DB.equipos.filter((e) => AUTO_RE.test(String(e.codigo)));
  const mal = auto.filter((e) => !String(e.codigo).startsWith(prefijo(e.tipo) + "-")).length;
  return { t: "Codificación", noTabs: true, h: `
  <p style="font-size:13px;color:var(--muted);margin:0 4px 12px">Un prefijo por familia identifica el equipo de un vistazo (p. ej. <b>CHL-0002</b> es un chiller). Déjalo vacío para usar <b>EQ</b>. Letras y números; puede llevar un guion (AA-SPL).</p>
  <div class="card list">${Object.entries(TIPOS).map(([k, t]) => `<div class="item"><div class="ico">${ic(t.icon)}</div><div class="grow"><div class="t1">${esc(t.n)}</div><div class="t2" id="pv_${k}">${esc(nextPreview(k, pf[k]))}</div></div>
   <input class="input" style="width:110px;text-transform:uppercase" id="pf_${k}" value="${esc(pf[k] || "")}" placeholder="EQ" maxlength="17" autocapitalize="characters" oninput="$('#pv_${k}').textContent=nextPreview('${k}',this.value)"></div>`).join("")}</div>
  <button class="btn ghost mt" onclick="Object.entries(PREF_SUG).forEach(([k,v])=>{const i=$('#pf_'+k);if(i){i.value=v;i.oninput()}})">${ic("check")} Usar prefijos sugeridos</button>
  <button class="btn pri mt" onclick="busy(this,savePrefijos)">${ic("check")} Guardar</button>
  <div class="sec">Equipos ya registrados</div>
  <div class="card pad"><p style="font-size:13.5px;margin:0 0 10px">${mal ? `<b>${mal}</b> equipo${mal === 1 ? "" : "s"} con código automático no siguen los prefijos actuales.` : "Todos los códigos automáticos siguen los prefijos actuales."} Los códigos propios (p. ej. de tu Excel) no se tocan.</p>
   <p style="font-size:12.5px;color:var(--muted);margin:0 0 10px">${S.mode === "cloud" ? "Las etiquetas QR ya pegadas siguen funcionando (el QR apunta al equipo, no al código), pero conviene reimprimirlas para que el código visible coincida." : "En la demo, las etiquetas impresas usan el código: habría que reimprimirlas."}</p>
   <button class="btn sec2" ${mal ? "" : "disabled"} onclick="busy(this,recodificar)">${ic("refresh")} Recodificar ${auto.length} equipos automáticos</button></div>` };
};
function nextPreview(tipo, v) {
  const p = String(v || "").trim().toUpperCase() || "EQ";
  if (!PREF_RE.test(p)) return "Prefijo no válido";
  return "Siguiente: " + nextCodigo(tipo, null, p);
}
async function savePrefijos() {
  const p = {};
  for (const k of Object.keys(TIPOS)) { const v = $("#pf_" + k).value.trim().toUpperCase(); if (!v) continue; if (!PREF_RE.test(v)) return toast(`Prefijo no válido para ${TIPOS[k].n}: ${v}`); p[k] = v; }
  if (S.mode === "cloud") { needOnline(); const { data, error } = await sb.rpc("guardar_prefijos", { emp: S.empresaId, p }); if (error) throw error; DB.empresa.prefijos = data; }
  else DB.empresa.prefijos = p;
  await persist(); rerender(); toast("Codificación guardada: se aplica a los equipos nuevos");
}
async function recodificar() {
  if (!(await confirmar("Se cambiarán los códigos automáticos según los prefijos actuales. Después conviene reimprimir sus etiquetas. ¿Continuar?", "Recodificar"))) return;
  if (S.mode === "cloud") { needOnline(); const { data, error } = await sb.rpc("recodificar_equipos", { emp: S.empresaId }); if (error) throw error; await loadCloud(); rerender(); toast(`${data} equipos recodificados`); return; }
  const usados = DB.equipos.filter((e) => !AUTO_RE.test(String(e.codigo))).map((e) => String(e.codigo)), lista = DB.equipos.filter((e) => AUTO_RE.test(String(e.codigo)));
  for (const e of lista) { e.codigo = nextCodigo(e.tipo, usados); usados.push(e.codigo); }
  await persist(); rerender(); toast(`${lista.length} equipos recodificados`);
}
SCR.plantillas = () => {
  const l = Object.entries(TIPOS).sort((a, b) => b[1].activo - a[1].activo || a[1].n.localeCompare(b[1].n));
  return { t: "Plantillas", right: isAdmin() ? `<button class="iconbtn" onclick="nuevaPlantilla()" aria-label="Nuevo tipo de equipo">${ic("plus", 22)}</button>` : "", h: `
  <p style="font-size:13px;color:var(--muted);margin:0 4px 12px">Cada tipo de equipo tiene sus tareas y los parámetros que mide el técnico, con el <b>criterio de aceptación de tu empresa</b>. Cada cambio crea una versión nueva: los informes anteriores conservan el criterio con el que se hicieron.</p>
  <div class="card list">${l.map(([k, t]) => `<button class="item" onclick="S.pl=null;go('plantilla','${k}')"><div class="ico">${ic(t.icon)}</div><div class="grow"><div class="t1">${esc(t.n)}</div><div class="t2">${t.items.length} tareas · ${t.params.length} parámetros · versión ${t.version}</div></div>${t.activo ? "" : '<span class="pill info">Inactivo</span>'}<span class="chev">${ic("chev", 18)}</span></button>`).join("")}</div>
  ${isAdmin() ? `<button class="btn pri mt" onclick="nuevaPlantilla()">${ic("plus")} Nuevo tipo de equipo</button>` : ""}` };
};
const parResumen = (p) => `${TIPO_DATO[p.t]} · aceptable: ${rangoTxt(p)}${rangoTxt(p) !== "Sin criterio" ? ` · si no: ${p.sev === "falla" ? "falla" : "observación"}` : ""}${p.t !== "dif" && p.foto === "req" ? " · foto obligatoria" : ""}`;
SCR.plantilla = (k) => {
  if (!S.pl || S.pl.tipo !== k) { const t = TIPOS[k]; if (!t) return { t: "Plantilla", h: `<div class="empty">Tipo de equipo no encontrado</div>` };
    S.pl = { id: t.id, tipo: k, nombre: t.n, icono: t.icon, tareas: clon(t.items), parametros: clon(t.params), activo: t.activo, version: t.version }; }
  const p = S.pl, ro = !isAdmin(), usados = DB.equipos.filter((e) => e.tipo === k).length;
  if (ro) return { t: p.nombre, h: `<div class="sec">Tareas</div><div class="card pad" style="font-size:14px;line-height:1.7">${p.tareas.map((x) => "• " + esc(x)).join("<br>") || "—"}</div>
    <div class="sec">Parámetros</div>${listOr(p.parametros.map((x) => `<div class="item"><div class="grow"><div class="t1">${esc(x.l)}${x.req ? " *" : ""}</div><div class="t2" style="white-space:normal">${esc(parResumen(x))}</div></div></div>`), "Sin parámetros")}` };
  return { t: p.id ? "Plantilla " + p.nombre : "Nuevo tipo de equipo", noTabs: true, h: `
  <div class="field"><label>Nombre del tipo de equipo</label><input class="input" id="pl_n" value="${esc(p.nombre)}" maxlength="40" oninput="S.pl.nombre=this.value"></div>
  <div class="field"><label>Ícono</label><div class="tipo-chips" style="margin:0">${ICONOS.map((i) => `<button class="chip ${p.icono === i ? "on" : ""}" aria-label="${i}" onclick="S.pl.icono='${i}';rerender()">${ic(i, 18)}</button>`).join("")}</div></div>
  <div class="sec">Parámetros a medir · ${p.parametros.length}</div>
  ${listOr(p.parametros.map((x, i) => `<button class="item" onclick="parSheet(${i})"><div class="grow"><div class="t1">${esc(x.l)}${x.req && x.t !== "dif" ? ' <b style="color:var(--bad)">*</b>' : ""}</div><div class="t2" style="white-space:normal">${esc(parResumen(x))}</div></div><span class="chev">${ic("chev", 18)}</span></button>`), "Sin parámetros")}
  <button class="btn ghost mt" onclick="parSheet(-1)">${ic("plus")} Agregar parámetro</button>
  <p style="font-size:12.5px;color:var(--muted);margin:10px 4px"><b style="color:var(--bad)">*</b> obligatorio en preventivos e inspecciones. Todo parámetro permite tomar o subir una foto de evidencia; puedes exigirla.</p>
  <div class="sec">Tareas del checklist · ${p.tareas.length}</div>
  ${listOr(p.tareas.map((x, i) => `<div class="item"><span class="grow" style="font-size:14px">${esc(x)}</span><button class="iconbtn" ${i ? "" : "disabled"} onclick="movPl('tareas',${i})" aria-label="Subir">↑</button><button class="iconbtn" onclick="S.pl.tareas.splice(${i},1);rerender()" aria-label="Quitar tarea">${ic("trash", 18)}</button></div>`), "Sin tareas")}
  <div class="row mt" style="gap:8px"><input class="input" id="pl_t" placeholder="Nueva tarea" maxlength="120" onkeydown="if(event.key==='Enter')addTareaPl()"><button class="btn sec2" style="width:auto;flex:none" onclick="addTareaPl()">Agregar</button></div>
  ${p.id ? `<div class="card pad mt"><div class="row" style="justify-content:space-between"><div style="font-size:13.5px"><b>${p.activo ? "Activo" : "Inactivo"}</b><div class="t2" style="white-space:normal">${usados} equipo${usados === 1 ? "" : "s"} de este tipo. ${p.activo ? "Si lo desactivas, ya no se ofrece para equipos nuevos." : "No se ofrece para equipos nuevos."}</div></div>
   <button class="btn sec2" style="width:auto;flex:none" onclick="S.pl.activo=!S.pl.activo;rerender()">${p.activo ? "Desactivar" : "Activar"}</button></div></div>` : ""}
  <button class="btn pri mt" onclick="busy(this,savePlantilla)">${ic("check")} Guardar plantilla</button>` };
};
function addTareaPl() { const v = $("#pl_t").value.trim(); if (!v) return; S.pl.tareas.push(v); rerender(); setTimeout(() => $("#pl_t") && $("#pl_t").focus()); }
function movPl(lista, i) { const a = S.pl[lista]; if (i > 0) [a[i - 1], a[i]] = [a[i], a[i - 1]]; rerender(); }
// Clave estable del parámetro (no cambia al renombrarlo, así se comparan informes de distintas versiones)
function nuevaClave(nombre, ocupadas) {
  let b = sinTildes(nombre).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);
  if (!/^[a-z]/.test(b)) b = ("p_" + b).slice(0, 24);
  let k = b, n = 2; while (ocupadas.includes(k)) k = b.slice(0, 26) + "_" + n++;
  return k;
}
function parSheet(i) {
  const p = i >= 0 ? S.pl.parametros[i] : { t: "num", sev: "obs", foto: "opc", req: true };
  const nums = S.pl.parametros.filter((x, j) => x.t === "num" && j !== i);
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(l)}</option>`;
  openSheet(`<h3 style="margin:0 0 12px">${i >= 0 ? "Editar parámetro" : "Nuevo parámetro"}</h3>
   <div class="field"><label>Nombre</label><input class="input" id="pp_l" value="${esc(p.l || "")}" maxlength="60" placeholder="Ej.: Presión de succión"></div>
   <div class="field"><label>Tipo de dato</label><select class="input" id="pp_t" onchange="ppTipo()">${Object.entries(TIPO_DATO).map(([k, l]) => opt(k, l, p.t)).join("")}</select></div>
   <div class="btns" data-for="dif"><div class="field" style="flex:1"><label>Valor A</label><select class="input" id="pp_a">${nums.map((x) => opt(x.k, x.l, p.a)).join("")}</select></div>
    <div class="field" style="flex:1"><label>menos B</label><select class="input" id="pp_b">${nums.map((x, j) => opt(x.k, x.l, p.b || (nums[1] && j === 1 ? x.k : ""))).join("")}</select></div></div>
   <div class="btns" data-for="num dif"><div class="field" style="flex:1"><label>Mínimo aceptable</label><input class="input" id="pp_min" inputmode="decimal" value="${p.min ?? ""}" placeholder="—"></div>
    <div class="field" style="flex:1"><label>Máximo aceptable</label><input class="input" id="pp_max" inputmode="decimal" value="${p.max ?? ""}" placeholder="—"></div>
    <div class="field" style="flex:1"><label>Unidad</label><input class="input" id="pp_u" maxlength="12" value="${esc(p.u || "")}" placeholder="psi"></div></div>
   <div class="field" data-for="opc"><label>Opciones (separadas por coma)</label><input class="input" id="pp_op" value="${esc((p.op || []).join(", "))}" placeholder="Bueno, Regular, Malo"></div>
   <div class="field" data-for="opc"><label>Respuestas aceptables (separadas por coma)</label><input class="input" id="pp_ok" value="${p.t === "opc" ? esc((p.ok || []).join(", ")) : ""}" placeholder="Bueno, Regular"></div>
   <div class="field" data-for="sino"><label>Respuesta aceptable</label><select class="input" id="pp_sino">${opt("Sí", "Sí", (p.ok || [])[0])}${opt("No", "No", (p.ok || [])[0])}${opt("", "Cualquiera (sin criterio)", p.t === "sino" && !(p.ok || []).length ? "" : null)}</select></div>
   <div class="field" data-for="num dif opc sino"><label>Si no cumple</label><select class="input" id="pp_sev">${opt("obs", "Observación: el equipo sigue operativo", p.sev)}${opt("falla", "Falla: el equipo queda «con falla»", p.sev)}</select></div>
   <div class="field" data-for="num opc sino txt"><label>Foto de evidencia</label><select class="input" id="pp_foto">${opt("opc", "Opcional (tomar o subir)", p.foto)}${opt("req", "Obligatoria", p.foto)}</select></div>
   <label class="field row" data-for="num opc sino txt" style="gap:10px;font-size:14px"><input type="checkbox" id="pp_req" ${p.req ? "checked" : ""} style="width:20px;height:20px">Obligatorio en preventivos e inspecciones</label>
   <button class="btn pri" onclick="savePar(${i})">${ic("check")} ${i >= 0 ? "Aplicar cambios" : "Agregar parámetro"}</button>
   ${i >= 0 ? `<div class="btns mt"><button class="btn sec2" ${i ? "" : "disabled"} onclick="movPl('parametros',${i})">↑ Subir</button><button class="btn danger" onclick="delPar(${i})">${ic("trash")} Quitar</button></div>` : ""}
   <p style="font-size:12px;color:var(--muted);margin:10px 4px 0">Los cambios se aplican al pulsar «Guardar plantilla».</p>`);
  ppTipo();
}
function ppTipo() { const t = $("#pp_t").value; document.querySelectorAll("#sheet [data-for]").forEach((el) => (el.style.display = el.dataset.for.split(" ").includes(t) ? "" : "none")); }
function savePar(i) {
  const g = (id) => $("#" + id).value.trim(), t = g("pp_t"), l = g("pp_l"), old = i >= 0 ? S.pl.parametros[i] : null;
  if (!l) return toast("Escribe el nombre del parámetro");
  const otras = S.pl.parametros.filter((x, j) => j !== i);
  if (otras.some((x) => norm(x.l) === norm(l))) return toast("Ya hay un parámetro con ese nombre");
  const p = { k: old && old.t === t ? old.k : nuevaClave(l, otras.map((x) => x.k)), l, t, sev: g("pp_sev") };
  if (t === "num" || t === "dif") {
    const mn = g("pp_min").replace(",", "."), mx = g("pp_max").replace(",", "."), u = g("pp_u");
    if ((mn && !NUM_RE.test(mn)) || (mx && !NUM_RE.test(mx))) return toast("El mínimo y el máximo deben ser números");
    if (mn) p.min = +mn; if (mx) p.max = +mx; if (u) p.u = u;
    if (mn && mx && p.min > p.max) return toast("El mínimo es mayor que el máximo");
  }
  if (t === "dif") { p.a = g("pp_a"); p.b = g("pp_b"); if (!p.a || !p.b || p.a === p.b) return toast("Elige dos parámetros numéricos distintos (primero agrégalos)"); }
  if (t === "opc") {
    const lista = (v) => [...new Set(v.split(",").map((x) => x.trim()).filter(Boolean))];
    p.op = lista(g("pp_op")); if (p.op.length < 2) return toast("Escribe al menos dos opciones");
    p.ok = [];
    for (const o of lista(g("pp_ok"))) { const m = p.op.find((x) => norm(x) === norm(o)); if (!m) return toast(`«${o}» no está entre las opciones`); p.ok.push(m); }
  }
  if (t === "sino") { const v = g("pp_sino"); p.ok = v ? [v] : []; }
  if (t !== "dif") { p.req = $("#pp_req").checked; p.foto = g("pp_foto"); }
  if (old && old.k !== p.k && S.pl.parametros.some((x) => x.t === "dif" && (x.a === old.k || x.b === old.k))) return toast(`Primero quita el cálculo que usa «${old.l}»`);
  if (old) S.pl.parametros[i] = p; else S.pl.parametros.push(p);
  closeSheet(); rerender();
}
function delPar(i) {
  const p = S.pl.parametros[i], usa = S.pl.parametros.find((x) => x.t === "dif" && (x.a === p.k || x.b === p.k));
  if (usa) return toast(`Primero quita «${usa.l}», que usa este parámetro`);
  S.pl.parametros.splice(i, 1); closeSheet(); rerender();
}
function nuevaPlantilla() {
  openSheet(`<h3 style="margin:0 0 12px">Nuevo tipo de equipo</h3>
   <div class="field"><label>Nombre</label><input class="input" id="np_n" maxlength="40" placeholder="Ej.: Cámara de frío"></div>
   <div class="field"><label>Basado en</label><select class="input" id="np_b"><option value="">Vacío (sin tareas ni parámetros)</option>${Object.entries(TIPOS).map(([k, t]) => `<option value="${k}">${esc(t.n)}</option>`).join("")}</select></div>
   <button class="btn pri" onclick="crearPlantilla()">Continuar</button>`);
  setTimeout(() => $("#np_n") && $("#np_n").focus(), 300);
}
function crearPlantilla() {
  const nombre = $("#np_n").value.trim(), base = TIPOS[$("#np_b").value];
  if (!nombre) return toast("Escribe el nombre");
  if (Object.values(TIPOS).some((t) => norm(t.n) === norm(nombre))) return toast("Ya existe un tipo con ese nombre");
  let b = sinTildes(nombre).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20); if (b.length < 2) b = "tipo";
  let k = b, n = 2; while (TIPOS[k]) k = b + "_" + n++;
  S.pl = { id: null, tipo: k, nombre, icono: base ? base.icon : "box", tareas: base ? clon(base.items) : [], parametros: base ? clon(base.params) : [], activo: true, version: 0 };
  closeSheet(); go("plantilla", k);
}
async function savePlantilla() {
  const p = S.pl, nombre = p.nombre.trim();
  if (!nombre) return toast("Escribe el nombre del tipo de equipo");
  if (Object.entries(TIPOS).some(([k, t]) => k !== p.tipo && norm(t.n) === norm(nombre))) return toast("Ya existe un tipo con ese nombre");
  const contenido = { tipo: p.tipo, nombre, icono: p.icono, tareas: p.tareas, parametros: p.parametros };
  const row = { ...contenido, activo: p.activo };
  if (p.id) row.id = p.id;
  if (S.mode === "demo") { // en el servidor la versión la lleva el disparador
    const ant = DB.plantillas.find((x) => x.id === p.id);
    row.version = !ant ? 1 : JSON.stringify([ant.nombre, ant.icono, ant.tareas, ant.parametros]) !== JSON.stringify([nombre, p.icono, p.tareas, p.parametros]) ? ant.version + 1 : ant.version;
  }
  const saved = await save("plantillas", row);
  if (!DB.plVers.some((v) => v.plantilla_id === saved.id && v.version === saved.version)) { DB.plVers.push({ plantilla_id: saved.id, version: saved.version, contenido }); await persist(); }
  S.pl = null; back(); toast(`Plantilla guardada · versión ${saved.version}. Los informes anteriores conservan su criterio.`);
}

/* ----- etiquetas QR ----- */
function labelHTML(e) {
  return `<div class="label"><div style="font-size:10px;font-weight:700;color:var(--teal);letter-spacing:.06em">${esc((DB.empresa ? DB.empresa.nombre : "").toUpperCase())}</div>
   <div class="q">${qrSvg(qrText(e))}</div><div class="code">${esc(e.codigo)}</div>
   <small>${esc(tipoOf(e).n)} ${esc(e.capacidad || "")} · ${esc(e.ubicacion || "")}</small><small style="margin-top:4px">Escanee para ver el historial de mantenimiento</small></div>`;
}
SCR.etiqueta = (id) => { const e = eqById(id); return { t: "Etiqueta QR", h: `
  <div class="mt">${labelHTML(e)}</div>
  <p style="font-size:13px;color:var(--muted);text-align:center;margin:16px 10px">Imprímela en vinilo laminado y pégala en el equipo. ${S.mode === "cloud" ? "También se puede leer con la cámara normal del teléfono: abre la ficha del equipo." : ""}</p>
  <div class="btns"><button class="btn pri" onclick="printLabels(['${id}'])">${ic("print")} Imprimir / PDF</button><button class="btn sec2" onclick="go('equipo','${id}')">Ver ficha</button></div>` }; };
S.sel = new Set();
SCR.etiquetas = () => {
  const list = DB.equipos.filter((e) => S.cli === "all" || e.cliente_id === S.cli);
  return { t: "Etiquetas QR", noTabs: true, h: `
   <div class="chips"><button class="chip ${S.cli === "all" ? "on" : ""}" onclick="S.cli='all';rerender()">Todos</button>${DB.clientes.map((c) => `<button class="chip ${S.cli === c.id ? "on" : ""}" onclick="S.cli='${c.id}';rerender()">${esc(c.nombre)}</button>`).join("")}</div>
   <div class="row" style="justify-content:space-between;margin:14px 4px 8px"><span class="sec" style="margin:0">${S.sel.size} seleccionadas</span><button style="color:var(--teal);font-weight:600;font-size:13px" onclick="${list.every((e) => S.sel.has(e.id)) ? "list" : "sel"}All()">${list.length && list.every((e) => S.sel.has(e.id)) ? "Quitar todas" : "Seleccionar todas"}</button></div>
   ${listOr(list.map((e) => `<button class="chk ${S.sel.has(e.id) ? "on" : ""}" onclick="S.sel.has('${e.id}')?S.sel.delete('${e.id}'):S.sel.add('${e.id}');rerender()"><span class="box">${ic("check", 14, 3.2)}</span><span class="grow"><b>${esc(e.codigo)}</b> · ${esc(tipoOf(e).n)} ${esc(e.capacidad || "")}<br><small style="color:var(--muted)">${esc(cliById(e.cliente_id).nombre)} · ${esc(e.ubicacion || "")}</small></span></button>`), "Sin equipos")}
   <button class="btn pri mt" ${S.sel.size ? "" : "disabled"} onclick="printLabels([...S.sel])">${ic("print")} Imprimir ${S.sel.size} etiqueta${S.sel.size === 1 ? "" : "s"}</button>`,
   after() { window.selAll = () => { list.forEach((e) => S.sel.add(e.id)); rerender(); }; window.listAll = () => { list.forEach((e) => S.sel.delete(e.id)); rerender(); }; } };
};
function printLabels(ids) { $("#print-area").innerHTML = `<div class="labels">${ids.map((id) => labelHTML(eqById(id))).join("")}</div>`; setTimeout(() => window.print(), 50); }

/* ----- Excel ----- */
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/xlsx.mini.min.js"; s.onload = () => res(window.XLSX); s.onerror = () => rej(new Error("No se pudo cargar el lector de Excel (¿sin conexión?)")); document.head.appendChild(s); });
}
const COLS = [["cliente", "Cliente"], ["codigo", "Código (opcional)"], ["tipo", "Tipo"], ["marca", "Marca"], ["modelo", "Modelo"], ["capacidad", "Capacidad"], ["refrigerante", "Refrigerante"], ["ubicacion", "Ubicación"], ["frecuencia", "Frecuencia (meses)"], ["ultimo", "Último servicio (dd/mm/aaaa)"]];
async function plantillaExcel() {
  const X = await loadXLSX();
  const rows = [COLS.map((c) => c[1]), ["Clínica San Juan", "", "Split", "Midea", "MSAFB-24", "24 000 BTU", "R-410A", "Piso 2 · Consultorio 204", 3, "15/09/2026"], ["Clínica San Juan", "", "VRF", "Daikin", "RXYQ20", "20 HP", "R-410A", "Azotea", 3, ""]];
  const ws = X.utils.aoa_to_sheet(rows); ws["!cols"] = COLS.map(() => ({ wch: 20 }));
  const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, "Equipos");
  X.writeFile(wb, "MantenQR-plantilla-equipos.xlsx");
}
function tipoDe(s) {
  const n = norm(s).replace(/\s+/g, "");
  const ok = (k) => (TIPOS[k] && TIPOS[k].activo ? k : null), def = ok("split") || Object.keys(TIPOS).find(ok);
  if (!n) return def;
  for (const [k, t] of Object.entries(TIPOS)) if (t.activo && (n === k || n === norm(t.n).replace(/\s+/g, ""))) return k;
  const pistas = [[/vrv|vrf|condens/, "vrf"], [/chill/, "chiller"], [/fan|fancoil/, "fancoil"], [/extrac|ventil/, "extractor"], [/cass|casset/, "cassette"]];
  for (const [re, k] of pistas) if (re.test(n) && ok(k)) return k;
  return def;
}
function fechaDe(v) {
  if (v == null || v === "") return null;
  if (v instanceof Date && !isNaN(v)) return iso(v);
  if (typeof v === "number") return iso(new Date(Math.round((v - 25569) * DAY) + new Date().getTimezoneOffset() * 60000));
  const m = String(v).trim().match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${pad(m[2], 2)}-${pad(m[1], 2)}`; }
  const m2 = String(v).trim().match(/^(\d{4})-(\d{2})-(\d{2})/); if (m2) return m2[0].slice(0, 10);
  return null;
}
S.imp = null;
SCR.importar = () => {
  const p = S.imp;
  return { t: "Importar desde Excel", noTabs: true, h: `
   <div class="card pad"><div class="t1">1. Descarga la plantilla</div><p class="t2" style="white-space:normal;margin:4px 0 10px">Una fila por equipo. Si el cliente no existe, se crea solo. El código se genera si lo dejas vacío.</p>
    <button class="btn sec2" onclick="busy(this,plantillaExcel)">${ic("dl")} Plantilla .xlsx</button></div>
   <div class="card pad mt"><div class="t1">2. Elige tu archivo</div><p class="t2" style="white-space:normal;margin:4px 0 10px">Excel (.xlsx, .xls) o CSV con las mismas columnas.</p>
    <label class="btn pri">${ic("upload")} Elegir archivo<input type="file" hidden accept=".xlsx,.xls,.csv" onchange="leerExcel(this)"></label></div>
   ${p ? `<div class="sec">Vista previa</div><div class="card pad">
     <div class="t1">${p.rows.length} equipos · ${p.nuevos.length} cliente(s) nuevo(s)</div>
     ${p.errs.length ? `<div class="err">${p.errs.slice(0, 6).map(esc).join("<br>")}${p.errs.length > 6 ? `<br>… y ${p.errs.length - 6} más` : ""}</div>` : ""}
     <div class="prev-wrap mt"><table class="prev"><tr><th>Cliente</th><th>Código</th><th>Tipo</th><th>Capacidad</th><th>Ubicación</th><th>Últ.</th></tr>
      ${p.rows.slice(0, 50).map((r) => `<tr><td>${esc(r._cliente)}</td><td>${esc(r.codigo || "auto")}</td><td>${esc(tipoOf(r).n)}</td><td>${esc(r.capacidad || "")}</td><td>${esc(r.ubicacion || "")}</td><td>${r.ultimo_servicio ? fshort(r.ultimo_servicio) : "—"}</td></tr>`).join("")}</table></div>
     <button class="btn pri mt" ${p.rows.length ? "" : "disabled"} onclick="busy(this,importar)">${ic("check")} Importar ${p.rows.length} equipos</button></div>` : ""}` };
};
async function leerExcel(inp) {
  const f = inp.files && inp.files[0]; if (!f) return;
  try {
    const X = await loadXLSX();
    const wb = X.read(await f.arrayBuffer(), { type: "array", cellDates: true });
    const raw = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
    const key = (h) => { const n = norm(h); return n.startsWith("client") ? "cliente" : n.startsWith("cod") ? "codigo" : n.startsWith("tipo") ? "tipo" : n.startsWith("marca") ? "marca" : n.startsWith("modelo") ? "modelo" : n.startsWith("capac") ? "capacidad" : n.startsWith("refri") ? "refrigerante" : n.startsWith("ubic") ? "ubicacion" : n.startsWith("frec") ? "frecuencia" : n.startsWith("ult") ? "ultimo" : null; };
    const rows = [], errs = [], nuevos = new Set(), codes = new Set(DB.equipos.map((e) => String(e.codigo).toUpperCase()));
    raw.forEach((r, i) => {
      const o = {}; for (const [h, v] of Object.entries(r)) { const k = key(h); if (k) o[k] = typeof v === "string" ? v.trim() : v; }
      if (!o.cliente && !o.tipo && !o.marca && !o.ubicacion) return;
      if (!o.cliente) { errs.push(`Fila ${i + 2}: falta el cliente`); return; }
      const cod = String(o.codigo || "").toUpperCase().trim();
      if (cod && codes.has(cod)) { errs.push(`Fila ${i + 2}: el código ${cod} ya existe`); return; }
      if (cod) codes.add(cod);
      const fr = parseInt(o.frecuencia, 10);
      if (!DB.clientes.some((c) => norm(c.nombre) === norm(o.cliente))) nuevos.add(String(o.cliente).trim());
      rows.push({ _cliente: String(o.cliente).trim(), codigo: cod || null, tipo: tipoDe(o.tipo), marca: o.marca ? String(o.marca) : null, modelo: o.modelo ? String(o.modelo) : null, capacidad: o.capacidad ? String(o.capacidad) : null, refrigerante: o.refrigerante ? String(o.refrigerante) : null, ubicacion: o.ubicacion ? String(o.ubicacion) : null, frecuencia_meses: fr >= 1 && fr <= 24 ? fr : 3, ultimo_servicio: fechaDe(o.ultimo) });
    });
    const uniq = [...new Map([...nuevos].map((n) => [norm(n), n])).values()];
    S.imp = { rows, errs, nuevos: uniq };
    if (!rows.length && !errs.length) errs.push("No se encontraron filas: revisa que la primera fila tenga los títulos de la plantilla");
    rerender();
  } catch (e) { toast("No se pudo leer el archivo: " + errMsg(e)); }
}
async function importar() {
  const p = S.imp; needOnline();
  const cmap = new Map(DB.clientes.map((c) => [norm(c.nombre), c.id]));
  for (const n of p.nuevos) { const c = await save("clientes", { nombre: n }); cmap.set(norm(n), c.id); }
  const rows = p.rows.map(({ _cliente, ...r }) => ({ ...r, cliente_id: cmap.get(norm(_cliente)) }));
  if (S.mode === "demo") { for (const r of rows) await save("equipos", r); }
  else {
    for (let i = 0; i < rows.length; i += 200) {
      const { data, error } = await sb.from("equipos").insert(rows.slice(i, i + 200).map((r) => ({ ...r, empresa_id: S.empresaId }))).select();
      if (error) throw error; DB.equipos.push(...data);
    }
    await persist();
  }
  S.imp = null; S.stack = [{ n: "equipos" }]; S.cli = "all"; render("tab");
  toast(`${rows.length} equipos importados. Ahora puedes imprimir sus etiquetas.`);
}
function medTexto(s) {
  const pl = plOf(s), ev = s.evaluacion || {};
  return Object.entries(s.mediciones || {}).map(([k, v]) => { const p = pl ? pl.parametros.find((x) => x.k === k) : null, m = p || MED[k] || { l: k };
    return `${m.l}: ${valTxt(m, v)}${ev[k] === "obs" ? " (observación)" : ev[k] === "falla" ? " (falla)" : ""}`; }).join("; ");
}
async function exportar() {
  const X = await loadXLSX();
  const rows = allSrv().sort(sortSrv).map((s) => { const e = eqById(s.equipo_id) || {}; return {
    "N.º": infNum(s), Fecha: s.fecha, Hora: s.hora, Tipo: s.tipo, Cliente: cliById(e.cliente_id).nombre, Equipo: e.codigo, "Tipo de equipo": tipoOf(e).n, Capacidad: e.capacidad, Ubicación: e.ubicacion, Técnico: s.tecnico_nombre, "Equipo quedó": s.resultado === "falla" ? "Con falla" : "Operativo",
    "Tareas hechas": `${(s.checks || []).filter(Boolean).length}/${(s.items || []).length}`, Parámetros: medTexto(s), "Fuera de lo aceptable": Object.values(s.evaluacion || {}).filter((x) => x === "obs" || x === "falla").length, Observaciones: s.observaciones, "Recibido por": s.firmante }; });
  const ws = X.utils.json_to_sheet(rows); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, "Informes");
  X.writeFile(wb, `MantenQR-informes-${iso(today())}.xlsx`);
}

/* ----- cliente ----- */
SCR.c_equipos = () => {
  const l = myEquipos(), venc = l.filter((e) => estado(e).k === "bad").length;
  const c = DB.clientes.find((x) => x.id === S.clienteId) || {};
  return { t: "Mis equipos", h: `
  <div class="hero"><div class="sm">${esc(c.nombre || "")}</div><div class="big">${l.length} equipos</div><div class="sm">${venc ? `${venc} con mantenimiento vencido` : "Mantenimiento al día"} · atendidos por ${esc(DB.empresa ? DB.empresa.nombre : "")}</div></div>
  <div class="sec">Equipos</div>${listOr(l.map((e) => eqItem(e)), "Tu proveedor aún no registró equipos")}` };
};
SCR.c_informes = () => {
  const ids = new Set(myEquipos().map((e) => e.id));
  return { t: "Informes", h: listOr(allSrv().filter((s) => ids.has(s.equipo_id)).sort(sortSrv).map(srvItem), "Aún no hay informes") };
};
SCR.perfil = () => {
  const rol = ROL[S.role];
  const lugar = S.role === "cliente" ? (DB.clientes.find((x) => x.id === S.clienteId) || {}).nombre : DB.empresa && DB.empresa.nombre;
  return { t: "Perfil", h: `
  <div class="card pad row"><div class="ico" style="width:56px;height:56px;border-radius:50%;font-size:20px;font-weight:700">${esc(iniciales(S.nombre))}</div>
   <div class="grow"><div class="t1" style="font-size:17px">${esc(S.nombre)}</div><div class="t2">${rol} · ${esc(lugar || "")}</div><div class="t2">${esc(cuentaTxt())}</div></div></div>
  ${S.mode === "cloud" && S.role !== "cliente" ? `<div class="card pad mt row"><div class="ico" style="background:${DB.outbox.length ? "var(--warnbg);color:var(--warn)" : "var(--okbg);color:var(--ok)"}">${ic(DB.outbox.length ? "refresh" : "check")}</div><div class="grow"><div class="t1">${DB.outbox.length ? DB.outbox.length + " informe(s) por enviar" : "Todo sincronizado"}</div><div class="t2" style="white-space:normal">${S.syncErr ? esc(S.syncErr) : navigator.onLine ? "Conectado" : "Sin conexión"}</div></div>${DB.outbox.length ? `<button class="btn sm pri" onclick="busy(this,()=>sync(true))">Enviar</button>` : ""}</div>` : ""}
  <div class="card list mt">${installItem()}${cuentaItems()}</div>
  <p style="text-align:center;font-size:11.5px;color:var(--muted);margin-top:16px">MantenQR v${esc(MANTENQR_VERSION)}</p>` };
};

/* ================= hoja inferior y avisos ================= */
let sheetOnClose = null;
function openSheet(html, onClose) { if (sheetOnClose) { const f = sheetOnClose; sheetOnClose = null; f(); } $("#sheet").innerHTML = '<div class="grab"></div>' + html; $("#sheet").classList.add("on"); $("#sheetbg").classList.add("on"); $("#sheetbg").style.pointerEvents = "auto"; sheetOnClose = onClose || null; }
function closeSheet() { $("#sheet").classList.remove("on"); $("#sheetbg").classList.remove("on"); $("#sheetbg").style.pointerEvents = "none"; if (sheetOnClose) { const f = sheetOnClose; sheetOnClose = null; f(); } }
let tt; function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 3000); }

/* ================= instalación (PWA) ================= */
let deferredPrompt = null;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const canInstall = () => !isStandalone() && (!!deferredPrompt || isIOS);
function installBanner() {
  if (!canInstall()) return "";
  return `<button class="install" onclick="installApp()"><img src="icons/icon-192.png" alt=""><div class="grow"><div class="t1">Instalar MantenQR</div>
   <div class="t2" style="color:#CFE7E3;white-space:normal">Ícono en tu pantalla de inicio y funciona sin internet</div></div>${ic("dl", 20)}</button>`;
}
function installItem() {
  if (!canInstall()) return "";
  return `<button class="item" onclick="installApp()"><div class="ico">${ic("dl")}</div><div class="grow"><div class="t1">Instalar la app</div><div class="t2">Ícono en la pantalla de inicio, sin barra del navegador</div></div></button>`;
}
async function installApp() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const r = await deferredPrompt.userChoice.catch(() => ({}));
    deferredPrompt = null; refreshInstallUI();
    if (r.outcome === "accepted") toast("Instalando MantenQR…");
  } else if (isIOS) {
    openSheet(`<h3 style="margin:0 0 10px">Instalar en iPhone</h3><p style="font-size:14px;line-height:1.6;margin:0">1. Toca el botón <b>Compartir</b> de Safari.<br>2. Elige <b>Agregar a pantalla de inicio</b>.<br>3. Toca <b>Agregar</b>.</p>`);
  }
}
function refreshInstallUI() {
  const a = $("#aside-install"); if (a) a.innerHTML = canInstall() && deferredPrompt ? `<button onclick="installApp()">⬇ Instalar en este PC</button>` : "";
  const cur = S.stack[S.stack.length - 1];
  if (!S.mode || (cur && ["perfil", "mas"].includes(cur.n))) rerender();
}
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredPrompt = e; refreshInstallUI(); });
window.addEventListener("appinstalled", () => { deferredPrompt = null; refreshInstallUI(); toast("MantenQR instalada"); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
window.addEventListener("popstate", () => {});

/* ================= arranque ================= */
async function boot() {
  $("#sheetbg").style.pointerEvents = "none";
  readHash();
  if (!CLOUD) { render(); return; }
  S.loading = true; S.mode = "cloud"; render();
  sb.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") setTimeout(askNewPassword, 300); });
  let session = null;
  try { session = (await sb.auth.getSession()).data.session; } catch (e) {}
  S.loading = false;
  if (session) await enterCloud(session.user);
  else { S.mode = null; render(); }
}
boot();
