"""Prepara el vídeo v2 de Obsidian portable + Cerebro: línea de tiempo, subtítulos, envolventes, música y efectos.

Adaptado de pouchvoice/video/preparar.py (mismo autor, MIT).
Lee narracion/l1..l14.wav (generadas con `pouchvoice decir grafito`) y sus transcripciones
narracion/tr/l*.json, y escribe:
  linea.js          window.LINEA con escenas, frases, palabras, envolventes y efectos
  audio/musica.wav  música original sintetizada por código (sin muestras)
  audio/efectos.wav efectos sintetizados por código
Uso: python preparar.py
"""
from __future__ import annotations

import difflib
import json
import re
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import lfilter

AQUI = Path(__file__).resolve().parent
SR = 48000
BPM = 104
PULSO = 60 / BPM          # 0,6 s
COMPAS = 4 * PULSO        # 2,4 s
FPS = 30

GUION = (AQUI / 'narracion/guion.txt').read_text(encoding='utf-8').strip().splitlines()

# Escenas: id, frases que suenan en ella, margen antes y después de la voz, duración mínima (s)
ESCENAS = [
    ('gancho', [1], 0.6, 0.9, 4.8),
    ('partes', [2], 0.15, 0.45, 2.4),
    ('usb', [3, 4, 5], 0.3, 0.7, 9.6),
    ('universo', [6, 7], 0.3, 0.9, 9.6),
    ('ordenador', [8, 9], 0.3, 0.9, 9.6),
    ('diario', [10], 0.3, 0.7, 4.8),
    ('agentes', [11], 0.3, 0.9, 7.2),
    ('privacidad', [12], 0.3, 0.9, 6.0),
    ('resumen', [13], 0.3, 0.7, 4.8),
    ('final', [14], 0.4, 3.2, 7.2),
]
PAUSA_ENTRE = 0.3  # entre dos frases de la misma escena


def dur(ruta: Path) -> float:
    return sf.info(str(ruta)).duration


def norm(p: str) -> str:
    p = unicodedata.normalize('NFD', p.lower())
    return re.sub(r'[^a-z0-9ñ]', '', ''.join(c for c in p if unicodedata.category(c) != 'Mn'))


def palabras_alineadas(i: int, inicio: float) -> list[dict]:
    """Palabras del guion con los tiempos de la transcripción (las que no casan se interpolan)."""
    guion = GUION[i - 1].split()
    tr = json.loads((AQUI / f'narracion/tr/l{i}.json').read_text(encoding='utf-8'))
    oidas = [dict(w) for s in tr['segments'] for w in s.get('words', []) if w['word'].strip()]
    for w in oidas:  # la transcripción a veces mete la pausa dentro de la palabra siguiente
        maximo = 0.16 + 0.075 * len(norm(w['word']))
        if w['end'] - w['start'] > maximo + 0.15:
            w['start'] = w['end'] - maximo
    a = [norm(x) for x in guion]
    k = 0
    while k < len(oidas) - 1:  # une palabras oídas por separado que en el guion van juntas ("Pouch Voice")
        if norm(oidas[k]['word'] + oidas[k + 1]['word']) in a:
            oidas[k] = {'word': oidas[k]['word'] + oidas[k + 1]['word'], 'start': oidas[k]['start'], 'end': oidas[k + 1]['end']}
            del oidas[k + 1]
        k += 1
    b = [norm(w['word']) for w in oidas]
    tiempos: list[tuple[float, float] | None] = [None] * len(guion)
    for bloque in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(bloque.size):
            w = oidas[bloque.b + k]
            tiempos[bloque.a + k] = (w['start'], w['end'])
    fin_total = dur(AQUI / f'narracion/l{i}.wav')
    conocidos = [(j, t) for j, t in enumerate(tiempos) if t]
    for j in range(len(guion)):  # interpola los huecos
        if tiempos[j]:
            continue
        prev = max([c for c in conocidos if c[0] < j], default=(-1, (0.0, 0.0)), key=lambda c: c[0])
        sig = min([c for c in conocidos if c[0] > j], default=(len(guion), (fin_total, fin_total)), key=lambda c: c[0])
        paso = (sig[1][0] - prev[1][1]) / (sig[0] - prev[0])
        t0 = prev[1][1] + paso * (j - prev[0] - 1)
        tiempos[j] = (t0, t0 + paso)
    return [{'w': w, 's': round(inicio + t[0], 3), 'e': round(inicio + t[1], 3)} for w, t in zip(guion, tiempos)]


