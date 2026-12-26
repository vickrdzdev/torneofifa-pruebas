# Módulo 🎲 Dado: SOLO PRUEBAS. Agrega el Dado al index.html de este repo (torneofifa-pruebas).
# Se corre después de copiar index.html desde el repo principal:  python3 dado/aplicar.py
# Para quitar el Dado: borrar la carpeta dado/ y volver a copiar index.html (sin correr esto).
import sys
p = "index.html"
s = open(p, encoding="utf-8").read()
if "TFDado" in s:
    sys.exit("ya estaba aplicado")
rep = [
    ('<link rel="stylesheet" href="walkout/wo.css">', '<link rel="stylesheet" href="walkout/wo.css">\n<link rel="stylesheet" href="dado/dado.css">\n<script src="dado/dado.js"></script>'),
    ('    { id: "dedulce", icon: "☝🏼", label: "Dedulce" },', '    { id: "dedulce", icon: "☝🏼", label: "Dedulce" },\n    { id: "dado", icon: "🎲", label: "Dado" },'),
    ('      body = dedulceIntroHtml();\n', '      body = dedulceIntroHtml();\n    } else if (activeModule === "dado" && window.TFDado) {\n      body = window.TFDado.introHtml();\n'),
    ('"open-dedulce", ', '"open-dedulce", "open-dado", '),
    ('      case "open-dedulce": openDedulce(); break;', '      case "open-dedulce": openDedulce(); break;\n      case "open-dado": if (window.TFDado) window.TFDado.open(); break;'),
]
for a, b in rep:
    if s.count(a) != 1:
        sys.exit("no encontré: " + a[:60])
    s = s.replace(a, b)
open(p, "w", encoding="utf-8").write(s)
print("Dado aplicado")
