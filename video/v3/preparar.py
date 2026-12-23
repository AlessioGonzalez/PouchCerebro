"""Prepara el vídeo v3: línea de tiempo, palabras, música y efectos.

Lee narracion/l1..l10.wav y narracion/tiempos/l*.json. Escribe linea.js y audio/{musica,efectos}.wav.
La música se sintetiza aquí, sin muestras. Los efectos son los de sonidos/, hechos con earshot.
Uso: <python con numpy, scipy y soundfile> -I preparar.py
"""
from __future__ import annotations

import difflib
import json
import re
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

AQUI = Path(__file__).resolve().parent
SR, BPM = 48000, 84
PULSO = 60 / BPM
COMPAS = 4 * PULSO
GUION = (AQUI / 'narracion/guion.txt').read_text(encoding='utf-8').strip().splitlines()

# escena, frase, segundos antes de la voz, segundos después
ESCENAS = [
    ('usb', 1, 0.9, 0.35), ('enchufar', 2, 0.35, 0.5), ('sistemas', 3, 0.35, 0.45), ('cerebro', 4, 0.6, 0.7),
    ('formas', 5, 0.25, 2.6), ('ordenador', 6, 0.35, 0.7), ('panel', 7, 0.35, 0.6), ('agentes', 8, 0.35, 0.9),
    ('cerrar', 9, 0.35, 0.6), ('final', 10, 0.35, 2.6),
]


def norm(p: str) -> str:
    p = unicodedata.normalize('NFD', p.lower())
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in p if unicodedata.category(c) != 'Mn'))


def voz(i: int) -> tuple[np.ndarray, float]:
    x, sr = sf.read(str(AQUI / f'narracion/l{i}.wav'), always_2d=True)
    return x.mean(axis=1), sr


def afina(t: list, x: np.ndarray, sr: float, guion: list[str]) -> list:
    """PouchScribe retrasa el arranque tras una pausa y a veces deja palabras sin duración.
    La primera palabra empieza donde de verdad vuelve la voz; las que duran menos de 90 ms se reparten
    con su vecina el tramo de las dos, según las letras."""
    v = int(sr * 0.02)
    callado = 10 * np.log10(np.convolve(x ** 2, np.ones(v) / v, 'same') + 1e-12) < -45
    b = np.flatnonzero(np.diff(np.concatenate([[0], callado, [0]]).astype(int))) / sr
    t = [list(w) for w in t]
    corte = {0}  # palabras que van detrás de una pausa
    for a, z in zip(b[::2], b[1::2]):
        if z - a < 0.16:  # más corto es la oclusión de una consonante, no una pausa
            continue
        k = next((k for k, w in enumerate(t) if w[0] >= a - 0.05), None)
        if k is not None and abs(t[k][0] - z) < 0.45:
            t[k][0] = float(z)
            corte.add(k)
            if k:
                t[k - 1][1] = min(t[k - 1][1], float(a) + 0.05)
    for _ in range(12):
        for k in range(len(t)):
            sig = k + 1 < len(t) and k + 1 not in corte
            if (t[k + 1][0] if sig else t[k][1]) - t[k][0] >= 0.09:
                continue
            j = k if sig else k - 1  # se reparte con la siguiente, o con la anterior si cierra la frase
            if j < 0 or j + 1 in corte:
                continue
            a, z = t[j][0], t[j + 1][1]
            n = [len(norm(guion[m])) + 4 for m in (j, j + 1)]
            t[j][1] = t[j + 1][0] = a + (z - a) * n[0] / sum(n)
    return t


