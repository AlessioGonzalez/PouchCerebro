// Vídeo v3: una toma sin cortes. Las mismas 12.000 partículas son USB, portátil, universo, árbol y USB otra vez.
(() => {
  const L = window.LINEA, REEL = window.FORMATO === 'reel', W = REEL ? 1080 : 1920, H = REEL ? 1920 : 1080, NP = 12000;
  const { Universo, usb, portatiles, forma, vault, PALETA } = window.Universo, { SHAPES, GLYPH } = window.Formas;
  const raiz = document.getElementById('raiz'); raiz.className = REEL ? 'reel' : 'web';
  const E = Object.fromEntries(L.escenas.map((e) => [e.id, { ...e, f: e.s + e.d }])), ev = L.ev, P = L.pulso;
  const lim = (x) => Math.min(1, Math.max(0, x)), mez = (a, b, k) => a + (b - a) * k, suave = (x) => { x = lim(x); return x * x * (3 - 2 * x); };
  const ven = (t, a, b, e = 0.4, s = 0.35) => suave((t - a) / e) * (1 - suave((t - b + s) / s)); // entra en a, ha salido en b
  const nodo = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return raiz.appendChild(d.firstChild); };
  const S = (web, reel) => (REEL ? reel : web);

  const cv = nodo(`<canvas width="${W}" height="${H}"></canvas>`), g = cv.getContext('2d');
  const bl = document.createElement('canvas'); bl.width = W / 6; bl.height = H / 6; const gb = bl.getContext('2d');
  const U = new Universo(NP), V = vault(NP);

  // ---------- figuras y cámaras ----------
  const F = {
    usb: usb(NP), uno: portatiles(NP, [{ x: 0, e: 1.25, lleno: 1 }]),
    tres: portatiles(NP, S([{ x: -1.75, e: 0.86, lleno: 1 }, { x: 0, e: 0.86, lleno: 1 }, { x: 1.75, e: 0.86, lleno: 1 }], [{ x: 0, e: 1, lleno: 1 }, { x: 0, e: 1, lleno: 1 }, { x: 0, e: 1, lleno: 1 }])),
    pc: forma('galaxia', NP, [90, 60, 40, 34, 30, 26, 22, 20, 16, 12, 9]), esfera: forma('esfera', NP, V.pesos), arbol: forma('arbol', NP, V.pesos),
  };
  if (REEL) { // en vertical los tres portátiles van uno encima de otro
    for (let i = 0; i < NP; i++) F.tres.P[i * 3 + 1] += (1 - ((i + Math.floor(i / 12)) % 3)) * 1.42; // mismo reparto que portatiles()
  }
  const orden = ['cerebro', 'barrada', 'anillo', 'supernova', 'atomo', 'sombrero', 'cinta', 'remolino', 'nebulosa', 'eliptica'];
  for (const k of orden.concat('galaxia')) F[k] = forma(k, NP, V.pesos);
  const camUsb = { ry: -0.55, rx: 0.62, f: S(1850, 1230), x: S(W / 2, 590), y: S(450, 800) };
  const der = { ry: 0, rx: 0.5, f: S(1330, 1130), x: S(1240, 540), y: S(480, 860) };
  // Cada paso: instante, duración, figura, cámara y giro por segundo
  const pasos = [{ t: -9, d: 1, a: 'usb', c: camUsb, v: 0 }];
  const paso = (t, d, a, c, v = 0.12, onda = 0) => pasos.push({ t, d, a, c, v, onda });
  paso(ev.clic + 0.12, 1.7, 'uno', { ry: -0.32, rx: 0.2, f: S(1430, 1220), x: W / 2, y: S(430, 800) }, 0.05, 0.75);
  paso(E.sistemas.s - 0.1, 1.2, 'tres', { ry: -0.12, rx: S(0.2, 0.16), f: S(1010, 900), x: S(W / 2, 390), y: S(400, 760) }, 0.03);
  paso(E.cerebro.s - 0.1, 1.5, 'galaxia', { ...der, ry: -0.5 }, 0.13);
  const usadas = ev.formas.slice(0, orden.length);
  usadas.forEach((t, k) => paso(t, P * 0.94, orden[k], { ...der, ry: 0.5 + k * 0.16, rx: 0.42 }, 0.2));
  paso(E.ordenador.s - 0.05, 1.4, 'pc', { ry: 0.3, rx: 0.62, f: S(1300, 1180), x: S(1360, 540), y: S(480, 920) }, 0.1);
  paso(E.panel.s - 0.1, 1.4, 'esfera', { ry: 0.2, rx: 0.3, f: S(2700, 2500), x: W / 2, y: S(500, 840) }, 0.1);
  paso(E.agentes.s - 0.1, 1.4, 'arbol', { ry: 0, rx: 0.12, f: S(1420, 1450), x: S(1400, 540), y: S(440, 900) }, 0.1);
  paso(E.cerrar.s - 0.1, 1.9, 'usb', { ...camUsb }, 0);

  const LUZ = { arbol: 0.42, sombrero: 0.55, cerebro: 0.7, atomo: 0.8, eliptica: 0.6 }, luzDe = (k) => LUZ[k] || 1; // las formas densas se queman si no
  const vista = (p, t) => ({ ...p.c, ry: p.c.ry + (t - p.t) * p.v });
  function camara(t, k) {
    const p = pasos[k], b = vista(p, t); if (!k) return b;
    const a = vista(pasos[k - 1], t), e = suave((t - p.t) / p.d), o = {}; for (const q in b) o[q] = mez(a[q], b[q], e); return o;
  }

  // ---------- el puerto del ordenador, en 3D con la misma cámara ----------
  function punto(c, x, y, z) {
    const cY = Math.cos(c.ry), sY = Math.sin(c.ry), cX = Math.cos(c.rx), sX = Math.sin(c.rx), x1 = x * cY + z * sY, z1 = -x * sY + z * cY;
    const s = c.f / (3.4 - (y * sX + z1 * cX)); return [c.x + x1 * s, c.y - (y * cX - z1 * sX) * s];
  }
  function linea3(c, ps, cierra) { g.beginPath(); ps.forEach((p, i) => { const q = punto(c, ...p); i ? g.lineTo(...q) : g.moveTo(...q); }); if (cierra) g.closePath(); }
  function puerto(c, x0, alfa, luz) {
    if (alfa <= 0) return; g.save(); g.globalAlpha = alfa; g.lineWidth = 2.5; g.lineJoin = 'round';
    const y = 0.2, z = 1.15, x1 = x0 + 1.5;
    const tapa = g.createLinearGradient(...punto(c, x0, y, 0), ...punto(c, x1, y, 0));
    tapa.addColorStop(0, 'rgba(96,116,138,.34)'); tapa.addColorStop(1, 'rgba(30,38,48,0)');
    linea3(c, [[x0, y, -z], [x1, y, -z], [x1, y, z], [x0, y, z]], true); g.fillStyle = tapa; g.fill();
    linea3(c, [[x0, -y, -z], [x0, y, -z], [x0, y, z], [x0, -y, z]], true); g.fillStyle = 'rgba(120,142,166,.2)'; g.fill(); g.strokeStyle = 'rgba(200,216,232,.75)'; g.stroke();
    linea3(c, [[x0, -0.115, -0.29], [x0, 0.115, -0.29], [x0, 0.115, 0.29], [x0, -0.115, 0.29]], true); g.fillStyle = '#000'; g.fill(); g.strokeStyle = '#2f86ff'; g.lineWidth = 4; g.stroke();
    if (luz > 0) { // al encajar, la luz recorre el canto
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(150,200,255,${1 - luz})`; g.lineWidth = 9 * (1 - luz) + 1;
      for (const s of [-1, 1]) { linea3(c, [[x0, y, s * z * Math.max(0, luz - 0.35)], [x0, y, s * z * luz]]); g.stroke(); }
    }
    g.restore();
  }

  // ---------- rótulos ----------
  const cifra = (txt, r) => { // dígitos de matriz de puntos, los mismos del panel
    let c = ''; [...txt].forEach((ch, k) => { const q = GLYPH[ch] || GLYPH[' ']; for (let i = 0; i < 35; i++) c += `<circle cx="${(k * 6 + i % 5) * 10 + 5}" cy="${Math.floor(i / 5) * 10 + 5}" r="3.9" opacity="${q[i] === '1' ? 1 : 0.13}"/>`; });
    return `<svg width="${txt.length * 60 * r}" height="${70 * r}" viewBox="0 0 ${txt.length * 60} 70" fill="#fff">${c}</svg>`;
  };
  const sis = ['Linux', 'Windows', 'macOS'].map((s, k) => nodo(`<div class="lab capa ok" style="inset:auto;width:auto;height:auto;${S('transform:translateX(-50%);text-align:center', '')}"><b>${s}</b><span>Funciona</span></div>`));
  const cifras = [['39', 'notas', ev.rotulos[3]], ['183', 'enlaces', ev.rotulos[4]]].map(([n, q, t], k) => Object.assign(nodo(`<div class="cifra capa" style="inset:auto;width:auto;height:auto;left:${S(150, 100 + k * 400)}px;top:${S(270 + k * 260, 230)}px">${cifra(n, S(2.1, 1.7))}<small>${q}</small></div>`), { t0: t }));
  const lista = nodo(`<ul id="lista" class="capa" style="width:auto;height:auto;bottom:auto">${SHAPES.map(([k, n]) => `<li data-k="${k}">${n}</li>`).join('')}</ul>`), lis = [...lista.children];
  const pc = nodo(`<div class="cifra capa" style="inset:auto;width:auto;height:auto;left:${S(150, 100)}px;top:${S(270, 210)}px"><div class="n"></div><small>archivos</small></div>`), pcN = pc.querySelector('.n');
  const ms = nodo(`<div class="cifra capa" style="inset:auto;width:auto;height:auto;left:${S(150, 100)}px;top:${S(540, 440)}px">${cifra('71', S(1.6, 1.4))}<small>milisegundos en recorrerlos</small></div>`);
  let antes = '';
  const diario = nodo(`<div class="cap capa" style="inset:auto;height:auto;width:${S(880, 940)}px;aspect-ratio:1020/790"><img src="fuentes/obsidian-diario.png" style="width:${192000 / 1020}%;margin:${-13000 / 1020}% 0 0 ${-44400 / 1020}%"></div>`);
  const ia = nodo(`<div class="cap capa" style="inset:auto;height:auto;width:${S(880, 940)}px;aspect-ratio:1270/510"><img src="fuentes/obsidian-ia.png" style="width:${192000 / 1270}%;margin:${-14000 / 1270}% 0 0 ${-64000 / 1270}%"></div>`);
  const orden1 = 'documenta cómo preparé el USB';
  const term = nodo(`<div class="term capa" style="inset:auto;height:auto;left:${S(120, 70)}px;top:${S(270, 210)}px;width:${S(850, 940)}px;min-height:360px"></div>`);
  const etq = ['Inicio', 'USB portable'].map((s) => nodo(`<div class="lab capa" style="inset:auto;width:auto;height:auto;font-weight:700">${s}</div>`));
  const tit = nodo(`<div id="titulo" class="capa"><h1>Obsidian portable${S(' ', '<br>')}+ Cerebro</h1><p>github.com/AlessioGonzalez/${S('', '<br>')}obsidian-portable-cerebro</p></div>`);
  const sub = nodo('<div class="sub"></div>');

  // ---------- subtítulos: grupos cortos, con la palabra que suena en amarillo ----------
  const grupos = [];
  L.frases.forEach((f) => { let a = []; f.palabras.forEach((w, i) => { a.push(w); const txt = a.map((x) => x.w).join(' '), sig = f.palabras[i + 1];
    if (!sig || /[.?!]$/.test(w.w) || (/[,:]$/.test(w.w) && txt.length > 11) || (txt + ' ' + sig.w).length > S(38, 21)) { grupos.push(a); a = []; } }); });
  grupos.forEach((q, i) => { q.a = q[0].s - 0.06; const s = grupos[i + 1]; q.b = Math.min(q[q.length - 1].e + 0.45, s ? s[0].s - 0.06 : 1e9); });
  const gratis = L.frases[L.frases.length - 1].palabras.find((w) => w.w === 'Gratis').s;
  const html = (q, t) => q.map((w, i) => { const fin = q[i + 1] ? q[i + 1].s : w.e + 0.15; return `<i class="${t < w.s ? 'no' : t < fin ? 'es' : 'ya'}">${w.w}</i>`; }).join(' ');

  // En el árbol: Inicio es la partícula más baja; la nota nueva, una rama alta de la izquierda
  let raizA = 0, hoja = 0; for (let i = 0; i < NP; i++) { const y = F.arbol.P[i * 3 + 1]; if (y < F.arbol.P[raizA * 3 + 1]) raizA = i; if (y > 0.35 && y < 0.6 && F.arbol.P[i * 3] < F.arbol.P[hoja * 3]) hoja = i; }

  const grano = document.createElement('canvas'); grano.width = grano.height = 256;
  { const q = grano.getContext('2d'), d = q.createImageData(256, 256), r = PF.semilla(5); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 11; } q.putImageData(d, 0, 0); }

  const pon = (el, a, x, y) => { el.style.opacity = a.toFixed(3); if (x != null) { el.style.left = x + 'px'; el.style.top = y + 'px'; } };

  PF.on((t) => {
    let k = 0; while (k + 1 < pasos.length && t >= pasos[k + 1].t) k++;
    const p = pasos[k], A = F[pasos[Math.max(0, k - 1)].a], B = F[p.a], c = camara(t, k);
    U.mezcla(A, B, k ? (t - p.t) / p.d : 1, p.onda || 0);

    // USB: se acerca, encaja, y al final sale
    const fin = k === pasos.length - 1, x0 = 0.5; let dx = 0;
    if (!k || (k === 1 && t < p.t + p.d)) dx = -0.95 * (1 - suave((t - (ev.clic - 0.62)) / 0.62)) * (t < ev.clic ? 1 : 0);
    if (!k) { c.ry += (1 - suave(t / (ev.clic - 0.5))) * -0.5; const q = 1 - suave((t - ev.clic + 2.3) / 1.9); c.x += q * S(330, 190); c.y += q * S(170, 110); }
    const s = suave((t - ev.saca) / 0.9);
    if (fin && s > 0) { dx = -0.95 * s; const q = suave((t - ev.saca - 0.5) / 1.6); c.ry += q * 0.32 + Math.max(0, t - ev.saca - 0.5) * 0.05; c.y -= q * S(80, 60); c.x += q * S(480, 250); c.f *= 1 - 0.1 * q; }
    if (dx) for (let i = 0; i < NP * 3; i += 3) U.cur[i] += dx;

    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const entra = suave((t - (ev.clic - 1.5)) / 0.8) * (1 - suave((t - ev.clic - 0.5) / 0.6)), sale = suave((t - E.cerrar.s - 0.9) / 0.7) * (1 - suave((t - ev.saca - 0.35) / 0.7));
    if (!k || k === 1) puerto(c, x0 + (1 - suave((t - (ev.clic - 1.5)) / 0.8)) * 0.6, entra, lim((t - ev.clic) / 0.55));
    if (fin) puerto(c, x0, sale, 0);
    U.proyecta(c);
    const fondo = ven(t, E.panel.s, E.panel.f + 0.2, 0.8, 0.5); // detrás de las capturas, la esfera se atenúa
    const luz = mez(luzDe(pasos[Math.max(0, k - 1)].a), luzDe(p.a), k ? suave((t - p.t) / p.d) : 1);
    U.dibuja(g, 2.1, Math.min(1, 0.15 + t / 0.7) * (1 - 0.62 * fondo) * luz, (1 - 0.5 * fondo) * luz);
    const nt = Math.max(ven(t, E.cerebro.s + 0.9, E.ordenador.s + 0.2, 0.7), 0);
    U.notas(g, S(3, 3), V.notas, V.enlaces, nt, suave((t - ev.rotulos[4] + 0.2) / 1.2));

    // árbol: nota nueva y enlace hacia Inicio
    const ag = ven(t, E.agentes.s + 1, E.agentes.f, 0.5), n1 = suave((t - ev.rotulos[9]) / 0.35) * ag, n2 = suave((t - ev.rotulos[10]) / 0.6);
    if (ag > 0) {
      const q = [raizA, hoja].map((i) => [U.X[i], U.Y[i]]); g.save(); g.globalAlpha = ag; g.fillStyle = '#fff';
      const bola = (x, y, r, a) => { g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.globalAlpha = a * 0.25; g.beginPath(); g.arc(x, y, r * 2.4, 0, 6.29); g.fill(); };
      bola(...q[0], 11, ag); if (n1 > 0) { bola(...q[1], 11 + 10 * (1 - n1), n1); g.globalAlpha = n1; g.fillRect(q[1][0] - 1, q[1][1] - 135 * n1, 2, 120 * n1); }
      if (n2 > 0) { g.globalAlpha = ag; g.strokeStyle = '#ffc83d'; g.lineWidth = 5; g.beginPath(); g.moveTo(...q[1]); const m = [mez(q[1][0], q[0][0], n2), mez(q[1][1], q[0][1], n2)]; g.quadraticCurveTo(q[1][0] - 60 * n2, m[1], ...m); g.stroke(); }
      g.restore();
      pon(etq[0], ag, q[0][0] + 34, q[0][1] - 24); pon(etq[1], n1, q[1][0] - 105, q[1][1] - 185);
    } else etq.forEach((x) => pon(x, 0));

    // resplandor, viñeta y grano
    gb.globalCompositeOperation = 'copy'; gb.filter = 'blur(5px)'; gb.drawImage(cv, 0, 0, bl.width, bl.height); gb.filter = 'none';
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.imageSmoothingQuality = 'high'; g.drawImage(bl, 0, 0, W, H); g.restore();
    const vi = g.createRadialGradient(W / 2, H * 0.46, H * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56); vi.addColorStop(0, 'rgba(0,0,0,0)'); vi.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = vi; g.fillRect(0, 0, W, H);
    const fr = Math.round(t * 30), ox = (fr * 97) % 256, oy = (fr * 57) % 256; g.save(); g.globalCompositeOperation = 'lighter'; for (let x = -ox; x < W; x += 256) for (let y = -oy; y < H; y += 256) g.drawImage(grano, x, y); g.restore();

    // rótulos
    sis.forEach((el, i) => { const q = punto(c, S([-1.75, 0, 1.75][i], 1.02), S(-0.62, (1 - i) * 1.42 - 0.1), 0.3); pon(el, ven(t, ev.rotulos[i] - 0.05, E.sistemas.f + 0.05, 0.3), S(q[0], q[0] + 10), S(640, q[1] - 40)); });
    cifras.forEach((el) => pon(el, ven(t, el.t0, E.cerebro.f + 0.05, 0.35)));
    pon(lista, ven(t, E.formas.s, E.formas.f + 0.05, 0.3)); let act = 'galaxia'; usadas.forEach((q, i) => { if (t >= q + 0.12) act = orden[i]; }); lis.forEach((li) => li.classList.toggle('on', li.dataset.k === act));
    pon(pc, ven(t, ev.rotulos[5] - 0.1, E.ordenador.f + 0.05, 0.3)); pon(ms, ven(t, ev.rotulos[5] + 1.1, E.ordenador.f + 0.05, 0.3));
    const nTxt = Math.round(21559 * PF.prog(t, ev.rotulos[5] - 0.1, ev.rotulos[5] + 1)).toLocaleString('de-DE'); if (nTxt !== antes) { pcN.innerHTML = cifra(nTxt.padStart(6, ' '), S(1.75, 1.7)); antes = nTxt; }
    const q1 = ven(t, ev.rotulos[7] - 0.2, E.panel.f + 0.1, 0.6), q2 = ven(t, ev.rotulos[8] - 0.2, E.panel.f + 0.1, 0.6);
    pon(diario, q1, S(75, 70), S(130, 150) + (1 - q1) * 50); pon(ia, q2, S(985, 70), S(290, 930) + (1 - q2) * 50);
    const nt1 = ev.teclas.filter((x) => x <= t).length, e1 = ev.rotulos[9], e2 = ev.rotulos[10];
    pon(term, ven(t, E.agentes.s + 0.1, E.agentes.f + 0.05, 0.3));
    term.innerHTML = `<span class="m">&gt;</span> ${orden1.slice(0, nt1)}${nt1 < orden1.length ? '▍' : ''}\n` + (t > E.agentes.s + 2 ? '<span class="m">Lee CLAUDE.md</span>\n' : '') + (t > e1 ? 'Nota    <span class="v">Proyectos/USB portable.md</span>\n' : '') + (t > e2 ? 'Enlace  <span class="v">Inicio.md</span>\n' : '');
    const tt = ven(t, ev.titulo - 0.1, L.total + 1, 0.6); pon(tit, tt);
    // el nombre ya se lee en el título: el subtítulo vuelve con «Gratis y de código abierto»
    const gr = grupos.find((x) => t >= x.a && t < x.b); sub.innerHTML = gr && (tt < 0.02 || gr[0].s >= gratis) ? html(gr, t) : '';
    const neg = 1 - suave((t - L.total + 0.5) / 0.45); if (neg < 1) { g.fillStyle = `rgba(0,0,0,${1 - neg})`; g.fillRect(0, 0, W, H); tit.style.opacity = tt * neg; }
  });

  const audio = (src, a) => nodo(`<audio src="${src}" ${a}></audio>`);
  audio('audio/musica.wav', `data-start="0" data-duration="${L.total}" data-volume="0.5" data-duck="voz"`);
  audio('audio/efectos.wav', `data-start="0" data-duration="${L.total}" data-volume="0.55"`);
  L.frases.forEach((f) => audio(f.src, `data-start="${f.s}" data-group="voz" data-volume="1"`));
})();
