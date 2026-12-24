// Recorrido por Cerebro: una fachada y cinco salas en un solo edificio. La cámara va ligada al scroll,
// se para frente a la pantalla de cada sala y ahí el HTML pone la captura real, en el mismo sitio y al mismo tamaño.
import * as T from 'three';
import {VERT, FRAG, PV, PF} from './galeria-materia.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), lin = c => new T.Color(c), limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = t => { t = limita(t); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;
const ALTO = 5.6, MEDIO = 1.9, HUECO = 2.6; // umbrales y grosor de muro
// Sala: ancho, largo, alto; pantalla (distancia a la entrada y altura); inclinación de la mirada al entrar; tinte.
const SALAS = [
  {k: 'universo', w: 28, l: 28, h: 14, z: 16.5, y: 4.3, mira: .16, tinte: '#c4f2cf'},
  {k: 'ordenador', w: 30, l: 29, h: 11, z: 18, y: 4.4, mira: -.24, tinte: '#9fcfff'},
  {k: 'inicio', w: 27, l: 34, h: 9.5, z: 23.5, y: 4.2, mira: -.06, tinte: '#dfeaff'},
  {k: 'diario', w: 20, l: 23, h: 6.7, z: 14.5, y: 3.5, mira: 0, tinte: '#ffc083'},
  {k: 'asistente', w: 54, l: 50, h: 30, z: 23, y: 7.6, mira: .12, tinte: '#ffffff'},
];
const ANIMO = ['#ff5a5f', '#ff8a3d', '#ffc83d', '#4ade80', '#38bdf8'];

