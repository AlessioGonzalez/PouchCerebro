// Escenas del vídeo v2 de Obsidian portable + Cerebro (16:9 y 9:16).
// Todo se mueve con PF.on(t): cada fotograma depende solo del instante t (render determinista con PouchFrames).
// Las cifras salen del informe (docs/informe.md, apartado 4).
(() => {
  const L = window.LINEA;
  const R = window.FORMATO === 'reel';
  const W = R ? 1080 : 1920, H = R ? 1920 : 1080;
  const E = Object.fromEntries(L.escenas.map(e => [e.id, e]));
  const PAL = L.palabras;
  const { prog: P, mezcla: M, clamp: C } = PF;
  const raiz = document.getElementById('raiz');
  raiz.dataset.width = W; raiz.dataset.height = H;
  raiz.style.width = W + 'px'; raiz.style.height = H + 'px';
  const actualizar = [];

  // ---------- utilidades ----------
  const nodo = html => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const miles = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const caret = lt => (Math.floor(lt * 2.2) % 2 ? '<span class="caret"></span>' : '<span class="caret" style="opacity:0"></span>');
  const px = (wide, reel) => (R ? reel : wide);
  const caja = (x, y, w, h) => `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  const aparece = (el, lt, t0, dur = 0.45, dy = 30) => {
    const p = P(lt, t0, t0 + dur, 'salida');
    el.style.opacity = p;
    el.style.transform = `translateY(${(1 - p) * dy}px)`;
    return p;
  };
  const brota = (el, lt, t0, dur = 0.45) => {
    const p = P(lt, t0, t0 + dur, 'rebote');
    el.style.opacity = C(P(lt, t0, t0 + dur * 0.5, 'lineal'));
    el.style.transform = `scale(${M(0.6, 1, p)})`;
    return p;
  };
  const canvas = (w, h, css) => {
    const c = nodo(`<canvas class="abs" width="${w}" height="${h}" style="width:${w}px;height:${h}px;${css}"></canvas>`);
    return [c, c.getContext('2d')];
  };
  const video = (src, inicio, css, clase = 'lleno') =>
    `<video class="${clase}" src="${src}" data-start="${inicio.toFixed(3)}" muted playsinline preload="auto" style="${css}"></video>`;
  const ventana = (src, inicio, x, y, w, h, id = '') =>
    `<div class="ventana" ${id ? `id="${id}"` : ''} style="${caja(x, y, w, h)}">${video(src, inicio, '', '')}</div>`;
  // palabra k de la frase f (índice 1 = primera frase del guion), en segundos de la escena e
  const tw = (f, k, e) => PAL[f - 1][k < 0 ? PAL[f - 1].length + k : k].s - E[e].s;

  function escena(id, html, fn) {
    const e = E[id];
    const sec = nodo(`<section class="escena clip" id="esc-${id}" data-start="${e.s}" data-duration="${e.d}">${html}</section>`);
    raiz.appendChild(sec);
    const q = s => sec.querySelector(s);
    const qa = s => [...sec.querySelectorAll(s)];
    actualizar.push({ e, sec, fn: fn(sec, q, qa) || (() => {}) });
  }

  // ---------- fondo: una galaxia de notas que gira despacio ----------
  const [fc, fctx] = canvas(W, H, '');
  fc.id = 'fondo';
  raiz.prepend(fc);
  const azar = PF.semilla(11);
  const COL = ['#5ee6d0', '#ffbf5a', '#7aa7ff', '#ff7ab6', '#b8f070', '#c9a7ff'];
  const estrellas = Array.from({ length: 1100 }, (_, i) => {
    const brazo = i % 2, r = Math.pow(azar(), 0.7);
    return { r, a: brazo * Math.PI + r * 5.2 + (azar() - 0.5) * 0.6 * (1.2 - r), z: (azar() - 0.5) * 0.12,
      c: COL[Math.floor(azar() * COL.length)], s: 0.7 + azar() * 1.8, f: azar() * 6.28 };
  });
  PF.on(t => {
    fctx.fillStyle = '#07090b';
    fctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = R ? H * 0.42 : H * 0.48, esc_ = R ? 620 : 760, giro = t * 0.06;
    const g = fctx.createRadialGradient(cx, cy, 0, cx, cy, esc_ * 0.9);
    g.addColorStop(0, 'rgba(94,230,208,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = g; fctx.fillRect(0, 0, W, H);
    for (const s of estrellas) {
      const a = s.a + giro;
      const x = cx + Math.cos(a) * s.r * esc_, y = cy + Math.sin(a) * s.r * esc_ * 0.42 + s.z * esc_;
      fctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.f));
      fctx.fillStyle = s.c;
      fctx.fillRect(x, y, s.s, s.s);
    }
    fctx.globalAlpha = 1;
    const v = fctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)');
    fctx.fillStyle = v; fctx.fillRect(0, 0, W, H);
  });

  const LOGO = (() => {  // espiral de puntos, como el icono de Cerebro
    let p = '';
    for (let i = 0; i < 46; i++) {
      for (const b of [0, Math.PI]) {
        const r = 6 + i * 1.25, a = b + i * 0.2;
        p += `<circle cx="${(60 + Math.cos(a) * r).toFixed(1)}" cy="${(60 + Math.sin(a) * r * 0.62).toFixed(1)}" r="${(1.2 + i * 0.05).toFixed(2)}" fill="${COL[i % COL.length]}"/>`;
      }
    }
    return `<svg viewBox="0 0 120 120" width="120" height="120">${p}</svg>`;
  })();

  // ---------- 1. gancho ----------
  escena('gancho', `
    ${video('planos/ia-usb.mp4', E.gancho.s, 'transform-origin:50% 50%')}
    <div class="velo"></div><div class="velo-abajo"></div>
    <div class="abs centro titular" id="g-tit" style="top:${px(300, 560)}px;font-size:${px(150, 128)}px;padding:0 40px">
      ${PAL[0].slice(0, 5).map((w, i) => `<span class="palabra ${i >= 2 ? 'acc' : ''}">${esc(w.w)}${i < 4 ? ' ' : ''}</span>`).join('')}
    </div>
    <div class="abs centro" id="g-sub" style="top:${px(520, 940)}px;font-size:${px(64, 66)}px;font-weight:700;letter-spacing:-.02em;padding:0 60px">
      ${PAL[0].slice(5).map(w => `<span class="palabra">${esc(w.w)} </span>`).join('')}
    </div>
  `, (sec, q, qa) => {
    const ws = [...qa('#g-tit .palabra'), ...qa('#g-sub .palabra')];
    const v = q('video');
    return (lt, t) => {
      ws.forEach((w, i) => aparece(w, t, PAL[0][i].s - 0.06, 0.32, 36));
      v.style.transform = `scale(${M(1.0, 1.08, P(lt, 3.8, E.gancho.d, 'lineal'))})`;
    };
  });

  // ---------- 2. vamos por partes ----------
  escena('partes', `
    ${video('planos/usb-lidar.mp4', E.partes.s)}
    <div class="velo"></div>
    <div class="abs centro titular" id="p-tit" style="top:${px(430, 820)}px;font-size:${px(150, 128)}px;padding:0 40px">
      ${PAL[1].map(w => `<span class="palabra">${esc(w.w)} </span>`).join('')}
    </div>
  `, (sec, q, qa) => (lt, t) => {
    qa('#p-tit .palabra').forEach((w, i) => brota(w, t, PAL[1][i].s - 0.05, 0.35));
  });

  // ---------- 3. USB, sistemas y sin rastro ----------
  const SO = [['Linux', 'Probado', 'ok', 1], ['Windows', 'Preparado', 'prep', 5], ['macOS', 'Preparado', 'prep', 5]];
  const usbX = px(330, 445), usbY = px(330, 300), soX = px(1060, 280), soY = i => px(240 + i * 190, 780 + i * 170);
  escena('usb', `
    ${R ? '' : `<svg class="abs" style="left:0;top:0" width="${W}" height="${H}">${SO.map((_, i) =>
      `<path class="u-linea" d="M ${usbX + 190} ${usbY + 165} C ${usbX + 450} ${usbY + 165}, ${soX - 260} ${soY(i) + 50}, ${soX} ${soY(i) + 50}"
        stroke="#5ee6d0" stroke-opacity=".55" stroke-width="3" fill="none" stroke-dasharray="6 10"/>`).join('')}</svg>`}
    <div class="abs usb" id="u-usb" style="left:${usbX}px;top:${usbY}px"><div><b>USB</b><small>exFAT</small></div></div>
    ${SO.map(([n, e, c], i) => `<div class="abs tarjeta so u-so" style="left:${soX}px;top:${soY(i)}px">
      <div class="pantalla"></div><div><b>${n}</b><span class="mute"><i class="${c}" style="width:14px;height:14px;border-radius:50%;display:inline-block"></i>${e}</span></div></div>`).join('')}
    <div class="abs chip" id="u-sin" style="left:${px(usbX - 70, 290)}px;top:${px(730, 110)}px"><i class="ok"></i>Sin instalar nada</div>
    <div class="abs fila" id="u-rastro" style="left:0;right:0;top:${px(850, 1330)}px">
      <div class="chip"><i class="ok"></i>La configuración viaja en el USB</div>
      <div class="chip"><i class="ok"></i>Sin rastro en el equipo</div></div>
  `, (sec, q, qa) => {
    const e = 'usb';
    return (lt) => {
      brota(q('#u-usb'), lt, 0.15, 0.6);
      aparece(q('#u-sin'), lt, tw(3, 7, e) - 0.05, 0.4, 20);
      qa('.u-so').forEach((el, i) => aparece(el, lt, tw(4, SO[i][3], e) - 0.1 + (i === 2 ? 0.25 : 0), 0.45, 26));
      qa('.u-linea').forEach((l, i) => {
        l.style.opacity = P(lt, tw(4, SO[i][3], e) - 0.1, tw(4, SO[i][3], e) + 0.4);
        l.style.strokeDashoffset = -lt * 40;
      });
      const r = aparece(q('#u-rastro'), lt, tw(5, 0, e) - 0.05, 0.5, 24);
      q('#u-sin').style.opacity *= 1 - r * 0.6;
    };
  });

  // ---------- 4. universo ----------
  const vu = px([180, 50, 1560, 842], [40, 230, 1000, 1080]);
  const cifraU = px([[1310, 300], [1310, 520]], [[40, 1040], [550, 1040]]);
  escena('universo', `
    ${ventana('planos/universo.mp4', E.universo.s, ...vu, 'v-uni')}
    <div class="abs chip" id="un-punto" style="left:${px(240, 70)}px;top:${px(80, 140)}px"><i class="ok"></i>Cada punto, una nota</div>
    <div class="abs chip" id="un-linea" style="left:${px(700, 560)}px;top:${px(80, 140)}px"><i class="prep"></i>Cada línea, un enlace</div>
    <div class="abs cifra" id="un-c1" style="left:${cifraU[0][0]}px;top:${cifraU[0][1]}px;width:${px(400, 490)}px"><b id="un-n">0</b><span>partículas</span></div>
    <div class="abs cifra" id="un-c2" style="left:${cifraU[1][0]}px;top:${cifraU[1][1]}px;width:${px(400, 490)}px"><b>3,8 ms</b><span>por fotograma</span></div>
  `, (sec, q) => {
    const e = 'universo';
    return (lt) => {
      aparece(q('#v-uni'), lt, 0, 0.6, 40);
      aparece(q('#un-punto'), lt, tw(6, 6, e) - 0.1, 0.4, 18);
      aparece(q('#un-linea'), lt, tw(6, 12, e) - 0.1, 0.4, 18);
      brota(q('#un-c1'), lt, tw(7, 0, e) - 0.05);
      q('#un-n').textContent = miles(12000 * P(lt, tw(7, 0, e), tw(7, 0, e) + 1.1, 'salida'));
      brota(q('#un-c2'), lt, tw(7, 7, e) - 0.05);
    };
  });

  // ---------- 5. modo Ordenador ----------
  const vo = px([180, 50, 1560, 842], [40, 230, 1000, 1080]);
  escena('ordenador', `
    <div class="abs centro titular" id="o-preg" style="top:${px(400, 760)}px;font-size:${px(104, 96)}px;padding:0 60px">
      ¿Y tu <span class="acc">ordenador</span> entero?</div>
    ${ventana('planos/ordenador.mp4', PAL[8][0].s - 0.2, ...vo, 'v-ord')}
    <div class="abs cifra" id="o-c1" style="left:${px(1290, 40)}px;top:${px(300, 1040)}px;width:${px(420, 490)}px"><b id="o-n">0</b><span>archivos</span></div>
    <div class="abs cifra" id="o-c2" style="left:${px(1290, 550)}px;top:${px(520, 1040)}px;width:${px(420, 490)}px"><b>&lt; 0,1 s</b><span>en recorrerlos</span></div>
    <div class="abs chip" id="o-ch1" style="left:${px(240, 70)}px;top:${px(80, 140)}px"><i class="ok"></i>Solo nombres y carpetas</div>
    <div class="abs chip" id="o-ch2" style="left:${px(760, 70)}px;top:${px(80, 1250)}px"><i class="ok"></i>Nunca lee el contenido</div>
  `, (sec, q) => {
    const e = 'ordenador', ini = tw(9, 0, e);
    return (lt) => {
      const p = aparece(q('#o-preg'), lt, tw(8, 0, e) - 0.1, 0.45, 30);
      q('#o-preg').style.opacity = p * (1 - P(lt, ini - 0.3, ini));
      const v = P(lt, ini - 0.3, ini + 0.35, 'salida');
      q('#v-ord').style.opacity = v;
      q('#v-ord').style.transform = `scale(${M(0.94, 1, v)})`;
      brota(q('#o-c1'), lt, tw(9, 4, e) - 0.05);
      q('#o-n').textContent = miles(21559 * P(lt, tw(9, 4, e), tw(9, 4, e) + 1.2, 'salida'));
      brota(q('#o-c2'), lt, tw(9, 11, e) - 0.05);
      aparece(q('#o-ch1'), lt, tw(9, 14, e) - 0.1, 0.4, 18);
      aparece(q('#o-ch2'), lt, tw(9, 18, e) - 0.1, 0.4, 18);
    };
  });

  // ---------- 6. diario y asistente ----------
  const vd = px([[70, 70, 1120, 605], [740, 400, 1110, 600]], [[40, 200, 1000, 540], [40, 790, 1000, 540]]);
  escena('diario', `
    ${ventana('planos/diario.mp4', E.diario.s, ...vd[0], 'v-dia')}
    ${ventana('planos/ia.mp4', E.diario.s, ...vd[1], 'v-ia')}
    <div class="abs chip" id="d-ch1" style="left:${vd[0][0] + 30}px;top:${vd[0][1] + vd[0][3] - 30}px"><i class="ok"></i>Diario de ánimo</div>
    <div class="abs chip" id="d-ch2" style="left:${vd[1][0] + 30}px;top:${vd[1][1] + vd[1][3] - 30}px"><i class="prep"></i>Asistente local, sin API</div>
  `, (sec, q) => {
    const e = 'diario';
    return (lt) => {
      aparece(q('#v-dia'), lt, 0, 0.5, 40);
      aparece(q('#v-ia'), lt, tw(10, 6, e) - 0.5, 0.5, 40);
      brota(q('#d-ch1'), lt, tw(10, 1, e) - 0.05);
      brota(q('#d-ch2'), lt, tw(10, 6, e) - 0.05);
    };
  });

  // ---------- 7. agentes de Claude Code ----------
  const ORDEN = 'documenta cómo preparé el USB';
  const LINEAS = ['<span class="gris">Leyendo las reglas de CLAUDE.md…</span>', '<span class="pr">✓</span> Nota creada: Proyectos/USB portable.md',
    '<span class="pr">✓</span> Enlace añadido en Inicio.md', '<span class="pr">✓</span> Sin datos privados ni secretos'];
  const tA = [1.7, 2.4, 2.85, 3.3];
  escena('agentes', `
    <div class="abs tarjeta terminal" id="a-term" style="${caja(...px([110, 170, 1020, 560], [40, 170, 1000, 640]))}">
      <div class="barra"><i></i><i></i><i></i><span>Terminal · Claude Code</span></div><pre id="a-pre"></pre></div>
    <div class="abs tarjeta nota" id="a-nota" style="${caja(...px([1170, 170, 640, 560], [40, 850, 1000, 520]))}">
      <h3>Inicio.md</h3><div class="mute" style="font-size:24px;margin-top:6px">Índice del vault</div>
      <h4>Proyectos</h4><p>– [[Homelab]]</p><p id="a-nueva">– [[USB portable]]</p>
      <h4>Estudios</h4><p>– [[Plan de estudio]]</p>
      ${R ? '' : '<h4>Informes</h4><p>– [[Sistema de notas portable]]</p>'}
    </div>
  `, (sec, q) => {
    const e = E.agentes;
    return (lt) => {
      aparece(q('#a-term'), lt, 0, 0.45, 30);
      aparece(q('#a-nota'), lt, 0.2, 0.45, 30);
      const n = C(Math.floor((lt - 0.5) / 0.035), 0, ORDEN.length);
      let txt = `<span class="pr">&gt;</span> ${esc(ORDEN.slice(0, n))}${lt < 1.6 ? caret(lt) : ''}`;
      LINEAS.forEach((l, i) => { if (lt >= tA[i]) txt += '\n' + l; });
      q('#a-pre').innerHTML = txt;
      const nueva = q('#a-nueva');
      const pn = P(lt, tA[2], tA[2] + 0.4);
      nueva.style.opacity = pn;
      nueva.style.background = `rgba(94,230,208,${0.18 * pn})`;
      nueva.style.transform = `translateX(${(1 - pn) * 20}px)`;
      void e;
    };
  });

  // ---------- 8. privacidad ----------
  const CMD = './buscar-datos-privados.sh ~/Notas';
  const CATS = ['correos', 'IP', 'dominios', 'nombres', 'claves'];
  escena('privacidad', `
    <div class="abs tarjeta terminal" id="pv-term" style="${caja(...px([260, 120, 1400, 480], [40, 260, 1000, 600]))}">
      <div class="barra"><i></i><i></i><i></i><span>Terminal</span></div><pre id="pv-pre"></pre>
      <div class="fila" id="pv-cats" style="justify-content:flex-start;padding:24px 36px 0;gap:14px">
        ${CATS.map(c => `<div class="chip pv-cat" style="font-size:26px;padding:10px 20px"><i class="ok"></i>${c}</div>`).join('')}</div>
      <div class="barra-prog"><div id="pv-bar" style="width:0"></div></div>
    </div>
    <div class="abs centro titular" id="pv-cero" style="top:${px(680, 960)}px;font-size:${px(118, 104)}px">
      <span class="acc">0</span> coincidencias</div>
  `, (sec, q, qa) => {
    const e = 'privacidad', fin = tw(12, -2, e);
    return (lt) => {
      aparece(q('#pv-term'), lt, 0, 0.45, 30);
      const n = C(Math.floor((lt - 0.4) / 0.035), 0, CMD.length);
      q('#pv-pre').innerHTML = `<span class="pr">$</span> <span class="arg">${esc(CMD.slice(0, n))}</span>${lt < 1.7 ? caret(lt) : ''}`;
      const avance = P(lt, 1.7, fin - 0.1, 'lineal');
      q('#pv-bar').style.width = (avance * 100).toFixed(1) + '%';
      qa('.pv-cat').forEach((c, i) => aparece(c, lt, 1.7 + (fin - 1.8) * i / CATS.length, 0.3, 12));
      brota(q('#pv-cero'), lt, fin - 0.05, 0.5);
    };
  });

  // ---------- 9. resumen ----------
  const RES = [['USB', 1], ['Universo', 2], ['Agentes', 3], ['0 datos privados', 7]];
  escena('resumen', `
    <div class="abs centro mute" id="r-guar" style="top:${px(110, 250)}px;font-size:${px(44, 52)}px;font-weight:650;letter-spacing:.12em;text-transform:uppercase">Guárdalo</div>
    ${RES.map(([w], i) => `<div class="abs centro titular r-w" style="top:${px(210 + i * 175, 400 + i * 230)}px;font-size:${px(132, 124)}px">
      ${i === 3 ? '<span class="acc">0</span> datos privados' : w}</div>`).join('')}
  `, (sec, q, qa) => {
    const e = 'resumen';
    return (lt) => {
      aparece(q('#r-guar'), lt, tw(13, 0, e) - 0.1, 0.35, 16);
      qa('.r-w').forEach((el, i) => brota(el, lt, tw(13, RES[i][1], e) - 0.06, 0.4));
    };
  });

  // ---------- 10. final ----------
  escena('final', `
    ${video('planos/universo-final.mp4', E.final.s, 'opacity:.24')}
    <div class="velo"></div>
    <div class="abs fila" id="f-marca" style="left:0;right:0;top:${px(200, 430)}px;flex-direction:column;gap:30px">
      <div class="logo" id="f-logo">${LOGO}</div>
      <div class="titular" id="f-nom" style="font-size:${px(104, 84)}px;text-align:center">Obsidian portable + Cerebro</div>
      <div id="f-tag" style="font-size:${px(52, 52)}px;font-weight:650">Tus notas. <span class="acc">En un universo.</span></div>
    </div>
    <div class="abs fila" id="f-chips" style="left:${px(160, 40)}px;right:${px(160, 40)}px;top:${px(700, 1180)}px;gap:18px">
      <div class="chip" style="font-size:28px">Linux · Windows · macOS</div><div class="chip" style="font-size:28px">Cerebro 4.2</div>
      <div class="chip" style="font-size:28px">Sin dependencias</div><div class="chip" style="font-size:28px">Código abierto · MIT</div></div>
    <div class="abs centro" id="f-url" style="top:${px(860, 1480)}px;font:600 ${px(34, 30)}px var(--mono);color:var(--acc2)">
      github.com/AlessioGonzalez/obsidian-portable-cerebro</div>
    <div class="abs" id="f-negro" style="inset:0;background:#000;opacity:0"></div>
  `, (sec, q) => (lt, t, d) => {
    brota(q('#f-logo'), lt, 0.1, 0.6);
    aparece(q('#f-nom'), lt, 0.3, 0.6, 30);
    aparece(q('#f-tag'), lt, 0.8, 0.6, 24);
    [...q('#f-chips').children].forEach((ch, i) => aparece(ch, lt, tw(14, 4, 'final') + i * 0.15, 0.45, 18));
    aparece(q('#f-url'), lt, tw(14, 9, 'final') - 0.1, 0.5, 18);
    q('#f-negro').style.opacity = P(lt, d - 0.9, d, 'lineal');
  });

  // ---------- subtítulos palabra a palabra ----------
  const subs = nodo('<div id="subs"></div>');
  Object.assign(subs.style, R ? { left: '60px', right: '60px', top: '1430px', fontSize: '76px' }
    : { left: '140px', right: '140px', bottom: '44px', fontSize: '56px' });
  raiz.appendChild(subs);
  const SIN_SUBS = new Set([0, 1, 12, 13]);   // esas frases ya salen como titular
  const maxW = R ? 4 : 7;
  const grupos = [];
  PAL.forEach((ws, fi) => {
    if (SIN_SUBS.has(fi)) return;
    let g = [];
    ws.forEach((w, i) => {
      g.push(w);
      if (g.length >= maxW || /[.,:;?]$/.test(w.w) && g.length >= 2 || i === ws.length - 1) { grupos.push(g); g = []; }
    });
  });
  grupos.forEach((g, i) => {
    g.ini = g[0].s - 0.1;
    const sig = grupos[i + 1];
    g.fin = sig ? Math.min(sig[0].s - 0.1, g[g.length - 1].e + 0.5) : g[g.length - 1].e + 0.5;
  });

  // ---------- reloj común: transiciones de escena y subtítulos ----------
  PF.on(t => {
    for (const { e, sec, fn } of actualizar) {
      if (t < e.s || t >= e.s + e.d) continue;
      const lt = t - e.s;
      const entra = P(lt, 0, 0.3, 'salida'), sale = P(lt, e.d - 0.25, e.d, 'entrada');
      sec.style.opacity = e.id === 'gancho' ? 1 - sale : entra * (1 - sale);
      sec.style.transform = `scale(${M(1.03, 1, entra) * M(1, 0.985, sale)})`;
      fn(lt, t, e.d);
    }
    const g = grupos.find(g => t >= g.ini && t < g.fin);
    if (!g) { subs.innerHTML = ''; return; }
    subs.innerHTML = g.map(w => {
      const color = t >= w.s && t < w.e + 0.05 ? 'var(--acc)' : t >= w.s ? 'var(--ink)' : 'rgba(242,245,250,.38)';
      return `<span class="w" style="color:${color}">${esc(w.w)}</span>`;
    }).join(' ');
    subs.style.opacity = P(t, g.ini, g.ini + 0.1) * (1 - P(t, g.fin - 0.1, g.fin));
  });

  // ---------- audio ----------
  const audio = (src, attrs) => raiz.appendChild(nodo(`<audio src="${src}" ${attrs}></audio>`));
  audio('audio/musica.wav', `data-start="0" data-duration="${L.total}" data-volume="0.55" data-fade-out="1.2" data-duck="voz"`);
  audio('audio/efectos.wav', `data-start="0" data-duration="${L.total}" data-volume="0.5"`);
  audio('audio/cierre.wav', `data-start="0" data-duration="${L.total}" data-volume="1"`);
  L.frases.forEach(f => audio(f.src, `data-start="${f.s}" data-group="voz" data-volume="1"`));
})();
