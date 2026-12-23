"""Pone la portada en docs/index.html: título corto, botones de descarga, instalación y vídeo.

Uso: python3 scripts/portada.py
Se puede ejecutar varias veces: cada vez sustituye la portada anterior, no la duplica.
"""
import base64
import html
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
page_path = root / 'docs/index.html'
video = root / 'docs/Cerebro-video.mp4'
poster = root / 'video/poster.jpg'
repo = 'https://github.com/AlessioGonzalez/obsidian-portable-cerebro'
version = '4.2.0'

page = page_path.read_text(encoding='utf-8')
title = html.unescape(re.search(r'<title>(.*?)</title>', page, re.S).group(1))

style = """/* portada:inicio */
.hero .cta{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem;margin:2rem 0 0}
.hero .download,.hero .ghost{display:inline-flex;align-items:center;gap:.7em;padding:1em 1.4em;border-radius:12px;font:700 1.05rem var(--sans);text-decoration:none}
.hero .download{background:#a5ece0;color:#09262a}
.hero .download:hover{background:#d7fff7}
.hero .ghost{color:#e6f7f4;border:1px solid #ffffff3d;background:#ffffff0a}
.hero .ghost:hover{background:#ffffff1a}
.hero .download:focus-visible,.hero .ghost:focus-visible{outline:3px solid white;outline-offset:5px}
.hero p.package{font:.92rem/1.6 var(--sans)!important}
.hero .install{max-width:39rem;margin:1.2rem auto;font:1rem/1.6 var(--sans);text-align:left;color:#c3cad1;background:#ffffff09;border:1px solid #ffffff24;padding:1rem 1.5rem;border-radius:12px}
.hero .install summary{cursor:pointer;font-weight:650;color:#f2f4f6}
.hero .install a{color:#a5ece0}
.hero .install code{font:.88em var(--mono);color:#e6f7f4;overflow-wrap:anywhere}
.hero .film{max-width:52rem;margin:2.4rem auto 0}
.hero .film video{width:100%;height:auto;display:block;border-radius:16px;background:#000;box-shadow:0 30px 80px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.hero .film .install{max-width:52rem}
@media print{.hero .cta,.hero .package,.hero .install,.hero .film{display:none!important}}
/* portada:fin */"""

intro = f'''<!-- portada:inicio -->
<div class="cta">
<a class="download" href="{repo}/archive/refs/heads/main.zip"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5"/></svg>Descargar el proyecto</a>
<a class="ghost" href="{repo}">Ver el código en GitHub</a>
</div>
<p class="package">Cerebro {version} · Para Obsidian 1.15.1, que se descarga aparte desde su web oficial · ZIP del repositorio<br>Funciona en Linux, Windows y macOS.</p>
<details class="install" open><summary>Empezar en 3 pasos</summary>
<ol><li>Descarga Obsidian 1.15.1 desde las <a href="https://github.com/obsidianmd/obsidian-releases/releases">versiones oficiales</a> y comprueba la suma SHA-256 del <a href="#2-materiales">apartado 2</a>. Obsidian no se incluye en el proyecto.</li>
<li>Copia el lanzador de tu sistema junto a Obsidian en el USB, como explica el <a href="#3-3-obsidian-portable-en-el-usb">apartado 3.3</a>.</li>
<li>Copia la carpeta <code>cerebro/</code> en <code>&lt;tu vault&gt;/.obsidian/plugins/cerebro/</code> y actívalo en Ajustes → Complementos de la comunidad.</li></ol>
</details>
'''
if video.exists() and poster.exists():
    data = 'data:image/jpeg;base64,' + base64.b64encode(poster.read_bytes()).decode()
    intro += f'''<section class="film" aria-labelledby="film-title">
<p class="kicker" id="film-title">Cómo funciona · vídeo con música</p>
<video controls preload="metadata" playsinline width="1920" height="1080" poster="{data}" aria-describedby="film-transcript">
<source src="./{video.name}" type="video/mp4">
<a href="./{video.name}">Descargar el vídeo en MP4</a>
</video>
<details class="install" id="film-transcript"><summary>Descripción del vídeo</summary>
<ol><li>Obsidian portable + Cerebro: tus notas, en un universo.</li>
<li>Se abre desde un USB en Linux, Windows y macOS. La configuración viaja en el USB y no deja rastro en el equipo.</li>
<li>El universo 3D: cada punto es una nota y las líneas son sus enlaces. Con 12.000 partículas, un fotograma tarda 3,8 ms.</li>
<li>Cinco de las 13 formas: Galaxia, Anillo, Espiral barrada, Esfera y Elíptica.</li>
<li>El modo Ordenador muestra todos los archivos de la carpeta personal: 21.559 archivos en menos de 0,1 s, solo por nombre y carpeta, sin leer su contenido.</li>
<li>El diario guarda tu ánimo y tus emociones, y el asistente local responde qué tienes hoy sin usar ninguna API.</li>
<li>Los agentes de Claude Code siguen las reglas de <code>CLAUDE.md</code>: crean la nota en su carpeta y la enlazan desde <code>Inicio.md</code>.</li>
<li>El script de privacidad busca correos, IP, dominios, nombres y claves: 0 coincidencias.</li></ol>
</details>
</section>
'''
intro += '<!-- portada:fin -->\n'

# 1. estilos
page = re.sub(r'/\* portada:inicio \*/.*?/\* portada:fin \*/', '', page, flags=re.S)
page = page.replace('</style>', style + '</style>', 1)
# 2. cabecera: título corto y el largo como entradilla
head = re.compile(r'(<div class="hero-in"><p class="kicker">[^<]*</p>\n)<h1[^>]*>.*?</h1>(?:<p class="lead">.*?</p>)?\n', re.S)
if not head.search(page):
    sys.exit('No encuentro la cabecera del informe en docs/index.html')
page = head.sub(lambda m: m.group(1) + '<h1>Obsidian portable + Cerebro</h1><p class="lead">' + html.escape(title, quote=False) + '</p>\n', page, count=1)
# 3. botones, instalación y vídeo, justo antes de la figura de la cabecera
page = re.sub(r'<!-- portada:inicio -->.*?<!-- portada:fin -->\n', '', page, flags=re.S)
anchor = '</p>\n<figure>'
if page.count('<p class="meta">') != 1 or anchor not in page:
    sys.exit('No encuentro la figura de la cabecera en docs/index.html')
page = page.replace(anchor, '</p>\n' + intro + '<figure>', 1)
page_path.write_text(page, encoding='utf-8')
print('Portada actualizada en', page_path.relative_to(root))
