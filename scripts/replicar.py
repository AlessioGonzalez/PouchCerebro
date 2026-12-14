"""Genera la guía «Replicar Obsidian portable + Cerebro desde cero» en HTML y en PDF.

Uso:
  python3 -I scripts/replicar.py            docs/replicar.html (solo la biblioteca estándar)
  <python con playwright> -I scripts/replicar.py --pdf
                                            además docs/Obsidian-portable-Cerebro-replicar-desde-cero.pdf

La fuente es docs/replicar.md. El apéndice con el código se añade solo, leyendo los archivos del
repositorio, así la guía nunca se queda atrás respecto al código. Para el PDF hace falta Playwright con
Chromium; el entorno de PouchFrames ya lo trae: ~/.local/share/pouchframes/venv/bin/python.
"""
import html
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
docs = root / 'docs'
fuente = docs / 'replicar.md'
salida_html = docs / 'replicar.html'
salida_pdf = docs / 'Obsidian-portable-Cerebro-replicar-desde-cero.pdf'
apendice = [  # (título, archivo, lenguaje)
    ('A.1 Lanzador de Linux: lanzadores/Obsidian.sh', 'lanzadores/Obsidian.sh', 'bash'),
    ('A.2 Lanzador de macOS: lanzadores/Obsidian.command', 'lanzadores/Obsidian.command', 'bash'),
    ('A.3 Lanzador de Windows: lanzadores/Obsidian.bat', 'lanzadores/Obsidian.bat', 'bat'),
    ('A.4 Reglas para agentes: agentes/CLAUDE-notas.md', 'agentes/CLAUDE-notas.md', 'markdown'),
    ('A.5 Índice del vault: plantilla-vault/Inicio.md', 'plantilla-vault/Inicio.md', 'markdown'),
    ('A.6 Marcadores: plantilla-vault/Privacidad del vault.md', 'plantilla-vault/Privacidad del vault.md', 'markdown'),
    ('A.7 Búsqueda de datos privados: scripts/buscar-datos-privados.sh', 'scripts/buscar-datos-privados.sh', 'bash'),
    ('A.8 Manifiesto del plugin: cerebro/manifest.json', 'cerebro/manifest.json', 'json'),
]
BLOQUE = re.compile(r'(#|```|\||> |- |\d+\. )')


def slug(t: str) -> str:
    t = re.sub(r'<[^>]+>', '', t).lower()
    t = t.translate(str.maketrans('áéíóúüñ', 'aeiouun'))
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def inline(s: str) -> str:
    """Código, negrita y enlaces. El código se escapa aparte para no tocar lo que lleva dentro."""
    out = []
    for p in re.split(r'(`[^`]+`)', s):
        if len(p) > 1 and p.startswith('`') and p.endswith('`'):
            out.append('<code>' + html.escape(p[1:-1]) + '</code>')
            continue
        p = html.escape(p, quote=False)
        p = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', p)
        p = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'<a href="\2">\1</a>', p)
        p = re.sub(r'(?<![">])(https?://[^\s<),]*[^\s<),.])', r'<a href="\1">\1</a>', p)
        out.append(p)
    return ''.join(out)


def tabla(filas: list[str]) -> str:
    celdas = [[c.strip() for c in f.strip().strip('|').split('|')] for f in filas]
    cab, cuerpo = celdas[0], celdas[2:]
    h = '<div class="tw"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in cab) + '</tr></thead><tbody>'
    h += ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in f) + '</tr>' for f in cuerpo)
    return h + '</tbody></table></div>'


