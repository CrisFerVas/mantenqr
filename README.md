# MantenQR

App de mantenimiento con código QR para empresas de climatización: el técnico escanea el equipo, llena el checklist,
registra mediciones y fotos, el cliente firma y el informe queda disponible al instante.

- **Publicada en:** https://crisfervas.github.io/mantenqr/ (GitHub Pages, instalable como app en Android, iPhone y PC).
- **Sin servidor configurado** funciona en modo demostración. Para cuentas reales ver [CONFIGURAR-SERVIDOR.md](CONFIGURAR-SERVIDOR.md).

## Qué hace
| Rol | Funciones |
| --- | --- |
| **Administrador** | Todo lo del supervisor, más: **crea las cuentas** de su equipo y de sus clientes (usuario y contraseña temporal, sin correo), restablece contraseñas, quita accesos; datos de la empresa; codificación de equipos. |
| **Supervisor** | **Plantillas de mantenimiento** por tipo de equipo (tareas, parámetros y criterios de aceptación de la empresa); clientes; equipos (uno a uno o **importados desde Excel**); etiquetas QR en hoja A4; agenda de preventivos y visitas asignadas a técnicos; panel con **indicadores con semáforo** (disponibilidad, preventivo al día, índice de correctivo, parámetros fuera de rango, reparaciones con retraso); **reparaciones externas** con taller, fecha estimada de retorno, costo e **inspección al recibir** (apto / no apto); exportar informes a Excel. |
| **Técnico** | Agenda del día; escanear QR (cámara de la app o la del teléfono); checklist y **parámetros según la plantilla** de su empresa, con semáforo al instante (cumple / observación / falla), ΔT calculado y **foto de evidencia por parámetro**; fotos generales con fecha y hora; firma del cliente; indica si el equipo queda operativo o con falla; **funciona sin señal** y envía solo al reconectar. |
| **Cliente** | Ve solo sus equipos, su estado de mantenimiento (y si están en un taller externo) e informes con fotos, firma y el criterio con que se evaluó cada parámetro (solo lectura). |

**Plantillas:** cada tipo de equipo (Split, VRF, Chiller… o los que cree la empresa) define sus tareas y sus parámetros:
número (con rango aceptable y unidad), lista de opciones, sí/no, texto o diferencia calculada (ΔT). Cada parámetro indica si,
al no cumplir, es solo una **observación** o deja el equipo **con falla**, si es obligatorio y si exige foto. Toda empresa
nueva recibe las plantillas de `src/plantillas-base.json` y las ajusta a su criterio.

**Acceso:** el dueño registra la empresa con su correo y elige un identificador (p. ej. `climaserv`). Todos los demás entran con
**empresa + usuario + contraseña** que les crea el administrador; al primer ingreso crean su propia contraseña. No hay códigos de invitación.
Las cuentas se crean con la función del servidor `supabase/functions/usuarios`.

## Estructura
- `src/shell.html`, `src/styles.css`, `src/app.js`: código de la app. `src/sw.js`: funcionamiento sin conexión.
- `build.py`: genera `index.html` (un solo archivo), `sw.js` y `vendor/` (lector de Excel). Lee `config.json`.
- `supabase/migrations/`: base de datos, permisos por empresa y rol (RLS) y almacenamiento privado de fotos.
- `supabase/functions/usuarios/`: función del servidor que crea cuentas y restablece contraseñas (usa la clave secreta, que nunca va en el teléfono).
- `tests/rls.test.mjs`: pruebas de permisos. `tests/e2e.test.mjs`: recorrido completo en un teléfono simulado.
- `src/maqueta-v1.html`: la primera maqueta (solo referencia).

## Reglas de los procesos
Cómo se enlazan los procesos. La base de datos las hace cumplir; la app las repite para funcionar sin señal.

| Evento | Efecto |
| --- | --- |
| Servicio **Preventivo** o **Instalación** | Reinicia el plazo del próximo preventivo (`equipos.ultimo_servicio`). |
| Servicio **Correctivo** o **Inspección** | No mueve el plazo del preventivo: un correctivo no reemplaza al preventivo. |
| Cualquier servicio | Marca como hechas las visitas pendientes de ese equipo hasta esa fecha. |
| Servicio que deja el equipo **con falla** / **operativo** | Cambia la condición del equipo, salvo que esté en un taller externo. |
| Envío a **taller externo** | El equipo queda «en taller» hasta registrar su retorno; no se sugiere para programar visitas. |
| Retorno **apto** / **no apto** | Operativo / con falla (para reclamar la garantía). |
| **Dar de baja** un equipo | Conserva sus informes; sale de la agenda y de los indicadores. Se puede reactivar. |
| Cambio en una **plantilla** | Crea una versión nueva. Cada informe guarda la versión usada: los anteriores conservan su criterio. |
| Informe con plantilla | El servidor exige los parámetros obligatorios (en preventivos e inspecciones) y sus fotos, calcula las diferencias y evalúa cada parámetro. |
| Parámetro de **falla** fuera de lo aceptable | El equipo debe quedar **con falla** (la app lo marca sola y el servidor lo exige). |
| Informe sincronizado | **No se edita ni se borra.** El número, el nombre del técnico y la hora de registro los fija el servidor. |
| Informe rechazado por el servidor | Se aparta de la cola (reintentar o descartar) para no bloquear a los demás. |
| Técnico desactivado | No ve datos, no registra servicios y no se le asignan visitas. |
| Portal del cliente | Ve el estado de sus reparaciones, sin costo, proveedor ni notas internas. |

## Desarrollo
```bash
npm install
npm run db:start        # Supabase local con Docker
npx supabase functions serve   # función «usuarios» en local (necesaria para las pruebas)
npm run lint            # análisis estático del código (ESLint)
npm test                # lint + build + pruebas de permisos + pruebas de la app
npx supabase db lint    # análisis de las funciones SQL
npx supabase db advisors --level info   # avisos de seguridad y rendimiento de Supabase
```
Las migraciones de `supabase/migrations/` no se editan una vez publicadas: cada cambio va en un archivo nuevo.
Para probar la app local contra el Supabase local, en la consola del navegador:
`localStorage.setItem('mantenqr.backend', JSON.stringify({url:'http://127.0.0.1:54321', key:'<ANON_KEY de supabase status>'}))`

Librerías incluidas: qrcode-generator (MIT), @supabase/supabase-js (MIT), SheetJS Community Edition (Apache-2.0).
