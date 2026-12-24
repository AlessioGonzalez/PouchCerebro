// Materia de las salas: un solo sombreador que ilumina la arquitectura con la propia captura.
// La pantalla se trata como ocho focos con el color de su zona, y los suelos pulidos la reflejan de verdad.
export const VERT = /* glsl */`
out vec3 vP; out vec3 vN;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;

export const FRAG = /* glsl */`
in vec3 vP; in vec3 vN;
uniform sampler2D uCap; uniform vec3 uPc; uniform vec2 uPs; uniform vec3 uCol[8]; uniform float uEnc;
uniform vec3 uBase, uAmb, uC, uTinte; uniform float uRug, uRef, uR, uPaso, uT;
uniform vec4 uL[6]; uniform vec3 uLc[6]; uniform vec4 uH[2]; uniform vec3 uHc[2];
float az(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(az(i), az(i+vec2(1,0)), f.x), mix(az(i+vec2(0,1)), az(i+vec2(1,1)), f.x), f.y); }
float nubes(vec2 p){ return ruido(p)*.55 + ruido(p*2.7+7.)*.3 + ruido(p*6.3+3.)*.15; }
// distancia al borde de una celda de lado c, en metros
float junta(vec2 p, vec2 c){ vec2 q = c*.5 - abs(mod(p, c) - c*.5); return min(q.x, q.y); }
float marco(vec2 p, vec2 c, vec2 m){ vec2 q = abs(p - c) - m; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
vec3 color6(float h){ return h<.17?vec3(1.,.13,.13):h<.34?vec3(1.,.3,.06):h<.5?vec3(1.,.62,.08):h<.67?vec3(.62,1.,.08):h<.84?vec3(.1,1.,.35):vec3(.06,.75,.8); }
void main(){
  vec3 P = vP, N = normalize(vN); if (dot(N, cameraPosition - vP) < 0.) N = -N;
  #ifdef ESPEJO
  if (P.y < 0.) { P.y = -P.y; N.y = -N.y; }
  #endif
  vec3 V = normalize(vP - cameraPosition); float lejos = length(vP - cameraPosition);
  vec3 base = uBase, emi = vec3(0.); float h = 0., rug = uRug, ref = uRef, alfa = 1., px = fwidth(lejos) + .0025*lejos;
  // umbrales: el muro se abre y un filo de luz del color de la sala siguiente los dibuja
  #ifdef HUECOS
  for (int i = 0; i < 2; i++) { vec4 q = uH[i]; if (q.y <= 0. || (i == 0 ? P.z < q.w : P.z > q.w)) continue;
    float d = marco(P.xy, vec2(q.x, q.z*.5 - 1.), vec2(q.y, q.z*.5 + 1.)); if (d < 0.) discard;
    emi += uHc[i] * (smoothstep(.045 + px, .045, d) * .7 + exp(-d*1.5)*.045); h -= .05*smoothstep(.3, .26, d); }
  #endif
  #if TIPO == 0 // cúpula de casetones
  float yb = P.y - 6.4, lat = asin(clamp(yb/7.6, 0., 1.)), lon = atan(P.x - uC.x, P.z - uC.z), arr = step(0., yb);
  float nl = arr*(lat > 1.18 ? 0. : 1.), fr = max(cos(lat), .05); vec2 cel = vec2(.2618, .1963); vec2 u = vec2(lon + .1309, lat);
  vec2 bq = cel*.5 - abs(mod(u, cel) - cel*.5); bq.x *= fr; float b = min(bq.x*uR, bq.y*9.);
  h = nl*(-.16*smoothstep(.22, .3, b) - .14*smoothstep(.55, .63, b)); base *= .75 + .5*nubes(vec2(lon*9., lat*12.)); base *= mix(1., .55, nl*smoothstep(.55, .7, b));
  // tambor: pilastras entre paños lisos y una cornisa con luz oculta donde arranca la cúpula
  float pl = abs(mod(lon + .1309, .2618) - .1309)*uR; h += (1. - arr)*.14*smoothstep(.42, .36, abs(pl - 0.)); base *= mix(mix(.62, 1.1, smoothstep(.46, .36, pl)), 1., arr);
  h += .22*smoothstep(.3, .24, abs(yb + .1)); emi += uTinte*(exp(-max(yb - .15, 0.)*1.3)*step(.15, yb)*.3 + smoothstep(.05, .0, abs(P.y - .1))*.35 + exp(-P.y*2.4)*.05);
  float oc = abs(lat - 1.25)*9.; emi += uTinte*(smoothstep(.07, .02, oc)*.8 + exp(-oc*1.6)*.1); if (lat > 1.25) base *= .15;
  #elif TIPO == 1 // piedra negra con círculos incrustados
  vec2 q = P.xz - uC.xz; float r = length(q), a = abs(fract(r/2.4) - .5)*2.4, ra = abs(fract(atan(q.x, q.y)*3.8197) - .5)/3.8197*r;
  float ln = max(smoothstep(.03 + px, .02, abs(a - 1.19)), smoothstep(.02 + px, .01, abs(ra - .13089*r))*step(2., r)); base *= .7 + .7*nubes(P.xz*.8); base += ln*.05; rug += .12*nubes(P.xz*3.); alfa = .74;
  #elif TIPO == 2 // archivo: cajones hasta el techo, cada uno con su luz
  vec2 u = vec2(abs(N.x) > .5 ? P.z : P.x, P.y); if (abs(N.y) > .5) u = P.xz*vec2(1., .35);
  vec2 c = vec2(1.5, .52), id = floor(u/c); float b = junta(u, c), z = az(id + 3.7);
  h = .05*smoothstep(.0, .035, b); base *= (.55 + .7*z)*mix(.18, 1., smoothstep(.01, .035 + px, b));
  vec2 f = mod(u, c); float led = smoothstep(.035 + px, .02, marco(f, vec2(.22, .26), vec2(.06, .012)));
  vec3 cl = color6(az(id*1.31 + 9.)); float on = step(.74, z)*(.65 + .35*sin(uT*(.4 + z) + z*40.)); emi += cl*led*on*2.2*smoothstep(.12, .0, px); emi += cl*on*exp(-length((f - vec2(.22, .26))*vec2(1., 1.6))*7.)*.05;
  #elif TIPO == 3 // suelo transparente sobre vigas finas
  float b = junta(P.xz + vec2(1.25, 0.), vec2(2.5)); float viga = smoothstep(.045 + px, .03, b); base = mix(vec3(.012, .016, .022), vec3(.12, .13, .15), viga); alfa = mix(.1, .96, viga);
  float fre = pow(1. - abs(V.y), 4.); alfa = max(alfa, .1 + .7*fre);
  #elif TIPO == 4 // travertino acanalado
  float u = abs(N.y) > .5 ? P.x : (uR > 0. ? atan(N.x, N.z)*1.6 : (abs(N.x) > .5 ? P.z : P.x)); float e = abs(fract(u/.42) - .5)*2.; float fin = smoothstep(.35, .06, px);
  h = .09*sqrt(max(0., 1. - e*e))*fin; base *= mix(1., .45 + .55*smoothstep(1., .55, e), fin); base *= .8 + .35*nubes(vec2(u*.7, P.y*3.)); if (abs(N.y) > .5) { h = 0.; base *= .5; }
  base *= smoothstep(.0, .03 + px, abs(P.y - .55))*.4 + .6;
  #elif TIPO == 5 // vestíbulo: losas de luz en el orden de la captura, cuatro y tres
  float fz = -(P.z - uC.z), per = 6.6, k = floor(fz/per), z = mod(fz, per); float cuatro = step(z, 2.6); vec2 t = cuatro > .5 ? vec2(2.75, 2.6) : vec2(3.667, 4.); vec2 o = vec2(mod(P.x + 5.5, t.x), cuatro > .5 ? z : z - 2.6);
  float d = marco(o, t*.5, t*.5 - .16), dentro = step(abs(P.x), 5.5)*step(0., fz); float idx = floor((P.x + 5.5)/t.x); float ya = smoothstep(0., 2.5, uPaso - (k*per + (cuatro > .5 ? 0. : 2.6)) - idx*.55);
  float lz = dentro*smoothstep(px, -px, d); vec3 cl = cuatro > .5 ? vec3(.62, .78, 1.) : vec3(.95, .97, 1.);
  emi += cl*lz*ya*(.1 + .55*exp(d*2.6))*.85; emi += cl*dentro*ya*(1. - lz)*exp(-max(d, 0.)*14.)*.12; base *= .7 + .6*nubes(P.xz*1.3); base *= mix(1., .4, smoothstep(.03 + px, .0, abs(d)));
  base *= mix(.4, 1., smoothstep(.0, .03 + px, junta(P.xz, vec2(2.75, 3.3)))); alfa = .8;
  #elif TIPO == 6 // sala íntima: listones de nogal
  float u = abs(N.y) > .5 ? P.x : (abs(N.x) > .5 ? P.z : P.x); float e = abs(fract(u/.26) - .5)*2., id = floor(u/.26), fin = smoothstep(.22, .05, px); float l = smoothstep(.95, .7, e);
  h = .07*l*fin; base *= mix(.75, .12 + .95*l, fin)*(.65 + .6*az(vec2(id, 2.)))*(.7 + .6*nubes(vec2(u*9., (abs(N.y) > .5 ? P.z : P.y)*.7)));
  #elif TIPO == 7 // tarima ancha y mate
  float u = P.x, id = floor(u/.62); float z = P.z + az(vec2(id, 4.))*3.; float b = junta(vec2(u, z), vec2(.62, 3.4)); base *= (.6 + .7*az(vec2(id, floor(z/3.4))))*(.7 + .6*nubes(vec2(u*11., z*.8))); base *= mix(.2, 1., smoothstep(.0, .012 + px, b)); rug += .25*nubes(P.xz*2.); alfa = .86;
  #elif TIPO == 8 // suelo negro con las órbitas de puntos del asistente
  vec2 q = P.xz - uC.xz; float r = length(q), k = floor(r/.62 + .5), rr = k*.62, n = floor(rr*7. + 4.), a = atan(q.x, q.y)/6.28318*n; float da = (fract(a + uT*.02*(mod(k, 2.)*2. - 1.)*8./n + .5) - .5)/n*6.28318*rr; float d = length(vec2(da, r - rr));
  float dentro = step(5.5, r)*exp(-max(0., r - 9.)*.16); emi += vec3(.9, .95, 1.)*smoothstep(.055 + px, .03, d)*dentro*min(1., .07/px)*(.7 + .35*sin(rr*1.6 - uT*1.1)); alfa = .72;
  #elif TIPO == 9 // fachada: hormigón y un portal que se hunde en escalones
  float b = junta(P.xy + vec2(2.4, 0.), vec2(4.8, 2.4)); base *= .55 + .75*nubes(P.xy*.55)*(.8 + .4*ruido(P.xy*vec2(14., .6))); h = -.05*smoothstep(.05, .02, b);
  vec4 g = uH[0]; float d = marco(P.xy, vec2(g.x, g.z*.5 - 1.), vec2(g.y, g.z*.5 + 1.)); float esc = floor(d/.55); if (d < 3.3) { h = esc*.2; base *= .6 + .09*esc; float s = mod(d, .55); emi += uHc[0]*exp(-d*.9)*(smoothstep(.03 + px, .0, s)*.22 + .03); }
  #elif TIPO == 10 // metal oscuro de umbrales y marcos
  base *= .8 + .4*mix(ruido(vec2(P.y*22., P.z*1.2)), .5, smoothstep(.01, .05, px)); 
  #ifdef TUNEL
  if (abs(N.z) > .5) discard; float s = min(abs(P.z - uH[0].x), abs(P.z - uH[0].y)); float az1 = fwidth(P.z); emi += uTinte*(smoothstep(.035 + az1*1.2, .01, abs(s - .5))*1.1 + exp(-abs(s - .5)*2.4)*.08);
  #endif
  #endif
  // relieve a partir de la altura
  vec3 dx = dFdx(P), dy = dFdy(P); float hx = dFdx(h), hy = dFdy(h); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1);
  vec3 gr = sign(det)*(hx*r1 + hy*r2); N = normalize(abs(det)*N - clamp(gr, -2.*abs(det), 2.*abs(det)));
  vec3 luz = uAmb*(.65 + .35*N.y), bri = vec3(0.);
  float dz = P.z - uPc.z, area = uPs.x*uPs.y*.5;
  if (dz > 0.) for (int i = 0; i < 8; i++) { vec3 v = uPc + vec3((float(i % 4)*.5 - .75)*uPs.x, (i < 4 ? .5 : -.5)*uPs.y, 0.) - P; float d2 = dot(v, v); vec3 l = v/sqrt(d2); luz += uCol[i]*uEnc*max(dot(N, l), 0.)*max(-l.z, 0.)*area/(d2 + area)*3.2; }
  for (int i = 0; i < 6; i++) { if (uL[i].w <= 0.) continue; vec3 v = uL[i].xyz - P; float d2 = dot(v, v); vec3 l = v/sqrt(d2); float at = pow(max(0., 1. - d2/(uL[i].w*uL[i].w)), 2.)/(1. + d2*.09); luz += uLc[i]*at*(max(dot(N, l), 0.)*.92 + .08); vec3 m = normalize(l - V); bri += uLc[i]*at*pow(max(dot(N, m), 0.), mix(160., 10., rug)); }
  float fres = mix(.12, 1., pow(1. - max(dot(N, -V), 0.), 4.));
  vec3 R = reflect(V, N); vec3 refl = vec3(0.);
  if (R.z < -.02 && dz > 0.) { float t = -dz/R.z; vec2 uv = (P.xy + R.xy*t - uPc.xy)/(2.*uPs) + .5; float bl = clamp(rug*t*.09, .004, .6); vec2 m = smoothstep(-bl, bl, uv)*smoothstep(-bl, bl, 1. - uv);
    refl = textureLod(uCap, clamp(uv, 0., 1.), clamp(log2(bl*1400.), 0., 8.)).rgb*m.x*m.y*uEnc*exp(-t*.03); }
  vec3 sal = base*luz + ref*(refl*fres*1.5 + bri*.5) + emi;
  sal = 1. - exp(-sal*1.35);
  #ifdef TRANS
  alfa = clamp(alfa + max(emi.r, max(emi.g, emi.b)), 0., 1.); 
  #ifdef PULIDO
  alfa = mix(alfa, .45, pow(1. - abs(V.y), 3.)*.8);
  #endif
  #endif
  gl_FragColor = vec4(max(sal, 0.), alfa);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (az(gl_FragCoord.xy*.013) - .5)/160.; // sin bandas en los degradados oscuros
}`;

// Partículas: núcleo nítido y halo, como las del plugin.
export const PV = /* glsl */`
attribute vec3 color; attribute vec2 aT; uniform float uEsc, uT, uBr; varying vec3 vC; varying float vA;
void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); float s = aT.x*uEsc/-m.z; gl_PointSize = clamp(s, 1.6, 90.); vA = uBr*min(1., s/1.6)*(.72 + .28*sin(uT*1.3 + aT.y))*smoothstep(1., 4.5, -m.z)*exp(m.z*.014); vC = color; gl_Position = projectionMatrix * m; }`;
export const PF = /* glsl */`
varying vec3 vC; varying float vA;
void main(){ float d = length(gl_PointCoord - .5)*2.; if (d > 1.) discard; float a = exp(-d*d*22.) + .16*pow(1. - d, 2.); gl_FragColor = vec4(mix(vC, vec3(1.), .45*exp(-d*d*40.))*a*vA, 1.);
#include <colorspace_fragment>
}`;
