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
   Siempre en orden de fecha (el número al inicio del nombre) y cada archivo una sola vez.

## 3. Ajustar el acceso
1. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email** y guarda.
   *(El correo gratuito de Supabase solo envía unos pocos mensajes por hora; para los pilotos es mejor no exigir confirmación.
   Más adelante se puede activar con un servicio de correo propio.)*
2. **Authentication → URL Configuration**:
   - *Site URL*: `https://crisfervas.github.io/mantenqr/`
   - *Redirect URLs*: agrega `https://crisfervas.github.io/mantenqr/**`

## 4. Pasar los datos de conexión
En **Project Settings → API Keys** (o **Data API**) copia:
- **Project URL** (algo como `https://abcdxyz.supabase.co`)
- la clave **anon / publishable** (empieza con `eyJ…` o `sb_publishable_…`)

Estas dos son **públicas**: van dentro de la app y la seguridad la ponen las reglas de la base de datos.
**Nunca compartas** la clave `service_role` / `secret` ni la contraseña de la base de datos.

Con esos dos datos se completa `config.json`, se ejecuta `python3 build.py` y se sube a GitHub.

## Límites del plan gratuito (diciembre 2026, verificar en supabase.com/pricing)
- 500 MB de base de datos y 1 GB de archivos (fotos): con fotos de ~150 KB, unas 6 000 fotos.
- El proyecto se **pausa tras 1 semana sin uso**; con pilotos activos no pasa. Se reactiva desde el panel.
- Cuando haya clientes pagando, el plan Pro (USD 25/mes) quita la pausa y amplía el espacio.