export async function monta(pista, {T: R, ini, avance, estado, alCaer}) {
  const escenario = pista.querySelector('.escenario'), paneles = [...pista.querySelectorAll('.panel')], fotos = paneles.map(p => p.querySelector('img'));
  const lienzo = document.createElement('canvas'); lienzo.setAttribute('aria-hidden', 'true');
  let gl; try { gl = new T.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: 'high-performance'}); } catch { return null; }
  await Promise.all(fotos.map(f => f.decode().catch(() => {})));
  const movil = matchMedia('(max-width:700px)').matches, SW = movil ? 5 : 8, DX = movil ? 5.4 : 7, menos = movil ? .55 : 1;
  gl.toneMapping = T.NoToneMapping; gl.setClearColor('#020304');
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 170), recursos = [], reloj = {uT: {value: 0}, uEsc: {value: 1}};
  const guarda = r => (recursos.push(r), r);
  let semilla = 11; const azar = () => (semilla = semilla * 16807 % 2147483647) / 2147483647, gauss = () => (azar() + azar() + azar() + azar() - 2) * .85;

  // Color medio de ocho zonas de cada captura: con eso alumbra la pantalla.
  const zonas = img => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, 64, 32);
    const d = g.getImageData(0, 0, 64, 32).data, s = Array.from({length: 8}, () => new T.Color(0, 0, 0)), x = new T.Color();
    for (let i = 0; i < 2048; i++) { x.setRGB(d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, T.SRGBColorSpace); s[(i % 64 >> 4) + (i >> 10) * 4].add(x); }
    const tope = Math.max(...s.map(k => Math.max(k.r, k.g, k.b)));
    return s.map(k => { k.multiplyScalar(1 / tope); const m = (k.r + k.g + k.b) / 3; return new T.Color(mez(m, k.r, 1.5) + .22, mez(m, k.g, 1.5) + .24, mez(m, k.b, 1.5) + .28); });
  };
  // Colocación de las salas, una tras otra. Los umbrales se alternan a derecha e izquierda de la pantalla.
  let z = 0;
  SALAS.forEach((s, i) => {
    s = SALAS[i] = {...s}; s.z0 = z; s.z1 = z - s.l; z = s.z1 - HUECO;
    s.dx = [DX, -DX, DX, -DX, 0][i]; s.ex = i ? SALAS[i - 1].dx : 0; const f = fotos[i]; s.sh = SW * f.naturalHeight / f.naturalWidth;
    s.pc = V(0, movil ? s.y + (i === 3 ? .2 : .6) : s.y, s.z0 - s.z); s.c = V(0, 0, (s.z0 + s.z1) / 2); s.col = zonas(f);
    s.tex = guarda(new T.Texture(f)); s.tex.colorSpace = T.SRGBColorSpace; s.tex.anisotropy = 8; s.tex.needsUpdate = true; s.enc = {value: 1}; s.paso = {value: 0};
    s.g = new T.Group(); escena.add(s.g);
  });
  const nada = Array.from({length: 6}, () => new T.Vector4()), negro = () => new T.Color(0, 0, 0);
  // luces: [x, y, z (desde la entrada), alcance, color, fuerza]
  function materia(tipo, s, o = {}) {
    const luces = o.luces || s.luces || [], L = nada.map((_, i) => luces[i] ? new T.Vector4(luces[i][0], luces[i][1], s.z0 - luces[i][2], luces[i][3]) : new T.Vector4()), i = SALAS.indexOf(s), sig = SALAS[i + 1];
    const def = {TIPO: tipo}; if (o.huecos) def.HUECOS = ''; if (o.espejo) def.ESPEJO = ''; if (o.trans) def.TRANS = ''; if (o.pulido) def.PULIDO = ''; if (o.tunel) def.TUNEL = '';
    return guarda(new T.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG, defines: def, side: o.lado ?? T.FrontSide, transparent: !!o.trans, uniforms: {
      uCap: {value: s.tex}, uPc: {value: s.pc}, uPs: {value: new T.Vector2(SW / 2, s.sh / 2)}, uCol: {value: s.col}, uEnc: o.apagada ? {value: 0} : s.enc, uT: reloj.uT, uPaso: s.paso,
      uBase: {value: lin(o.base)}, uAmb: {value: lin(o.amb || '#141a22')}, uC: {value: o.c || s.c}, uTinte: {value: lin(o.tinte || s.tinte)}, uRug: {value: o.rug ?? .5}, uRef: {value: o.ref ?? .5}, uR: {value: o.r ?? 0},
      uL: {value: L}, uLc: {value: nada.map((_, j) => luces[j] ? lin(luces[j][4]).multiplyScalar(luces[j][5]) : negro())},
      uH: {value: o.uH || [new T.Vector4(s.ex, i ? MEDIO : 3, i ? ALTO : 9, s.c.z), new T.Vector4(s.dx, sig ? MEDIO : 0, ALTO, s.c.z)]}, uHc: {value: o.uHc || [lin(s.tinte), lin(sig?.tinte || '#000')]},
    }}));
  }
  const malla = (g, m, padre, x = 0, y = 0, z = 0, orden = 0) => { guarda(g); const o = new T.Mesh(g, m); o.position.set(x, y, z); o.renderOrder = orden; padre.add(o); return o; };
  function puntos(n, padre, pon, br = 1, y = 0, z = 0, orden = 3) {
    n = Math.round(n * menos); const p = new Float32Array(n * 3), c = new Float32Array(n * 3), t = new Float32Array(n * 2), k = new T.Color();
    for (let i = 0; i < n; i++) { const r = pon(i, n, k); p.set(r.slice(0, 3), i * 3); c.set([k.r, k.g, k.b], i * 3); t.set([r[3], azar() * 6.28], i * 2); }
    const g = guarda(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aT', new T.BufferAttribute(t, 2));
    const m = guarda(new T.ShaderMaterial({vertexShader: PV, fragmentShader: PF, uniforms: {...reloj, uBr: {value: br}}, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor}));
    const o = new T.Points(g, m); o.position.set(0, y, z); o.renderOrder = orden; o.frustumCulled = false; padre.add(o); return o;
  }
  const caja = (s, m, bajo) => malla(new T.BoxGeometry(s.w, s.h + bajo, s.l), m, s.g, 0, (s.h - bajo) / 2, s.c.z);
  const suelo = (s, m, w = s.w, l = s.l) => { const o = malla(new T.PlaneGeometry(w, l), m, s.g, 0, 0, s.c.z, 2); o.rotation.x = -Math.PI / 2; return o; };
  const gira = []; // lo que se mueve solo
  const [U, O, I, D, A] = SALAS;

  // Universo: cúpula de casetones y los anillos del átomo alrededor de la pantalla
  U.luces = [[-9, 6, 15, 17, '#7fe0a6', 1.9], [9, 5, 19, 17, '#74cdd6', 1.9], [0, 9, 10, 20, '#e6efb8', 1.5], [0, 3, 26, 14, '#ffe6b0', 1.5]];
  malla(new T.LatheGeometry([...Array.from({length: 29}, (_, i) => { const a = -Math.PI / 2 + i / 28 * Math.PI / 2; return new T.Vector2(Math.max(.001, Math.cos(a) * 14), Math.sin(a) * 7.6 - 6.4); }), ...Array.from({length: 29}, (_, i) => { const a = i / 28 * Math.PI / 2; return new T.Vector2(Math.max(.001, Math.cos(a) * 14), Math.sin(a) * 7.6 + 6.4); })], 120), materia(0, U, {base: '#787c80', huecos: 1, espejo: 1, lado: T.DoubleSide, r: 14, ref: .15, tinte: '#d5e9c4'}), U.g, 0, 0, U.c.z);
  { const o = malla(new T.CircleGeometry(14, 80), materia(1, U, {base: '#1a2026', trans: 1, pulido: 1, ref: .7, rug: .18}), U.g, 0, 0, U.c.z, 2); o.rotation.x = -Math.PI / 2; }
  const arco = [[0, '#22d3ee'], [.16, '#a3e635'], [.42, '#e4f03c'], [.6, '#4ade80'], [.74, '#dfe8ff'], [.86, '#d9f24a'], [1, '#22d3ee']].map(([a, c]) => [a, lin(c)]);
  const tono = (k, a) => { a = (a % 1 + 1) % 1; const j = arco.findIndex(x => x[0] >= a) || 1; k.copy(arco[j - 1][1]).lerp(arco[j][1], (a - arco[j - 1][0]) / (arco[j][0] - arco[j - 1][0])); };
  const anillos = m => {
    const g = new T.Group(); g.position.set(0, m * 5.4, U.c.z); g.scale.y = m; U.g.add(g); const ord = m > 0 ? 3 : 1;
    const a = puntos(6500, g, (i, n, k) => { const cl = Math.floor(azar() * 90), t = azar() < .62 ? cl / 90 + gauss() * .006 : azar(), r = 9.7 + gauss() * .3; tono(k, t); return [Math.cos(t * 6.283) * r, gauss() * .28, Math.sin(t * 6.283) * r, azar() < .14 ? .55 : .1 + azar() * .12]; }, 1, 0, 0, ord);
    const b = puntos(1900, g, (i, n, k) => { const t = azar(), r = 6.1 + gauss() * .06; k.set(t < .5 ? '#ffb27a' : '#ff8f8f'); return [Math.cos(t * 6.283) * r, gauss() * .05, Math.sin(t * 6.283) * r, .1]; }, .9, 0, 0, ord);
    const c = puntos(2600, g, (i, n, k) => { const y = azar(); k.set('#e9f25a').lerp(lin('#ffe9b0'), azar()); return [gauss() * .28, y * 15 - 5.2, -7.2 + gauss() * .28, .07 + azar() * .1]; }, .9, 0, 0, ord);
    a.rotation.set(-.36, 0, .2); b.rotation.set(-.55, 0, -.25); a.rotation.order = b.rotation.order = 'ZXY'; gira.push([U, a, .05], [U, b, -.09]); return c;
  };
  anillos(1); anillos(-1);

  // Ordenador: archivo de cajones y una galaxia bajo el suelo transparente
  O.luces = [[-10, -5, 14, 20, '#ffb02e', 7], [10, -5, 12, 20, '#ff4d5e', 7], [0, -4, 17, 18, '#35ff8a', 9], [0, -5, 26, 18, '#3f8cff', 8], [-9, -4, 24, 16, '#9b5cff', 6], [0, -3, 5, 16, '#22d3c5', 6]];
  caja(O, materia(2, O, {base: '#525c68', huecos: 1, lado: T.BackSide, ref: .35, rug: .4}), 15);
  suelo(O, materia(3, O, {base: '#fff', trans: 1, ref: 1, rug: .08}));
  { const fam = ['#ff5a5f', '#a855f7', '#4f8cff', '#38bdf8', '#ff8a3d', '#ffc83d', '#2dd4bf', '#c6f03d'].map(lin), nucleo = lin('#3dff86');
    const g = puntos(15000, O.g, (i, n, k) => { const c = azar() < .2; if (c) { k.copy(nucleo); const r = Math.abs(gauss()) * 3, t = azar() * 6.283; return [Math.cos(t) * r, gauss() * .5, Math.sin(t) * r, azar() < .1 ? .6 : .13]; }
      const b = Math.floor(azar() * 3), u = Math.pow(azar(), .75), r = 2.2 + u * 13.5, t = b * 2.094 + u * 4.6 + gauss() * .09; k.copy(fam[(b * 3 + Math.floor(u * 4.99)) % 8]); return [Math.cos(t) * r + gauss() * .35, gauss() * .35, Math.sin(t) * r + gauss() * .35, azar() < .12 ? .7 : .1 + azar() * .12]; }, 1.15, -4.6, O.z0 - 14, 1);
    g.rotation.x = .07; gira.push([O, g, .035]); }

  // Inicio: vestíbulo de travertino con losas de luz que se encienden en orden
  I.luces = [[0, 1, 5, 16, '#cfe0ff', 5], [0, 1, 13, 18, '#e8f0ff', 6], [0, 1, 21, 18, '#cfe0ff', 5], [-9, 8, 30, 15, '#fff0dc', 5], [9, 8, 30, 15, '#fff0dc', 5], [0, 9, 15, 20, '#9fb8e0', 2]];
  const piedra = materia(4, I, {base: '#9f998e', huecos: 1, espejo: 1, lado: T.BackSide, ref: .12}); caja(I, piedra, I.h);
  suelo(I, materia(5, I, {base: '#4b4a48', trans: 1, pulido: 1, ref: .6, rug: .2, c: V(0, 0, I.z0 - 1.2)}));
  { const g = guarda(new T.CylinderGeometry(.75, .75, I.h * 2, 40, 1, true)), m = materia(4, I, {base: '#c9c1b4', espejo: 1, r: 1, ref: .15}), n = 7, col = new T.InstancedMesh(g, m, n * 2), q = new T.Matrix4();
    // el sombreador no lee instancias: cada columna es una malla barata
    col.dispose(); for (let i = 0; i < n * 2; i++) { q.identity(); malla(g, m, I.g, (i % 2 ? 1 : -1) * 10.6, 0, I.z0 - 3 - (i >> 1) * 4.7); } }

  // Diario: sala baja de nogal con las cinco luces de ánimo
  const bolas = [[8.5, .85, 18.6], [7.75, 1.95, 19.2], [7.4, 3.1, 19.4], [7.75, 4.25, 19.2], [8.5, 5.35, 18.6]];
  D.luces = [...bolas.map((b, i) => [b[0], b[1], b[2], 10, ANIMO[i], 3.2]), [-3, 5, 8, 16, '#ffb070', 4]];
  caja(D, materia(6, D, {base: '#8a5a3c', huecos: 1, espejo: 1, lado: T.BackSide, amb: '#1c130d', ref: .18, rug: .45}), D.h);
  suelo(D, materia(7, D, {base: '#4a3021', trans: 1, ref: .5, rug: .35, amb: '#1c130d'}));
  const brilla = c => guarda(new T.ShaderMaterial({uniforms: {c: {value: lin(c)}}, vertexShader: 'varying float f; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); f = max(0., dot(normalize(normalMatrix*normal), normalize(-p.xyz))); gl_Position = projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; varying float f; void main(){ gl_FragColor = vec4(mix(c*.4, mix(c, vec3(1.), .22), pow(f, 1.3)), 1.);\n#include <colorspace_fragment>\n}'}));
  for (const [i, b] of bolas.entries()) for (const m of [1, -1]) {
    const o = malla(new T.SphereGeometry(.44, 40, 28), brilla(ANIMO[i]), D.g, b[0], b[1] * m, D.z0 - b[2]);
    o.userData.y = b[1] * m; gira.push([D, o, 0, i, m]);
    puntos(8, D.g, (j, n, k) => { k.set(ANIMO[i]).multiplyScalar(.3); return [b[0], b[1] * m, D.z0 - b[2], 4.5]; }, 1, 0, 0, m > 0 ? 3 : 1);
  }

  // Asistente: la esfera de puntos rodea la pantalla y la cámara entra en ella
  A.luces = [[0, 9, 22, 34, '#dfe9ff', 5], [-14, 3, 14, 22, '#5f86c8', 4], [14, 3, 14, 22, '#5f86c8', 4]];
  caja(A, materia(10, A, {base: '#20262e', huecos: 1, espejo: 1, lado: T.BackSide, ref: .1}), A.h);
  const cA = V(0, 0, A.pc.z); suelo(A, materia(8, A, {base: '#12161b', trans: 1, pulido: 1, ref: .6, rug: .12, c: cA}));
  for (const m of [1, -1]) { const e = puntos(6200, A.g, (i, n, k) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), t = i * 2.399963; k.set('#e8f0ff'); return [Math.cos(t) * r * 10.4, y * 10.4, Math.sin(t) * r * 10.4, .1]; }, 1.1, m * 11, A.pc.z, m > 0 ? 3 : 1); e.scale.y = m; gira.push([A, e, .045]); }
  { const blanco = brilla('#dfe6f0'), hilo = guarda(new T.MeshBasicMaterial({color: '#46505c'})), b = guarda(new T.SphereGeometry(.42, 28, 20));
    for (let i = 0; i < 10; i++) { const l = i < 5 ? -1 : 1, j = i % 5, a = .35 + j * .27, x = l * Math.cos(a) * 14, y = 2.2 + Math.sin(a) * 14, zz = A.pc.z + 1 - j * .9; for (const m of [1, -1]) malla(b, blanco, A.g, x, y * m, zz); malla(new T.CylinderGeometry(.014, .014, y * 2, 5), hilo, A.g, x, 0, zz); } }

  // Pantallas: un monolito con la captura encendida, y su reflejo donde el suelo es un espejo
  for (const s of SALAS) {
    const m = guarda(new T.MeshBasicMaterial({map: s.tex, toneMapped: false})), g = guarda(new T.PlaneGeometry(SW, s.sh)), metal = materia(10, s, {base: '#333a42', ref: .5, rug: .3}), pie = s.pc.y - s.sh / 2;
    s.luzPantalla = m;
    for (const k of s === O ? [1] : [1, -1]) { const p = malla(g, k > 0 ? m : guarda(Object.assign(m.clone(), {side: T.BackSide})), s.g, 0, s.pc.y * k, s.pc.z); p.scale.y = k; malla(new T.BoxGeometry(SW + .2, s.sh + .2, .36), metal, s.g, 0, s.pc.y * k, s.pc.z - .19); }
    for (const l of [-1, 1]) malla(new T.CylinderGeometry(.045, .045, pie * 2, 12), metal, s.g, l * SW * .36, 0, s.pc.z - .2);
    // halo tras el monolito
    const c = s.col.reduce((a, b) => a.add(b), new T.Color(0, 0, 0)).multiplyScalar(.125);
    malla(new T.PlaneGeometry(SW * 2.1, s.sh * 2.6), guarda(new T.ShaderMaterial({uniforms: {c: {value: c}, s: {value: new T.Vector2(1 / 2.1, 1 / 2.6)}}, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform vec2 s; void main(){ float d = length(max(abs(u)-s,0.)/(1.-s)); gl_FragColor = vec4(c*pow(max(0.,1.-d),3.)*.055,1.);\n#include <colorspace_fragment>\n}'})), s.g, 0, s.pc.y, s.pc.z - .5, 2.5);
  }
  // Umbrales: pasos de metal con dos filos de luz
  SALAS.forEach((s, i) => {
    const mw = i ? MEDIO : 3, al = i ? ALTO : 9, a = i ? SALAS[i - 1].z1 + (i === 1 ? 14 - Math.sqrt(196 - (DX + MEDIO) ** 2) : 0) : HUECO, b = s.z0 - (i ? 0 : .35);
    const g = malla(new T.BoxGeometry(mw * 2 + .03, al + .02, a - b), materia(10, s, {base: '#4a525c', lado: T.BackSide, tunel: 1, ref: .4, rug: .25, luces: [[s.ex, al * .8, (s.z0 - (a + b) / 2), 9, s.tinte, 1.6]], uH: [new T.Vector4(a, b), new T.Vector4()]}), escena, s.ex, al / 2, (a + b) / 2); s.umbral = g;
  });
  // Fachada, plaza y polvo en el aire
  const calle = new T.Group(); escena.add(calle);
  const fl = [[0, 4, -5, 13, '#cfeed6', 3.2], [-17, .4, -4, 17, '#8fb0dc', 3], [17, .4, -4, 17, '#8fb0dc', 3], [-4, 20, -10, 26, '#9fb4d4', 2.4]];
  const uH = [new T.Vector4(0, 3, 9, -50), new T.Vector4()], uHc = [lin('#d4f3da'), negro()];
  malla(new T.PlaneGeometry(76, 24), materia(9, U, {base: '#8b939c', huecos: 1, apagada: 1, luces: fl, uH, uHc, espejo: 1, ref: .1}), calle, 0, 12, HUECO);
  malla(new T.PlaneGeometry(76, 24), materia(9, U, {base: '#8b939c', huecos: 1, apagada: 1, luces: fl, uH, uHc, espejo: 1, ref: .1}), calle, 0, -12, HUECO);
  { const o = malla(new T.PlaneGeometry(120, 40), materia(1, U, {base: '#1c2229', trans: 1, pulido: 1, apagada: 1, luces: fl, ref: .4, rug: .2, c: V(0, 0, HUECO)}), calle, 0, 0, HUECO + 20, 2); o.rotation.x = -Math.PI / 2; }
  puntos(700, calle, (i, n, k) => { k.set(azar() < .5 ? '#8dbcff' : '#9dffb8').multiplyScalar(.7); return [azar() * 26 - 2.5, azar() * 14, HUECO + 1 + azar() * 16, .05 + azar() * .06]; }, .8);

  // Recorrido de la cámara
  let W = 1, H = 1, tramos = [], paradas = [];
  const Vm = (...a) => new T.Vector3(...a);
  function traza() {
    const tv = Math.tan(cam.fov * Math.PI / 360), th = tv * cam.aspect, marco = escenario.getBoundingClientRect();
    paradas = SALAS.map((s, i) => { const r = fotos[i].getBoundingClientRect(), d = SW / 2 / (th * r.width / W), cx = (r.left - marco.left + r.width / 2) / W * 2 - 1, cy = 1 - (r.top - marco.top + r.height / 2) / H * 2; return V(s.pc.x - cx * d * th, s.pc.y - cy * d * tv, s.pc.z + d); });
    const vert = cam.aspect < 1, sale = V(vert ? 0 : -6, vert ? 4.6 : 3.4, vert ? 25 : 20);
    const curva = (...p) => new T.CatmullRomCurve3(p, false, 'centripetal');
    tramos = [{c: curva(sale, V(sale.x * .35, 3, 9), V(0, 2.9, 0), paradas[0]), g: [[0, 0, vert ? .02 : .1], [.3, 0, .06], [.55, 0, U.mira], [.8, 0, U.mira * .7], [1, 0, 0]]}];
    for (let i = 0; i < 4; i++) {
      const a = SALAS[i], b = SALAS[i + 1], x = a.dx, s = Math.sign(x), p = paradas[i], q = paradas[i + 1], y = 2.7;
      const c = curva(p, V(x * .8, mez(p.y, y, .6), mez(p.z, a.pc.z, .62)), V(x, y, Math.min(a.pc.z - 2.5, a.z1 + 3)), V(x, y, b.z0 - 1), V(x * .62, mez(y, q.y, .5) + (i === 0 ? .8 : 0), mez(b.z0, q.z, .55)), q);
      c.arcLengthDivisions = 400; const L = c.getLength(), en = zz => { let j = 0; while (j < 100 && c.getPointAt(j / 100).z > zz) j++; return j / 100; }, u1 = en(a.pc.z + 1.5), u2 = en(a.z1 + 1.5), u3 = en(b.z0 - 1.5), u4 = en(mez(b.z0, q.z, .5));
      tramos.push({c, L, g: [[0, 0, 0], [u1 * .75, s * .2, -.01], [u2, -s * .02, 0], [u3, s * .3, b.mira * .8], [Math.max(u4, u3 + .03), s * .34, b.mira], [1, 0, 0]]});
    }
  }
  const pos = V(), mira = {g: 0, c: 0};
  function pose(p) {
    let i = 0; while (i < 5 && p > ini(i)) i++; // i = tramo en curso (0: fachada a la primera sala)
    let u = i === 5 ? 1 : i === 0 ? suave((p - R.fachada) / R.entra) : (p - ini(i - 1) - R.para) / R.viaje;
    if (i === 5 || (i > 0 && u <= 0)) { pos.copy(paradas[i - 1]); mira.g = mira.c = 0; return 1; }
    u = i ? suave(u) : u; const t = tramos[i]; t.c.getPointAt(limita(u), pos);
    let j = 1; while (j < t.g.length - 1 && u > t.g[j][0]) j++; const a = t.g[j - 1], b = t.g[j], v = suave((u - a[0]) / (b[0] - a[0])); mira.g = mez(a[1], b[1], v); mira.c = mez(a[2], b[2], v); return 0;
  }
  let p = avance(), raf = 0, ult = 0, dentro = false, vivo = true, quietud = 1; const raton = {x: 0, y: 0, a: 0, b: 0};
  function pinta(dt) {
    const meta = avance(), d = (meta - p) * (1 - Math.exp(-7 * dt)), tope = .42 * dt; p += limita(d, -tope, tope); if (Math.abs(meta - p) < 2e-5) p = meta;
    reloj.uT.value += dt; const fija = pose(p); quietud = mez(quietud, fija, 1 - Math.exp(-6 * dt)); raton.a = mez(raton.a, raton.x, .05); raton.b = mez(raton.b, raton.y, .05);
    const libre = fija ? 0 : 1 - quietud; cam.position.copy(pos); cam.rotation.set(mira.c + raton.b * .03 * libre, mira.g - raton.a * .05 * libre, 0, 'YXZ');
    for (const s of SALAS) {
      s.g.visible = s.z0 > pos.z - 34 && s.z1 < pos.z + 2; s.umbral.visible = s.z0 > pos.z - 44 && s.z0 < pos.z + 6; if (!s.g.visible) continue;
      s.enc.value = mez(.35, 1, suave((s.z0 + 5 - pos.z) / 9)); s.paso.value = (s.z0 - pos.z) * 1.7 + 4;
    }
    calle.visible = pos.z > HUECO - .5;
    for (const [s, o, v, i, m] of gira) if (s.g.visible) { if (v) o.rotation.y += v * dt; else o.position.y = o.userData.y + Math.sin(reloj.uT.value * .7 + i * 1.3) * .07 * m; }
    gl.render(escena, cam); estado(p, true);
  }
  // Si el equipo no llega, baja la resolución del lienzo por pasos. La captura y los textos son HTML y no cambian.
  let calidad = 1, lentos = 0;
  const vigila = ms => { lentos = ms > 26 ? lentos + 1 : Math.max(0, lentos - 2); if (lentos > 50 && calidad > .55) { calidad -= .15; lentos = 0; talla(); } };
  const bucle = t => { raf = 0; const dt = Math.min(.05, (t - ult) / 1000 || 0); vigila(t - ult); ult = t; pinta(dt); if (dentro && !document.hidden) pide(); };
  const pide = () => { if (!raf && vivo) raf = requestAnimationFrame(bucle); };
  function talla() {
    if (!vivo) return; if (matchMedia('(max-width:700px)').matches !== movil) { quita(); alCaer(true); return; }
    W = escenario.clientWidth; H = escenario.clientHeight; if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : W * H > 2.2e6 ? 1.1 : 1.5) * calidad); gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = cam.aspect < 1 ? 62 : 50; cam.updateProjectionMatrix();
    reloj.uEsc.value = H * gl.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); traza(); pinta(0);
  }
  const mueve = e => { if (e.pointerType === 'mouse') { raton.x = e.clientX / innerWidth * 2 - 1; raton.y = 1 - e.clientY / innerHeight * 2; } };
  const ve = () => { ult = performance.now(); if (dentro && !document.hidden) pide(); };
  const ro = new ResizeObserver(talla), io = new IntersectionObserver(([x]) => { dentro = x.isIntersecting; ve(); });
  function quita() {
    if (!vivo) return; vivo = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mueve); document.removeEventListener('visibilitychange', ve);
    recursos.forEach(r => r.dispose()); gl.dispose(); gl.forceContextLoss(); lienzo.remove();
  }
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); if (vivo) { quita(); alCaer(false); } });
  // Todo compilado antes de enseñarlo: entrar en una sala no puede dar un tirón.
  W = escenario.clientWidth; H = escenario.clientHeight; SALAS.forEach(s => gl.initTexture(s.tex)); await gl.compileAsync(escena, cam);
  escenario.prepend(lienzo); ro.observe(escenario); io.observe(escenario); addEventListener('pointermove', mueve, {passive: true}); document.addEventListener('visibilitychange', ve); talla();
  return {quita};
}
