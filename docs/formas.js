// Generado por scripts/formas.py desde cerebro/main.js. No editar a mano.
(() => {
const RAINBOW = ['#ff5a5f', '#ff8a3d', '#ffc83d', '#c6f03d', '#4ade80', '#2dd4bf', '#38bdf8', '#4f8cff', '#7c6cff', '#a855f7', '#e855d8'];
const GLYPH = {
  '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111',
  '3': '11110000010000101110000010000111110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000001000111110',
  '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110',
  '9': '01110100011000101111000010001001100', ':': '00000001000010000000001000010000000', '-': '00000000000000011111000000000000000',
  '.': '00000000000000000000000000110001100', '°': '01100100100110000000000000000000000', ' ': '00000000000000000000000000000000000',
  '/': '00001000010001000100010001000010000', '%': '11001110100010001000100010111001100',
};
const SHAPES = [['cerebro', 'Cerebro'], ['galaxia', 'Galaxia'], ['nebulosa', 'Nebulosa'], ['supernova', 'Supernova'],
  ['esfera', 'Esfera'], ['cinta', 'Cinta'], ['arbol', 'Árbol'], ['atomo', 'Átomo'],
  ['barrada', 'Espiral barrada'], ['eliptica', 'Elíptica'], ['anillo', 'Anillo'], ['remolino', 'Remolino'], ['sombrero', 'Sombrero']];
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => (r() + r() + r() + r() - 2) * 0.9;
const nz = (x, y, z) => Math.sin(x * 5.1 + Math.sin(y * 4.3 + z * 2)) * Math.sin(y * 5.7 + Math.sin(z * 3.9 + x * 1.7)) * Math.sin(z * 5.3 + Math.sin(x * 3.1));
function sph(r) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; }


function makeShape(key, n) {
  const r = rng(key.length * 977 + key.charCodeAt(0)), o = new Float32Array(n * 3);
  const put = (i, x, y, z) => { o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z; };
  let segs = null, tot = 0;
  if (key === 'arbol') {
    segs = [];
    const br = (p, d, len, depth) => {
      const e = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
      segs.push([p, e, depth]);
      if (!depth) return;
      const k = depth > 2 ? 2 : 3;
      for (let i = 0; i < k; i++) {
        let nd = [d[0] + gauss(r) * 0.9, d[1] * 0.8 + 0.25 + r() * 0.2, d[2] + gauss(r) * 0.9];
        const m = Math.hypot(nd[0], nd[1], nd[2]); nd = nd.map((v) => v / m);
        br(e, nd, len * (0.66 + r() * 0.1), depth - 1);
      }
    };
    br([0, -1, 0], [0, 1, 0], 0.55, 6);
    segs.forEach((s) => { s.w = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]) * (1 + (6 - s[2]) * 0.05); tot += s.w; });
  }
  const mob = (u, v) => { const k = 1.5, h = 1 + v * Math.cos(u * k); return [h * Math.cos(u), v * Math.sin(u * k) * 1.2, h * Math.sin(u)]; };
  const cl = []; for (let i = 0; i < 6; i++) { const c = sph(r), d = 0.35 + r() * 0.4; cl.push([c[0] * d * 1.4, c[1] * d * 1.4, c[2] * d * 1.4, 0.18 + r() * 0.16]); }
  const rw = (t) => { const d = 0.09 + t * 0.82, a = t * 4.4; return [d * Math.cos(a), d * Math.sin(a)]; }; // brazo del remolino
  const rr = rng(99), rays = []; for (let i = 0; i < 18; i++) rays.push(sph(rr));
  for (let i = 0; i < n; i++) {
    if (key === 'cerebro') {
      const q = r();
      if (q < 0.1) { const u = sph(r); put(i, u[0] * 0.28, u[1] * 0.2 - 0.62, u[2] * 0.25 - 0.55); continue; }
      const side = q < 0.55 ? -1 : 1, u = sph(r), f = 1 + 0.13 * nz(u[0] * 2.4 + side, u[1] * 2.4, u[2] * 2.4) + 0.05 * Math.sin(u[2] * 18 + u[1] * 7);
      let y = u[1] * 0.6 * f; if (u[1] < -0.3) y *= 0.8;
      put(i, side * 0.56 + u[0] * 0.5 * f, y, u[2] * 0.95 * f);
    } else if (key === 'galaxia') {
      if (r() < 0.18) { put(i, gauss(r) * 0.25, gauss(r) * 0.12, gauss(r) * 0.25); continue; }
      const rad = Math.pow(r(), 0.8) * 1.25 + 0.08, th = Math.floor(r() * 4) * 1.5708 + rad * 2.6 + gauss(r) * 0.28 * (1.4 - rad * 0.6);
      put(i, rad * Math.cos(th), gauss(r) * 0.06 * (1.3 - rad * 0.5), rad * Math.sin(th));
    } else if (key === 'nebulosa') {
      const c = cl[i % 6]; put(i, c[0] + gauss(r) * c[3], c[1] + gauss(r) * c[3] * 0.8, c[2] + gauss(r) * c[3]);
    } else if (key === 'supernova') {
      const q = r();
      if (q < 0.12) { const u = sph(r), d = r() * 0.3; put(i, u[0] * d, u[1] * d, u[2] * d); continue; }
      if (q < 0.3) { const u = rays[Math.floor(r() * 18)], d = 0.3 + r() * 1.0; put(i, u[0] * d, u[1] * d, u[2] * d); continue; }
      const u = sph(r), d = 1 + gauss(r) * 0.04; put(i, u[0] * d, u[1] * d, u[2] * d);
    } else if (key === 'barrada') { // bulbo + barra + 2 brazos que nacen en los extremos de la barra
      const q = r();
      if (q < 0.14) { put(i, gauss(r) * 0.2, gauss(r) * 0.08, gauss(r) * 0.2); continue; }
      if (q < 0.4) { put(i, (r() * 2 - 1) * 0.55 + gauss(r) * 0.03, gauss(r) * 0.03, gauss(r) * 0.06); continue; }
      const t = Math.pow(r(), 0.85), d = 0.5 + t * 0.7, a = (r() < 0.5 ? 0 : Math.PI) + t * 3.3, sp = gauss(r) * (0.15 + t * 0.1);
      put(i, d * Math.cos(a) - sp * Math.sin(a), gauss(r) * 0.03, d * Math.sin(a) + sp * Math.cos(a));
    } else if (key === 'eliptica') { // elipsoide denso al centro con borde que se difumina
      const u = sph(r), d = Math.pow(r(), 1.1) + gauss(r) * 0.04; put(i, u[0] * d * 1.05, u[1] * d * 0.6, u[2] * d * 0.8);
    } else if (key === 'anillo') { // objeto de Hoag: núcleo redondo y anillo separado
      if (r() < 0.32) { const u = sph(r), d = Math.pow(r(), 0.6) * 0.3; put(i, u[0] * d, u[1] * d * 0.85, u[2] * d); continue; }
      const a = r() * 6.2832, d = 0.88 + gauss(r) * 0.07; put(i, d * Math.cos(a), gauss(r) * 0.035, d * Math.sin(a));
    } else if (key === 'remolino') { // 2 brazos finos + compañera pequeña al final de uno
      const q = r();
      if (q < 0.13) { put(i, gauss(r) * 0.14, gauss(r) * 0.06, gauss(r) * 0.14); continue; }
      if (q < 0.22) { const e = rw(1), f = rw(0.96), dx = e[0] - f[0], dz = e[1] - f[1], m = Math.hypot(dx, dz); put(i, e[0] + dx / m * 0.15 + gauss(r) * 0.08, gauss(r) * 0.05, e[1] + dz / m * 0.15 + gauss(r) * 0.08); continue; }
      const t = Math.pow(r(), 0.9), p = rw(t), a = t * 4.4, sg = r() < 0.5 ? 1 : -1, sp = gauss(r) * (0.025 + t * 0.03);
      put(i, sg * (p[0] + sp * Math.cos(a)), gauss(r) * 0.02, sg * (p[1] + sp * Math.sin(a)));
    } else if (key === 'sombrero') { // bulbo grande + disco fino con anillo de polvo vacío y plano medio libre
      let x, y, z;
      if (r() < 0.5) { const u = sph(r), d = Math.cbrt(r()) * 0.58; x = u[0] * d; y = u[1] * d * 0.72; z = u[2] * d; }
      else { let d = 0.28 + Math.pow(r(), 0.7) * 0.82; if (d > 0.62 && d < 0.7) d += 0.08; const a = r() * 6.2832; x = d * Math.cos(a); z = d * Math.sin(a); y = gauss(r) * 0.03; }
      if (x * x + z * z > 0.09) y = (y < 0 ? -1 : 1) * Math.max(Math.abs(y), 0.04);
      put(i, x, y, z);
    } else if (key === 'esfera') {
      const y = 1 - (i + 0.5) * 2 / n, rr = Math.sqrt(1 - y * y), a = i * 2.39996323; put(i, rr * Math.cos(a), y, rr * Math.sin(a));
    } else if (key === 'cinta') {
      const p = mob(r() * 6.2832, (r() - 0.5) * 0.7); put(i, p[0] * 0.9, p[1], p[2] * 0.9);
    } else if (key === 'arbol') {
      let t = r() * tot, s = segs[0]; for (const g of segs) { s = g; t -= g.w; if (t <= 0) break; }
      const f = r(), sp = 0.02 + s[2] * 0.008;
      put(i, (s[0][0] + (s[1][0] - s[0][0]) * f + gauss(r) * sp) * 0.9, (s[0][1] + (s[1][1] - s[0][1]) * f) * 0.9 + 0.1, (s[0][2] + (s[1][2] - s[0][2]) * f + gauss(r) * sp) * 0.9);
      if (!s[2] && r() < 0.7) put(i, o[i * 3] + gauss(r) * 0.1, o[i * 3 + 1] + gauss(r) * 0.1, o[i * 3 + 2] + gauss(r) * 0.1);
    } else { // atomo
      if (r() < 0.1) { const u = sph(r), d = Math.pow(r(), 0.5) * 0.18; put(i, u[0] * d, u[1] * d, u[2] * d); continue; }
      const k = i % 3, a = r() * 6.2832, x = Math.cos(a), y = Math.sin(a) * 0.38, ang = k * 1.0472, c = Math.cos(ang), s = Math.sin(ang);
      const e = 1 + gauss(r) * 0.03;
      put(i, (x * c - y * s) * e, (x * s + y * c) * e + gauss(r) * 0.015, gauss(r) * 0.04 + (k - 1) * 0.0);
      if (k === 1) { const X = o[i * 3], Y = o[i * 3 + 1]; put(i, X, Y * 0.2 + 0.0, Y * 0.97); } // 2º anillo girado en 3D
      if (k === 2) { const X = o[i * 3], Z = o[i * 3 + 2]; put(i, X * 0.5 - Z * 0.8, o[i * 3 + 1], X * 0.8 + Z * 0.5); }
    }
  }
  if (key === 'arbol') { // encaja el árbol en radio ~1.1 centrado
    let cx = 0, cy = 0, cz = 0, m = 0;
    for (let i = 0; i < n; i++) { cx += o[i * 3]; cy += o[i * 3 + 1]; cz += o[i * 3 + 2]; }
    cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.hypot(o[i * 3] - cx, o[i * 3 + 1] - cy, o[i * 3 + 2] - cz));
    for (let i = 0; i < n; i++) { o[i * 3] = (o[i * 3] - cx) * 1.1 / m; o[i * 3 + 1] = (o[i * 3 + 1] - cy) * 1.1 / m; o[i * 3 + 2] = (o[i * 3 + 2] - cz) * 1.1 / m; }
  }
  return o;
}
window.Formas = { RAINBOW, GLYPH, SHAPES, rng, gauss, makeShape };
})();
