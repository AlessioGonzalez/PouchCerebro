"""Genera docs/informe.html desde docs/informe.md, con el aspecto común de la web.

Uso: python3 -I scripts/informe.py   (solo la biblioteca estándar)
Los identificadores de los apartados conservan los acentos (#4-2-métricas), porque la web y otros documentos los enlazan.
Las figuras se enlazan como archivos: antes iban incrustadas y la página pesaba 5,3 MB.
"""
import html
import re
import struct
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from replicar import BLOQUE, docs, documento, tabla  # noqa: E402
import replicar  # noqa: E402

REPO = 'https://github.com/AlessioGonzalez/obsidian-portable-cerebro'
ESTADOS = {'Superada': 'ok', 'No probada': 'falta', 'Fallida': 'falta'}


def slug(t: str) -> str:
    return re.sub(r'[^\w]+', '-', re.sub(r'[`*]', '', t).lower()).strip('-')


def inline(s: str) -> str:
    out = []
    for p in re.split(r'(`[^`]+`)', s):
        if len(p) > 1 and p[0] == p[-1] == '`':
            out.append('<code>' + html.escape(p[1:-1].replace('\\|', '|')) + '</code>')
            continue
        p = html.escape(p, quote=False)
        p = re.sub(r'(?<![\w"(])(https?://[^\s<),]*[^\s<),.])', r'<a href="\1">\1</a>', p)
        out.append(re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', p))
    t = ''.join(out)
    t = re.sub(r'\[((?:[^\[\]]|\[\[.*?\]\])+)\]\(([^)]+)\)', enlace, t)
    return re.sub(r'(?<!\*)\*([^*\s][^*]*)\*(?!\*)', r'<em>\1</em>', t)


def enlace(m: re.Match) -> str:
    destino = m[2]
    if not re.match(r'https?:|#', destino):
        ruta = (docs / destino).resolve()
        if not ruta.exists():
            sys.exit(f'Enlace roto en informe.md: {destino}')
        if docs not in ruta.parents:  # fuera de docs/ no se publica en Pages: se enlaza a GitHub
            destino = f'{REPO}/{"tree" if ruta.is_dir() else "blob"}/main/{ruta.relative_to(docs.parent)}'
    return f'<a href="{html.escape(destino)}">{m[1]}</a>'


def medidas(f: Path) -> tuple[int, int]:
    b = f.read_bytes()[:40]
    if b[:3] == b'GIF':
        return struct.unpack('<HH', b[6:10])
    if b[12:16] == b'VP8X':
        return 1 + int.from_bytes(b[24:27], 'little'), 1 + int.from_bytes(b[27:30], 'little')
    if b[12:16] == b'VP8 ':
        w, h = struct.unpack('<HH', b[26:30])
        return w & 0x3fff, h & 0x3fff
    n = int.from_bytes(b[21:25], 'little')  # VP8L
    return (n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1


def convertir(md: str):
    replicar.inline = inline  # tabla() usa la misma conversión que el resto del informe
    ls, cuerpo, toc, i, abierta, meta = md.splitlines(), [], [], 1, False, ''
    titulo = ls[0].removeprefix('# ').strip()
    while i < len(ls):
        l = ls[i]
        if not l.strip():
            i += 1
        elif l.lstrip().startswith('```'):
            j = i + 1
            while not ls[j].lstrip().startswith('```'):
                j += 1
            cuerpo.append('<pre><code>' + html.escape('\n'.join(ls[i + 1:j])) + '</code></pre>')
            i = j + 1
        elif m := re.match(r'(#{2,4}) (.+)', l):
            n, ident = len(m[1]), slug(m[2])
            if n == 2:
                cuerpo.append(('</section>' if abierta else '') + '<section>')
                abierta = True
            if n < 4:
                toc.append((n, ident, inline(m[2])))
            cuerpo.append(f'<h{n} id="{ident}">{inline(m[2])}</h{n}>')
            i += 1
        elif m := re.match(r'!\[(.*?)\]\((.+?)\)', l):
            w, h = medidas(docs / m[2])
            pie, k = '', i + 1
            while k < len(ls) and not ls[k].strip():
                k += 1
            if k < len(ls) and re.fullmatch(r'\*[^*].*\*', ls[k].strip()):
                pie, i = f'<figcaption>{inline(ls[k].strip()[1:-1])}</figcaption>', k
            cuerpo.append(f'<figure><img src="{m[2]}" width="{w}" height="{h}" loading="lazy" alt="{html.escape(m[1])}">{pie}</figure>')
            i += 1
        elif l.startswith('|'):
            j = i
            while j < len(ls) and ls[j].startswith('|'):
                j += 1
            t = tabla([re.sub(r'\\\|', '&#124;', x) for x in ls[i:j]]).replace('&amp;#124;', '|')
            for e, c in ESTADOS.items():
                t = t.replace(f'<td>{e}</td>', f'<td class="{c}">{e}</td>')
            cuerpo.append(t)
            i = j
        elif re.match(r'(- |\d+\. )', l):
            tag, items, cod = ('ul' if l.startswith('- ') else 'ol'), [], None
            while i < len(ls) and (re.match(r'(- |\d+\. )', ls[i]) or ls[i].startswith('  ') or cod is not None):
                x = ls[i]
                if cod is not None:
                    if x.strip() == '```':
                        items[-1] += '<pre><code>' + html.escape('\n'.join(cod)) + '</code></pre>'
                        cod = None
                    else:
                        cod.append(x[3:] if x.startswith('   ') else x)
                elif x.strip().startswith('```'):
                    cod = []
                elif x.startswith('  '):
                    items[-1] += ' ' + inline(x.strip())
                else:
                    items.append(inline(re.sub(r'^(- |\d+\. )', '', x)))
                i += 1
            cuerpo.append(f'<{tag}>' + ''.join(f'<li>{x}</li>' for x in items) + f'</{tag}>')
        else:
            j = i + 1
            while j < len(ls) and ls[j].strip() and not BLOQUE.match(ls[j]) and not ls[j].startswith('!['):
                j += 1
            p = inline(' '.join(ls[i:j]).removeprefix('> '))
            if not meta and '<strong>Fecha:</strong>' in p:
                meta = p
            else:
                cuerpo.append(f'<p>{p}</p>')
            i = j
    return titulo, meta, '\n'.join(cuerpo) + '</section>', toc


if __name__ == '__main__':
    titulo, meta, cuerpo, toc = convertir((docs / 'informe.md').read_text(encoding='utf-8'))
    ids = [i for _, i, _ in toc]
    if len(ids) != len(set(ids)):
        sys.exit('Hay apartados con el mismo identificador')
    indice = ''.join(f'<li class="n{n}"><a href="#{i}">{t}</a></li>' for n, i, t in toc)
    salida = docs / 'informe.html'
    salida.write_text(documento(
        'Informe técnico: Obsidian portable + Cerebro',
        'Cómo se hizo y se midió un sistema de notas local con Obsidian en un USB, un panel propio y reglas para agentes de IA.',
        'Informe técnico', f'<p>{html.escape(titulo)}</p><p>{meta}</p>',
        '<a class="boton" href="replicar.html">Seguir la guía paso a paso</a><a href="informe.md">Leer en Markdown</a>',
        indice, cuerpo, 'informe.html'), encoding='utf-8')
    print('HTML:', salida.relative_to(docs.parent), f'({salida.stat().st_size / 1e3:.0f} kB)')