def convertir(md: str) -> tuple[str, str, str, list[tuple[int, str, str]]]:
    """Convierte el Markdown sencillo de docs/replicar.md y añade el apéndice con el código."""
    lineas = md.splitlines()
    titulo = lineas[0].removeprefix('# ').strip()
    meta = lineas[2].strip()
    cuerpo, toc, i, abierta = [], [], 3, False
    while i < len(lineas):
        l = lineas[i]
        if not l.strip():
            i += 1
            continue
        if l.startswith('```'):
            lang = l[3:].strip() or 'text'
            j = i + 1
            while j < len(lineas) and not lineas[j].startswith('```'):
                j += 1
            cuerpo.append(f'<pre class="{lang}"><code>{html.escape(chr(10).join(lineas[i + 1:j]))}</code></pre>')
            i = j + 1
            continue
        if l.startswith(('## ', '### ')):
            nivel = 2 if l.startswith('## ') else 3
            texto = l[nivel + 1:].strip()
            ident = slug(texto)
            if nivel == 2:
                cuerpo.append(('</section>' if abierta else '') + f'<section id="{ident}">')
                abierta = True
            toc.append((nivel, ident, inline(texto)))
            cuerpo.append(f'<h{nivel} id="h-{ident}">{inline(texto)}</h{nivel}>')
            i += 1
            continue
        j = i
        if l.startswith('|'):
            while j < len(lineas) and lineas[j].startswith('|'):
                j += 1
            cuerpo.append(tabla(lineas[i:j]))
        elif l.startswith('> '):
            while j < len(lineas) and lineas[j].startswith('> '):
                j += 1
            cuerpo.append('<aside class="aviso">' + inline(' '.join(x[2:] for x in lineas[i:j])) + '</aside>')
        elif re.match(r'(- |\d+\. )', l):
            tag = 'ul' if l.startswith('- ') else 'ol'
            while j < len(lineas) and re.match(r'(- |\d+\. )', lineas[j]):
                j += 1
            items = ''.join('<li>' + inline(re.sub(r'^(- |\d+\. )', '', x)) + '</li>' for x in lineas[i:j])
            cuerpo.append(f'<{tag}>{items}</{tag}>')
        else:
            while j < len(lineas) and lineas[j].strip() and not BLOQUE.match(lineas[j]):
                j += 1
            cuerpo.append('<p>' + inline(' '.join(x.strip() for x in lineas[i:j])) + '</p>')
        i = j
    for titulo_a, archivo, lang in apendice:
        ident = slug(titulo_a)
        codigo = (root / archivo).read_text(encoding='utf-8').rstrip('\n')
        toc.append((3, ident, html.escape(titulo_a)))
        cuerpo.append(f'<h3 id="h-{ident}" class="ap">{html.escape(titulo_a)} <span>{codigo.count(chr(10)) + 1} líneas</span></h3>')
        cuerpo.append(f'<pre class="{lang} fuente"><code>{html.escape(codigo)}</code></pre>')
    if abierta:
        cuerpo.append('</section>')
    return titulo, meta, '\n'.join(cuerpo), toc