def palabras(i: int, inicio: float, fin: float) -> tuple[list[dict], int]:
    """Palabras del guion con los tiempos oídos. Devuelve también cuántas hubo que interpolar."""
    guion = GUION[i - 1].split()
    tr = json.loads((AQUI / f'narracion/tiempos/l{i}.json').read_text(encoding='utf-8'))
    oidas = [w for s in tr['segments'] for w in s.get('words', []) if norm(w['word'])]
    a, b = [norm(x) for x in guion], [norm(w['word']) for w in oidas]
    t: list = [None] * len(guion)
    for op, a0, a1, b0, b1 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op == 'equal' or (op == 'replace' and a1 - a0 == b1 - b0):  # misma palabra, o escrita de otra forma
            for k in range(a1 - a0):
                t[a0 + k] = (oidas[b0 + k]['start'], oidas[b0 + k]['end'])
        elif op == 'replace':  # un grupo oído de otra forma: se reparte su tramo medido según las letras
            s, e = oidas[b0]['start'], oidas[b1 - 1]['end']
            largo = [len(x) + 1 for x in a[a0:a1]]
            for k in range(a1 - a0):
                t[a0 + k] = (s + (e - s) * sum(largo[:k]) / sum(largo), s + (e - s) * sum(largo[:k + 1]) / sum(largo))
    faltan = sum(x is None for x in t)
    for j, x in enumerate(t):
        if x is None:
            antes = t[j - 1][1] if j else 0.0
            sig = next((y[0] for y in t[j + 1:] if y), fin)
            t[j] = (antes, min(sig, antes + 0.35) if sig > antes else antes + 0.05)
    onda, sr = voz(i)
    t = afina(t, onda, sr, guion)
    return [{'w': w, 's': round(inicio + x[0], 3), 'e': round(inicio + x[1], 3)} for w, x in zip(guion, t)], faltan


def linea() -> dict:
    esc, frases, t, faltan = [], [], 0.0, 0
    for nombre, i, antes, despues in ESCENAS:
        x, sr = voz(i)
        d = len(x) / sr
        s = t + antes
        ps, f = palabras(i, s, d)
        faltan += f
        frases.append({'src': f'narracion/l{i}.wav', 's': round(s, 3), 'd': round(d, 3), 'palabras': ps})
        largo = float(np.ceil((antes + d + despues) / PULSO - 1e-6) * PULSO)  # los cambios caen en el pulso
        esc.append({'id': nombre, 's': round(t, 4), 'd': round(largo, 4)})
        t += largo
    print('palabras interpoladas:', faltan)
    return {'escenas': esc, 'frases': frases, 'total': round(np.ceil(t * 30) / 30, 4), 'pulso': PULSO}


# ---------- música: si menor, piano de juguete y colchón; sin batería hasta que aparece Cerebro ----------
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def hz(n: str) -> float:
    return 440 * 2 ** ((N[n[0]] + (n[1] == '#') + 12 * (int(n[-1]) + 1) - 69) / 12)


ACORDES = [['B2', 'F#3', 'A3', 'C#4', 'D4'], ['G2', 'D3', 'F#3', 'A3', 'B3'], ['D3', 'A3', 'C#4', 'E4', 'F#4'], ['A2', 'E3', 'F#3', 'B3', 'C#4']]
MOTIVO = [(0, 'F#5'), (1, 'D5'), (1.5, 'E5'), (3, 'C#5'), (4.5, 'B4'), (5, 'D5'), (6.5, 'A4')]


def filtro(x, corte, tipo='low'):
    return sosfilt(butter(2, corte, tipo, fs=SR, output='sos'), x, axis=0)


def pon(dest, x, t, g=1.0, pan=0.0):
    i = int(max(0, t) * SR)
    x = x[:max(0, len(dest) - i)]
    if len(x):
        dest[i:i + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.414
        dest[i:i + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.414


def colchon(f, d, fase):
    n = int(d * SR)
    tt = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * 2 ** (c / 1200) * k * tt + fase * k) / k ** 1.7 for c in (-7, 6) for k in (1, 2, 3, 4))
    e = np.minimum(1, tt / 1.3) * np.minimum(1, (d - tt) / 1.3)
    return x * e * 0.25


def lamina(f, d=2.4, suave=1.0):
    tt = np.arange(int(d * SR)) / SR
    x = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 2.6) + 0.35 * np.sin(2 * np.pi * f * 3.98 * tt) * np.exp(-tt * 9) * suave
    x += 0.12 * np.sin(2 * np.pi * f * 9.8 * tt) * np.exp(-tt * 22) * suave
    return x * np.minimum(1, tt / 0.003)