def envolvente(ruta: Path) -> list[float]:
    x, sr = sf.read(str(ruta), always_2d=True)
    x = x.mean(axis=1)
    n = int(sr / FPS)
    rms = [float(np.sqrt(np.mean(x[k:k + n] ** 2))) for k in range(0, len(x), n)]
    m = max(rms) or 1
    return [round(r / m, 3) for r in rms]


def linea() -> dict:
    escenas, frases, palabras, t = [], [], [], 0.0
    for nombre, ids, antes, despues, minimo in ESCENAS:
        cursor = t + antes
        for k, i in enumerate(ids):
            d = dur(AQUI / f'narracion/l{i}.wav')
            frases.append({'id': i, 'escena': nombre, 's': round(cursor, 3), 'd': round(d, 3),
                           'src': f'narracion/l{i}.wav', 'env': envolvente(AQUI / f'narracion/l{i}.wav')})
            palabras.append(palabras_alineadas(i, cursor))
            cursor += d + (PAUSA_ENTRE if k < len(ids) - 1 else 0)
        largo = max(minimo, cursor - t + despues)
        largo = float(np.ceil(largo / (2 * PULSO)) * 2 * PULSO)   # cortes siempre sobre el pulso
        escenas.append({'id': nombre, 's': round(t, 3), 'd': round(largo, 3)})
        t += largo
    return {'escenas': escenas, 'frases': frases, 'palabras': palabras, 'total': round(t, 3), 'bpm': BPM}


# ---------------- síntesis ----------------

def nota(n: str) -> float:
    nombres = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    m = re.match(r'([A-G])(#|b)?(\d)', n)
    semi = nombres[m.group(1)] + (1 if m.group(2) == '#' else -1 if m.group(2) == 'b' else 0)
    midi = 12 * (int(m.group(3)) + 1) + semi
    return 440.0 * 2 ** ((midi - 69) / 12)


ACORDES = [  # la menor: Am9, Fmaj7, C(add9), G6; un acorde por compás
    ['A2', 'E3', 'G3', 'B3', 'C4'], ['F2', 'C3', 'E3', 'A3', 'C4'],
    ['C3', 'G3', 'D4', 'E4', 'G3'], ['G2', 'D3', 'E3', 'B3', 'D4'],
]


def pasabajos(x: np.ndarray, corte: float) -> np.ndarray:
    """Filtro paso bajo de un polo (suficiente para suavizar pads y ruido)."""
    a = np.exp(-2 * np.pi * corte / SR)
    return lfilter([1 - a], [1, -a], x)


def env_adsr(n: int, at: float, rel: float) -> np.ndarray:
    e = np.ones(n)
    a, r = min(n, int(at * SR)), min(n, int(rel * SR))
    if a:
        e[:a] = np.linspace(0, 1, a)
    if r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def sumar(dest: np.ndarray, x: np.ndarray, t: float, gan: float = 1.0, pan: float = 0.0) -> None:
    i = int(max(0.0, t) * SR)
    if i >= len(dest):
        return
    x = x[: len(dest) - i]
    izq, der = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    dest[i:i + len(x), 0] += x * gan * izq * 1.414
    dest[i:i + len(x), 1] += x * gan * der * 1.414