CSS = """
:root{--bg:#f7f6f2;--card:#fff;--ink:#1a1d21;--mute:#565f6b;--line:#e3e0d8;--soft:#efede7;--acc:#2f6f73;--warn:#C2410C;
--sans:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;--serif:'Iowan Old Style','Palatino Linotype',Charter,'Book Antiqua',Georgia,serif;--mono:ui-monospace,'SF Mono','JetBrains Mono',Menlo,Consolas,monospace}
@media screen and (prefers-color-scheme:dark){:root{--bg:#0e1013;--card:#15181c;--ink:#e6e8eb;--mute:#9aa3ad;--line:#262a30;--soft:#1b1f24;--acc:#6fc2c6;--warn:#EA7620}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:1.5rem}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.65 var(--sans);-webkit-font-smoothing:antialiased}
a{color:var(--acc);text-underline-offset:.18em;overflow-wrap:anywhere}
:focus-visible{outline:3px solid var(--acc);outline-offset:3px;border-radius:6px}
.skip{position:absolute;left:1rem;top:-4rem;background:#fff;color:#000;padding:.6rem 1rem;border-radius:8px;z-index:9;font-weight:600}
.skip:focus{top:1rem}
.top{background:radial-gradient(120% 90% at 50% 0%,#1a2228 0%,#08090b 65%);color:#f2f4f6;padding:1.1rem 1.25rem 4rem}
.top :focus-visible{outline-color:#8fd3d6}
.bar{max-width:72rem;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
.bar a.home{color:#c3cad1;text-decoration:none;font-weight:600;min-height:44px;display:inline-flex;align-items:center}
.bar a.home:hover{color:#fff}
.btn{display:inline-flex;align-items:center;gap:.5rem;min-height:44px;padding:.6rem 1.1rem;border-radius:11px;background:#6fc2c6;color:#06191a;font-weight:600;text-decoration:none;transition:background .2s,transform .2s}
.btn:hover{background:#8fd3d6;transform:translateY(-2px)}
.cover{max-width:52rem;margin:3.5rem auto 0;text-align:center}
.cover h1{font:700 clamp(2.4rem,7vw,4.6rem)/1.05 var(--serif);letter-spacing:-.03em;margin:0;text-wrap:balance}
.cover h1 em{display:block;font-style:normal;color:#8fd3d6}
.cover p{color:#c3cad1;font-size:1.08rem;max-width:42rem;margin:1.3rem auto 0;text-wrap:pretty}
.layout{max-width:72rem;margin:0 auto;padding:3rem 1.25rem 5rem;display:grid;grid-template-columns:15rem minmax(0,1fr);gap:3.5rem}
@media (max-width:900px){.layout{grid-template-columns:1fr;gap:1.5rem}}
nav.toc{position:sticky;top:1.5rem;align-self:start;font-size:.9rem;max-height:calc(100vh - 3rem);overflow:auto}
nav.toc b{display:block;font:600 .9rem var(--sans);color:var(--mute);margin-bottom:.6rem}
nav.toc ol{list-style:none;margin:0;padding:0}
nav.toc li a{display:block;padding:.28rem 0 .28rem .7rem;border-left:2px solid var(--line);color:var(--mute);text-decoration:none}
nav.toc li a:hover{color:var(--ink);border-color:var(--acc)}
nav.toc li.n3 a{padding-left:1.5rem;font-size:.84rem}
@media (max-width:900px){nav.toc{position:static;max-height:none}}
main{min-width:0;max-width:48rem}
h2{font:700 clamp(1.8rem,4vw,2.4rem)/1.15 var(--serif);letter-spacing:-.02em;margin:3.2rem 0 1rem;text-wrap:balance}
section:first-child h2{margin-top:0}
h3{font:700 1.3rem/1.25 var(--serif);margin:2.2rem 0 .7rem}
h3.ap span{font:500 .8rem var(--sans);color:var(--mute);margin-left:.4rem}
p,li{text-wrap:pretty}
p{margin:0 0 1rem}
ul,ol{margin:0 0 1rem;padding-left:1.3rem}
li{margin:.3rem 0}
code{font-family:var(--mono);font-size:.86em;background:var(--soft);border:1px solid var(--line);border-radius:5px;padding:.05em .3em;overflow-wrap:anywhere}
pre,code{font-variant-ligatures:none;font-feature-settings:'liga' 0,'calt' 0}
pre{background:#101317;color:#e4e7eb;border-radius:12px;padding:1rem 1.1rem;overflow:auto;margin:0 0 1.2rem;font:.82rem/1.55 var(--mono);tab-size:4}
pre code{background:none;border:0;padding:0;font-size:inherit;color:inherit;overflow-wrap:normal}
pre.fuente{font-size:.74rem;line-height:1.5;max-height:40rem}
.tw{overflow-x:auto;margin:0 0 1.3rem}
table{border-collapse:collapse;width:100%;font-size:.92rem;background:var(--card)}
th,td{text-align:left;vertical-align:top;padding:.55rem .7rem;border-bottom:1px solid var(--line)}
th{font-weight:600;background:var(--soft)}
aside.aviso{border:1px solid var(--warn);border-left-width:4px;background:var(--card);border-radius:10px;padding:.9rem 1.1rem;margin:0 0 1.3rem}
footer{border-top:1px solid var(--line);color:var(--mute);font-size:.88rem;padding:2rem 1.25rem 3rem;text-align:center}
.print-only{display:none}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.btn{transition:none}.btn:hover{transform:none}}
@page{size:A4;margin:16mm 15mm 18mm}
@media print{
 body{font-size:10.5pt;line-height:1.5;background:#fff;color:#1a1d21}
 .bar,.skip,footer{display:none}
 .top{background:#fff;color:#1a1d21;padding:0;min-height:245mm;display:flex;flex-direction:column;justify-content:center;break-after:page}
 .cover{margin:0 auto}
 .cover h1{font-size:38pt}.cover h1 em{color:#2f6f73}
 .cover p{color:#3a4350;font-size:12pt}
 .print-only{display:block}
 .layout{display:block;padding:0;max-width:none}
 nav.toc{position:static;max-height:none;overflow:visible;break-after:page;font-size:10.5pt}
 nav.toc b{font-size:18pt;font-family:var(--serif);color:#1a1d21;margin-bottom:1rem}
 nav.toc li a{border:0;padding:.12rem 0;color:#1a1d21}
 nav.toc li.n3 a{padding-left:1.2rem;color:#565f6b}
 main{max-width:none}
 section{break-before:page}
 h2{margin-top:0;font-size:20pt}
 h3{font-size:13pt;break-after:avoid}
 pre{background:#f3f2ee;color:#1a1d21;border:1px solid #e3e0d8;white-space:pre-wrap;overflow-wrap:anywhere;font-size:8.2pt}
 pre.fuente{font-size:6.6pt;line-height:1.4;max-height:none;overflow:visible}
 table{font-size:9pt}
 tr,aside.aviso{break-inside:avoid}
 a{color:#1a1d21;text-decoration:none}
 code{background:#f3f2ee;border-color:#e3e0d8}
}
"""