def musica(L):
    n = int((L['total'] + 1) * SR)
    seco, mojado = np.zeros((n, 2)), np.zeros((n, 2))
    E = {e['id']: e for e in L['escenas']}
    ritmo, calma = E['cerebro']['s'], E['cerrar']['s']
    c = 0
    while c * COMPAS < L['total'] - 1:
        t = c * COMPAS
        ac = ACORDES[c % 4]
        for k, nota in enumerate(ac):
            for lado in (-1, 1):
                pon(mojado, colchon(hz(nota), COMPAS + 1.3, k + lado), t, 0.085, lado * (0.35 + 0.15 * k))
        tt = np.arange(int(COMPAS * SR)) / SR
        sub = np.sin(2 * np.pi * hz(ac[0]) / 2 * tt) * np.minimum(1, tt / 0.05) * np.exp(-tt * 0.7)
        pon(seco, sub, t, 0.3 if ritmo <= t < calma else 0.16)
        if t + COMPAS > E['enchufar']['s']:
            for b, nota in (MOTIVO if c % 2 == 0 else []):
                if t + b * PULSO < L['total'] - 1.5:
                    pon(mojado, lamina(hz(nota)), t + b * PULSO, 0.16, 0.45 if b % 1 else -0.35)
        if ritmo - PULSO <= t < calma - PULSO:
            for k in range(8):  # arpegio de corcheas y pulso grave
                pon(mojado, lamina(hz(ac[1 + (k * 2) % 4]) * 2, 0.9, 0.4), t + k * PULSO / 2, 0.075, (-0.7, 0.7)[k % 2])
                r = np.random.default_rng(c * 8 + k).standard_normal(int(0.05 * SR)) * np.exp(-np.arange(int(0.05 * SR)) / SR * 90)
                pon(seco, filtro(r, 7000, 'high'), t + (k + 0.5) * PULSO / 2, 0.035, (-0.5, 0.5)[k % 2])
            for b in (0, 2, 2.5):
                q = np.arange(int(0.4 * SR)) / SR
                pon(seco, np.sin(2 * np.pi * np.cumsum(46 + 90 * np.exp(-q * 30)) / SR) * np.exp(-q * 10), t + b * PULSO, 0.42 if b != 2.5 else 0.22)
        c += 1
    for k, nota in enumerate(['B4', 'D5', 'F#5', 'C#6']):  # remate
        pon(mojado, lamina(hz(nota), 3.5), E['final']['s'] + E['final']['d'] - 2.5 + k * PULSO / 4, 0.17, -0.6 + 0.4 * k)
    q = np.arange(int(2.6 * SR)) / SR
    sala = np.random.default_rng(7).standard_normal((len(q), 2)) * np.exp(-q * 2.6)[:, None]
    sala = filtro(filtro(sala, 5200), 220, 'high')
    sala /= np.sqrt((sala ** 2).sum(axis=0))
    cola = np.stack([fftconvolve(mojado[:, k], sala[:, k])[:n] for k in (0, 1)], axis=1)
    out = seco + filtro(mojado, 6500) + 0.42 * cola
    f = int(1.4 * SR)
    fin = int(L['total'] * SR)
    out = out[:fin]
    out[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5
    return out


def sonido(nombre):
    x, sr = sf.read(str(AQUI / f'sonidos/{nombre}.wav'), always_2d=True)
    assert sr == SR, (nombre, sr)
    x = x.mean(axis=1)
    x = x / np.abs(x).max()
    return x, int(np.abs(x).argmax()) / SR


def efectos(L):
    """Cada efecto tiene su causa en pantalla: L['ev'] lo usan también las escenas."""
    out = np.zeros((int(L['total'] * SR), 2))

    def suena(nombre, t, g, pan=0.0):
        x, pico = sonido(nombre)
        if t - pico < 0:
            x, pico = x[int((pico - t) * SR):], t
        pon(out, x, t - pico, g, pan)
    ev = L['ev']
    suena('enchufar', ev['clic'], 1.0, 0.35)
    suena('golpe_1', ev['clic'], 0.7, 0.2)
    suena('fondo', ev['clic'] + 0.12, 0.55)
    suena('aire_1', ev['clic'] + 0.7, 0.4)
    for k, e in enumerate(L['escenas'][2:9]):
        suena(f'aire_{2 + k % 2}', e['s'] + 0.12, 0.3, (-0.4, 0.4)[k % 2])
    for k, t in enumerate(ev['formas']):
        suena(f'toque_{1 + k % 3}', t, 0.5, (-0.3, 0.3)[k % 2])
        suena(f'golpe_{1 + k % 2}', t, 0.5)
    for k, t in enumerate(ev['rotulos']):
        suena(f'toque_{1 + k % 3}', t, 0.4, (-0.25, 0.25)[k % 2])
    for k, t in enumerate(ev['teclas']):
        suena(f'tecla_{1 + k % 5}', t, 0.17, -0.3)
    suena('subida', L['escenas'][8]['s'] + 1.6, 0.3)
    suena('desenchufar', ev['saca'], 0.9, 0.35)
    suena('golpe_2', ev['saca'], 0.5)
    suena('fondo', ev['titulo'], 0.6)
    return out


def subtitulos(L):
    """docs/Cerebro-video.vtt: los mismos tiempos medidos, una o dos entradas por frase, sin que se pisen."""
    def h(t):
        return f'{int(t // 3600):02d}:{int(t // 60) % 60:02d}:{t % 60:06.3f}'
    grupos = []
    for f in L['frases']:
        grupo = []
        for k, w in enumerate(f['palabras']):
            grupo.append(w)
            if w['w'][-1] in '.?!:' or k == len(f['palabras']) - 1:
                grupos.append(grupo)
                grupo = []
    out = ['WEBVTT', '']
    for n, g in enumerate(grupos):
        fin = min(g[-1]['e'] + 0.2, grupos[n + 1][0]['s'] if n + 1 < len(grupos) else 1e9)
        out += [str(n + 1), f"{h(g[0]['s'])} --> {h(fin)}", ' '.join(x['w'] for x in g), '']
    (AQUI.parents[1] / 'docs/Cerebro-video.vtt').write_text('\n'.join(out), encoding='utf-8')


def palabra(L, frase, texto, n=0):
    return [w for w in L['frases'][frase - 1]['palabras'] if norm(w['w']) == texto][n]['s']


def main():
    L = linea()
    E = {e['id']: e for e in L['escenas']}
    f = E['formas']
    L['ev'] = {
        'clic': palabra(L, 2, 'enchufas') + 0.28,
        'formas': [round(f['s'] + 0.1 + k * PULSO, 4) for k in range(int(f['d'] / PULSO))],
        'rotulos': [palabra(L, 3, 'linux'), palabra(L, 3, 'windows'), palabra(L, 3, 'mac'), palabra(L, 4, 'nota'), palabra(L, 4, 'enlace'),
                    palabra(L, 6, 'archivos'), palabra(L, 6, 'nombres'), palabra(L, 7, 'diario'), palabra(L, 7, 'asistente'), palabra(L, 8, 'carpeta'), palabra(L, 8, 'enlaza')],
        'teclas': [round(E['agentes']['s'] + 0.35 + k * 0.045, 3) for k in range(len('documenta cómo preparé el USB'))],
        'saca': palabra(L, 10, 'desenchufas') + 0.25,
        'titulo': palabra(L, 10, 'obsidian'),
    }
    (AQUI / 'audio').mkdir(exist_ok=True)
    for nombre, x, pico in (('musica', musica(L), 0.8), ('efectos', efectos(L), 0.7)):
        sf.write(str(AQUI / f'audio/{nombre}.wav'), (x / np.abs(x).max() * pico).astype(np.float32), SR, subtype='PCM_24')
    (AQUI / 'linea.js').write_text('window.LINEA = ' + json.dumps(L, ensure_ascii=False) + ';\n', encoding='utf-8')
    subtitulos(L)
    print(f"total {L['total']:.2f} s · " + ' · '.join(f"{e['id']} {e['s']:.1f}+{e['d']:.1f}" for e in L['escenas']))


if __name__ == '__main__':
    main()
