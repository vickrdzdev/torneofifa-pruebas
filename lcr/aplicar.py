# Módulo 🎲 LCR: SOLO PRUEBAS. Agrega el LCR al index.html de este repo (torneofifa-pruebas).
# Se corre después de copiar index.html desde el repo principal:  python3 lcr/aplicar.py
# Para quitar el LCR: borrar la carpeta lcr/ y volver a copiar index.html (sin correr esto).
import sys
p = "index.html"
s = open(p, encoding="utf-8").read()
if "TFLcr" in s:
    sys.exit("ya estaba aplicado")
rep = [
    ('<link rel="stylesheet" href="walkout/wo.css">', '<link rel="stylesheet" href="walkout/wo.css">\n<link rel="stylesheet" href="lcr/lcr.css">\n<script src="lcr/lcr.js"></script>'),
    ('    { id: "dedulce", icon: "☝🏼", label: "Dedulce" },', '    { id: "dedulce", icon: "☝🏼", label: "Dedulce" },\n    { id: "lcr", icon: "🎲", label: "LCR" },'),
    ('      body = dedulceIntroHtml();\n', '      body = dedulceIntroHtml();\n    } else if (activeModule === "lcr" && window.TFLcr) {\n      body = window.TFLcr.introHtml(state.players.map(p => p.name));\n'),
    ('"open-dedulce", ', '"open-dedulce", "open-lcr", '),
    ('const busy = document.querySelector(".modal-overlay, .wo-layer")', 'const busy = document.querySelector(".modal-overlay, .wo-layer, .lcr-layer")'),
    ('      case "open-dedulce": openDedulce(); break;', '      case "open-dedulce": openDedulce(); break;\n      case "open-lcr": if (window.TFLcr) window.TFLcr.open(); break;'),
]
for a, b in rep:
    if s.count(a) != 1:
        sys.exit("no encontré: " + a[:60])
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("LCR aplicado")
