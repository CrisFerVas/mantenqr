#!/usr/bin/env python3
"""Genera index.html (un solo archivo) y sw.js a partir de src/.
La versión del service worker cambia sola con el contenido, así el teléfono recibe cada actualización."""
import hashlib
from pathlib import Path
root = Path(__file__).parent
html = (root / "src/app.html").read_text(encoding="utf-8")
lib = (root / "src/lib/qrcode.js").read_text(encoding="utf-8")
out = html.replace("/*QRLIB*/", lib, 1)
ver = hashlib.sha256(out.encode()).hexdigest()[:10]
out = out.replace("__VERSION__", ver)
(root / "index.html").write_text(out, encoding="utf-8")
sw = (root / "src/sw.js").read_text(encoding="utf-8").replace("__VERSION__", ver)
(root / "sw.js").write_text(sw, encoding="utf-8")
print(f"index.html ({len(out)//1024} KB) y sw.js generados · versión {ver}")
