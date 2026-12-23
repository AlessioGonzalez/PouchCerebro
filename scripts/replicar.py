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


# El aspecto en pantalla está en docs/web.css, común a toda la web. Aquí solo queda el del papel.
CSS = """
@page{size:A4;margin:16mm 15mm 18mm}
@media print{
 body{font-size:10.5pt;line-height:1.5;background:#fff;color:#0d141c}
 .barra,.salta,footer,.acciones,.copiar{display:none!important}
 .portadilla{background:#fff;color:#0d141c;min-height:245mm;display:flex;flex-direction:column;justify-content:center;break-after:page}
 .portadilla .caja{padding:0;margin:0}
 .portadilla h1{font-size:44pt}
 .portadilla p{color:#4a5663;font-size:12pt}
 .solo-papel{display:block}
 .lectura{display:block;padding:0;max-width:none}
 .indice{position:static;max-height:none;overflow:visible;break-after:page;font-size:10.5pt}
 .indice summary{font-size:20pt;list-style:none}
 .indice a{padding:.12rem 0;color:#0d141c!important;font-weight:400!important}
 .lectura section{break-before:page}
 .lectura h2{margin-top:0;font-size:22pt}
 .lectura h3{font-size:13pt;break-after:avoid}
 .lectura pre{background:#eef1f4;color:#0d141c;white-space:pre-wrap;overflow-wrap:anywhere;font-size:8.2pt;padding:1rem}
 .lectura pre:has(.copiar){padding-top:1rem}
 .lectura pre.fuente{font-size:6.6pt;line-height:1.4;max-height:none;overflow:visible}
 .lectura main code{background:#eef1f4}
 .aviso{background:#eef1f4}
 .tw table{font-size:9pt}
 tr,.aviso{break-inside:avoid}
 a{color:#0d141c;text-decoration:none}
}
"""

LECTURA_JS = """
document.querySelectorAll('.lectura pre').forEach(p=>{const b=document.createElement('button');b.className='copiar';b.type='button';b.textContent='Copiar';
b.onclick=()=>navigator.clipboard.writeText(p.querySelector('code').innerText).then(()=>{b.textContent='Copiado'},()=>{b.textContent='No se pudo copiar'}).finally(()=>setTimeout(()=>b.textContent='Copiar',1600));p.prepend(b)});
const ind=document.querySelector('.indice'),mq=matchMedia('screen and (max-width:960px)'),ab=()=>{ind.open=!mq.matches};ab();mq.addEventListener('change',ab);
const en=[...ind.querySelectorAll('a')],hs=en.map(a=>document.getElementById(decodeURIComponent(a.hash.slice(1))));let ac;
const sigue=()=>{let k=0;hs.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<innerHeight*.3)k=i});if(k===ac)return;ac=k;en.forEach((a,i)=>a.classList.toggle('on',i===k))};
addEventListener('scroll',sigue,{passive:true});sigue();
"""


def documento(titulo: str, descripcion: str, h1: str, entrada: str, acciones: str, indice: str, cuerpo: str, actual: str) -> str:
    """Plantilla de las páginas de lectura: la guía y el informe."""
    aqui = lambda f: ' aria-current="page"' if f == actual else ''
    return f'''<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(titulo)}</title>
<meta name="description" content="{html.escape(descripcion)}">
<meta name="theme-color" content="#000000">
<link rel="canonical" href="https://alessiogonzalez.github.io/obsidian-portable-cerebro/{actual}">
<meta property="og:title" content="{html.escape(titulo)}">
<meta property="og:description" content="{html.escape(descripcion)}">
<meta property="og:image" content="https://alessiogonzalez.github.io/obsidian-portable-cerebro/Cerebro-og.jpg">
<link rel="icon" type="image/png" href="favicon.png">
<link rel="stylesheet" href="web.css">
<style>{CSS}</style>
</head>
<body>
<a class="salta" href="#texto">Saltar al contenido</a>
<header class="barra"><div class="caja"><a class="marca" href="./"><img src="Cerebro-icono.png" width="30" height="30" alt="">Obsidian portable</a><a href="./#video">Vídeo</a><a href="replicar.html"{aqui('replicar.html')}>Guía</a><a href="informe.html"{aqui('informe.html')}>Informe</a><a href="https://github.com/AlessioGonzalez/obsidian-portable-cerebro">GitHub</a></div></header>
<div class="portadilla"><div class="caja"><h1>{h1}</h1>{entrada}<div class="acciones">{acciones}</div></div></div>
<div class="lectura">
<details class="indice" open><summary>Índice</summary><ol>{indice}</ol></details>
<main id="texto">
{cuerpo}
</main>
</div>
<footer><div class="caja"><span>Hecho por Alessio Gonzalez. Licencia MIT.</span><nav aria-label="Pie"><a href="./">Inicio</a><a href="replicar.html">Guía</a><a href="informe.html">Informe técnico</a><a href="https://github.com/AlessioGonzalez/obsidian-portable-cerebro">Código en GitHub</a></nav></div></footer>
<script>{LECTURA_JS}</script>
</body>
</html>
'''


def pagina(titulo: str, meta: str, cuerpo: str, toc: list[tuple[int, str, str]]) -> str:
    indice = ''.join(f'<li class="n{n}"><a href="#h-{i}">{t}</a></li>' for n, i, t in toc)
    entrada = (f'<p>{inline(meta)}</p><p class="solo-papel">Web: https://alessiogonzalez.github.io/obsidian-portable-cerebro/<br>'
               'Código: https://github.com/AlessioGonzalez/obsidian-portable-cerebro</p>')
    return documento(
        titulo + ': guía paso a paso',
        'Guía para montar Obsidian portable + Cerebro en tu propio USB: requisitos, sumas SHA-256, lanzadores pieza a pieza, '
        'el plugin, pruebas, problemas frecuentes y el código de los lanzadores.',
        html.escape(titulo), entrada,
        f'<a class="boton" href="{salida_pdf.name}" download>Descargar en PDF</a>', indice, cuerpo, 'replicar.html')


def pdf() -> None:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        sys.exit('Para el PDF hace falta Playwright. Usa: ~/.local/share/pouchframes/venv/bin/python -I scripts/replicar.py --pdf')
    pie = ('<div style="font:8px ui-sans-serif,system-ui,sans-serif;color:#4a5663;width:100%;padding:0 15mm;'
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