def pad(frecs: list[float], d: float, dets: tuple = (-0.12, 0.0, 0.11)) -> np.ndarray:
    n = int(d * SR)
    tt = np.arange(n) / SR
    x = np.zeros(n)
    for f in frecs:
        for det in dets:  # coro: osciladores desafinados
            ff = f * 2 ** (det / 12)
            x += np.sin(2 * np.pi * ff * tt) + 0.35 * np.sin(4 * np.pi * ff * tt) + 0.12 * np.sin(6 * np.pi * ff * tt)
    x /= len(frecs) * 3
    return x * env_adsr(n, 0.9, 0.9) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.2 * tt))


def pulsado(f: float, d: float = 0.45, brillo: float = 1.0) -> np.ndarray:
    n = int(d * SR)
    tt = np.arange(n) / SR
    x = np.sin(2 * np.pi * f * tt) + 0.3 * brillo * np.sin(4 * np.pi * f * tt) + 0.1 * brillo * np.sin(6.01 * np.pi * f * tt)
    return x * np.exp(-tt * 7.5) * env_adsr(n, 0.004, 0.02)


def bajo(f: float, d: float) -> np.ndarray:
    n = int(d * SR)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * tt) + 0.2 * np.sin(4 * np.pi * f * tt)) * env_adsr(n, 0.01, 0.12) * np.exp(-tt * 1.6)


def bombo() -> np.ndarray:
    n = int(0.42 * SR)
    tt = np.arange(n) / SR
    fase = 2 * np.pi * np.cumsum(48 + 110 * np.exp(-tt * 28)) / SR
    return np.sin(fase) * np.exp(-tt * 9)


def ruido(d: float, sem: int) -> np.ndarray:
    return np.random.default_rng(sem).standard_normal(int(d * SR))


def charles(sem: int) -> np.ndarray:
    x = ruido(0.08, sem)
    x = x - pasabajos(x, 6000)
    return x * np.exp(-np.arange(len(x)) / SR * 60)


def barrido(d: float, sube: bool, sem: int) -> np.ndarray:
    x = ruido(d, sem)
    tt = np.linspace(0, 1, len(x))
    curva = tt ** 2 if sube else (1 - tt) ** 1.5
    grave = pasabajos(x, 900)
    agudo = x - grave
    forma = tt ** 2.2 if sube else np.sin(np.pi * tt) ** 1.2
    return (grave * (1 - curva) + agudo * curva) * forma * 0.9


def campana(f: float) -> np.ndarray:
    n = int(2.2 * SR)
    tt = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * f * m * tt) * np.exp(-tt * k) for m, a, k in
            [(1, 1, 2.2), (2.76, 0.45, 3.5), (5.4, 0.22, 6), (8.93, 0.1, 9)])
    return x * env_adsr(n, 0.002, 0.3)


