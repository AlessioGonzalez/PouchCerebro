(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const { SHAPES, GLYPH } = window.Formas, { Universo, usb, forma, vault } = window.Universo;
  const quieto = matchMedia('(prefers-reduced-motion:reduce)');

  // Cifras con la misma matriz de puntos que usa el panel
  $$('[data-puntos]').forEach((el) => {
    const s = el.dataset.puntos; let x = 0, c = '';
    for (const ch of s) {
      const g = GLYPH[ch], ini = ch === '.' ? 10 : 0, an = ch === '.' ? 30 : 60; // el punto ocupa la mitad
      for (let i = 0; i < 35; i++) { const cx = (i % 5) * 10 - ini; if (ch === '.' && g[i] !== '1') continue; c += `<circle cx="${x + cx + 5}" cy="${Math.floor(i / 5) * 10 + 5}" r="4"${g[i] === '1' ? '' : ' opacity=".14"'}/>`; }
      x += an;
    }
    el.innerHTML = `<svg viewBox="0 0 ${x - 10} 70" fill="currentColor" role="img" aria-label="${s}">${c}</svg>`;
  });

  // Pestañas: sin JavaScript se ven todos los paneles seguidos
  $$('[data-pestanas]').forEach((caja, k) => {
    const lista = $('[role=tablist]', caja), paneles = $$('.panel', caja), bts = paneles.map((p, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = p.dataset.nombre; b.id = `t${k}-${i}`; p.id = `p${k}-${i}`;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); lista.append(b); return b;
    });
    const ver = (n, foco) => bts.forEach((b, i) => { const on = i === n; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; paneles[i].hidden = !on; if (on && foco) b.focus(); });
    bts.forEach((b, i) => {
      b.addEventListener('click', () => ver(i));
      b.addEventListener('keydown', (e) => { const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: bts.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); ver((n + bts.length) % bts.length, true); } });
    });
    lista.hidden = false; caja.classList.add('con-pestanas'); ver(0);
  });

  // Universo de la portada
  const cv = $('#cielo'), g = cv.getContext('2d'); if (!g) return;
  const movil = matchMedia('(max-width:860px)'), N = movil.matches ? 6000 : 12000, U = new Universo(N), V = vault(N), cache = { usb: usb(N) };
  const fig = (k) => cache[k] || (cache[k] = forma(k, N, V.pesos));
  let W = 0, H = 0, dpr = 1, de = 'usb', a = 'usb', p = 1, giro = 0, incl = 0, parado = quieto.matches, visible = true, raf = 0, ult = 0, arr = null, tocado = false;
  const esUsb = () => a === 'usb';
  function talla() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  function pinta() {
    const e = p * p * (3 - 2 * p), u = (de === 'usb' ? 1 - e : 0) + (a === 'usb' ? e : 0), m = movil.matches, min = m ? Math.min(W, H) : Math.min(W * 0.62, H);
    const cam = { ry: -0.55 * u + (0.35 + giro) * (1 - u) + (u ? Math.sin(giro * 1.6) * 0.22 * u : 0), rx: 0.62 * u + 0.5 * (1 - u) + incl, x: W * (m ? 0.5 + 0.04 * u : 0.7), y: H * (m ? 0.5 : 0.45) };
    cam.f = min * (u * (m ? 1.45 : 1.62) + (1 - u) * 1.22);
    U.mezcla(fig(de), fig(a), p, de === 'usb' ? 0.7 : 0); U.proyecta(cam);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const px = m ? 1.15 : Math.max(1.2, min / 620); U.dibuja(g, px); U.notas(g, px * 1.5, V.notas, V.enlaces, 1 - u);
  }
  function bucle(t) {
    raf = 0; const dt = Math.min(0.05, (t - ult) / 1000 || 0); ult = t;
    if (p < 1) p = Math.min(1, p + dt / 1.7);
    if (!parado && !arr) giro += dt * 0.12;
    pinta(); if (visible && (p < 1 || !parado || arr)) pide();
  }
  function pide() { if (!raf && visible) raf = requestAnimationFrame(bucle); }
  function pasa(k) {
    if (k === a) return; if (p < 1) p = 1; de = a; a = k; p = quieto.matches ? 1 : 0; ult = performance.now();
    $$('#formas button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); pide();
  }
  [['usb', 'USB'], ...SHAPES].forEach(([k, n]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.k = k; b.setAttribute('aria-pressed', k === 'usb');
    b.addEventListener('click', () => { tocado = true; pasa(k); }); $('#formas').append(b);
  });
  const pausa = $('#pausa'), rotula = () => { pausa.textContent = parado ? 'Girar solo' : 'Parar el giro'; }; pausa.removeAttribute('aria-pressed'); rotula();
  pausa.addEventListener('click', () => { parado = !parado; tocado = true; rotula(); ult = performance.now(); pide(); });
  $('#mandos').hidden = false;
  cv.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY }; tocado = true; cv.setPointerCapture(e.pointerId); pide(); });
  cv.addEventListener('pointermove', (e) => { if (!arr) return; giro += (e.clientX - arr.x) * 0.006; if (e.pointerType === 'mouse') incl = Math.max(-0.5, Math.min(0.9, incl + (e.clientY - arr.y) * 0.005)); arr = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel'].forEach((k) => cv.addEventListener(k, () => { arr = null; }));
  new ResizeObserver(() => { talla(); pinta(); }).observe(cv);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting && !document.hidden; ult = performance.now(); pide(); }).observe(cv);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden && cv.getBoundingClientRect().bottom > 0; ult = performance.now(); pide(); });
  // El USB se abre solo una vez, si nadie ha tocado nada
  if (!quieto.matches) setTimeout(() => { if (!tocado) pasa('galaxia'); }, 2600);
})();

/* El vídeo enseña su carátula limpia con un botón. Los controles del navegador salen al reproducir. */
for (const v of document.querySelectorAll('video[controls]')) {
  const m = document.createElement('div'), b = document.createElement('button');
  m.className = 'marco'; b.type = 'button'; b.className = 'ver'; b.setAttribute('aria-label', 'Reproducir el vídeo');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4l14 8-14 8z"/></svg>';
  v.replaceWith(m); m.append(v, b); v.controls = false;
  const abre = () => { v.controls = true; b.remove(); };
  b.onclick = () => { abre(); v.focus(); v.play().catch(() => {}); };
  v.addEventListener('play', abre, {once: true});
}
