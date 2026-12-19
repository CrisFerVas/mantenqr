# Poner MantenQR en línea con cuentas reales (Supabase)

Mientras `config.json` esté vacío, la app publicada funciona solo en **modo demostración**.
Para los pilotos hace falta un proyecto de Supabase (gratis para empezar). Son 4 pasos, unos 15 minutos.

## 1. Crear el proyecto
1. Entra a **supabase.com** y crea una cuenta (puede ser con tu GitHub).
2. **New project** → nombre `mantenqr`, región **South America (São Paulo)** (la más cercana a Perú).
3. Inventa una contraseña de base de datos y guárdala (no hace falta dársela a nadie).

## 2. Crear las tablas
1. Menú izquierdo → **SQL Editor** → **New query**.
2. Copia todo el contenido de [`supabase/migrations/20261217000000_esquema_inicial.sql`](supabase/migrations/20261217000000_esquema_inicial.sql)
   (en GitHub: botón **Raw** → seleccionar todo → copiar), pégalo y pulsa **Run**.
3. Debe decir *Success. No rows returned*.
4. Repite los pasos 1 a 3 con [`supabase/migrations/20261218000000_reparaciones_indicadores.sql`](supabase/migrations/20261218000000_reparaciones_indicadores.sql)
   (condición de los equipos y reparaciones externas).
5. Repite con [`supabase/migrations/20261219000000_inspeccion_codificacion.sql`](supabase/migrations/20261219000000_inspeccion_codificacion.sql)
   (inspección al recibir del taller y codificación por familias).
6. Repite con [`supabase/migrations/20261220000000_auditoria.sql`](supabase/migrations/20261220000000_auditoria.sql)
   (correcciones de la auditoría: seguridad, reglas de los procesos y rendimiento).
7. Repite con [`supabase/migrations/20261221000000_usuarios_y_roles.sql`](supabase/migrations/20261221000000_usuarios_y_roles.sql)
   (cuentas con usuario creadas por la empresa, rol supervisor, sin códigos de invitación).
8. Repite con [`supabase/migrations/20261222000000_plantillas.sql`](supabase/migrations/20261222000000_plantillas.sql)
   (plantillas de mantenimiento configurables por empresa, con criterios de aceptación y versiones).
   Siempre en orden de fecha (el número al inicio del nombre) y cada archivo una sola vez.

## 3. Ajustar el acceso
1. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email** y guarda.
   *(El correo gratuito de Supabase solo envía unos pocos mensajes por hora; para los pilotos es mejor no exigir confirmación.
   Más adelante se puede activar con un servicio de correo propio.)*
2. **Authentication → URL Configuration**:
   - *Site URL*: `https://crisfervas.github.io/mantenqr/`
   - *Redirect URLs*: agrega `https://crisfervas.github.io/mantenqr/**`

## 4. Instalar la función «usuarios»
Es la que crea las cuentas de técnicos, supervisores y clientes (con usuario, sin correo) y restablece contraseñas.
Necesita la clave secreta del servidor, por eso corre en Supabase y no en el teléfono. Supabase se la entrega sola:
**no hay que copiar ninguna clave**.
1. Menú izquierdo → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nombre: `usuarios` (exactamente así).
3. Borra el ejemplo, pega todo el contenido de [`supabase/functions/usuarios/index.ts`](supabase/functions/usuarios/index.ts)
   (en GitHub: **Raw** → seleccionar todo → copiar) y pulsa **Deploy function**.
4. Deja activada la opción **Verify JWT** (o «Enforce JWT verification»): solo usuarios con sesión pueden llamarla.

*(Con la línea de comandos: `npx supabase functions deploy usuarios`.)*

## 5. Pasar los datos de conexión
En **Project Settings → API Keys** (o **Data API**) copia:
- **Project URL** (algo como `https://abcdxyz.supabase.co`)
- la clave **anon / publishable** (empieza con `eyJ…` o `sb_publishable_…`)

Estas dos son **públicas**: van dentro de la app y la seguridad la ponen las reglas de la base de datos.
**Nunca compartas** la clave `service_role` / `secret` ni la contraseña de la base de datos.

Con esos dos datos se completa `config.json`, se ejecuta `python3 build.py` y se sube a GitHub.

## Cómo entra cada persona
- **Dueño:** pestaña «Registrar mi empresa» con su correo; luego elige el **identificador** de la empresa (p. ej. `climaserv`).
  Después entra con «¿Eres el dueño? Entra con tu correo». Recupera su contraseña por correo.
- **Administradores, supervisores, técnicos y clientes:** los crea el administrador en *Más → Usuarios*
  (o en la ficha del cliente). Entran con **empresa + usuario + contraseña temporal** y al primer ingreso crean la suya.
  Si la olvidan, el administrador les asigna una nueva.

## Límite de usuarios por plan (opcional)
`empresas.max_usuarios` limita cuántos usuarios internos **activos** (administradores, supervisores y técnicos) puede tener
una empresa. Vacío = sin límite (así quedan los pilotos). Los accesos de clientes no cuentan. Se cambia solo desde
el **SQL Editor** de Supabase, nunca desde la app, por ejemplo:
`update empresas set max_usuarios = 4 where slug = 'climaserv';`

## Límites del plan gratuito (diciembre 2026, verificar en supabase.com/pricing)
- 500 MB de base de datos y 1 GB de archivos (fotos): con fotos de ~150 KB, unas 6 000 fotos.
- El proyecto se **pausa tras 1 semana sin uso**; con pilotos activos no pasa. Se reactiva desde el panel.
- Cuando haya clientes pagando, el plan Pro (USD 25/mes) quita la pausa y amplía el espacio.