def musica(L: dict) -> np.ndarray:
    out = np.zeros((int((L['total'] + 4.0) * SR), 2))
    esc = {e['id']: e for e in L['escenas']}
    t_ritmo, t_arpegio, t_final = esc['usb']['s'], esc['partes']['s'], esc['final']['s']
    for c in range(int(np.ceil(L['total'] / COMPAS))):
        t = c * COMPAS
        frecs = [nota(x) for x in ACORDES[c % 4]]
        corte = 1400 if t < t_arpegio else 2400  # dos capas con distinto desafinado, a izquierda y derecha
        sumar(out, pasabajos(pad(frecs, COMPAS + 1.0, (-0.14, 0.02, 0.09)), corte), t, 0.16, -0.95)
        sumar(out, pasabajos(pad(frecs, COMPAS + 1.0, (-0.08, -0.01, 0.13)), corte), t, 0.16, 0.95)
        if t_arpegio - 1e-6 <= t < L['total'] - COMPAS:
            orden = [0, 2, 3, 4, 3, 2, 1, 2]
            for k in range(16):  # semicorcheas
                f = frecs[orden[k % 8]] * (2 if k % 8 in (3, 4) else 1) * 2
                sumar(out, pulsado(f, 0.4, 0.8), t + k * PULSO / 4, 0.07 if k % 4 else 0.1, 0.8 if k % 2 else -0.8)
        raiz = frecs[0] / 2 if frecs[0] > 90 else frecs[0]
        if t >= t_arpegio - 1e-6:
            for k in range(8):  # corcheas de bajo
                sumar(out, bajo(raiz, PULSO / 2 * 0.95), t + k * PULSO / 2, 0.34 if k % 2 == 0 else 0.2)
        else:
            sumar(out, bajo(raiz, COMPAS), t, 0.25)
        if t_ritmo - 1e-6 <= t < L['total'] - COMPAS:  # el ritmo sigue en el final: sin él la cola suena hueca
            for k in range(4):
                if k in (0, 2):
                    sumar(out, bombo(), t + k * PULSO, 0.5)
                sumar(out, charles(c * 8 + k), t + k * PULSO + PULSO / 2, 0.06, 0.5 if k % 2 else -0.5)
    # subidas antes de la portada y del final; golpe y campanas al terminar
    sumar(out, barrido(1.2, True, 3), t_arpegio - 1.2, 0.16)
    sumar(out, barrido(2.4, True, 4), t_final - 2.4, 0.2)
    sumar(out, bombo(), t_final, 0.7)
    for k, f in enumerate(['A4', 'C5', 'E5', 'A5']):
        sumar(out, campana(nota(f)), t_final + 0.15 + k * PULSO / 2, 0.09, -0.6 + 0.4 * k)
    sumar(out, pasabajos(pad([nota(x) for x in ACORDES[0]], 4.0), 1800), L['total'] - 0.2, 0.18)
    return out


SONIDOS = AQUI / 'sonidos'  # hechos con earshot (make_set), ver sonidos/manifest.json


def real(nombre: str, largo: float | None = None) -> tuple[np.ndarray, float]:
    """Un sonido de sonidos/ en mono, normalizado a pico 1, y el instante de su pico (s)."""
    x, sr = sf.read(str(SONIDOS / f'{nombre}.wav'), always_2d=True)
    assert sr == SR, nombre
    x = x.mean(axis=1)
    if largo:
        n = int(largo * SR)
        x = x[:n].copy()
        r = min(len(x), int(0.015 * SR))
        x[-r:] *= np.linspace(1, 0, r)
    m = np.max(np.abs(x)) or 1
    return x / m, float(np.argmax(np.abs(x)) / SR)


def efectos(L: dict) -> np.ndarray:
    out = np.zeros((int((L['total'] + 6) * SR), 2))
    for k, e in enumerate(L['escenas'][1:]):  # whoosh con el pico en el corte y golpe seco encima
        w, pico = real(f'whoosh_{2 + k % 2}')
        sumar(out, w, e['s'] - pico, 0.42, -0.4 if k % 2 else 0.4)
        if e['id'] != 'final':
            g, pg = real(f'golpe_{1 + k % 2}')
            sumar(out, g, e['s'] - pg, 0.55)
    w, pico = real('whoosh_1')  # entrada del gancho
    sumar(out, w, 0.05, 0.3, -0.3)
    for t in (0.2, L['palabras'][8][0]['s'] - 0.19):  # primer fotograma y ventana del modo Ordenador
        g, pg = real('golpe_1')
        sumar(out, g, t - pg, 0.55)
    for k, (t, _f) in enumerate(L['pops']):
        p, pp = real(f'pop_{1 + k % 4}')
        sumar(out, p, t - pp, 0.5, (-0.25, 0.25)[k % 2])
    for k, t in enumerate(L['teclas']):
        x, px = real(f'tecla_{1 + k % 6}', largo=0.09)
        sumar(out, x, t - px, 0.28, 0.2)
    return out