def pagina(titulo: str, meta: str, cuerpo: str, toc: list[tuple[int, str, str]]) -> str:
    indice = ''.join(f'<li class="n{n}"><a href="#h-{i}">{t}</a></li>' for n, i, t in toc)
    cabeza, _, resto = titulo.partition(' desde ')
    h1 = f'{html.escape(cabeza)}<em>desde {html.escape(resto)}</em>' if resto else html.escape(titulo)
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(titulo)} · Guía paso a paso</title>
<meta name="description" content="Guía para montar Obsidian portable + Cerebro en tu propio USB: requisitos, sumas SHA-256, lanzadores pieza a pieza, el plugin, pruebas, problemas frecuentes y el código de los lanzadores.">
<meta name="color-scheme" content="light dark">
<link rel="icon" type="image/png" href="favicon.png">
<style>{CSS}</style>
</head>
<body>
<a class="skip" href="#guia">Saltar al contenido</a>
<header class="top">
<div class="bar"><a class="home" href="index.html">← Volver a la web</a><a class="btn" href="{salida_pdf.name}" download>Descargar en PDF</a></div>
<div class="cover"><h1>{h1}</h1><p>{inline(meta)}</p>
<p class="print-only">Web: https://alessiogonzalez.github.io/obsidian-portable-cerebro/ · Código: https://github.com/AlessioGonzalez/obsidian-portable-cerebro</p></div>
</header>
<div class="layout">
<nav class="toc" aria-label="Índice"><b>Índice</b><ol>{indice}</ol></nav>
<main id="guia">
{cuerpo}
</main>
</div>
<footer>Obsidian portable + Cerebro · Alessio Gonzalez · Licencia MIT · Generado desde docs/replicar.md con scripts/replicar.py</footer>
</body>
</html>
'''


def pdf() -> None:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Para el PDF hace falta Playwright. Usa: ~/.local/share/pouchframes/venv/bin/python -I scripts/replicar.py --pdf')
    pie = ('<div style="font:8px ui-sans-serif,system-ui,sans-serif;color:#565f6b;width:100%;padding:0 15mm;'
           'display:flex;justify-content:space-between"><span>Obsidian portable + Cerebro · Replicar desde cero</span>'
           '<span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>')
    with sync_playwright() as p:
        try:
            b = p.chromium.launch()
        except Exception:  # falta el Chromium de esta versión de Playwright: usa el último que haya en la caché
            cache = Path.home() / 'Library/Caches/ms-playwright'
            otros = sorted(cache.glob('chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell'))
            if not otros:
                sys.exit('Falta Chromium para Playwright: ejecuta "playwright install chromium" en ese entorno.')
            b = p.chromium.launch(executable_path=str(otros[-1]))
        pg = b.new_page()
        pg.emulate_media(media='print', color_scheme='light')
        pg.goto(salida_html.as_uri(), wait_until='load')
        pg.pdf(path=str(salida_pdf), format='A4', print_background=True, prefer_css_page_size=True,
               display_header_footer=True, header_template='<span></span>', footer_template=pie,
               outline=True, tagged=True)
        b.close()
    print('PDF:', salida_pdf.relative_to(root), f'({salida_pdf.stat().st_size / 1e6:.1f} MB)')


if __name__ == '__main__':
    salida_html.write_text(pagina(*convertir(fuente.read_text(encoding='utf-8'))), encoding='utf-8')
    print('HTML:', salida_html.relative_to(root))
    if '--pdf' in sys.argv:
        pdf()
