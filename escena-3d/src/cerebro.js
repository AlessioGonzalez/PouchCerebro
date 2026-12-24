// Plano secuencia ligado al scroll: el USB sale de la portada envuelto en una cinta de notas, se desmonta
// en capas, se enchufa, el portátil se abre y la cámara entra en la pantalla hasta que la captura es un universo.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {monta, quieto, suave, limita, textura, mezcla, acerca} from './base.js';

const zona = document.getElementById('enchufe'), lienzo = zona?.querySelector('canvas');
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const tramo = (p, a, b) => suave((p - a) / (b - a));
const rebote = t => { t = limita(t); const c = 1.25; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

// Contorno con esquinas redondeadas y placa extruida con bisel fino.
function contorno(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function placa(w, h, t, r, b = .012) {
  const g = new T.ExtrudeGeometry(contorno(w - 2 * b, h - 2 * b, Math.max(.004, r - b)), {depth: t - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10});
  g.translate(0, 0, -(t - 2 * b) / 2); return g;
}
// Media carcasa hueca: suelo y dos paredes, a lo largo de x.
function media(largo, ancho, alto, pared) {
  const s = new T.Shape(), a = ancho / 2, i = a - pared, r = .07;
  s.moveTo(-a, 0); s.lineTo(-a, -alto + r); s.quadraticCurveTo(-a, -alto, -a + r, -alto); s.lineTo(a - r, -alto);
  s.quadraticCurveTo(a, -alto, a, -alto + r); s.lineTo(a, 0); s.lineTo(i, 0); s.lineTo(i, -alto + pared); s.lineTo(-i, -alto + pared); s.lineTo(-i, 0); s.lineTo(-a, 0);
  const b = .008, g = new T.ExtrudeGeometry(s, {depth: largo - 2 * b, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 10});
  g.translate(0, 0, b); g.rotateY(Math.PI / 2); return g;
}

// Sin WebGL 2 no se monta nada: queda el texto y three no escribe errores.
const hayGL = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } };

if (lienzo && hayGL()) {
  await document.fonts.load('700 92px "National Park"').catch(() => {});
  const frases = [...zona.querySelectorAll('.tiempos li')];
  const titulo = zona.querySelector('h2'), lista = zona.querySelector('.tiempos'), cielo = document.getElementById('cielo');
  const movil = innerWidth < 800;
  let pulso = 0, botones;
  const MOMENTOS = [.14, .33, .66, .985];

  const hecho = monta(lienzo, {fov: 24, luz: 1, crea({escena, camara, puntero, render}) {
    // Estudio propio: fondo casi negro y cuatro cajas de luz.
    const estudio = new T.Scene(); estudio.background = new T.Color('#1c1f25');
    const caja_luz = (w, h, x, y, z, k, c = '#ffffff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); estudio.add(m); };
    caja_luz(14, 9, 0, 7, 1, 1.7); caja_luz(12, 2.2, 0, 3.2, -6, 1.6); caja_luz(1.2, 7, -7, 2, 2, 3); caja_luz(.6, 7, 6, 2, -3, 4.5, '#9cc4ff'); caja_luz(9, .5, 0, 2, -8, 2.5); caja_luz(5, 2, 3, 1.5, 7, .7);
    const pm = new T.PMREMGenerator(render); escena.environment = pm.fromScene(estudio, .035).texture; pm.dispose();
    const clave = new T.DirectionalLight('#fff4ea', 2.4), contra = new T.DirectionalLight('#8fbaff', 1.5); clave.position.set(-3, 5, 4); contra.position.set(3, 2, -5); escena.add(clave, contra);

    // Grano del aluminio
    let semilla = 7; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
    const grano = textura(T, 256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = 215 + azar() * 40; d.data.set([v, v, v, 255], i); } g.putImageData(d, 0, 0); });
    grano.wrapS = grano.wrapT = T.RepeatWrapping; grano.repeat.set(2.5, 2.5); grano.colorSpace = T.NoColorSpace;
    const fisico = o => new T.MeshPhysicalMaterial(o), basico = o => new T.MeshBasicMaterial({toneMapped: false, ...o});
    const alu = fisico({color: '#c3c7cc', metalness: 1, roughness: .4, roughnessMap: grano});
    const goma = fisico({color: '#050607', roughness: .85});
    const vidrio = fisico({color: '#030405', roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .35});
    const pieza = (g, m, x = 0, y = 0, z = 0, padre) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); padre?.add(o); return o; };
    const bloque = (w, h, d, m, x, y, z, padre, r = .006) => pieza(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), m, x, y, z, padre);
    const mancha = textura(T, 128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff88'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const charco = (w, h, color, op, y, aditivo) => { const m = pieza(new T.PlaneGeometry(w, h), basico({map: mancha, color, transparent: true, opacity: op, depthWrite: false, blending: aditivo ? T.AdditiveBlending : T.NormalBlending}), 0, y, 0); m.rotation.x = -Math.PI / 2; m.renderOrder = aditivo ? -2 : -1; return m; };

    // ---------- Portátil ----------
    const mac = new T.Group(); escena.add(mac);
    const suelo = charco(8.5, 6, '#1b2a45', .55, -.09, true); mac.add(suelo);
    const contacto = charco(4.6, 3.2, '#000000', .95, -.082); mac.add(contacto);
    pieza(placa(3.3, 2.24, .15, .15, .018), alu, 0, 0, 0, mac).rotation.x = -Math.PI / 2;
    pieza(new T.ShapeGeometry(contorno(3.0, 1.12, .05)), goma, 0, .0762, -.34, mac).rotation.x = -Math.PI / 2;
    const teclas = [], filas = [
      ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
      ['º', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', "'", '¡', ['⌫', 1.6]],
      [['⇥', 1.6], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '`', '+', 'ç'],
      [['⇪', 1.85], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ', '´', ['↵', 1.75]],
      [['⇧', 2.3], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '-', ['⇧', 2.3]],
      ['fn', 'ctrl', 'alt', ['', 1.25], ['', 5.6], ['', 1.25], 'alt', '←', '↑', '↓', '→']];
    const rotulos = textura(T, 1470, 540, (g, W, H) => {
      g.fillStyle = '#c5ccd4'; g.font = '400 27px "National Park", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      filas.forEach((f, j) => { const an = f.map(k => Array.isArray(k) ? k[1] : 1), tot = an.reduce((a, b) => a + b); let x = 0; f.forEach((k, i) => { const w = an[i] / tot * 2.94; teclas.push([x + w / 2 - 1.47, -.83 + j * .178 + (j ? 0 : .02), w - .022, j ? .156 : .12]); g.fillText(Array.isArray(k) ? k[0] : k, (x + w / 2) / 2.94 * W, ((j * .178 + (j ? 0 : .02) + .09) / 1.08) * H); x += w; }); });
    });
    const gt = new RoundedBoxGeometry(1, .024, 1, 1, .008), mt = fisico({color: '#0c0e12', roughness: .55}), inst = new T.InstancedMesh(gt, mt, teclas.length), aux = new T.Object3D();
    teclas.forEach(([x, z, w, d], i) => { aux.position.set(x, .087, z); aux.scale.set(w, 1, d); aux.updateMatrix(); inst.setMatrixAt(i, aux.matrix); }); mac.add(inst);
    pieza(new T.PlaneGeometry(2.94, 1.08), new T.MeshStandardMaterial({map: rotulos, transparent: true, depthWrite: false}), 0, .1, -.38, mac).rotation.x = -Math.PI / 2;
    pieza(new T.ShapeGeometry(contorno(1.26, .74, .05)), goma, 0, .0761, .66, mac).rotation.x = -Math.PI / 2;
    pieza(new T.ShapeGeometry(contorno(1.24, .72, .045)), fisico({color: '#80868e', metalness: 1, roughness: .3}), 0, .0768, .66, mac).rotation.x = -Math.PI / 2;
    bloque(.5, .03, .02, goma, 0, .062, 1.118, mac);
    // Puertos: ranura con marco a cada lado
    const marco = fisico({color: '#3a4048', metalness: 1, roughness: .3});
    for (const [x, z] of [[1.65, .2], [-1.65, -.3], [-1.65, .1]]) { bloque(.008, .1, .31, marco, x, 0, z, mac); bloque(.008, .08, .28, goma, x + Math.sign(x) * .002, 0, z, mac); }
    const barra = pieza(new T.CylinderGeometry(.045, .045, 2.6, 24), fisico({color: '#15181d', metalness: .8, roughness: .35}), 0, .072, -1.07, mac); barra.rotation.z = Math.PI / 2;
    const tapa = new T.Group(); tapa.position.set(0, .09, -1.07); mac.add(tapa);
    const AL = 2.12, CY = 1.11, SW = 3.14, SH = SW * 863 / 1600;
    pieza(placa(3.3, AL, .065, .15, .014), alu, 0, AL / 2, -.038, tapa);
    pieza(new T.ShapeGeometry(contorno(3.27, AL - .03, .135)), goma, 0, AL / 2, -.0035, tapa);
    pieza(new T.ShapeGeometry(contorno(3.23, AL - .07, .115)), vidrio, 0, AL / 2, -.0015, tapa);
    pieza(new T.CircleGeometry(.016, 20), fisico({color: '#10233f', roughness: .1, clearcoat: 1}), 0, AL - .075, .0005, tapa);
    const luzP = basico({color: '#000', transparent: true, depthWrite: false}), panta = pieza(new T.PlaneGeometry(SW, SH), luzP, 0, CY, .002, tapa);
    // Kibi en la tapa, como una pegatina
    const peg = textura(T, 256, 256, () => {}), dib = new Image(256, 256); dib.onload = () => { peg.image.getContext('2d').drawImage(dib, 0, 0, 256, 256); peg.needsUpdate = true; }; dib.src = 'logo.svg';
    pieza(new T.PlaneGeometry(.5, .5), new T.MeshStandardMaterial({map: peg, transparent: true, roughness: .5}), 0, CY, -.072, tapa).rotation.y = Math.PI;

    // Corriente que rodea el canto de la base al enchufar
    const camino = new T.CatmullRomCurve3(contorno(3.31, 2.25, .15).getSpacedPoints(160).slice(0, -1).map(v => V(v.x, 0, -v.y)), true);
    let u0 = 0, mejor = 9; for (let i = 0; i < 400; i++) { const d = camino.getPointAt(i / 400).distanceTo(V(1.655, 0, .2)); if (d < mejor) { mejor = d; u0 = i / 400; } }
    const corriente = new T.ShaderMaterial({uniforms: {uAv: {value: 0}, uFu: {value: 0}, u0: {value: u0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uAv,uFu,u0;varying float u;void main(){float d=abs(u-u0);d=min(d,1.-d)*2.;float cabeza=exp(-pow((d-uAv)*14.,2.));float rastro=step(d,uAv)*.3;float a=(cabeza*1.6+rastro)*uFu;gl_FragColor=vec4(vec3(.25,.62,1.)+cabeza*.5,a);}'});
    pieza(new T.TubeGeometry(camino, 320, .009, 6, true), corriente, 0, 0, 0, mac);
    const destello = new T.Sprite(new T.SpriteMaterial({map: mancha, color: '#8fc4ff', blending: T.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false})); destello.position.set(1.7, 0, .2); destello.renderOrder = 5; mac.add(destello);

    // ---------- USB ----------
    const usb = new T.Group(); escena.add(usb);
    const anod = fisico({color: '#0a4bc4', metalness: .9, roughness: .34, roughnessMap: grano, clearcoat: .4, clearcoatRoughness: .2});
    const cromo = fisico({color: '#e8edf3', metalness: 1, roughness: .2, roughnessMap: grano});
    const oro = fisico({color: '#e7bd5c', metalness: 1, roughness: .25});
    const chipM = fisico({color: '#101216', roughness: .45, clearcoat: .3});
    const capa = () => { const g = new T.Group(); usb.add(g); return g; };
    const arriba = capa(), bajo = capa(), pcb = capa();
    pieza(media(1.02, .46, .11, .035), anod, .3, 0, 0, bajo);
    pieza(media(1.02, .46, .11, .035), anod, .3, 0, 0, arriba).rotation.x = Math.PI;
    for (const g of [bajo, arriba]) {
      const s = g === arriba ? 1 : -1;
      bloque(.05, .1, .44, anod, 1.3, s * .052, 0, g, .02); bloque(.022, .108, .462, cromo, .305, s * .054, 0, g);
    }
    const marca = textura(T, 1024, 300, (g, w, h) => { g.fillStyle = '#e8f1ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "National Park", sans-serif'; g.fillText('Obsidian portable', w / 2, h / 2 - 30); g.font = '400 58px "National Park", sans-serif'; g.fillText('+ Cerebro', w / 2, h / 2 + 76); });
    pieza(new T.PlaneGeometry(.74, .217), basico({map: marca, transparent: true, opacity: .85, depthWrite: false}), .76, .1115, 0, arriba).rotation.x = -Math.PI / 2;
    const led = pieza(new T.CapsuleGeometry(.008, .07, 3, 8), basico({color: '#123'}), 1.22, .112, 0, arriba); led.rotation.x = Math.PI / 2;
    pieza(new T.TorusGeometry(.075, .018, 12, 40), cromo, 1.36, 0, 0, bajo).rotation.x = Math.PI / 2;
    // Placa con pistas, chips y conector soldado
    const pistas = textura(T, 1024, 420, (g, w, h) => {
      g.fillStyle = '#07271f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f7a5c'; g.lineWidth = 3;
      for (let i = 0; i < 46; i++) { let x = azar() * w, y = azar() * h; g.beginPath(); g.moveTo(x, y); x += (azar() - .5) * 420; g.lineTo(x, y); y += (azar() - .5) * 90; g.lineTo(x + 40, y); g.lineTo(x + 40 + azar() * 90, y); g.stroke(); g.fillStyle = '#d9b25a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    });
    bloque(.9, .018, .37, fisico({color: '#0d3a2d', roughness: .4}), .72, -.052, 0, pcb);
    pieza(new T.PlaneGeometry(.88, .36), new T.MeshStandardMaterial({map: pistas, roughness: .35, metalness: .2}), .72, -.0425, 0, pcb).rotation.x = -Math.PI / 2;
    const chip = (w, d, x, z, texto) => {
      bloque(w, .034, d, chipM, x, -.025, z, pcb);
      pieza(new T.PlaneGeometry(w * .92, d * .92), basico({transparent: true, depthWrite: false, map: textura(T, 256, Math.round(256 * d / w), (g, a, b) => { g.fillStyle = '#8b949f'; g.font = `700 ${Math.min(54, b * .4)}px "National Park", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, a / 2, b / 2); g.beginPath(); g.arc(20, b - 20, 9, 0, 7); g.fill(); })}), x, -.0078, z, pcb).rotation.x = -Math.PI / 2;
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bloque(.012, .008, .03, cromo, x - w / 2 + w * (i + .5) / 9, -.038, z + s * (d / 2 + .008), pcb);
    };
    chip(.3, .23, .9, 0, 'FLASH'); chip(.15, .15, .57, -.03, 'USB 3');
    for (let i = 0; i < 24; i++) { const x = i > 11 ? 1.09 + (i % 3) * .028 : .34 + (i % 6) * .032, z = -.13 + Math.floor((i % 12) / 6) * .26; bloque(.018, .014, .036, i % 3 ? oro : chipM, x, -.036, z, pcb, .002); }
    // Conector tipo A: chapa con dos ventanas, lengüeta azul y contactos
    bloque(.3, .012, .27, cromo, .15, .038, 0, pcb); bloque(.3, .012, .27, cromo, .15, -.038, 0, pcb);
    for (const s of [-1, 1]) bloque(.3, .086, .012, cromo, .15, 0, s * .13, pcb);
    for (const s of [-.062, .062]) bloque(.055, .002, .046, goma, .09, .0445, s, pcb);
    bloque(.27, .026, .22, fisico({color: '#1466e8', roughness: .35}), .175, -.012, 0, pcb);
    for (const z of [-.072, -.025, .025, .072]) bloque(.11, .004, .026, oro, .11, .002, z, pcb);
    for (const z of [-.078, -.039, 0, .039, .078]) bloque(.035, .004, .018, oro, .025, .0025, z, pcb);
    // Las tres capas con nombre
    const capas = [['Notas', 'tus archivos .md', '#eef2f6', '#0b121a', '#c3ccd6'], ['Obsidian', 'el programa', '#5b2ee0', '#ffffff', '#8f6bff'], ['Cerebro', 'el panel', '#07110f', '#8affd6', '#2ad1a0']].map(([n, sub, f, l, borde]) => {
      const g = capa(), x = textura(T, 1024, 420, (c, w, h) => {
        c.fillStyle = f; c.fillRect(0, 0, w, h); c.strokeStyle = borde; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
        c.fillStyle = l; c.font = '700 190px "National Park", sans-serif'; c.fillText(n, 62, 232); c.font = '400 78px "National Park", sans-serif'; c.fillText(sub, 66, 342);
      });
      bloque(.92, .02, .38, fisico({color: borde, metalness: .6, roughness: .3}), .77, 0, 0, g, .008);
      pieza(new T.PlaneGeometry(.9, .366), basico({map: x}), .77, .0112, 0, g).rotation.x = -Math.PI / 2;
      return g;
    });
    const sombraU = charco(2, .9, '#1d3c78', .55, -.3, true); usb.add(sombraU); sombraU.position.x = .7;

    // ---------- Cinta de notas: acompaña al USB desde la portada hasta que se abre ----------
    const tonos = ['#38d6ff', '#4dffb0', '#d8ff45', '#eaf1f8', '#b56bff', '#2f86ff'].map(c => new T.Color(c));
    const NC = movil ? 2200 : 4600, cs = new Float32Array(NC * 3), cc = new Float32Array(NC * 3), cd = new Float32Array(NC * 3);
    for (let i = 0; i < NC; i++) {
      const s = azar(), ancho = azar() * 2 - 1, gordo = azar(); cd.set([s, ancho, gordo], i * 3);
      const c = tonos[Math.floor(s * 2.999 * 2) % 6]; cc.set([c.r, c.g, c.b], i * 3);
    }
    const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.BufferAttribute(cs, 3)); gc.setAttribute('tinta', new T.BufferAttribute(cc, 3)); gc.setAttribute('dato', new T.BufferAttribute(cd, 3));
    const mc = new T.ShaderMaterial({uniforms: {uT: {value: 0}, uVer: {value: 0}, uCola: {value: 0}, uEsc: {value: 800}, uPulso: {value: 0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 tinta,dato; uniform float uT,uCola,uEsc,uPulso; varying vec3 vC; varying float vA;
        void main(){
          float s=fract(dato.x+uT*.035); float a=s*9.4+uT*.25;
          float r=.5+.13*sin(s*6.2832*2.)+uPulso*.3; float g=dato.y*(.035+.085*sin(s*3.1416));
          vec3 p=vec3((s-.5)*2.+g*.8, cos(a)*r*.8+g+(s-.5)*.34, sin(a)*r);
          float cola=pow(1.-s,2.)*uCola; p+=vec3(cola*.9, cola*2.3, -cola*.5);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float nota=step(.95,dato.z);
          gl_PointSize=clamp(mix(.013,.038,nota)*uEsc/-mv.z,1.,30.);
          vC=tinta; vA=smoothstep(0.,.12,s)*smoothstep(1.,.86,s)*mix(.8,1.,nota)*(1.-abs(dato.y)*.45);
        }`,
      fragmentShader: 'uniform float uVer;varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vC*(a*a*1.4+smoothstep(.4,0.,r)*.5),vA*a*uVer);}'});
    const cinta = new T.Points(gc, mc); cinta.frustumCulled = false; cinta.renderOrder = 3; escena.add(cinta);

    // ---------- Universo: cada partícula nace en su píxel de la captura ----------
    const puntos = new T.ShaderMaterial({
      uniforms: {uVer: {value: 0}, uAbre: {value: 0}, uT: {value: 0}, uEsc: {value: 800}, uCentro: {value: V()}, uPulso: {value: 0}},
      transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 destino,tinta; attribute vec2 dato; uniform float uAbre,uVer,uT,uEsc,uPulso; uniform vec3 uCentro; varying vec3 vC; varying float vA;
        void main(){
          float q=smoothstep(0.,1.,clamp(uAbre*1.6-dato.x*.6,0.,1.));
          vec3 d=destino; float a=dato.y>.5 ? uT*.025 : sin(uT*.14)*.42; float c=cos(a),s=sin(a); d=vec3(d.x*c+d.z*s,d.y,-d.x*s+d.z*c);
          vec3 p=mix(position,uCentro+d,q);
          p+=normalize(d+.001)*uPulso*(.12+.2*dato.x);
          vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float lado=mix(.011,mix(.022,.045,step(.93,dato.x)),q);
          gl_PointSize=clamp(lado*uEsc/-mv.z,1.,34.);
          vC=tinta; vA=dato.y>.5 ? uAbre*(.45+.55*sin(uT*1.3+dato.x*40.))*.8 : uVer*mix(1.,.82,q);
        }`,
      fragmentShader: 'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vC*(a*a*1.5+smoothstep(.35,0.,r)*.6),vA*a);}'});
    let nube = null; const centroImg = V(), img = new Image();
    img.onload = () => {
      const tx = new T.Texture(img); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; tx.needsUpdate = true; luzP.map = tx; luzP.needsUpdate = true;
      const W = 800, H = 432, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data, cand = [];
      for (let y = 40; y < 410; y++) for (let x = 170; x < 790; x++) { const i = (y * W + x) * 4, m = Math.max(d[i], d[i + 1], d[i + 2]); if (m > 45 && !(y > 390 && x > 600) && !(y < 55 && x > 640) && azar() < .25 + m / 340) cand.push([x, y, d[i], d[i + 1], d[i + 2]]); }
      for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
      const n = Math.min(cand.length, movil ? 4200 : 9000), N = n + (movil ? 900 : 2200);
      const pos = new Float32Array(N * 3), des = new Float32Array(N * 3), col = new Float32Array(N * 3), dat = new Float32Array(N * 2);
      // Posiciones en el mundo con el portátil en su sitio y la tapa abierta
      const abierta = new T.Matrix4().compose(tapa.position, new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -.2), V(1, 1, 1));
      const enMundo = (x, y) => V((x / W - .5) * SW, CY + (.5 - y / H) * SH, .004).applyMatrix4(abierta);
      const nor = V(0, 0, 1).transformDirection(abierta), der = V(1, 0, 0), sube = V().crossVectors(nor, der);
      centroImg.copy(enMundo(465, 225));
      for (let i = 0; i < N; i++) {
        let casa, x3, c; const r = azar();
        if (i < n) {
          const [x, y, R, G, B] = cand[i]; casa = enMundo(x, y);
          const dx = (x - 465) / W * SW, dy = (225 - y) / H * SH, m = Math.max(R, G, B, 1); c = [R / m, G / m, B / m].map(v => v * Math.min(1, m / 200 + .25));
          const hondo = Math.sin(Math.atan2(dy, dx) * 2 + Math.hypot(dx, dy) * 3) * .25 + (azar() - .5) * .12;
          x3 = der.clone().multiplyScalar(dx * 1.5).addScaledVector(sube, dy * 1.25).addScaledVector(nor, hondo);
        } else {
          const th = azar() * 6.2832, fi = Math.acos(2 * azar() - 1), rad = .9 + azar() * 2.6;
          x3 = V(Math.sin(fi) * Math.cos(th) * rad * 1.5, Math.cos(fi) * rad * .9, Math.sin(fi) * Math.sin(th) * rad * .5); casa = centroImg.clone().add(x3);
          c = [[.55, .72, 1], [.55, 1, .84], [.93, .96, 1], [.8, 1, .4]][i % 4];
        }
        pos.set([casa.x, casa.y, casa.z], i * 3); des.set([x3.x, x3.y, x3.z], i * 3); col.set(c, i * 3); dat.set([r, i < n ? 0 : 1], i * 2);
      }
      const geo = new T.BufferGeometry();
      for (const [k, a, s] of [['position', pos, 3], ['destino', des, 3], ['tinta', col, 3], ['dato', dat, 2]]) geo.setAttribute(k, new T.BufferAttribute(a, s));
      puntos.uniforms.uCentro.value.copy(centroImg);
      nube = new T.Points(geo, puntos); nube.frustumCulled = false; nube.visible = false; nube.renderOrder = 4; escena.add(nube);
      requestAnimationFrame(() => hecho?.refresca());
    };
    img.src = 'figuras/obsidian-universo.webp';

    // ---------- Cámara: encuadra siempre lo que importa dentro del hueco libre ----------
    let W = 1, H = 1, estrecho = false, hueco = {x0: .06, x1: .94, y0: .2, y1: .8}, portada = {x0: .55, x1: .95, y0: .4, y1: .8};
    const tanV = () => Math.tan(camara.fov * Math.PI / 360);
    function encuadre(pts, dir, out, hu = hueco) {
      const f = out.dir.copy(dir).normalize(), r = V().crossVectors(V(0, 1, 0), f).normalize(), u = V().crossVectors(f, r);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, c = 0;
      for (const q of pts) { const a = q.dot(r), b = q.dot(u); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); c += q.dot(f); }
      c /= pts.length;
      out.t.set(0, 0, 0).addScaledVector(r, (a0 + a1) / 2).addScaledVector(u, (b0 + b1) / 2).addScaledVector(f, c);
      const th = tanV() * camara.aspect * (hu.x1 - hu.x0), tv = tanV() * (hu.y1 - hu.y0); let d = 0;
      for (const q of pts) { const k = q.dot(f) - c; d = Math.max(d, k + Math.abs(q.dot(r) - (a0 + a1) / 2) / th, k + Math.abs(q.dot(u) - (b0 + b1) / 2) / tv); }
      out.d = d; out.ox = (hu.x0 + hu.x1) / 2 - .5; out.oy = (hu.y0 + hu.y1) / 2 - .5; return out;
    }
    const nuevo = () => ({t: V(), dir: V(), d: 1, ox: 0, oy: 0});
    const F = [nuevo(), nuevo(), nuevo(), nuevo()], FP = nuevo();
    const funde = (a, b, k) => { a.t.lerp(b.t, k); a.dir.lerp(b.dir, k).normalize(); a.d = a.d * Math.pow(b.d / a.d, k); a.ox = mezcla(a.ox, b.ox, k); a.oy = mezcla(a.oy, b.oy, k); };
    const banco = Array.from({length: 96}, () => V()); let usados = 0;
    const caja8 = (o, x0, x1, y0, y1, z0, z1, l) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) l.push(banco[usados++].set(x, y, z).applyMatrix4(o.matrixWorld)); };

    // ---------- Guion ----------
    let p = 0, vel = 0, h = 0, golpe = 0, antes = 0, primero = true;
    const paso = (dt, t) => {
      const caja = zona.getBoundingClientRect(), meta = quieto.matches ? .66 : limita(-caja.top / Math.max(1, caja.height - innerHeight));
      const metaH = quieto.matches ? 1 : limita(scrollY / Math.max(1, caja.top + scrollY));
      if (quieto.matches || primero) { p = meta; h = metaH; vel = 0; primero = false; }
      else { h = acerca(h, metaH, 9, dt); for (let k = 0; k < 3; k++) { const s = dt / 3; vel += ((meta - p) * 55 - vel * 14.8) * s; p += vel * s; } } // muelle: inercia sin rebote visible
      p = limita(p); usados = 0;
      const entra = quieto.matches ? 1 : limita(t / 1.6), via = suave(h);
      // Capas
      const cierra = tramo(p, .2, .265), k = rebote(tramo(p, .02, .15)) * (1 - cierra);
      const sep = estrecho ? [.02, .53] : [.66, .33];
      [arriba, capas[0], capas[1], capas[2], pcb, bajo].forEach((g, i) => {
        const orden = [-2, -1, 0, 1, 2, 2][i], alto = [.42, .31, .21, .11, 0, -.14][i], reposo = [0, .058, .028, -.002, 0, 0][i];
        const q = i > 0 && i < 4 ? Math.min(k, rebote(tramo(p, .025 + i * .012, .12 + i * .012)) * (1 - cierra)) : k;
        g.position.set(orden * sep[0] * q, reposo + alto * q, orden * sep[1] * q);
      });
      capas.forEach(g => g.visible = k > .02);
      // Viaje hasta el puerto: toma impulso y entra de golpe
      const viaje = tramo(p, .23, .345), impulso = tramo(p, .345, .378), mete = Math.pow(limita((p - .378) / .024), 3);
      usb.position.set(mezcla(mezcla(-.72, mezcla(2.12, 2.42, impulso), viaje), 1.38, mete), mezcla(.25, 0, viaje) + Math.sin(viaje * Math.PI) * .55, mezcla(0, .2, viaje) + Math.sin(viaje * Math.PI) * .55);
      const suelto = 1 - viaje, lejos = 1 - via; // lejos: 1 en la portada, 0 al llegar a la sección
      // Al cruzar de la portada a la sección se ladea sobre su eje largo y enseña el canto
      usb.rotation.set(suelto * (.06 - puntero.y * .14) * (1 - k * .5) + Math.sin(via * Math.PI) * .8 + (1 - entra) ** 3 * 2.4,
        suelto * (puntero.x * .22 * (1 - k * .7) - .2 - lejos * .35) - (1 - entra) ** 3 * 1.6,
        suelto * (.05 + lejos * .16) * (1 - k));
      sombraU.material.opacity = .5 * suelto * (1 - k * .6) * via;
      // Cinta de notas
      const hay = 1 - tramo(p, .025, .13);
      cinta.visible = hay > 0; cinta.position.set(usb.position.x + .68, usb.position.y, usb.position.z); cinta.rotation.set(0, 0, .12 * lejos);
      cinta.scale.setScalar(mezcla(1.5, 1, hay) * mezcla(.6, 1, entra));
      mc.uniforms.uVer.value = hay * entra; mc.uniforms.uT.value = quieto.matches ? 3 : t + via * 9; mc.uniforms.uCola.value = Math.sin(via * Math.PI) * .9; mc.uniforms.uPulso.value = pulso;
      // Portátil
      const llega = tramo(p, .215, .31), abre = limita((p - .44) / .15);
      mac.visible = llega > 0; mac.position.set(0, -(1 - llega) * 2.6, -(1 - llega) * 1.5);
      tapa.rotation.x = Math.PI / 2 - rebote(abre) * (Math.PI / 2 + .2);
      // Impacto y corriente
      if (antes < .398 && p >= .398 && !quieto.matches) golpe = 1;
      antes = p; golpe = Math.max(0, golpe - dt * 1.9); pulso = Math.max(0, pulso - dt * 1.4);
      const dentro = p >= .398;
      corriente.uniforms.uAv.value = tramo(p, .398, .47) * 1.08; corriente.uniforms.uFu.value = dentro ? (1 - tramo(p, .49, .56) * .7) : 0;
      const d = Math.max(golpe, dentro ? pulso : 0); destello.scale.setScalar(.2 + (1 - d) * 1.5 + d * .4); destello.material.opacity = d * d * .95; destello.visible = d > 0;
      led.material.color.set('#4fb0ff').multiplyScalar(dentro ? 1.4 : .12 + pulso);
      // Pantalla, universo y apagado de la sala
      const on = tramo(p, .52, .6), sale = tramo(p, .81, .86), negro = tramo(p, .835, .885);
      luzP.color.setScalar(on * (1 - negro)); panta.visible = on > 0 && negro < 1;
      const sala = 1 - tramo(p, .815, .875);
      escena.environmentIntensity = sala; clave.intensity = 2.4 * sala; contra.intensity = 1.5 * sala + d * 2;
      suelo.material.opacity = (.45 + on * .3) * sala * llega; contacto.material.opacity = llega; corriente.uniforms.uFu.value *= sala;
      mac.visible = mac.visible && sala > 0; usb.visible = sala > 0;
      if (nube) { const u = puntos.uniforms; nube.visible = sale > 0; u.uVer.value = sale; u.uAbre.value = limita((p - .87) / .12); u.uT.value = quieto.matches ? 0 : t; u.uPulso.value = pulso * .8; }

      // Cámara
      escena.updateMatrixWorld();
      const c1 = []; for (const g of [arriba, pcb, bajo, ...(k > .02 ? capas : [])]) caja8(g, g === pcb ? 0 : .3, 1.38, -.11, .11, -.24, .24, c1);
      encuadre(c1, V((estrecho ? .02 : -.06) + puntero.x * .05, mezcla(.55, 1, k), mezcla(1, .55, k)), F[0]);
      F[0].d *= mezcla(estrecho ? 1.04 : 1.55, 1.04, k);
      const c2 = [], my = mac.position.y, mz = mac.position.z; mac.position.set(0, 0, 0); mac.updateMatrixWorld(true);
      caja8(mac, -1.65, 1.65, -.08, .15, -1.12, 1.12, c2); caja8(usb, 0, 1.45, -.1, .12, -.23, .23, c2);
      encuadre(c2, V(estrecho ? .95 : .5, estrecho ? 1.15 : .62, estrecho ? .6 : .8), F[1]);
      const rx = tapa.rotation.x; tapa.rotation.x = -.2; mac.updateMatrixWorld(true);
      const c3 = []; caja8(mac, -1.65, 1.65, -.08, .1, -1.12, 1.12, c3); caja8(tapa, -1.65, 1.65, 0, AL, -.07, 0, c3);
      if (!estrecho || quieto.matches) caja8(usb, .3, 1.45, -.1, .1, -.23, .23, c3);
      // Durante la apertura cuentan también la tapa de pie y donde esté ahora, para que no se salga.
      for (const a of [0, rx]) { tapa.rotation.x = a; mac.updateMatrixWorld(true); if (p > .42 && p < .66 && a <= Math.PI / 2) caja8(tapa, -1.65, 1.65, 0, AL, -.07, 0, c3); }
      tapa.rotation.x = -.2; mac.updateMatrixWorld(true);
      encuadre(c3, V(estrecho ? .06 : .2, .27, 1), F[2]);
      // Plano final: de frente a la pantalla
      const f4 = F[3]; f4.dir.set(0, 0, 1).transformDirection(tapa.matrixWorld);
      const cubre = estrecho ? SW * .46 / (2 * tanV() * camara.aspect) : Math.min(SH / (2 * tanV()), SW / (2 * tanV() * camara.aspect));
      f4.t.set(estrecho ? (465 / 800 - .5) * SW : 0, estrecho ? CY + (.5 - 225 / 432) * SH : CY, .004).applyMatrix4(tapa.matrixWorld);
      f4.d = cubre * .99; f4.ox = 0; f4.oy = 0;
      tapa.rotation.x = rx; mac.position.set(0, my, mz); mac.updateMatrixWorld(true);
      const f = F[0];
      if (h < 1) { // de la portada a la sección, sin corte
        encuadre(c1, V(-.35, .42, 1), FP, portada);
        const ox = mezcla(FP.ox, f.ox, tramo(h, .55, 1)), oy = mezcla(FP.oy, f.oy, via);
        funde(FP, f, via); f.t.copy(FP.t); f.dir.copy(FP.dir); f.d = FP.d; f.ox = ox; f.oy = oy;
        // En pantalla estrecha cruza por detrás del texto: se aparta a la derecha, encoge y se atenúa.
        const medio = Math.sin(h * Math.PI);
        if (estrecho) { f.ox += medio * .2; f.d *= 1 + medio * .5; } else f.oy += medio * .15;
      }
      funde(f, F[1], tramo(p, .2, .33)); funde(f, F[2], tramo(p, .39, .47)); funde(f, f4, tramo(p, .68, .835));
      const gira = tramo(p, .88, 1), sacude = golpe * golpe * .025, libre = 1 - tramo(p, .68, .8) + gira;
      f.dir.applyAxisAngle(V(0, 1, 0), puntero.x * .05 * libre + (quieto.matches ? 0 : Math.sin(t * .12) * .1 * gira)).normalize();
      camara.position.copy(f.t).addScaledVector(f.dir, f.d * (1 + gira * .12));
      camara.position.x += Math.sin(t * 61) * sacude; camara.position.y += Math.sin(t * 47) * sacude + puntero.y * .05 * libre;
      camara.near = .05; camara.lookAt(f.t); camara.setViewOffset(W, H, -f.ox * W, -f.oy * H, W, H);
      puntos.uniforms.uEsc.value = mc.uniforms.uEsc.value = H * render.getPixelRatio() / (2 * tanV());
      lienzo.style.opacity = estrecho && h < 1 ? 1 - .6 * Math.sin(h * Math.PI) : 1;
      // Texto
      const n = p < .22 ? 0 : p < .455 ? 1 : p < .72 ? 2 : 3; // Mientras la cámara entra, la frase espera a que la pantalla llene el cuadro.
      frases.forEach((x, i) => x.classList.toggle('ya', i === n && !(i === 3 && p < .825 && !quieto.matches)));
      titulo.style.opacity = quieto.matches ? 1 : tramo(h, .72, .98) - tramo(p, .675, .71) * (1 - tramo(p, .9, .95));
      zona.style.setProperty('--velo', Math.max(tramo(p, .63, .7), tramo(p, .2, .24) * (1 - tramo(p, .38, .44)))); // también con el portátil claro detrás de la frase
      botones?.forEach((b, i) => b.setAttribute('aria-current', i === n ? 'step' : 'false'));
      zona.style.setProperty('--avance', p.toFixed(4));
    };
    return Object.assign(paso, {talla(w, alto) {
      W = w; H = alto; estrecho = w / alto < .9;
      if (w < 700) { render.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); render.setSize(w, alto, false); }
      const top = titulo.offsetTop + titulo.offsetHeight + 16, abajo = lista.offsetHeight + (estrecho ? 108 : 84);
      hueco = quieto.matches ? {x0: .05, x1: .95, y0: .06, y1: .94} : {x0: estrecho ? .04 : .09, x1: estrecho ? .96 : .91, y0: Math.min(.3, top / alto), y1: Math.max(.62, 1 - abajo / alto)};
      const c = cielo.getBoundingClientRect(), y = c.top + scrollY;
      portada = estrecho ? {x0: .2, x1: .8, y0: (y + c.height * .42) / alto, y1: (y + c.height * .82) / alto} : {x0: .57, x1: .9, y0: .43, y1: .78};
    }});
  }});

  if (hecho && !quieto.matches) {
    // Mientras la sección no ha pasado, el lienzo es fijo y el mismo objeto cruza desde la portada.
    const coloca = () => zona.classList.toggle('viaja', !quieto.matches && zona.getBoundingClientRect().bottom > innerHeight);
    addEventListener('scroll', coloca, {passive: true}); addEventListener('resize', coloca); quieto.addEventListener('change', coloca); coloca();
    // El dibujo de la portada pasa a ser la galaxia, más tenue: el USB ya es el de verdad y manda.
    cielo.style.opacity = .6;
    if (scrollY < 80) document.querySelector('#formas [data-k=galaxia]')?.click();
    // Los cuatro momentos como botones: con teclado, ratón o dedo.
    const nav = document.createElement('div'); nav.className = 'momentos'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Momentos del recorrido');
    botones = ['Dentro', 'Enchufar', 'Abrir', 'Universo'].map((n, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = n;
      b.addEventListener('click', () => { const y = zona.getBoundingClientRect().top + scrollY + (zona.offsetHeight - innerHeight) * MOMENTOS[i]; scrollTo({top: y, behavior: quieto.matches ? 'auto' : 'smooth'}); });
      nav.append(b); return b;
    });
    zona.querySelector('.caja').append(nav);
    // Un toque sobre la escena: destello del puerto y la cinta y las partículas se abren.
    for (const s of [zona, cielo]) s.addEventListener('pointerdown', () => { pulso = 1; });
    hecho.refresca();
  }
}
