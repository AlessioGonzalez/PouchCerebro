// Universo de Cerebro para la web y el vídeo: mismas formas que el plugin (formas.js) y una más, el USB.
// No toca el DOM ni guarda reloj propio: quien lo usa decide el instante, así el vídeo sale idéntico en cada render.
(() => {
  const { RAINBOW, makeShape, rng, gauss } = window.Formas;
  const BLANCO = '#eaf1f8', AZUL = '#2f86ff';
  const PALETA = RAINBOW.concat([BLANCO, AZUL]), iB = RAINBOW.length, iA = iB + 1;
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const aclara = (h, k) => rgb(h).map((v) => Math.round(v + (255 - v) * k));

  // Puntos sobre la superficie de una caja; los cantos pesan más para que se lea la silueta.
  function caja(r, cx, cy, cz, a, b, c, canto) {
    const p = [(r() * 2 - 1) * a, (r() * 2 - 1) * b, (r() * 2 - 1) * c], m = [a, b, c];
    const cara = Math.floor(r() * 3), s = r() < 0.5 ? -1 : 1; p[cara] = s * m[cara];
    if (r() < canto) { const o = (cara + 1 + Math.floor(r() * 2)) % 3; p[o] = (r() < 0.5 ? -1 : 1) * m[o]; }
    return [cx + p[0], cy + p[1], cz + p[2]];
  }

  // USB tumbado, con el conector hacia +x. Devuelve puntos y color de cada uno.
  function usb(n) {
    const r = rng(2026), P = new Float32Array(n * 3), C = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const q = r(); let p, c;
      if (q < 0.34) { // carcasa: silueta clara
        p = caja(r, -0.32, 0, 0, 0.78, 0.36, 0.13, 0.8); c = iB;
      } else if (q < 0.76) { // las notas, dentro de la carcasa: una galaxia encerrada
        const rad = Math.pow(r(), 0.7), th = Math.floor(r() * 2) * Math.PI + rad * 4.2 + gauss(r) * 0.3;
        p = [-0.32 + rad * Math.cos(th) * 0.66, rad * Math.sin(th) * 0.29, gauss(r) * 0.06];
        c = Math.floor(((th / 6.2832) % 1 + 1) % 1 * 10.99);
      } else if (q < 0.94) { // conector metálico
        p = caja(r, 0.72, 0, 0, 0.26, 0.25, 0.09, 0.72); c = iB;
        if (Math.abs(p[2]) > 0.085 && Math.abs(p[0] - 0.74) < 0.06 && Math.abs(Math.abs(p[1]) - 0.12) < 0.055) p[0] += 0.14; // las dos ventanas
      } else { // lengüeta azul de USB 3
        p = [0.5 + r() * 0.47, (r() * 2 - 1) * 0.21, -0.035 + gauss(r) * 0.008]; c = iA;
      }
      P[i * 3] = p[0]; P[i * 3 + 1] = p[2]; P[i * 3 + 2] = p[1]; C[i] = c; // tumbado: el grosor va en vertical
    }
    return { P, C };
  }

  // Portátiles abiertos. Cada uno: { x, z, e (escala), lleno (pantalla con notas de color o vacía) }.
  function portatiles(n, lista) {
    const r = rng(77), P = new Float32Array(n * 3), C = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const L = lista[(i + Math.floor(i / 12)) % lista.length], q = r(); // el halo va en 1 de cada 12 partículas: así toca a todos
      let p, c = iB;
      const borde = (a, b) => { const k = r() * (a + b); return k < a ? [(r() * 2 - 1) * a, (r() < 0.5 ? -1 : 1) * b] : [(r() < 0.5 ? -1 : 1) * a, (r() * 2 - 1) * b]; };
      if (q < 0.26) { const b = borde(0.8, 0.5); p = [b[0], 0.52 + b[1], -0.02 + gauss(r) * 0.006]; }
      else if (q < 0.42) { const b = borde(0.86, 0.36); p = [b[0], -0.02 + gauss(r) * 0.006, 0.38 + b[1]]; }
      else if (q < 0.6) { p = [(Math.floor(r() * 13) - 6 + (r() - 0.5) * 0.7) * 0.115, 0, 0.16 + (Math.floor(r() * 4) + (r() - 0.5) * 0.7) * 0.1]; }
      else if (L.lleno) {
        const rad = Math.pow(r(), 0.8), th = Math.floor(r() * 2) * Math.PI + rad * 4.6 + gauss(r) * 0.3;
        p = [rad * Math.cos(th) * 0.62, 0.52 + rad * Math.sin(th) * 0.36, 0.02 + gauss(r) * 0.03]; c = Math.floor(((th / 6.2832) % 1 + 1) % 1 * 10.99);
      } else { const b = borde(0.8, 0.5); p = [b[0], 0.52 + b[1], -0.02]; }
      P[i * 3] = L.x + p[0] * L.e; P[i * 3 + 1] = (p[1] - 0.4) * L.e; P[i * 3 + 2] = (L.z || 0) + p[2] * L.e; C[i] = c;
    }
    return { P, C };
  }

  // Un cúmulo por carpeta sobre la forma elegida, como hace assign() en el plugin.
  function forma(key, n, pesos) {
    const P = makeShape(key, n), K = pesos.length, C = new Uint8Array(n), r = rng(3), cs = [];
    const w = pesos.map((v) => Math.sqrt(v) + 1), sub = [], dm = new Float32Array(400).fill(1e9);
    const f = Math.floor(r() * n) * 3; cs.push([P[f], P[f + 1], P[f + 2]]);
    for (let i = 0; i < 400; i++) sub.push(Math.floor(r() * n) * 3);
    const d2 = (j, c) => (P[j] - c[0]) ** 2 + (P[j + 1] - c[1]) ** 2 + (P[j + 2] - c[2]) ** 2;
    while (cs.length < K) {
      let bi = 0, bd = -1; const c = cs[cs.length - 1];
      sub.forEach((j, i) => { dm[i] = Math.min(dm[i], d2(j, c)); if (dm[i] > bd) { bd = dm[i]; bi = i; } });
      cs.push([P[sub[bi]], P[sub[bi] + 1], P[sub[bi] + 2]]);
    }
    for (let i = 0; i < n; i++) {
      let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { const d = d2(i * 3, cs[k]) / (w[k] * w[k]); if (d < bd) { bd = d; b = k; } }
      C[i] = b;
    }
    return { P, C };
  }

  function halo(color, tam) {
    const c = document.createElement('canvas'); c.width = c.height = tam;
    const g = c.getContext('2d'), m = tam / 2, gr = g.createRadialGradient(m, m, 0, m, m, m), a = aclara(color, 0.35), b = rgb(color);
    gr.addColorStop(0, `rgba(${a},.6)`); gr.addColorStop(0.2, `rgba(${b},.35)`); gr.addColorStop(0.5, `rgba(${b},.1)`); gr.addColorStop(1, `rgba(${b},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, tam, tam); return c;
  }

  class Universo {
    constructor(n) {
      this.n = n; const r = rng(11);
      this.cur = new Float32Array(n * 3); this.col = new Uint8Array(n);
      this.X = new Float32Array(n); this.Y = new Float32Array(n); this.S = new Float32Array(n);
      this.ret = new Float32Array(n); this.br = new Uint8Array(n);
      for (let i = 0; i < n; i++) { this.ret[i] = r(); this.br[i] = Math.floor(r() * 3); }
      this.halos = PALETA.map((c) => halo(c, 64));
      this.tonos = PALETA.map((c) => [0, 1, 2].map((b) => `rgba(${aclara(c, 0.12 + b * 0.18)},${0.34 + b * 0.18})`));
      this.lotes = PALETA.map(() => [[], [], []]);
    }
    // Mezcla dos figuras; p de 0 a 1 con un retardo por partícula. ondaX: 0 a 1, cuánto pesa la posición en ese retardo.
    mezcla(A, B, p, ondaX = 0) {
      const { n, cur, col, ret } = this, a = A.P, b = B.P;
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const d = 0.45 * (ret[i] * (1 - ondaX) + ondaX * Math.min(1, Math.max(0, (1 - a[j]) / 2.1)));
        let e = Math.min(1, Math.max(0, (p - d) / 0.55)); e = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
        const giro = Math.sin(e * Math.PI) * 0.35 * (ret[i] - 0.5);
        cur[j] = a[j] + (b[j] - a[j]) * e + giro; cur[j + 1] = a[j + 1] + (b[j + 1] - a[j + 1]) * e + giro; cur[j + 2] = a[j + 2] + (b[j + 2] - a[j + 2]) * e;
        col[i] = e > 0.5 ? B.C[i] : A.C[i];
      }
    }
    // cam: { ry, rx, f (escala en px), x, y (centro en px) }
    proyecta(cam) {
      const { n, cur, X, Y, S } = this, D = 3.4, cY = Math.cos(cam.ry), sY = Math.sin(cam.ry), cX = Math.cos(cam.rx), sX = Math.sin(cam.rx);
      for (let i = 0, j = 0; i < n; i++, j += 3) {
        const x = cur[j], y = cur[j + 1], z = cur[j + 2], x1 = x * cY + z * sY, z1 = -x * sY + z * cY, y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, d = D - z2;
        if (d < 0.3) { S[i] = 0; continue; }
        const s = cam.f / d; X[i] = cam.x + x1 * s; Y[i] = cam.y - y2 * s; S[i] = s * D / cam.f;
      }
    }
    dibuja(g, px, alfa = 1, brillo = 1) {
      const { n, X, Y, S, col, br, lotes } = this;
      for (const l of lotes) for (const q of l) q.length = 0;
      for (let i = 0; i < n; i++) if (S[i]) lotes[col[i]][br[i]].push(i);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alfa;
      lotes.forEach((l, k) => l.forEach((q, b) => {
        g.fillStyle = this.tonos[k][b];
        for (const i of q) { const z = Math.max(px * 0.7, px * 1.15 * S[i]); g.fillRect(X[i] - z / 2, Y[i] - z / 2, z, z); }
      }));
      if (brillo) { g.globalAlpha = alfa * brillo; for (let i = 0; i < n; i += 12) { const s = S[i]; if (!s) continue; const z = (col[i] >= iB ? 9 : 19) * px * s; g.drawImage(this.halos[col[i]], X[i] - z / 2, Y[i] - z / 2, z, z); } }
      g.restore();
    }
    // Notas: { i: partícula, c: color } con su halo y centro blanco. Enlaces: pares de índices de notas.
    notas(g, px, notas, enlaces, alfa, traza = 1) {
      if (alfa <= 0) return; const { X, Y, S } = this;
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineWidth = Math.max(1, px * 0.55); g.strokeStyle = `rgba(215,230,255,${0.2 * alfa})`; g.beginPath();
      const m = Math.floor(enlaces.length * traza);
      for (let k = 0; k < m; k++) { const a = notas[enlaces[k][0]].i, b = notas[enlaces[k][1]].i; if (S[a] && S[b]) { g.moveTo(X[a], Y[a]); g.lineTo(X[b], Y[b]); } }
      g.stroke();
      for (const q of notas) {
        const s = S[q.i]; if (!s) continue; const r = px * 2 * Math.max(0.7, s);
        g.globalAlpha = 0.32 * alfa; g.fillStyle = PALETA[this.col[q.i]]; g.beginPath(); g.arc(X[q.i], Y[q.i], r * 1.9, 0, 6.29); g.fill();
        g.globalAlpha = alfa; g.fillStyle = '#fff'; g.beginPath(); g.arc(X[q.i], Y[q.i], r * 0.75, 0, 6.29); g.fill();
      }
      g.restore();
    }
  }

  // Vault de ejemplo con las cifras medidas en el informe: 39 notas, 183 enlaces y 6 carpetas.
  function vault(n) {
    const pesos = [3, 5, 2, 17, 8, 4], r = rng(39), notas = [], enlaces = [], vistos = new Set();
    for (let k = 0; k < 39; k++) notas.push({ i: Math.floor(r() * n / 12) * 12, });
    while (enlaces.length < 183) {
      const a = Math.floor(Math.pow(r(), 1.7) * 39), b = Math.floor(r() * 39), id = Math.min(a, b) + '-' + Math.max(a, b);
      if (a !== b && !vistos.has(id)) { vistos.add(id); enlaces.push([a, b]); }
    }
    return { pesos, notas, enlaces };
  }

  window.Universo = { Universo, usb, portatiles, forma, vault, PALETA };
})();
