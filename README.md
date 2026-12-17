# MantenQR

App de mantenimiento con código QR para empresas de climatización: el técnico escanea el equipo, llena el checklist,
registra mediciones y fotos, el cliente firma y el informe queda disponible al instante.

- **Publicada en:** https://crisfervas.github.io/mantenqr/ (GitHub Pages, instalable como app en Android, iPhone y PC).
- **Sin servidor configurado** funciona en modo demostración. Para cuentas reales ver [CONFIGURAR-SERVIDOR.md](CONFIGURAR-SERVIDOR.md).

## Qué hace
| Rol | Funciones |
| --- | --- |
| **Administrador** | Crea la empresa; clientes con código de acceso al portal; equipos (uno a uno o **importados desde Excel**); etiquetas QR en hoja A4; agenda de preventivos y visitas asignadas a técnicos; panel con **indicadores con semáforo** (disponibilidad, preventivo al día, índice de correctivo, reparaciones con retraso); **reparaciones externas** con taller, fecha estimada de retorno, costo e **inspección al recibir** (apto / no apto); **códigos por familia** (SPL-0001, CHL-0001…) con recodificación de los existentes; exportar informes a Excel; invitar técnicos con un código. |
| **Técnico** | Agenda del día; escanear QR (cámara de la app o la del teléfono); checklist por tipo de equipo, mediciones con ΔT automático, fotos con fecha y hora, firma del cliente; indica si el equipo queda operativo o con falla; **funciona sin señal** y envía solo al reconectar. |
| **Cliente** | Ve solo sus equipos, su estado de mantenimiento (y si están en un taller externo) e informes con fotos y firma (solo lectura). |

## Estructura
- `src/shell.html`, `src/styles.css`, `src/app.js`: código de la app. `src/sw.js`: funcionamiento sin conexión.
- `build.py`: genera `index.html` (un solo archivo), `sw.js` y `vendor/` (lector de Excel). Lee `config.json`.
- `supabase/migrations/`: base de datos, permisos por empresa y rol (RLS) y almacenamiento privado de fotos.
- `tests/rls.test.mjs`: pruebas de permisos. `tests/e2e.test.mjs`: recorrido completo en un teléfono simulado.
- `src/maqueta-v1.html`: la primera maqueta (solo referencia).

## Desarrollo
```bash
npm install
npm run db:start        # Supabase local con Docker
npm test                # build + pruebas de permisos + pruebas de la app
```
Para probar la app local contra el Supabase local, en la consola del navegador:
`localStorage.setItem('mantenqr.backend', JSON.stringify({url:'http://127.0.0.1:54321', key:'<ANON_KEY de supabase status>'}))`

Librerías incluidas: qrcode-generator (MIT), @supabase/supabase-js (MIT), SheetJS Community Edition (Apache-2.0).