def cierre(L: dict) -> np.ndarray:
    """Cierre del logo en su propia pista, para que el final suene tan fuerte como el cuerpo."""
    out = np.zeros((int((L['total'] + 6) * SR), 2))
    t = L['escenas'][-1]['s']
    c, pc = real('cierre')
    sumar(out, c, t - pc, 1.0)
    g, pg = real('golpe_2')
    sumar(out, g, t - pg, 0.6)
    for nombre, gan in (('slam', 0.9), ('impacto', 0.6)):  # capas con medios y brillo: los graves solos no suenan fuerte
        x, px = real(nombre)
        sumar(out, x, t - px, gan)
    w, pw = real('whoosh_1')
    sumar(out, w[::-1].copy(), t - (len(w) / SR - pw), 0.35)  # whoosh al revés que sube hasta el golpe
    # remate tras la voz, dentro de los últimos 3 s de sonido (ahí mide earshot el momento final)
    fin = max(L['palabras'][-1][-1]['e'] + 0.12, L['total'] - 2.2)
    for nombre, gan in (('slam', 1.0), ('golpe_1', 0.7), ('cierre', 1.0)):
        x, px = real(nombre)
        sumar(out, x, fin - px, gan)
    return out


def eventos(L: dict) -> None:
    """Instantes de los efectos; las escenas animan lo mismo en esos instantes (ver escenas.js)."""
    esc = {e['id']: e['s'] for e in L['escenas']}
    pal = L['palabras']
    pops, teclas = [], []
    pops += [(pal[3][0]['s'], 880), (pal[3][5]['s'], 990)]                 # chips Linux / Windows y Mac
    pops += [(pal[6][0]['s'], 760), (pal[6][7]['s'], 1040)]                # 12.000 partículas · 3,8 ms
    pops += [(pal[8][4]['s'], 820), (pal[8][11]['s'], 1100)]                # 21.559 archivos · < 0,1 s
    pops += [(pal[9][1]['s'], 700), (pal[9][6]['s'], 900)]                 # diario · asistente
    teclas += [esc['agentes'] + 0.5 + k * 0.035 for k in range(len('documenta cómo preparé el USB'))]
    pops += [(esc['agentes'] + 2.4 + k * 0.45, 900 + 90 * k) for k in range(3)]
    teclas += [esc['privacidad'] + 0.4 + k * 0.035 for k in range(len('./buscar-datos-privados.sh ~/Notas'))]
    pops += [(pal[11][-2]['s'], 1320)]                                     # cero coincidencias
    pops += [(w['s'], 700 + 110 * k) for k, w in enumerate(x for x in pal[12] if x['w'].strip(':,.').lower()
                                                           in ('usb', 'universo', 'agentes', 'privados'))]
    L['pops'] = [(round(t, 3), f) for t, f in pops]
    L['teclas'] = [round(t, 3) for t in teclas]


def guardar(x: np.ndarray, ruta: Path, pico: float = 0.89) -> None:
    m = np.max(np.abs(x)) or 1
    sf.write(str(ruta), (x / m * pico).astype(np.float32), SR, subtype='PCM_24')


def main() -> None:
    L = linea()
    eventos(L)
    (AQUI / 'audio').mkdir(exist_ok=True)
    guardar(musica(L), AQUI / 'audio/musica.wav')
    guardar(efectos(L), AQUI / 'audio/efectos.wav', 0.7)
    guardar(cierre(L), AQUI / 'audio/cierre.wav', 0.9)
    (AQUI / 'linea.js').write_text('window.LINEA = ' + json.dumps(L, ensure_ascii=False) + ';\n', encoding='utf-8')
    print(f"total {L['total']:.1f} s · " + ' · '.join(f"{e['id']} {e['s']:.1f}+{e['d']:.1f}" for e in L['escenas']))


if __name__ == '__main__':
    main()
