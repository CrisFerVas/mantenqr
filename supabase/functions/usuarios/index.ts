// MantenQR · función «usuarios»: el administrador de una empresa crea cuentas con usuario y contraseña
// (sin correo) y restablece contraseñas. Crear cuentas requiere la clave secreta del servidor, que
// nunca va en el teléfono: por eso vive aquí. Sin dependencias: se puede pegar tal cual en el
// editor de funciones del panel de Supabase.
//
// POST { accion: "crear", empresa_id, nombre, usuario, rol: "admin"|"supervisor"|"tecnico"|"cliente", cliente_id?, password }
// POST { accion: "clave", empresa_id, user_id, password }

const URL_ = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const DOMINIO = "mantenqr.invalid"; // dominio reservado: nunca recibe correos
const USUARIO_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const ROLES = ["admin", "supervisor", "tecnico", "cliente"];

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
class Fallo extends Error { constructor(public status: number, msg: string) { super(msg); } }

// Llamadas con la clave secreta (saltan los permisos por filas: validar antes)
async function admin(path: string, init: RequestInit = {}) {
  const r = await fetch(URL_ + path, {
    ...init,
    headers: { apikey: SECRET, Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json", Prefer: "return=representation", ...(init.headers || {}) },
  });
  const txt = await r.text();
  const data = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw Object.assign(new Error((data && (data.msg || data.message || data.error_description || data.error)) || r.statusText), { status: r.status, data });
  return data;
}
// Llamadas como el usuario que pide la acción (respetan sus permisos)
async function comoUsuario(token: string, path: string, body?: unknown) {
  const r = await fetch(URL_ + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return r.ok ? r.json() : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp(405, { error: "Método no permitido" });
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const yo = token && (await comoUsuario(token, "/auth/v1/user"));
    if (!yo || !yo.id) throw new Fallo(401, "Inicia sesión de nuevo");
    const b = await req.json().catch(() => ({}));
    const emp = String(b.empresa_id || "");
    if (!/^[0-9a-f-]{36}$/.test(emp)) throw new Fallo(400, "Empresa no válida");
    if ((await comoUsuario(token, "/rest/v1/rpc/es_admin", { emp })) !== true) throw new Fallo(403, "Solo el administrador de la empresa puede gestionar usuarios");
    const password = String(b.password || "");
    if (password.length < 8) throw new Fallo(400, "La contraseña debe tener al menos 8 caracteres");

    if (b.accion === "crear") {
      const usuario = String(b.usuario || "").trim().toLowerCase();
      const nombre = String(b.nombre || "").trim();
      const rol = String(b.rol || "");
      if (!USUARIO_RE.test(usuario)) throw new Fallo(400, "Usuario no válido: de 3 a 30 letras minúsculas, números, punto, guion o guion bajo (p. ej. luis.ramirez)");
      if (!nombre) throw new Fallo(400, "Escribe el nombre de la persona");
      if (!ROLES.includes(rol)) throw new Fallo(400, "Tipo de usuario no válido");
      const [e] = await admin(`/rest/v1/empresas?id=eq.${emp}&select=slug`);
      if (!e) throw new Fallo(404, "Empresa no encontrada");
      let cliente: string | null = null;
      if (rol === "cliente") {
        cliente = String(b.cliente_id || "");
        const [c] = /^[0-9a-f-]{36}$/.test(cliente) ? await admin(`/rest/v1/clientes?id=eq.${cliente}&empresa_id=eq.${emp}&select=id`) : [];
        if (!c) throw new Fallo(400, "Cliente no válido");
      }
      let nuevo;
      try {
        nuevo = await admin("/auth/v1/admin/users", {
          method: "POST",
          body: JSON.stringify({ email: `${usuario}@${e.slug}.${DOMINIO}`, password, email_confirm: true, user_metadata: { nombre, usuario, empresa: e.slug, debe_cambiar: true } }),
        });
      } catch (err) {
        if ([409, 422].includes((err as { status: number }).status)) throw new Fallo(409, `El usuario «${usuario}» ya existe en tu empresa`);
        throw err;
      }
      try {
        if (rol === "cliente") await admin("/rest/v1/cliente_usuarios", { method: "POST", body: JSON.stringify({ cliente_id: cliente, user_id: nuevo.id, nombre, usuario }) });
        else await admin("/rest/v1/miembros", { method: "POST", body: JSON.stringify({ empresa_id: emp, user_id: nuevo.id, rol, nombre, usuario }) });
      } catch (err) {
        await admin(`/auth/v1/admin/users/${nuevo.id}`, { method: "DELETE" }).catch(() => {}); // deshacer
        throw new Fallo(400, (err as Error).message);
      }
      return resp(200, { user_id: nuevo.id, usuario, empresa: e.slug });
    }

    if (b.accion === "clave") {
      const uid = String(b.user_id || "");
      if (!/^[0-9a-f-]{36}$/.test(uid)) throw new Fallo(400, "Usuario no válido");
      const m = await admin(`/rest/v1/miembros?empresa_id=eq.${emp}&user_id=eq.${uid}&select=user_id`);
      const c = m.length ? [] : await admin(`/rest/v1/cliente_usuarios?user_id=eq.${uid}&select=user_id,clientes!inner(empresa_id)&clientes.empresa_id=eq.${emp}`);
      if (!m.length && !c.length) throw new Fallo(404, "Ese usuario no es de tu empresa");
      const u = await admin(`/auth/v1/admin/users/${uid}`);
      // Las cuentas con correo real (el dueño) recuperan su contraseña por correo, no aquí
      if (!String(u.email || "").endsWith("." + DOMINIO)) throw new Fallo(403, "Esta cuenta usa correo: su dueño debe usar «¿Olvidaste tu contraseña?»");
      await admin(`/auth/v1/admin/users/${uid}`, { method: "PUT", body: JSON.stringify({ password, user_metadata: { ...(u.user_metadata || {}), debe_cambiar: true } }) });
      return resp(200, { ok: true });
    }
    throw new Fallo(400, "Acción no válida");
  } catch (err) {
    const status = err instanceof Fallo ? err.status : 500;
    if (!(err instanceof Fallo)) console.error(err);
    return resp(status, { error: err instanceof Fallo ? err.message : "Error del servidor: " + (err as Error).message });
  }
});
