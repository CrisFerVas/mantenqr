# MantenQR · maqueta clicable

Maqueta navegable de la app de mantenimiento con código QR (datos ficticios).

- **Abrir:** `index.html` en Chrome (PC o Android). Es un solo archivo, funciona sin internet.
- **Editar:** cambiar `src/app.html` y ejecutar `python3 build.py` para regenerar `index.html`.
- **Librería QR:** `src/lib/qrcode.js` (qrcode-generator 1.4.4, Kazuhiko Arase, licencia MIT).

## Qué se puede probar
1. **Técnico:** agenda del día → ficha del equipo → checklist → mediciones (calcula ΔT) → fotos (cámara o ejemplo) → firma → informe PDF.
2. **Modo sin conexión:** botón de wifi en "Hoy"; los informes quedan "por sincronizar" hasta reconectar.
3. **Escanear:** cámara real (Chrome Android, con HTTPS) o simulación.
4. **Administrador:** panel con cumplimiento y vencidos, agenda de preventivos, nuevo equipo con etiqueta QR imprimible.
5. **Cliente:** sus equipos e informes.

Los datos se guardan en el navegador (localStorage) y se reinician cada día o con "Reiniciar demo".

## App instalable (PWA)
- `manifest.webmanifest`, `sw.js` e `icons/` la hacen instalable y usable sin conexión, como PlanMark.
- Debe servirse por **HTTPS** (GitHub Pages). Abriendo `index.html` como archivo funciona, pero no se puede instalar.
- En Android (Chrome): botón **Instalar MantenQR** en la pantalla de inicio, o menú ⋮ › *Instalar app*.
- `build.py` cambia la versión del service worker en cada cambio, así el teléfono recibe las actualizaciones.
