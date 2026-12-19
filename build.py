#!/usr/bin/env python3
"""Genera la app publicable a partir de src/:
  index.html  (un solo archivo con estilos, código y librerías)
  sw.js       (service worker; su versión cambia con el contenido)
  vendor/     (lector de Excel, se carga solo cuando hace falta)
La conexión al servidor se toma de config.json (URL y clave pública de Supabase)."""
import hashlib, json, shutil
from pathlib import Path
root = Path(__file__).parent
src = root / "src"
cfg = json.loads((root / "config.json").read_text(encoding="utf-8"))
html = (src / "shell.html").read_text(encoding="utf-8")
parts = {
    "/*CSS*/": (src / "styles.css").read_text(encoding="utf-8"),
    "/*QRLIB*/": (src / "lib/qrcode.js").read_text(encoding="utf-8"),
    "/*SUPABASE*/": (root / "node_modules/@supabase/supabase-js/dist/umd/supabase.js").read_text(encoding="utf-8"),
    "/*PLANTILLAS*/": json.dumps(json.loads((src / "plantillas-base.json").read_text(encoding="utf-8")), ensure_ascii=False),
    "/*CONFIG*/": json.dumps({"supabaseUrl": cfg.get("supabaseUrl", ""), "supabaseAnonKey": cfg.get("supabaseAnonKey", "")}),
    "/*APPJS*/": (src / "app.js").read_text(encoding="utf-8"),
}
for k, v in parts.items():
    assert html.count(k) == 1, k
    html = html.replace(k, v.replace("</script", "<\\/script"))
(root / "vendor").mkdir(exist_ok=True)
shutil.copy(root / "node_modules/xlsx/dist/xlsx.mini.min.js", root / "vendor/xlsx.mini.min.js")
ver = hashlib.sha256((html + (root / "src/sw.js").read_text()).encode()).hexdigest()[:10]
html = html.replace("__VERSION__", ver)
(root / "index.html").write_text(html, encoding="utf-8")
(root / "sw.js").write_text((src / "sw.js").read_text(encoding="utf-8").replace("__VERSION__", ver), encoding="utf-8")
print(f"index.html ({len(html)//1024} KB) y sw.js generados · versión {ver} · servidor: {'configurado' if cfg.get('supabaseUrl') else 'NO configurado (solo demo)'}")
