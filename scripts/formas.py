"""Copia en docs/formas.js las 13 formas, los colores y los dígitos de puntos de cerebro/main.js.

La web y el vídeo dibujan así el mismo universo que el plugin, sin mantener dos versiones a mano.
Uso: python3 -I scripts/formas.py
"""
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
js = (root / 'cerebro/main.js').read_text(encoding='utf-8')


def trozo(patron: str) -> str:
    m = re.search(patron, js, re.S | re.M)
    if not m:
        raise SystemExit(f'No encuentro en cerebro/main.js: {patron}')
    return m.group(0)


partes = [
    trozo(r'^const RAINBOW = .*?;$'),
    trozo(r'^const GLYPH = \{.*?^\};'),
    trozo(r'^const SHAPES = .*?\]\];$'),
    trozo(r'^function rng\(.*?(?=^// Genera n puntos)'),
    trozo(r'^function makeShape\(.*?^\}'),
]
salida = root / 'docs/formas.js'
salida.write_text(
    '// Generado por scripts/formas.py desde cerebro/main.js. No editar a mano.\n(() => {\n'
    + '\n'.join(partes)
    + '\nwindow.Formas = { RAINBOW, GLYPH, SHAPES, rng, gauss, makeShape };\n})();\n', encoding='utf-8')
print(salida.relative_to(root), salida.stat().st_size, 'bytes')
