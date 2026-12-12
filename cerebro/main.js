'use strict';
const { ItemView, Plugin, Notice, setIcon, requestUrl, Platform } = require('obsidian');

const VIEW = 'cerebro-view';
const LEGACY = 'cerebro-universo';
const RAINBOW = ['#ff5a5f', '#ff8a3d', '#ffc83d', '#c6f03d', '#4ade80', '#2dd4bf', '#38bdf8', '#4f8cff', '#7c6cff', '#a855f7', '#e855d8'];
const ACCENTS = ['#ffffff', '#4ade80', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#fb7185'];
const NAV = [
  ['home', 'Inicio', 'home'], ['notes', 'Notas', 'file-text'], ['universe', 'Universo', 'orbit'], ['brain', 'Cerebro', 'brain'],
  ['custom', 'A medida', 'layout-grid'], ['connections', 'Conexiones', 'plug'], ['ai', 'IA', 'audio-lines'], ['journal', 'Diario', 'book-open'], ['calendar', 'Calendario', 'calendar'],
  ['today', 'Hoy', 'calendar-check'], ['search', 'Buscar', 'search'], ['ask', 'Preguntar', 'sparkles']];
const DEFAULTS = {
  v: 4, shape: 'cerebro', source: 'vault', auto: true, particles: true, links: true, accent: '#ffffff', city: 'Madrid', lat: 40.4168, lon: -3.7038,
  weather: true, density: 6000, greet: '', pinned: [], voice: true, section: 'universe', done: { d: '', c: [] }, listen: false,
  conn: { mail: { on: false, preset: 'icloud', host: '', port: 993, user: '' }, cal: { on: false }, music: { on: true, player: '' } },
};
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const EMOTIONS = ['Agradecido', 'En calma', 'Centrado', 'Esperanzado', 'Motivado', 'Feliz', 'Orgulloso', 'Satisfecho', 'Inspirado', 'Querido', 'Cansado', 'Estresado'];
const MORE_EMO = ['Ansioso', 'Triste', 'Ilusionado', 'Aburrido', 'Creativo', 'Solo', 'Confiado', 'Abrumado'];
const INFLU = ['Salud', 'Ejercicio', 'Autocuidado', 'Aficiones', 'Identidad', 'Espiritualidad', 'Familia', 'Amigos', 'Trabajo', 'Dinero', 'Sueño', 'Naturaleza'];
const QUOTES = [
  ['No es pobre el que tiene poco, sino el que desea más.', 'Séneca'], ['La riqueza no consiste en tener grandes posesiones, sino en tener pocos deseos.', 'Epicteto'],
  ['Tienes poder sobre tu mente, no sobre los acontecimientos. Entiéndelo y hallarás la fuerza.', 'Marco Aurelio'], ['Un viaje de mil millas comienza con un solo paso.', 'Lao Tse'],
  ['Lo que hacemos de manera repetida es lo que somos.', 'Aristóteles'], ['La felicidad de tu vida depende de la calidad de tus pensamientos.', 'Marco Aurelio'],
  ['Mientras aplazamos la vida, ella pasa.', 'Séneca'], ['Conócete a ti mismo.', 'Oráculo de Delfos'], ['Solo sé que no sé nada.', 'Sócrates'],
  ['Quien tiene un porqué para vivir puede soportar casi cualquier cómo.', 'Nietzsche'], ['Lo importante es no dejar de hacerse preguntas.', 'Einstein'],
  ['Caer siete veces, levantarse ocho.', 'Proverbio japonés']];
const SUGGEST = ['¿Qué tengo hoy?', 'Hagamos el diario de la mañana', 'Escribe una nota con mi plan de hoy'];

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const baseName = (p) => p.replace(/\.[^.]+$/, '').split('/').pop();
const topFolder = (p) => (p.indexOf('/') > 0 ? p.split('/')[0] : '');
const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(hex, k) { const c = hexRgb(hex); return c.map((v) => Math.round(v + (255 - v) * k)); }
function moodColor(v) { return 'hsl(' + Math.round(12 + (v / 100) * 255) + ',80%,64%)'; }
function h(p, tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; }
function icon(p, name, cls) { const s = h(p, 'span', 'cb-ic' + (cls ? ' ' + cls : '')); try { setIcon(s, name); } catch (e) { /* icono no disponible */ } return s; }
function btn(p, cls, label, fn) { const b = h(p, 'button', cls, label); if (fn) b.addEventListener('click', fn); return b; }

// Matriz de puntos 5x7 para dígitos y signos
const GLYPH = {
  '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111',
  '3': '11110000010000101110000010000111110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000001000111110',
  '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110',
  '9': '01110100011000101111000010001001100', ':': '00000001000010000000001000010000000', '-': '00000000000000011111000000000000000',
  '.': '00000000000000000000000000110001100', '°': '01100100100110000000000000000000000', ' ': '00000000000000000000000000000000000',
  '/': '00001000010001000100010001000010000', '%': '11001110100010001000100010111001100',
};
function dots(text, size, color) {
  const NS = 'http://www.w3.org/2000/svg', gap = size, s = String(text), w = s.length * 6 * gap;
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + 7 * gap);
  svg.setAttribute('width', w); svg.setAttribute('height', 7 * gap); svg.setAttribute('class', 'cb-dots');
  [...s].forEach((ch, ci) => {
    const g = GLYPH[ch] || GLYPH[' '];
    for (let i = 0; i < 35; i++) {
      const c = document.createElementNS(NS, 'circle'), on = g[i] === '1';
      c.setAttribute('cx', ci * 6 * gap + (i % 5) * gap + gap / 2); c.setAttribute('cy', Math.floor(i / 5) * gap + gap / 2);
      c.setAttribute('r', on ? gap * 0.36 : gap * 0.12); c.setAttribute('fill', color || '#fff'); c.setAttribute('opacity', on ? 1 : 0.22);
      svg.appendChild(c);
    }
  });
  return svg;
}
function speak(text, on) {
  try {
    if (!on || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
    window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; u.rate = 1.02; window.speechSynthesis.speak(u);
  } catch (e) { /* sin voz */ }
}

// ---------- Servicios: parsers puros (probados con node) ----------
const PRESETS = {
  icloud: { name: 'iCloud', host: 'imap.mail.me.com', port: 993, web: 'https://www.icloud.com/mail' },
  gmail: { name: 'Gmail', host: 'imap.gmail.com', port: 993, web: 'https://mail.google.com/mail' },
  outlook: { name: 'Outlook', host: 'outlook.office365.com', port: 993, web: 'https://outlook.office.com/mail', warn: 'Microsoft puede no aceptar contraseñas de aplicación para IMAP; si falla, prueba con otro proveedor.' },
  custom: { name: 'Personalizado', host: '', port: 993, web: '' },
};
function mimeDecode(s) {
  s = String(s || '').replace(/\r?\n[ \t]+/g, ' ').replace(/(=\?[^?]+\?[bBqQ]\?[^?]*\?=)\s+(?==\?)/g, '$1');
  return s.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (m, cs, enc, t) => {
    try {
      let bytes;
      if (enc.toLowerCase() === 'b') bytes = Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
      else { t = t.replace(/_/g, ' '); const a = []; for (let i = 0; i < t.length; i++) { if (t[i] === '=' && /^[0-9a-fA-F]{2}$/.test(t.substr(i + 1, 2))) { a.push(parseInt(t.substr(i + 1, 2), 16)); i += 2; } else a.push(t.charCodeAt(i) & 255); } bytes = Uint8Array.from(a); }
      return new TextDecoder(cs.toLowerCase()).decode(bytes);
    } catch (e) { return m; }
  }).trim();
}
function fromName(v) { v = mimeDecode(v); const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>/); return m ? (m[1].trim() || m[2]) : v.trim(); }
function parseSearch(text) { const m = String(text).match(/^\* SEARCH([\d ]*)/m); return m ? m[1].trim().split(/\s+/).filter(Boolean).length : 0; }
function parseFetch(text) {
  const out = [], parts = String(text).split(/^\* \d+ FETCH/m).slice(1);
  for (const c of parts) {
    const lit = c.match(/\{(\d+)\}\r?\n/); let hdr = '', pre = c;
    if (lit) { const at = c.indexOf(lit[0]) + lit[0].length; hdr = c.slice(at, at + +lit[1]); pre = c.slice(0, c.indexOf(lit[0])) + c.slice(at + +lit[1]); }
    const unf = hdr.replace(/\r?\n[ \t]+/g, ' '), g = (n) => { const m = unf.match(new RegExp('^' + n + ':[ \\t]*(.*)$', 'im')); return m ? m[1].trim() : ''; };
    const d = Date.parse(g('Date'));
    out.push({ from: fromName(g('From')), subject: mimeDecode(g('Subject')) || '(sin asunto)', date: isNaN(d) ? null : new Date(d), unseen: !/\\Seen/.test(pre) });
  }
  return out.reverse();
}
const imapQ = (s) => { if (/[\r\n]/.test(s)) throw new Error('Carácter no válido'); return '"' + String(s).replace(/[\\"]/g, '\\$&') + '"'; };
// Cliente IMAP mínimo y de solo lectura: LOGIN, EXAMINE (nunca SELECT), SEARCH UNSEEN y FETCH con BODY.PEEK
function imapCheck(cfg, tls, timeoutMs) {
  return new Promise((resolve, reject) => {
    let buf = '', n = 0, done = false, waiting = null, sock;
    const fin = (e, v) => { if (done) return; done = true; clearTimeout(timer); try { sock && sock.destroy(); } catch (x) { /* nada */ } e ? reject(e) : resolve(v); };
    const timer = setTimeout(() => fin(new Error('Tiempo de espera agotado')), timeoutMs || 15000);
    const check = () => {
      if (!waiting) return;
      if (waiting.tag === null) { if (/^\* (OK|PREAUTH)[^\r\n]*\r\n$/m.test(buf) && /\r\n$/.test(buf)) { const w = waiting, b = buf; waiting = null; buf = ''; w.res(b); } return; }
      const m = buf.match(new RegExp('(?:^|\\r\\n)' + waiting.tag + ' (OK|NO|BAD)([^\\r\\n]*)\\r\\n$'));
      if (m) { const w = waiting, b = buf; waiting = null; buf = ''; m[1] === 'OK' ? w.res(b) : w.rej(new Error('El servidor respondió: ' + (m[2] || m[1]).trim())); }
    };
    const cmd = (c) => new Promise((res, rej) => { const tag = 'A' + (++n); waiting = { tag, res, rej }; sock.write(tag + ' ' + c + '\r\n'); });
    try {
      waiting = { tag: null, res: () => {}, rej: () => {} };
      sock = tls.connect({ host: cfg.host, port: cfg.port || 993, servername: cfg.host });
      sock.setEncoding('utf8'); sock.on('error', (e) => fin(e)); sock.on('data', (d) => { buf += d; check(); });
      const first = new Promise((res, rej) => { waiting = { tag: null, res, rej }; });
      (async () => {
        await first;
        await cmd('LOGIN ' + imapQ(cfg.user) + ' ' + imapQ(cfg.pass));
        const ex = await cmd('EXAMINE INBOX'), exists = +((ex.match(/^\* (\d+) EXISTS/m) || [0, 0])[1]);
        const unseen = parseSearch(await cmd('SEARCH UNSEEN'));
        let msgs = [];
        if (exists > 0) msgs = parseFetch(await cmd('FETCH ' + Math.max(1, exists - 4) + ':' + exists + ' (FLAGS BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE)])'));
        try { sock.write('A99 LOGOUT\r\n'); } catch (x) { /* nada */ }
        fin(null, { unseen, exists, msgs });
      })().catch((e) => fin(e));
    } catch (e) { fin(e); }
  });
}

// ---------- ICS ----------
function icsProp(line) {
  const i = line.indexOf(':'); if (i < 0) return null; const parts = line.slice(0, i).split(';'), params = {};
  parts.slice(1).forEach((p) => { const k = p.indexOf('='); if (k > 0) params[p.slice(0, k).toUpperCase()] = p.slice(k + 1).replace(/"/g, ''); });
  return { name: parts[0].toUpperCase(), params, val: line.slice(i + 1) };
}
const icsText = (s) => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
function icsDt(val, params) {
  const m = val.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return null;
  return { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] || 0), mi: +(m[5] || 0), s: +(m[6] || 0), tz: m[7] ? 'Z' : params.TZID || null, allDay: !m[4] };
}
function zoned(y, mo, d, h, mi, s, tz) {
  const utc = Date.UTC(y, mo - 1, d, h, mi, s);
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const off = (t) => { const p = {}; f.formatToParts(new Date(t)).forEach((x) => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t; };
    let t = utc - off(utc); t = utc - off(t); return new Date(t);
  } catch (e) { return new Date(y, mo - 1, d, h, mi, s); } // zona desconocida: hora local (shortcut: TZID de Windows sin mapear)
}
function icsInst(w, y, m, d) {
  if (w.tz === 'Z') return new Date(Date.UTC(y, m - 1, d, w.h, w.mi, w.s));
  if (!w.tz || w.allDay) return new Date(y, m - 1, d, w.h, w.mi, w.s);
  return zoned(y, m, d, w.h, w.mi, w.s, w.tz);
}
function parseIcs(text, from, to) {
  const lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/), evs = []; let cur = null;
  for (const ln of lines) {
    if (ln === 'BEGIN:VEVENT') { cur = { ex: [] }; continue; }
    if (ln === 'END:VEVENT') { if (cur && cur.dtstart) evs.push(cur); cur = null; continue; }
    if (!cur) continue; const p = icsProp(ln); if (!p) continue;
    if (p.name === 'SUMMARY') cur.summary = icsText(p.val); else if (p.name === 'LOCATION') cur.location = icsText(p.val);
    else if (p.name === 'DTSTART') cur.dtstart = icsDt(p.val, p.params); else if (p.name === 'DTEND') cur.dtend = icsDt(p.val, p.params);
    else if (p.name === 'DURATION') cur.dur = p.val; else if (p.name === 'RRULE') { cur.rule = {}; p.val.split(';').forEach((kv) => { const k = kv.split('='); cur.rule[k[0].toUpperCase()] = k[1]; }); }
    else if (p.name === 'EXDATE') p.val.split(',').forEach((v) => cur.ex.push(v.slice(0, 8))); else if (p.name === 'STATUS' && /CANCELLED/i.test(p.val)) cur.cancel = true;
  }
  const out = [], WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  for (const e of evs) {
    if (e.cancel) continue; const w = e.dtstart, s0 = icsInst(w, w.y, w.m, w.d); let dur = 0;
    if (e.dtend) dur = icsInst(e.dtend, e.dtend.y, e.dtend.m, e.dtend.d) - s0;
    else if (e.dur) { const m = e.dur.match(/P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/); dur = ((+m[1] || 0) * 7 + (+m[2] || 0)) * 864e5 + (+m[3] || 0) * 36e5 + (+m[4] || 0) * 6e4; }
    else if (w.allDay) dur = 864e5;
    const starts = [], r = e.rule;
    if (!r) starts.push(s0);
    else {
      const iv = +r.INTERVAL || 1, cnt = r.COUNT ? +r.COUNT : Infinity, un = r.UNTIL ? icsInst(icsDt(r.UNTIL, {}) || w, ...(() => { const u = icsDt(r.UNTIL, {}) || w; return [u.y, u.m, u.d]; })()).getTime() + (r.UNTIL.length <= 8 ? 864e5 : 0) : Infinity;
      const base = Date.UTC(w.y, w.m - 1, w.d); let n = 0, stop = false;
      const add = (ms) => {
        const dt = new Date(ms), st = icsInst(w, dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
        if (ms < base) return; if (n >= cnt || st.getTime() > un || st.getTime() > to.getTime()) { stop = true; return; }
        n++; const key = '' + dt.getUTCFullYear() + String(dt.getUTCMonth() + 1).padStart(2, '0') + String(dt.getUTCDate()).padStart(2, '0'); if (!e.ex.includes(key)) starts.push(st);
      };
      const wd = r.BYDAY ? r.BYDAY.split(',').map((x) => WD.indexOf(x.slice(-2))).filter((x) => x >= 0) : [new Date(base).getUTCDay()];
      for (let i = 0; i < 3000 && !stop; i++) {
        if (r.FREQ === 'DAILY') add(base + i * iv * 864e5);
        else if (r.FREQ === 'WEEKLY') { const mon = base - ((new Date(base).getUTCDay() + 6) % 7) * 864e5; wd.map((x) => (x + 6) % 7).sort((a, b) => a - b).forEach((o) => { if (!stop) add(mon + (i * iv * 7 + o) * 864e5); }); }
        else if (r.FREQ === 'MONTHLY') { const dt = new Date(Date.UTC(w.y, w.m - 1 + i * iv, w.d)); if (dt.getUTCDate() === w.d) add(dt.getTime()); else if (i > 400) stop = true; }
        else if (r.FREQ === 'YEARLY') add(Date.UTC(w.y + i * iv, w.m - 1, w.d)); else { starts.push(s0); stop = true; }
      }
    }
    for (const st of starts) { const en = new Date(st.getTime() + dur); if (en.getTime() >= from.getTime() && st.getTime() <= to.getTime()) out.push({ summary: e.summary || '(sin título)', location: e.location || '', start: st, end: en, allDay: !!w.allDay }); }
  }
  return out.sort((a, b) => a.start - b.start);
}
function parsePlayerctl(out) {
  const l = String(out || '').split('\n')[0]; if (!l.trim()) return null; const f = l.split('\t'), num = (x) => (isNaN(+x) || x === '' ? 0 : +x);
  return { status: f[0], title: f[1] || '', artist: f[2] || '', album: f[3] || '', art: f[4] || '', len: num(f[5]) / 1e6, pos: num(f[6]) / 1e6, vol: num(f[7]), name: f[8] || '' };
}

// ---------- Servicios conectados: los secretos viven solo en app.secretStorage ----------
const ID_MAIL = 'cerebro-mail-pass', ID_CAL = 'cerebro-cal-urls';
class Svc {
  constructor(pl) { this.pl = pl; this.mail = { ok: false, err: '', unseen: 0, msgs: [], t: 0 }; this.cal = { ok: false, err: '', ev: [], n: 0, t: 0 }; this.mus = { ok: false, err: '', m: null, players: [] }; this.ls = []; }
  get app() { return this.pl.app; }
  get cfg() { return this.pl.settings.conn; }
  on(f) { this.ls.push(f); return () => { this.ls = this.ls.filter((x) => x !== f); }; }
  emit(k) { this.ls.slice().forEach((f) => { try { f(k || 'conf'); } catch (e) { /* nada */ } }); }
  // sin almacenamiento cifrado no hay conexión: nunca se guarda en claro
  store() { const s = this.app.secretStorage; try { return s && typeof s.setSecret === 'function' && typeof s.isEncryptionAvailable === 'function' && s.isEncryptionAvailable() ? s : null; } catch (e) { return null; } }
  async getS(id) { const s = this.store(); if (!s) return ''; try { return (await s.getSecret(id)) || ''; } catch (e) { return ''; } }
  async setS(id, v) { const s = this.store(); if (!s) throw new Error('Este equipo no tiene almacenamiento cifrado de secretos.'); s.validateId && s.validateId(id); await s.setSecret(id, v); }
  async delS(id) { const s = this.store(); try { s && s.deleteSecret && (await s.deleteSecret(id)); } catch (e) { /* nada */ } }
  async has(id) { return !!(await this.getS(id)); }
  start() {
    const pl = this.pl, run = () => { this.mailCheck(); this.calLoad(); };
    pl.registerInterval(window.setInterval(run, 300000)); setTimeout(run, 2500);
  }
  // ----- correo -----
  mailHost() { const c = this.cfg.mail, P = PRESETS[c.preset] || PRESETS.custom; return { host: c.preset === 'custom' ? (c.host || '').trim() : P.host, port: c.preset === 'custom' ? +c.port || 993 : P.port }; }
  async mailCheck() {
    const c = this.cfg.mail, m = this.mail; if (!c.on || m.busy) return; m.busy = true;
    try {
      if (!Platform.isDesktop) throw new Error('Solo disponible en escritorio');
      const pass = await this.getS(ID_MAIL), hp = this.mailHost(); if (!pass || !c.user) throw new Error('Faltan el usuario o la contraseña de aplicación'); if (!hp.host) throw new Error('Falta el servidor');
      const r = await imapCheck({ host: hp.host, port: hp.port, user: c.user, pass }, require('tls'), 15000);
      Object.assign(m, { ok: true, err: '', unseen: r.unseen, msgs: r.msgs, t: Date.now() });
    } catch (e) { m.ok = false; m.err = String((e && e.message) || e).slice(0, 140); }
    m.busy = false; this.emit('mail');
  }
  mailWeb() { const c = this.cfg.mail, P = PRESETS[c.preset]; return P && P.web ? P.web : ''; }
  // ----- calendario (ICS) -----
  async calLoad(force) {
    const c = this.cfg.cal, k = this.cal; if (!c.on || k.busy || (!force && Date.now() - k.t < 6e5 && k.ok)) return; k.busy = true;
    try {
      let urls = []; try { urls = JSON.parse((await this.getS(ID_CAL)) || '[]'); } catch (e) { /* nada */ } if (!urls.length) throw new Error('No hay ningún calendario guardado');
      const from = addDays(new Date(), -1), to = addDays(new Date(), 60), all = []; let bad = 0;
      for (const u of urls) { try { const r = await requestUrl({ url: u, throw: false }); if (r.status >= 400) throw new Error('http'); all.push(...parseIcs(r.text, from, to)); } catch (e) { bad++; } }
      if (bad === urls.length) throw new Error('No se pudo descargar ningún calendario'); // el mensaje nunca lleva la URL: es secreta
      k.ev = all.sort((a, b) => a.start - b.start); k.n = urls.length; k.ok = true; k.err = bad ? bad + ' de ' + urls.length + ' calendarios no se pudieron descargar' : '';
    } catch (e) { k.ok = false; k.err = String((e && e.message) || e).slice(0, 140); }
    k.t = Date.now(); k.busy = false; this.emit('cal');
  }
  evTasks() {
    if (!this.cfg.cal.on || !this.cal.ok) return []; const now = Date.now();
    return this.cal.ev.filter((e) => e.end.getTime() >= now - 36e5).map((e) => ({ f: null, ev: true, line: -1, text: e.summary + (e.location ? ' · ' + e.location : ''), due: ymd(e.start), time: e.allDay ? '' : pad(e.start.getHours()) + ':' + pad(e.start.getMinutes()) }));
  }
  // ----- música (playerctl, sin shell) -----
  pc(args) { return new Promise((res) => { try { require('child_process').execFile('playerctl', args, { timeout: 3000 }, (e, o) => { if (e && e.code === 'ENOENT') this.mus.nopc = true; res(e ? null : String(o)); }); } catch (e) { res(null); } }); }
  mpl() { const p = this.cfg.music.player; return /^[A-Za-z0-9][\w.-]*$/.test(p || '') ? ['-p', p] : []; }
  async musicPoll(withList) {
    const c = this.cfg.music, m = this.mus; if (!c.on || !Platform.isDesktop || !Platform.isLinux || m.busy) { if (!c.on || !Platform.isLinux) { m.ok = false; m.m = null; } return; } m.busy = true;
    if (withList) m.players = ((await this.pc(['-l'])) || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const o = await this.pc([...this.mpl(), 'metadata', '--format', '{{status}}\t{{title}}\t{{artist}}\t{{album}}\t{{mpris:artUrl}}\t{{mpris:length}}\t{{position}}\t{{volume}}\t{{playerName}}']);
    m.m = parsePlayerctl(o); m.ok = !!m.m; m.err = m.ok ? '' : m.nopc ? 'playerctl no está instalado' : 'No hay ningún reproductor activo'; m.busy = false; this.emit('mus');
  }
  async musicCmd(a) { const ok = ['play-pause', 'next', 'previous'].includes(a); if (!ok) return; await this.pc([...this.mpl(), a]); this.mus.busy = false; await this.musicPoll(); }
  async musicSet(k, v) { if (!isFinite(v)) return; await this.pc([...this.mpl(), k, String(k === 'volume' ? Math.min(1, Math.max(0, v)).toFixed(2) : Math.max(0, v).toFixed(1))]); }
}

// ---------- Sección Conexiones (también dentro de IA > Conexiones y de Personalizar) ----------
class ConnSec {
  constructor(v) { this.v = v; }
  mount(el) { this.el = el; const w = h(el, 'div', 'cb-scroll cb-narrow'); h(w, 'div', 'cb-bigtitle', 'Conexiones'); h(w, 'div', 'cb-psub', 'Los secretos se guardan cifrados en el almacén de Obsidian, nunca en el vault.'); ConnSec.render(w, this.v); }
  static render(w, v) {
    const svc = v.plugin.svc, cfg = svc.cfg, st = v.st, desk = Platform.isDesktop, ok = !!svc.store(), cards = [];
    const card = (title, ic, key, run) => {
      const g = h(w, 'section', 'cb-gcard cb-pop cb-conn'), hd = h(g, 'div', 'cb-jh cb-connhd'); g.style.animationDelay = w.children.length * 0.04 + 's';
      const dot = h(hd, 'i', 'cb-cdot'); icon(hd, ic, 'cb-ic-sm'); h(hd, 'span', 'cb-trunc', title); const sub = h(g, 'div', 'cb-psub cb-connst');
      const paint = () => { const s = run(); dot.className = 'cb-cdot is-' + s[0]; dot.setAttribute('aria-label', s[0] === 'ok' ? 'Conectado' : s[0] === 'err' ? 'Error' : 'No conectado'); sub.textContent = s[1]; }; paint(); cards.push(paint); return { g, paint };
    };
    const note = (g, t) => h(g, 'div', 'cb-psub is-warn', t), field = (g, label, ph, type) => { const r = h(g, 'div', 'cb-field'); h(r, 'span', null, label); const i = h(r, 'input', 'cb-text'); i.type = type || 'text'; if (ph) i.placeholder = ph; i.autocomplete = 'off'; i.spellcheck = false; return i; };
    const bt = (g) => h(g, 'div', 'cb-btnrow');
    // --- correo ---
    const m = cfg.mail, ml = svc.mail;
    let { g } = card('Correo', 'mail', 'mail', () => (!desk ? ['off', 'Solo disponible en escritorio'] : !ok ? ['off', 'Desactivado: este equipo no tiene almacenamiento cifrado de secretos'] : !m.on ? ['off', 'No conectado'] : ml.ok ? ['ok', ml.unseen + (ml.unseen === 1 ? ' correo sin leer' : ' correos sin leer')] : ml.busy || !ml.t && !ml.err ? ['off', 'Comprobando…'] : ['err', ml.err]));
    const pr = h(g, 'div', 'cb-chips2'), pbtn = {}, wn = note(g, ''), hostR = h(g, 'div'), hi = field(hostR, 'Servidor IMAP', 'imap.ejemplo.com'), po = field(hostR, 'Puerto', '993'), us = field(g, 'Usuario', 'tu@correo.com', 'email'), pw = field(g, 'Contraseña de aplicación', '', 'password');
    const showP = () => { for (const k in pbtn) pbtn[k].classList.toggle('is-on', k === m.preset); hostR.style.display = m.preset === 'custom' ? '' : 'none'; wn.textContent = (PRESETS[m.preset] || {}).warn || 'Solo lectura: no se marca ni se borra ningún correo.'; };
    Object.keys(PRESETS).forEach((k) => { pbtn[k] = btn(pr, 'cb-chip2', PRESETS[k].name, () => { m.preset = k; v.plugin.save(); showP(); }); }); hi.value = m.host || ''; po.value = m.port || 993; us.value = m.user || ''; showP();
    svc.has(ID_MAIL).then((x) => { if (x) pw.placeholder = '•••••••• guardada · escribe para cambiarla'; });
    const dis = (b) => { if (!desk || !ok) b.disabled = true; };
    let r = bt(g); dis(btn(r, 'cb-btn', 'Conectar', async () => { try { m.host = hi.value.trim(); m.port = +po.value || 993; m.user = us.value.trim(); if (pw.value) { await svc.setS(ID_MAIL, pw.value); pw.value = ''; pw.placeholder = '•••••••• guardada · escribe para cambiarla'; } m.on = true; v.plugin.save(); ml.t = 0; ml.err = ''; cards[0](); await svc.mailCheck(); } catch (e) { new Notice(e.message); } }));
    dis(btn(r, 'cb-btn is-ghost', 'Probar', async () => { m.on = true; ml.err = ''; ml.t = 0; cards[0](); await svc.mailCheck(); }));
    btn(r, 'cb-btn is-ghost', 'Desconectar', async () => { await svc.delS(ID_MAIL); m.on = false; ml.ok = false; ml.msgs = []; ml.err = ''; ml.t = 0; v.plugin.save(); pw.placeholder = ''; svc.emit(); });
    // --- calendario ---
    const cl = svc.cal; ({ g } = card('Calendario', 'calendar', 'cal', () => (!ok ? ['off', 'Desactivado: este equipo no tiene almacenamiento cifrado de secretos'] : !cfg.cal.on ? ['off', 'No conectado'] : cl.ok ? ['ok', cl.n + (cl.n === 1 ? ' calendario' : ' calendarios') + ' · ' + cl.ev.length + ' eventos en 60 días' + (cl.err ? ' · ' + cl.err : '')] : cl.busy || !cl.t ? ['off', 'Descargando…'] : ['err', cl.err])));
    note(g, 'Pega el enlace secreto en formato iCal (Google) o el enlace público (iCloud), uno por línea. Se guarda cifrado.'); const ta = h(g, 'textarea', 'cb-text cb-area2'); ta.rows = 3; ta.placeholder = 'https://…'; ta.spellcheck = false; ta.autocomplete = 'off';
    svc.has(ID_CAL).then((x) => { if (x) ta.placeholder = 'Enlaces guardados (ocultos) · pega otros para reemplazarlos'; });
    r = bt(g); dis(btn(r, 'cb-btn', 'Conectar', async () => {
      try {
        if (ta.value.trim()) { const us2 = ta.value.split(/\s+/).filter(Boolean).map((u) => u.replace(/^webcal:/i, 'https:')); if (!us2.length || us2.some((u) => !/^https:\/\/[^\s]+$/i.test(u))) return void new Notice('Cada enlace debe empezar por https:// o webcal://'); await svc.setS(ID_CAL, JSON.stringify(us2.slice(0, 6))); ta.value = ''; ta.placeholder = 'Enlaces guardados (ocultos) · pega otros para reemplazarlos'; }
        else if (!(await svc.has(ID_CAL))) return void new Notice('Pega al menos un enlace de calendario.');
        cfg.cal.on = true; v.plugin.save(); cl.err = ''; cl.t = 0; cards[1](); await svc.calLoad(true);
      } catch (e) { new Notice(e.message); }
    }));
    dis(btn(r, 'cb-btn is-ghost', 'Probar', async () => { cfg.cal.on = true; cl.t = 0; cards[1](); await svc.calLoad(true); }));
    btn(r, 'cb-btn is-ghost', 'Desconectar', async () => { await svc.delS(ID_CAL); cfg.cal.on = false; cl.ok = false; cl.ev = []; cl.err = ''; v.plugin.save(); ta.placeholder = 'https://…'; svc.emit(); });
    // --- música ---
    const mu = svc.mus, lin = Platform.isDesktop && Platform.isLinux; ({ g } = card('Música', 'music', 'mus', () => (!lin ? ['off', 'El reproductor del sistema solo está disponible en Linux; se usan los audios del vault'] : !cfg.music.on ? ['off', 'Desactivado: se usan los audios del vault'] : mu.ok ? ['ok', (mu.m.name || 'Reproductor') + ' · ' + (mu.m.title || 'sin título')] : ['off', mu.err || 'Sin comprobar'])));
    if (lin) {
      const l = h(g, 'label', 'cb-switch'); h(l, 'span', null, 'Controlar el reproductor del sistema (playerctl)'); const i = h(l, 'input'); i.type = 'checkbox'; i.checked = !!cfg.music.on; i.addEventListener('change', () => { cfg.music.on = i.checked; v.plugin.save(); svc.musicPoll(true); svc.emit(); });
      const sr = h(g, 'div', 'cb-field'); h(sr, 'span', null, 'Reproductor'); const se = h(sr, 'select', 'cb-text'), fill = () => { se.innerHTML = ''; ['', ...mu.players].forEach((p) => { const o = h(se, 'option', null, p || 'Automático'); o.value = p; }); se.value = cfg.music.player || ''; }; fill(); se.addEventListener('change', () => { cfg.music.player = se.value; v.plugin.save(); svc.musicPoll(); });
      btn(bt(g), 'cb-btn is-ghost', 'Probar', async () => { await svc.musicPoll(true); fill(); });
    }
    // --- tiempo ---
    ({ g } = card('Tiempo', 'cloud-sun', 'w', () => (!st.weather ? ['off', 'Desactivado'] : ['ok', st.city + ' · Open-Meteo'])));
    const cr = h(g, 'div', 'cb-field'); h(cr, 'span', null, 'Ciudad'); const ci = h(cr, 'input', 'cb-text'); ci.value = st.city; const okc = h(cr, 'span', 'cb-psub');
    const setCity = async () => { if (!ci.value.trim()) return; okc.textContent = 'Buscando…'; const f = await v.assistant.geocode(ci.value.trim()); okc.textContent = f ? 'Ciudad: ' + st.city : 'No se encontró esa ciudad'; if (f) { ci.value = st.city; cards[3](); } }; ci.addEventListener('keydown', (e) => { if (e.key === 'Enter') setCity(); }); ci.addEventListener('change', setCity);
    const l2 = h(g, 'label', 'cb-switch'); h(l2, 'span', null, 'Consultar Open-Meteo (sin cuenta ni clave)'); const i2 = h(l2, 'input'); i2.type = 'checkbox'; i2.checked = !!st.weather; i2.addEventListener('change', () => { st.weather = i2.checked; v.save(); v.assistant.wcache = null; cards[3](); svc.emit(); });
    const un = svc.on(() => { if (!w.isConnected) return un(); cards.slice(0, 3).forEach((f) => f()); });
  }
}
const SHAPES = [['cerebro', 'Cerebro'], ['galaxia', 'Galaxia'], ['nebulosa', 'Nebulosa'], ['supernova', 'Supernova'],
  ['esfera', 'Esfera'], ['cinta', 'Cinta'], ['arbol', 'Árbol'], ['atomo', 'Átomo'],
  ['barrada', 'Espiral barrada'], ['eliptica', 'Elíptica'], ['anillo', 'Anillo'], ['remolino', 'Remolino'], ['sombrero', 'Sombrero']];


function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = (r) => (r() + r() + r() + r() - 2) * 0.9;
const nz = (x, y, z) => Math.sin(x * 5.1 + Math.sin(y * 4.3 + z * 2)) * Math.sin(y * 5.7 + Math.sin(z * 3.9 + x * 1.7)) * Math.sin(z * 5.3 + Math.sin(x * 3.1));
function sph(r) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; }

// Genera n puntos (x,y,z) de radio ~1 para cada figura.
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

// Datos del vault: carpetas, enlaces, tareas, búsqueda y notas diarias
class Core {
  constructor(app, plugin) { this.app = app; this.plugin = plugin; this.dirty = true; this._m = null; this._tasks = null; this._text = null; }
  get st() { return this.plugin.settings; }
  invalidate() { this.dirty = true; this._tasks = null; this._text = null; }
  model() {
    if (this._m && !this.dirty) return this._m;
    const app = this.app, files = app.vault.getMarkdownFiles(), by = {};
    files.forEach((f) => { const t = topFolder(f.path); if (t) by[t] = (by[t] || 0) + 1; });
    const names = app.vault.getRoot().children.filter((c) => c.children && !c.name.startsWith('.')).map((c) => c.name);
    const folders = names.map((n, i) => ({ name: n, n: by[n] || 0, color: RAINBOW[i % RAINBOW.length], i }));
    const fi = {}; folders.forEach((f) => { fi[f.name] = f; });
    const rl = app.metadataCache.resolvedLinks || {}, idx = new Map(), nodes = files.map((f, i) => { idx.set(f.path, i); return { i, path: f.path, name: baseName(f.path), f, folder: fi[topFolder(f.path)] || null, nl: 0 }; });
    const links = []; let nLinks = 0;
    for (const s in rl) for (const d in rl[s]) {
      nLinks++;
      if (s !== d && idx.has(s) && idx.has(d)) { links.push([idx.get(s), idx.get(d)]); nodes[idx.get(s)].nl++; nodes[idx.get(d)].nl++; }
    }
    this.dirty = false;
    return (this._m = { files, folders, fi, nodes, idx, links, nLinks });
  }
  pinned() { const m = this.model(); return this.st.pinned.map((p) => m.idx.has(p) && m.nodes[m.idx.get(p)]).filter(Boolean); }
  recent(n) { return this.model().files.slice().sort((a, b) => b.stat.mtime - a.stat.mtime).slice(0, n); }
  open(path) { this.app.workspace.openLinkText(path, '', false); }
  async newNote(title, body, folder) {
    const v = this.app.vault; let base = (title || 'Sin título').replace(/[\\/:*?"<>|#^[\]]/g, ' ').trim() || 'Sin título', n = 1, p;
    const dir = folder ? folder + '/' : '';
    if (folder && !v.getAbstractFileByPath(folder)) await v.createFolder(folder);
    p = dir + base + '.md';
    while (v.getAbstractFileByPath(p)) p = dir + base + ' ' + (++n) + '.md';
    return v.create(p, body || '');
  }
  async tasks() {
    if (this._tasks) return this.mix(this._tasks);
    const out = [], today = ymd(new Date());
    for (const f of this.model().files) {
      const li = (this.app.metadataCache.getFileCache(f) || {}).listItems;
      if (!li || !li.some((x) => x.task === ' ')) continue;
      let lines; try { lines = (await this.app.vault.cachedRead(f)).split('\n'); } catch (e) { continue; }
      for (const it of li) {
        if (it.task !== ' ') continue;
        const line = it.position.start.line, raw = lines[line] || '';
        const text = raw.replace(/^\s*[-*+]\s*\[ \]\s*/, '').trim(), d = text.match(/(\d{4}-\d{2}-\d{2})/), t = text.match(/\b(\d{1,2}):(\d{2})\b/);
        out.push({ f, line, text: text.replace(/[📅⏳🛫]?\s*\d{4}-\d{2}-\d{2}/g, '').replace(/\b\d{1,2}:\d{2}\b/, '').replace(/\s+/g, ' ').trim(), due: d ? d[1] : (baseName(f.path) === today ? today : ''), time: t ? pad(+t[1]) + ':' + t[2] : '' });
      }
      if (out.length > 300) break;
    }
    const rank = (t) => (t.due === today ? 0 : t.due && t.due > today ? 1 : t.due ? 0.5 : 2);
    out.sort((a, b) => rank(a) - rank(b) || (a.due + a.time).localeCompare(b.due + b.time));
    return this.mix((this._tasks = out));
  }
  // mezcla las tareas del vault con los eventos del calendario conectado
  mix(vt) {
    const ev = this.plugin.svc ? this.plugin.svc.evTasks() : []; if (!ev.length) return vt; const today = ymd(new Date()), rank = (t) => (t.due === today ? 0 : t.due && t.due > today ? 1 : t.due ? 0.5 : 2);
    return vt.concat(ev).sort((a, b) => rank(a) - rank(b) || (a.due + a.time).localeCompare(b.due + b.time));
  }
  async toggleTask(t) {
    if (t.ev) return false; const f = t.f, txt = await this.app.vault.read(f), lines = txt.split('\n');
    if (!/\[ \]/.test(lines[t.line] || '')) return false;
    lines[t.line] = lines[t.line].replace('[ ]', '[x]'); await this.app.vault.modify(f, lines.join('\n')); this.invalidate(); return true;
  }
  async index() {
    if (this._text) return this._text;
    const o = []; for (const f of this.model().files) { let t = ''; try { t = await this.app.vault.cachedRead(f); } catch (e) { /* ilegible */ } o.push({ f, name: baseName(f.path).toLowerCase(), t, tl: t.toLowerCase() }); }
    return (this._text = o);
  }
  async search(q, max) {
    q = q.trim().toLowerCase(); if (!q) return [];
    const words = q.split(/\s+/), res = [];
    for (const e of await this.index()) {
      let s = 0, ok = true, pos = -1;
      for (const w of words) {
        const inName = e.name.includes(w), at = e.tl.indexOf(w);
        if (!inName && at < 0) { ok = false; break; }
        s += (inName ? (e.name.startsWith(w) ? 6 : 4) : 0) + (at >= 0 ? 1 : 0); if (pos < 0 && at >= 0) pos = at;
      }
      if (!ok) continue;
      const snip = pos >= 0 ? e.t.slice(Math.max(0, pos - 30), pos + 90).replace(/\s+/g, ' ').trim() : '';
      res.push({ f: e.f, s, snip });
      if (res.length > 400) break;
    }
    res.sort((a, b) => b.s - a.s || a.f.path.length - b.f.path.length);
    return res.slice(0, max || 30);
  }
  dailyPath(d) { return 'Diario/' + ymd(d) + '.md'; }
  daily(d) { return this.app.vault.getAbstractFileByPath(this.dailyPath(d)); }
  fm(f) { return ((f && this.app.metadataCache.getFileCache(f)) || {}).frontmatter || {}; }
  async ensureDaily(d) {
    let f = this.daily(d); if (f) return f;
    const v = this.app.vault; if (!v.getAbstractFileByPath('Diario')) await v.createFolder('Diario');
    return v.create(this.dailyPath(d), '---\nanimo: \n---\n\n# ' + cap(DAYS[d.getDay()]) + ' ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + '\n\n');
  }
  async saveJournal(d, part, val) {
    const f = await this.ensureDaily(d), sfx = part === 'tarde' ? '_tarde' : '';
    await this.app.fileManager.processFrontMatter(f, (fm) => {
      fm['animo' + sfx] = val.animo; fm['emociones' + sfx] = val.emociones; fm['influencias' + sfx] = val.influencias;
    });
    this.invalidate();
  }
  readJournal(d, part) {
    const fm = this.fm(this.daily(d)), s = part === 'tarde' ? '_tarde' : '';
    const arr = (v) => (Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split(',').map((x) => x.trim()) : []);
    const a = fm['animo' + s]; return { animo: a === '' || a == null || isNaN(+a) ? 50 : +a, set: a !== '' && a != null && !isNaN(+a), emociones: arr(fm['emociones' + s]), influencias: arr(fm['influencias' + s]) };
  }
  // estadísticas del diario a partir de las notas reales
  journalStats(today) {
    const days = [];
    for (let i = 29; i >= 0; i--) {
      const d = addDays(today, -i), f = this.daily(d), fm = this.fm(f);
      const a = [fm.animo, fm.animo_tarde].filter((x) => x !== '' && x != null && !isNaN(+x)).map(Number);
      const em = [].concat(this.readJournal(d, 'manana').emociones, this.readJournal(d, 'tarde').emociones);
      days.push({ d, has: !!f, mood: a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, em });
    }
    let streak = 0, i = 29; if (!days[29].has) i = 28;
    for (; i >= 0 && days[i].has; i--) streak++;
    let best = 0, run = 0; days.forEach((x) => { run = x.has ? run + 1 : 0; best = Math.max(best, run); });
    const cnt = {}; days.forEach((x) => x.em.forEach((e) => { cnt[e] = (cnt[e] || 0) + 1; }));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const month = days.filter((x) => x.has && x.d.getMonth() === today.getMonth()).length;
    return { days, streak, best, top, month };
  }
}

class CerebroView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf); this.plugin = plugin; this.core = new Core(plugin.app, plugin); this.assistant = new Assistant(this); this.raf = 0; this.vis = true; this.sec = null; this.secKey = '';
    this.closed = false; this.rec = null; this.jDate = new Date(); this.last = 0; this.nav = {};
  }
  getViewType() { return VIEW; }
  getDisplayText() { return 'Cerebro'; }
  getIcon() { return 'brain'; }
  get st() { return this.plugin.settings; }
  save() { this.plugin.saveData(this.st); }

  async onOpen() {
    const root = this.contentEl; root.empty(); root.classList.add('cb-root'); this.root = root; this.reduced = reducedMotion();
    this.setAccent(this.st.accent);
    this.side = h(root, 'aside', 'cb-side');
    this.buildSide();
    this.main = h(root, 'main', 'cb-main');
    this.buildTop();
    this.page = h(this.main, 'div', 'cb-pagewrap');
    this.toasts = h(root, 'div', 'cb-toasts');
    const ev = this.app.metadataCache.on('resolved', () => this.changed());
    this.registerEvent(ev);
    ['create', 'delete', 'rename', 'modify'].forEach((n) => this.registerEvent(this.app.vault.on(n, () => this.changed())));
    this.bindWin(); if (root.onWindowMigrated) this.register(root.onWindowMigrated(() => this.bindWin()));
    this.go(this.pending || (SECTIONS[this.st.section] ? this.st.section : 'universe'), this.pendingOpts); this.pending = null;
  }
  async onClose() {
    this.closed = true; this.stopLoop(); clearTimeout(this.ct); this.sec && this.sec.destroy && this.sec.destroy();
    this.unbindWin && this.unbindWin(); this.stopRec(true);
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* nada */ }
  }
  // la vista puede estar en una ventana flotante o moverse entre ventanas: teclado, visibilidad, observadores y fotogramas van a SU ventana.
  // si se usara la principal, macOS deja de darle fotogramas cuando está tapada o minimizada y el universo se congela
  bindWin() {
    this.unbindWin && this.unbindWin();
    const root = this.root, win = this.cbWin = root.win || window, doc = this.cbDoc = root.doc || document;
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && this.root.offsetParent !== null) { e.preventDefault(); this.palette(); } };
    const vis = () => (doc.hidden ? this.stopLoop() : this.startLoop());
    doc.addEventListener('keydown', key); doc.addEventListener('visibilitychange', vis);
    const ro = this.ro = new win.ResizeObserver(() => { this.sec && this.sec.resize && this.sec.resize(); this.redraw(); }); ro.observe(this.main);
    const io = this.io = new win.IntersectionObserver((es) => { this.vis = es[es.length - 1].isIntersecting; this.vis ? this.startLoop() : this.stopLoop(); }); io.observe(root);
    this.unbindWin = () => { doc.removeEventListener('keydown', key); doc.removeEventListener('visibilitychange', vis); ro.disconnect(); io.disconnect(); this.unbindWin = null; };
    this.stopLoop(); this.startLoop();
  }
  setAccent(c) { this.root.style.setProperty('--accent', c); this.root.style.setProperty('--accent-rgb', hexRgb(c).join(',')); }
  changed() {
    this.core.invalidate(); clearTimeout(this.ct);
    this.ct = setTimeout(() => { if (this.closed) return; this.updSide(); this.sec && this.sec.refresh && this.sec.refresh(); this.redraw(); }, 500);
  }
  redraw() { if (this.reduced && this.sec && this.sec.frame && !this.closed) this.sec.frame(performance.now(), 0); }

  // ---------- barra lateral ----------
  buildSide() {
    const s = this.side; s.empty && s.empty();
    const head = h(s, 'div', 'cb-shead'), tx = h(head, 'div', 'cb-brandbox');
    h(tx, 'div', 'cb-brand', 'Cerebro');
    const sub = h(tx, 'div', 'cb-subtitle'); sub.appendChild(document.createTextNode('Tu universo ')); icon(sub, 'chevron-down', 'cb-ic-xs');
    const col = btn(head, 'cb-iconbtn cb-collapse', null, () => { this.root.classList.toggle('is-collapsed'); setTimeout(() => this.sec && this.sec.resize && this.sec.resize(), 260); });
    col.setAttribute('aria-label', 'Plegar barra lateral'); icon(col, 'panel-left');
    const nav = h(s, 'nav', 'cb-nav');
    NAV.forEach(([k, label, ic]) => {
      const b = btn(nav, 'cb-navitem', null, () => this.go(k)); icon(b, ic); h(b, 'span', 'cb-navlabel', label); b.title = label; this.nav[k] = b;
    });
    const scroll = h(s, 'div', 'cb-sscroll');
    h(scroll, 'div', 'cb-sh', 'Fijadas'); this.pinEl = h(scroll, 'div', 'cb-pins');
    h(scroll, 'div', 'cb-sh cb-sh2', 'Carpetas'); this.folEl = h(scroll, 'div', 'cb-folders');
    const foot = h(s, 'div', 'cb-sfoot');
    const nb = btn(foot, 'cb-navitem cb-foot', null, () => this.quickNote()); icon(nb, 'plus'); h(nb, 'span', 'cb-navlabel', 'Nueva nota'); nb.title = 'Nueva nota';
    const cu = btn(foot, 'cb-navitem cb-foot', null, () => this.go('custom')); icon(cu, 'sliders-horizontal'); h(cu, 'span', 'cb-navlabel', 'Personalizar'); cu.title = 'Personalizar';
    this.updSide();
  }
  updSide() {
    if (!this.folEl) return;
    const m = this.core.model();
    this.pinEl.innerHTML = '';
    const pins = this.core.pinned();
    if (!pins.length) h(this.pinEl, 'div', 'cb-empty', 'Fija una nota para tenerla aquí');
    pins.forEach((n) => { const b = btn(this.pinEl, 'cb-pin', null, () => this.core.open(n.path)); icon(b, 'pin', 'cb-ic-xs'); h(b, 'span', 'cb-trunc', n.name); });
    this.folEl.innerHTML = '';
    if (!m.folders.length) h(this.folEl, 'div', 'cb-empty', 'Sin carpetas todavía');
    m.folders.forEach((f) => {
      const b = btn(this.folEl, 'cb-folder' + (this.secKey === 'brain' && this.brainFolder === f.name ? ' is-active' : ''), null, () => this.go('brain', { folder: f.name }));
      const d = h(b, 'span', 'cb-dot'); d.style.background = f.color; d.style.color = f.color;
      h(b, 'span', 'cb-trunc', f.name); h(b, 'span', 'cb-count', String(f.n));
    });
  }
  async quickNote() {
    try { const f = await this.core.newNote('Sin título', ''); await this.app.workspace.getLeaf(false).openFile(f); } catch (e) { new Notice('No se pudo crear la nota: ' + e.message); }
  }

  // ---------- barra superior ----------
  buildTop() {
    const t = this.top = h(this.main, 'div', 'cb-top');
    const sb = btn(t, 'cb-topbtn cb-searchbtn', null, () => this.palette()); sb.setAttribute('aria-label', 'Buscar'); icon(sb, 'search');
    h(sb, 'kbd', 'cb-kbd', /Mac/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K');
    const sp = btn(t, 'cb-topbtn', null, () => { const f = this.core.model().files; if (f.length) this.core.open(f[Math.floor(Math.random() * f.length)].path); else new Notice('Aún no hay notas.'); });
    sp.setAttribute('aria-label', 'Nota al azar'); sp.title = 'Nota al azar'; icon(sp, 'sprout');
    const orb = btn(t, 'cb-topbtn cb-orbbtn', null, () => { const i = ACCENTS.indexOf(this.st.accent); this.st.accent = ACCENTS[(i + 1) % ACCENTS.length]; this.setAccent(this.st.accent); this.save(); this.redraw(); });
    orb.setAttribute('aria-label', 'Cambiar color de acento'); orb.title = 'Cambiar color de acento'; h(orb, 'span', 'cb-orb');
    const se = btn(t, 'cb-topbtn', null, () => this.go('custom')); se.setAttribute('aria-label', 'Ajustes'); icon(se, 'sliders-horizontal');
    this.recBtn = btn(t, 'cb-record', null, () => this.toggleRec()); h(this.recBtn, 'span', 'cb-recdot'); this.recTxt = h(this.recBtn, 'span', null, 'Grabar');
  }

  // ---------- secciones ----------
  go(key, opts) {
    if (!SECTIONS[key]) key = 'universe';
    if (this.closed || !this.page) { this.pending = key; this.pendingOpts = opts; return; }
    if (key === this.secKey && !(opts && opts.folder)) { this.sec && this.sec.again && this.sec.again(opts); return; }
    const old = this.curEl, swap = () => {
      this.sec && this.sec.destroy && this.sec.destroy(); this.stopLoop(); if (old) old.remove();
      this.secKey = key; this.brainFolder = key === 'brain' && opts && opts.folder ? opts.folder : null;
      const el = this.curEl = h(this.page, 'div', 'cb-page cb-sec-' + key);
      this.root.dataset.sec = key; this.sec = new SECTIONS[key](this); this.sec.mount(el, opts || {});
      for (const k in this.nav) this.nav[k].classList.toggle('is-active', k === key);
      this.updSide(); this.st.section = key; this.save();
      this.reduced ? this.redraw() : this.startLoop();
    };
    if (old && !this.reduced) { old.classList.add('is-out'); clearTimeout(this.swapT); this.swapT = setTimeout(swap, 150); } else swap();
  }
  startLoop() {
    const win = this.cbWin || window;
    if (this.raf || this.closed || !this.vis || win.document.hidden || this.reduced || !this.sec || !this.sec.frame) return;
    this.last = 0; this.rafWin = win;
    const f = (now) => {
      this.raf = win.requestAnimationFrame(f);
      const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016); this.last = now;
      this.sec && this.sec.frame && this.sec.frame(now, dt);
    };
    this.raf = win.requestAnimationFrame(f);
  }
  stopLoop() { if (this.raf) (this.rafWin || window).cancelAnimationFrame(this.raf); this.raf = 0; }
  // lienzo con ajuste a pantalla y DPR limitado
  fit(cv, el) {
    const r = el.getBoundingClientRect(), dpr = Math.min(2, (this.cbWin || window).devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width)), hh = Math.max(1, Math.round(r.height));
    cv.width = Math.round(w * dpr); cv.height = Math.round(hh * dpr); return { w, h: hh, dpr };
  }

  // ---------- avisos ----------
  toast(ic, title, sub, secs, ms) {
    const t = h(this.toasts, 'div', 'cb-toast cb-in'); const c = h(t, 'span', 'cb-toast-ic'); icon(c, ic);
    const b = h(t, 'div', 'cb-toast-b'); h(b, 'div', 'cb-toast-t', title); if (sub) h(b, 'div', 'cb-toast-s', sub);
    const r = h(t, 'div', 'cb-toast-r'); const ck = h(r, 'span', 'cb-ic'); try { setIcon(ck, 'check'); } catch (e) { /* nada */ } if (secs != null) h(r, 'span', 'cb-mono', secs.toFixed(1) + ' s');
    while (this.toasts.children.length > 4) this.toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 300); }, ms || 4200);
    return t;
  }
  speakToast(text, onOpen) {
    const t = h(this.toasts, 'div', 'cb-toast cb-speak cb-in'), c = h(t, 'canvas', 'cb-mini-orb'); c.width = c.height = 96; drawMiniOrb(c);
    const b = h(t, 'div', 'cb-toast-b'); const st = h(b, 'div', 'cb-toast-s cb-speaking'); h(st, 'i'); st.appendChild(document.createTextNode('Hablando'));
    h(b, 'div', 'cb-toast-t cb-clamp', text);
    if (onOpen) { const o = btn(t, 'cb-iconbtn', null, onOpen); icon(o, 'external-link'); }
    const x = btn(t, 'cb-iconbtn', null, () => t.remove()); icon(x, 'x');
    while (this.toasts.children.length > 5) this.toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('is-out'); setTimeout(() => t.remove(), 300); }, 9000);
  }
  logAction() {
    const d = ymd(new Date()), s = this.st; if (s.done.d !== d) s.done = { d, c: [] };
    const hr = new Date().getHours(); s.done.c[hr] = (s.done.c[hr] || 0) + 1; this.save();
  }

  // ---------- paleta de búsqueda ----------
  palette() {
    if (this.pal) { this.pal.remove(); this.pal = null; return; }
    const ov = this.pal = h(this.root, 'div', 'cb-overlay cb-in'), box = h(ov, 'div', 'cb-palette');
    const inp = h(box, 'input', 'cb-palinput'); inp.placeholder = 'Busca en tus notas…'; inp.setAttribute('aria-label', 'Buscar');
    const list = h(box, 'div', 'cb-pallist'); let items = [], sel = 0, seq = 0;
    const close = () => { ov.remove(); this.pal = null; };
    const paint = () => { [...list.children].forEach((c, i) => c.classList.toggle('is-sel', i === sel)); };
    const run = async () => {
      const my = ++seq, q = inp.value;
      const res = q.trim() ? await this.core.search(q, 12) : this.core.recent(8).map((f) => ({ f, snip: '' }));
      if (my !== seq) return; items = res; sel = 0; list.innerHTML = '';
      if (!res.length) h(list, 'div', 'cb-empty cb-pad', 'Sin resultados');
      res.forEach((r, i) => {
        const row = btn(list, 'cb-palrow', null, () => { close(); this.core.open(r.f.path); });
        const fo = this.core.model().fi[topFolder(r.f.path)], d = h(row, 'span', 'cb-dot'); if (fo) { d.style.background = fo.color; d.style.color = fo.color; }
        const tx = h(row, 'div', 'cb-paltx'); h(tx, 'div', 'cb-palname', baseName(r.f.path)); if (r.snip) h(tx, 'div', 'cb-palsnip', r.snip);
        h(row, 'span', 'cb-mono cb-palpath', topFolder(r.f.path)); row.addEventListener('mousemove', () => { sel = i; paint(); });
      });
      paint();
    };
    inp.addEventListener('input', run);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
      else if (e.key === 'Enter' && items[sel]) { close(); this.core.open(items[sel].f.path); }
    });
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
    run(); inp.focus();
  }

  // ---------- grabación de audio real ----------
  async toggleRec() { return this.rec ? this.stopRec() : this.startRec(); }
  async startRec() {
    try {
      if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder no disponible');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
      const mr = new MediaRecorder(stream); this.rec = { mr, stream, t0: Date.now(), cancel: false };
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const r = this.rec; this.rec = null; clearInterval(this.recT); this.recBtn.classList.remove('is-rec'); this.recTxt.textContent = 'Grabar';
        if (!r || r.cancel || !chunks.length) return;
        try { await this.saveRec(new Blob(chunks, { type: 'audio/webm' })); } catch (e) { new Notice('No se pudo guardar la grabación: ' + e.message); }
      };
      mr.start(); this.recBtn.classList.add('is-rec');
      this.recT = setInterval(() => { const s = Math.round((Date.now() - this.rec.t0) / 1000); this.recTxt.textContent = 'Detener ' + pad(Math.floor(s / 60)) + ':' + pad(s % 60); }, 500);
      this.recTxt.textContent = 'Detener 00:00';
    } catch (e) { this.rec = null; new Notice('No se pudo grabar: ' + (e && e.message ? e.message : e)); }
  }
  stopRec(cancel) { const r = this.rec; if (!r) return; r.cancel = !!cancel; try { r.mr.state !== 'inactive' && r.mr.stop(); } catch (e) { /* ya parado */ } }
  async saveRec(blob) {
    const v = this.app.vault, d = new Date(), stamp = ymd(d) + ' ' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
    if (!v.getAbstractFileByPath('Grabaciones')) await v.createFolder('Grabaciones');
    const name = 'Grabación ' + stamp + '.webm';
    await v.createBinary('Grabaciones/' + name, await blob.arrayBuffer());
    const note = await v.create('Grabaciones/Grabación ' + stamp + '.md', '# Grabación ' + stamp + '\n\n![[' + name + ']]\n\n');
    new Notice('Grabación guardada: Grabaciones/' + name); this.logAction(); this.app.workspace.getLeaf('tab').openFile(note);
  }
}
function drawMiniOrb(c) {
  const g = c.getContext('2d'), r = rng(5); g.fillStyle = '#fff';
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a); g.globalAlpha = 0.25 + 0.6 * ((z + 1) / 2); g.fillRect(48 + x * 42, 48 + y * 42, 2.2, 2.2); }
}

// Cámara orbital compartida por Universo y Cerebro
class Cam {
  constructor() { this.ry = -0.55; this.rx = 0.45; this.zoom = 1; this.pan = [0, 0]; this.tg = [0, 0, 0]; this.D = 3.4; }
  project(P, n, w, hh, X, Y, S) {
    const D = this.D, f = Math.min(w, hh) * this.zoom, cx = w / 2 + this.pan[0], cy = hh / 2 + this.pan[1], tg = this.tg;
    const cY = Math.cos(this.ry), sY = Math.sin(this.ry), cX = Math.cos(this.rx), sX = Math.sin(this.rx);
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      const x = P[j] - tg[0], y = P[j + 1] - tg[1], z = P[j + 2] - tg[2];
      const x1 = x * cY + z * sY, z1 = -x * sY + z * cY, y2 = y * cX - z1 * sX, z2 = y * sX + z1 * cX, d = D - z2;
      if (d < 0.3) { S[i] = 0; continue; }
      const s = f / d; X[i] = cx + x1 * s; Y[i] = cy - y2 * s; S[i] = s;
    }
    return f / D; // escala base: s / base = 1 en el plano focal
  }
}
function sprite(color, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), m = mix(color, 0.35);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, 'rgba(' + m.join(',') + ',.6)'); gr.addColorStop(0.2, 'rgba(' + hexRgb(color).join(',') + ',.35)'); gr.addColorStop(0.5, 'rgba(' + hexRgb(color).join(',') + ',.1)'); gr.addColorStop(1, 'rgba(' + hexRgb(color).join(',') + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
}
function attachCam(sec, cv, cam, opts) {
  let drag = null;
  const de = (t, f, o) => sec.v.registerDomEvent(cv, t, f, o);
  de('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey, moved: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* nada */ } });
  de('pointermove', (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.pan) { cam.pan[0] += dx; cam.pan[1] += dy; } else { cam.ry += dx * 0.006; cam.rx = clamp(cam.rx + dy * 0.006, -1.5, 1.5); }
      opts.onDrag && opts.onDrag();
    } else opts.onHover(e);
    sec.v.redraw();
  });
  de('pointerup', (e) => { const d = drag; drag = null; if (d && d.moved < 5 && e.button === 0) opts.onClick(e); });
  de('contextmenu', (e) => e.preventDefault());
  de('pointerleave', () => { opts.onLeave(); sec.v.redraw(); });
  de('wheel', (e) => { e.preventDefault(); cam.zoom = clamp(cam.zoom * Math.exp(-e.deltaY * 0.001), 0.4, 6); sec.v.redraw(); }, { passive: false });
  return () => drag;
}

// ---------- Fuente "Ordenador": recorre la carpeta personal (solo nombres, nunca contenido) ----------
const PC_SKIP = new Set(['node_modules', '__pycache__', 'venv', '.venv', 'snap', '.cache', 'Papelera', 'Trash', 'target', 'dist', 'build', 'AppData', 'Library']); // AppData (Windows) y Library (macOS): datos de programas, no del usuario
const fmtB = (b) => { let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return (i ? b.toLocaleString('es-ES', { maximumFractionDigits: b < 10 ? 1 : 0 }) : b) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB'][i]; };
// anchura primero, por lotes y cediendo al bucle de eventos para no congelar Obsidian; no sigue enlaces simbólicos
async function scanHome(on, dead) {
  const fs = require('fs').promises, t0 = Date.now(), o = { names: [], dir: [], top: [], dirs: [''], tops: [], nd: 0, cut: '', ms: 0 };
  const q = [[require('os').homedir(), 0, -1, 0]]; let head = 0, seen = 0; // [ruta, profundidad, cúmulo, id de carpeta]
  while (head < q.length && !dead()) {
    if (seen >= 300000) { o.cut = 'tope de entradas'; break; }
    if (Date.now() - t0 > 20000) { o.cut = 'tope de tiempo'; break; }
    const batch = q.slice(head, head + 24); head += batch.length;
    const res = await Promise.all(batch.map((d) => fs.readdir(d[0], { withFileTypes: true }).catch(() => null)));
    res.forEach((ents, bi) => {
      if (!ents) return; const [dp, dep, tp, id] = batch[bi]; if (dep) o.nd++;
      for (const e of ents) {
        seen++; const nm = e.name; if (nm[0] === '.' || e.isSymbolicLink()) continue;
        if (e.isDirectory()) {
          if (PC_SKIP.has(nm) || dep >= 10) continue;
          let t = tp; if (!dep) { t = o.tops.length; o.tops.push(nm); }
          q.push([dp + '/' + nm, dep + 1, t, o.dirs.length]); o.dirs.push((id ? o.dirs[id] + '/' : '') + nm);
        } else if (e.isFile()) { o.names.push(nm); o.dir.push(id); o.top.push(tp); }
      }
    });
    on(o.names.length); await new Promise((r) => setTimeout(r, 0));
  }
  o.ms = Date.now() - t0; return o;
}
// modelo genérico {folders,nodes,links} para assign(): las 12 carpetas mayores con color y el resto en "Otras"
function pcModel(s) {
  const cnt = s.tops.map(() => 0); s.top.forEach((t) => { if (t >= 0) cnt[t]++; });
  const big = cnt.map((c, i) => i).filter((i) => cnt[i] > 0).sort((a, b) => cnt[b] - cnt[a]).slice(0, 12), fi = s.tops.map(() => -1), pal = RAINBOW.concat('#f472b6');
  const folders = big.map((t, i) => { fi[t] = i; return { name: s.tops[t], n: cnt[t], color: pal[i], i }; });
  const otras = { name: 'Otras', n: s.names.length - folders.reduce((a, f) => a + f.n, 0), color: '#94a3b8', i: folders.length };
  if (otras.n > 0 || !folders.length) folders.push(otras);
  const nodes = s.names.map((nm, j) => { const t = s.top[j]; return { name: nm, d: s.dir[j], folder: t >= 0 && fi[t] >= 0 ? folders[fi[t]] : otras }; });
  return { files: nodes, folders, nodes, links: [], nLinks: 0, nr: true };
}

// ---------- Universo: nube de partículas con un cúmulo por carpeta ----------
class UniverseSec {
  constructor(v) { this.v = v; this.cam = new Cam(); this.cam.zoom = 1.4; this.mt = 2; this.hover = -1; this.hp = -1; this.dragging = null; }
  mount(el) {
    const v = this.v, st = v.st; this.el = el; this.NP = clamp(+st.density || 6000, 1500, 14000); const NP = this.NP;
    this.cv = h(el, 'canvas', 'cb-canvas'); this.tip = h(el, 'div', 'cb-tip'); this.tip.style.display = 'none';
    const ft = h(el, 'div', 'cb-foot-stats'); this.s1 = h(ft, 'div'); this.s2 = h(ft, 'div', 'is-dim'); this.hint = h(el, 'div', 'cb-hint');
    const ctl = h(el, 'div', 'cb-usrc'), sg = h(ctl, 'div', 'cb-seg'); this.segs = {}; this.v.plugin.uni = this;
    if (Platform.isDesktopApp) [['vault', 'Vault'], ['pc', 'Ordenador']].forEach(([k, l]) => { this.segs[k] = btn(sg, 'cb-segb', l, () => this.setSource(k)); }); else sg.style.display = 'none';
    this.rs = btn(ctl, 'cb-segb cb-rescan', 'Volver a explorar', () => this.pcStart(true)); this.lg = h(ctl, 'div', 'cb-legend');
    this.cur = new Float32Array(NP * 3); this.from = new Float32Array(NP * 3); this.delay = new Float32Array(NP);
    const r = rng(11); this.br = new Uint8Array(NP); for (let i = 0; i < NP; i++) { this.delay[i] = Math.random() * 0.3; this.br[i] = Math.floor(r() * 3); }
    this.X = new Float32Array(NP); this.Y = new Float32Array(NP); this.S = new Float32Array(NP);
    this.to = makeShape(st.shape, NP, 1); this.cur.set(this.to);
    this.drag = attachCam(this, this.cv, this.cam, {
      onHover: (e) => this.onHover(e), onLeave: () => { this.hover = -1; this.hp = -1; this.tip.style.display = 'none'; },
      onClick: () => { if (this.hp >= 0) this.pcOpen(this.pn[this.hp]); else if (this.hover >= 0) v.core.open(this.notes[this.hover].path); }, onDrag: () => { this.tip.style.display = 'none'; },
    });
    this.rebuild(); this.resize();
  }
  destroy() { if (this.v.plugin.uni === this) this.v.plugin.uni = null; }
  resize() { const f = this.v.fit(this.cv, this.el); this.w = f.w; this.h = f.h; this.dpr = f.dpr; }
  setShape(k) { this.from.set(this.cur); this.to = makeShape(k, this.NP, 1); this.assign(); this.hover = this.hp = -1; this.tip.style.display = 'none'; if (this.v.reduced) this.cur.set(this.to); else this.mt = 0; }
  refresh() { if (!this.isPc()) this.rebuild(); }
  isPc() { return this.v.st.source === 'pc' && Platform.isDesktopApp; }
  setSource(k) { this.v.st.source = k; this.v.save(); this.hover = this.hp = -1; this.tip.style.display = 'none'; this.rebuild(); }
  // el escaneo vive en el plugin (solo en memoria) para que sobreviva al cambio de sección
  pcStart(force) {
    const p = this.v.plugin, old = p.pcs; if (old && (old.run || (old.s && !force))) return;
    const job = p.pcs = { run: true, n: 0, s: null, m: null };
    scanHome((n) => { job.n = n; p.uni && p.uni.pcUpd(); }, () => p.pcs !== job).catch(() => ({ names: [], dir: [], top: [], dirs: [''], tops: [], nd: 0, cut: '', ms: 0 }))
      .then((s) => { if (p.pcs !== job) return; job.s = s; job.run = false; p.uni && p.uni.pcUpd(true); });
    if (force) this.rebuild();
  }
  pcUpd(done) { if (!this.isPc()) return; if (done) this.rebuild(); else this.pcFoot(); }
  pcFoot() {
    const j = this.v.plugin.pcs, mk = (p, a, b) => { h(p, 'span', 'cb-num', a); h(p, 'span', 'is-dim', b); };
    this.s1.innerHTML = ''; this.s2.innerHTML = '';
    if (!j || j.run) { h(this.s1, 'span', 'is-dim', 'Explorando… '); mk(this.s1, (j ? j.n : 0).toLocaleString('es-ES'), ' archivos'); }
    else { mk(this.s1, j.s.names.length.toLocaleString('es-ES'), ' archivos'); this.s1.appendChild(document.createTextNode(' · ')); mk(this.s1, j.s.nd.toLocaleString('es-ES'), ' carpetas'); }
    h(this.s2, 'span', null, this.NP.toLocaleString('es-ES') + ' partículas' + (j && j.s && j.s.cut ? ' · exploración parcial (' + j.s.cut + ')' : ''));
  }
  rebuild() {
    const pc = this.isPc(), p = this.v.plugin; if (pc && !p.pcs) this.pcStart();
    const j = p.pcs; this.pcs = pc ? j.s : null;
    this.m = !pc ? this.v.core.model() : j.s ? (j.m || (j.m = pcModel(j.s))) : { folders: [{ name: 'Explorando', n: 1, color: '#c9d4ff', i: 0 }], nodes: [], links: [], nLinks: 0, nr: true };
    this.assign(); this.hover = this.hp = -1; this.tip.style.display = 'none';
    for (const k in this.segs) this.segs[k].classList.toggle('is-on', (k === 'pc') === pc);
    this.rs.style.display = pc ? '' : 'none'; this.rs.disabled = !!(j && j.run); this.lg.innerHTML = '';
    if (pc && j.s) this.m.folders.forEach((f) => { const r = h(this.lg, 'div', 'cb-lrow'), d = h(r, 'span', 'cb-dot'); d.style.background = f.color; d.style.color = f.color; h(r, 'span', 'cb-trunc', f.name); });
    this.hint.textContent = 'Arrastra para girar · rueda para acercar · clic en un punto para ' + (pc ? 'ver el archivo' : 'abrir la nota');
    if (pc) return this.pcFoot();
    this.s1.innerHTML = ''; this.s2.innerHTML = '';
    const mk = (p, a, b) => { h(p, 'span', 'cb-num', a); h(p, 'span', 'is-dim', b); };
    mk(this.s1, this.m.files.length.toLocaleString('es-ES'), ' notas'); this.s1.appendChild(document.createTextNode(' · ')); mk(this.s1, this.m.nLinks.toLocaleString('es-ES'), ' enlaces');
    h(this.s2, 'span', null, this.NP.toLocaleString('es-ES') + ' partículas');
  }
  // reparte las partículas en cúmulos (uno por carpeta) y coloca las notas sobre ellas
  assign() {
    const m = this.m, NP = this.NP, to = this.to, x = m.nr ? 0 : 1, K = m.folders.length + x, cols = m.folders.map((f) => f.color).concat(x ? '#c9d4ff' : []); // x: cúmulo extra "sin carpeta" (solo notas)
    const rest = x ? m.nodes.filter((n) => !n.folder).length : 0, w = m.folders.map((f) => (m.nr ? Math.log2(f.n + 2) : Math.sqrt(f.n)) + 1).concat(x ? Math.sqrt(rest) + 0.6 : []);
    const C = [], r = rng(3); let first = Math.floor(r() * NP) * 3; C.push([to[first], to[first + 1], to[first + 2]]);
    const dm = new Float32Array(400).fill(1e9), sub = []; for (let i = 0; i < 400; i++) sub.push(Math.floor(r() * NP) * 3);
    while (C.length < K) {
      const c = C[C.length - 1]; let bi = 0, bd = -1;
      sub.forEach((j, i) => { const d = (to[j] - c[0]) ** 2 + (to[j + 1] - c[1]) ** 2 + (to[j + 2] - c[2]) ** 2; if (d < dm[i]) dm[i] = d; if (dm[i] > bd) { bd = dm[i]; bi = i; } });
      C.push([to[sub[bi]], to[sub[bi] + 1], to[sub[bi] + 2]]);
    }
    const cl = this.cl = new Uint8Array(NP), lists = cols.map(() => []);
    for (let i = 0; i < NP; i++) {
      let best = 0, bd = 1e9;
      for (let k = 0; k < K; k++) { const d = ((to[i * 3] - C[k][0]) ** 2 + (to[i * 3 + 1] - C[k][1]) ** 2 + (to[i * 3 + 2] - C[k][2]) ** 2) / (w[k] * w[k]); if (d < bd) { bd = d; best = k; } }
      cl[i] = best; lists[best].push(i);
    }
    this.core = sprite('#ffffff', 128); this.cols = cols; this.sprites = cols.map((c) => sprite(c, 64));
    this.fills = cols.map((c) => [0, 1, 2].map((b) => 'rgba(' + mix(c, 0.15 + b * 0.18).join(',') + ',' + (0.30 + b * 0.14) + ')'));
    const ord = []; for (let i = 0; i < NP; i++) ord.push(i); ord.sort((a, b) => (cl[a] * 3 + this.br[a]) - (cl[b] * 3 + this.br[b])); this.ord = Uint32Array.from(ord);
    const cnt = new Array(K).fill(0);
    const np = new Int32Array(m.nodes.length); // partícula de cada nodo
    m.nodes.forEach((n, j) => { const k = n.folder ? n.folder.i : K - 1, L = lists[k], c = cnt[k]++; np[j] = L.length ? L[(c * (L.length % 7 ? 7 : 1)) % L.length] : (c * 13) % NP; });
    if (m.nr) { // archivos: sin círculo por nota; partícula -> primer archivo y cuántos comparten partícula
      const pn = this.pn = new Int32Array(NP).fill(-1), pk = this.pk = new Uint16Array(NP);
      np.forEach((p, j) => { if (pn[p] < 0) pn[p] = j; if (pk[p] < 65535) pk[p]++; }); this.notes = [];
    } else {
      this.pn = null;
      this.notes = m.nodes.map((n, j) => { const k = n.folder ? n.folder.i : K - 1; return { path: n.path, name: n.name, p: np[j], col: cols[k], cat: n.folder ? n.folder.name : 'Sin carpeta', nl: n.nl }; });
    }
    this.big = []; for (let i = 0; i < NP; i += 12) this.big.push(i);
  }
  pcRel(n) { return (this.pcs.dirs[n.d] ? this.pcs.dirs[n.d] + '/' : '') + n.name; }
  pcHover(mx, my) {
    const pn = this.pn, X = this.X, Y = this.Y, S = this.S; let best = -1, bd = 100;
    for (let i = 0; i < this.NP; i++) { if (pn[i] < 0 || !S[i]) continue; const d = (X[i] - mx) ** 2 + (Y[i] - my) ** 2; if (d < bd) { bd = d; best = i; } }
    const t = this.tip; t.style.display = best >= 0 ? 'block' : 'none'; this.cv.style.cursor = best >= 0 ? 'pointer' : '';
    if (best >= 0) { t.style.left = X[best] + 14 + 'px'; t.style.top = Y[best] - 10 + 'px'; }
    if (best === this.hp) return; this.hp = best; if (best < 0) return;
    const n = this.m.nodes[pn[best]], rel = this.pcRel(n); t.innerHTML = ''; h(t, 'div', 'cb-tname', n.name);
    const row = h(t, 'div', 'cb-tmeta'), d = h(row, 'span', 'cb-dot'); d.style.background = n.folder.color; d.style.color = n.folder.color; h(row, 'span', null, '~/' + rel);
    const sz = h(t, 'div', 'cb-tmeta', pk(this.pk[best])); // el tamaño se pide al pasar el ratón (stat), no durante el escaneo
    require('fs').promises.stat(require('path').join(require('os').homedir(), rel)).then((st) => { if (this.hp === best) sz.textContent = fmtB(st.size) + (this.pk[best] > 1 ? ' · ' + pk(this.pk[best]) : ''); }).catch(() => {});
    function pk(c) { return c > 1 ? '+' + (c - 1) + ' más en este punto' : ''; }
  }
  pcOpen(j) {
    const rel = this.pcRel(this.m.nodes[j]), abs = require('path').join(require('os').homedir(), rel); let base = '';
    try { base = this.v.core.app.vault.adapter.getBasePath(); } catch (e) { /* sin ruta base */ }
    try { const P = require('path'), r = base ? P.relative(base, abs) : '', rf = r && !r.startsWith('..') && !P.isAbsolute(r) && this.v.core.app.vault.getAbstractFileByPath(r.split(P.sep).join('/')); if (rf) this.v.core.app.workspace.getLeaf(false).openFile(rf); else require('electron').shell.showItemInFolder(abs); } catch (e) { new Notice('No se pudo abrir el archivo.'); }
  }
  onHover(e) {
    const r = this.cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = -1, bd = 120;
    if (this.pn) return this.pcHover(mx, my);
    this.notes.forEach((n, i) => { const d = (this.X[n.p] - mx) ** 2 + (this.Y[n.p] - my) ** 2; if (this.S[n.p] && d < bd) { bd = d; best = i; } });
    this.hover = best;
    if (best >= 0) {
      const n = this.notes[best], t = this.tip; t.innerHTML = ''; h(t, 'div', 'cb-tname', n.name);
      const row = h(t, 'div', 'cb-tmeta'), d = h(row, 'span', 'cb-dot'); d.style.background = n.col; d.style.color = n.col; h(row, 'span', null, n.cat + ' · ' + n.nl + (n.nl === 1 ? ' enlace' : ' enlaces'));
      t.style.display = 'block'; t.style.left = this.X[n.p] + 14 + 'px'; t.style.top = this.Y[n.p] - 10 + 'px';
    } else this.tip.style.display = 'none';
    this.cv.style.cursor = best >= 0 ? 'pointer' : '';
  }
  frame(now, dt) {
    if (!this.w) return;
    const NP = this.NP, c = this.cur, cam = this.cam;
    if (this.mt < 1.3) {
      this.mt += dt; const a = this.from, b = this.to;
      for (let i = 0; i < NP; i++) {
        let t = (this.mt - this.delay[i]) / 0.9; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, j = i * 3;
        c[j] = a[j] + (b[j] - a[j]) * e; c[j + 1] = a[j + 1] + (b[j + 1] - a[j + 1]) * e; c[j + 2] = a[j + 2] + (b[j + 2] - a[j + 2]) * e;
      }
    }
    if (this.v.st.auto && !this.v.reduced && !this.drag()) cam.ry += dt * 0.12;
    const ctx = this.cv.getContext('2d'), w = this.w, hh = this.h, base = cam.project(c, NP, w, hh, this.X, this.Y, this.S);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, w, hh); ctx.globalCompositeOperation = 'lighter';
    if (this.v.st.particles) {
      let key = -1; const X = this.X, Y = this.Y, S = this.S, cl = this.cl, br = this.br, ord = this.ord;
      for (let q = 0; q < NP; q++) {
        const i = ord[q], s = S[i]; if (!s) continue; const k = cl[i] * 3 + br[i];
        if (k !== key) { key = k; ctx.fillStyle = this.fills[cl[i]][br[i]]; }
        const z = Math.max(1.1, 1.8 * s / base); ctx.fillRect(X[i] - z / 2, Y[i] - z / 2, z, z);
      }
      for (const i of this.big) { const s = S[i]; if (!s) continue; const z = 30 * s / base; ctx.drawImage(this.sprites[cl[i]], X[i] - z / 2, Y[i] - z / 2, z, z); }
    }
    if (this.v.st.particles) { const R = Math.min(w, hh) * 0.5, gx = w / 2 + cam.pan[0], gy = hh / 2 + cam.pan[1]; ctx.globalAlpha = 0.08; ctx.drawImage(this.core, gx - R, gy - R, R * 2, R * 2); ctx.globalAlpha = 1; }
    if (this.v.st.links && this.m.links.length) {
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const [a, b] of this.m.links) { const pa = this.notes[a].p, pb = this.notes[b].p; if (this.S[pa] && this.S[pb]) { ctx.moveTo(this.X[pa], this.Y[pa]); ctx.lineTo(this.X[pb], this.Y[pb]); } }
      ctx.stroke();
    }
    if (this.hp >= 0 && this.S[this.hp]) { const hp = this.hp, z = 6 * Math.max(0.7, this.S[hp] / base); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.X[hp], this.Y[hp], z, 0, 6.29); ctx.fill(); }
    this.notes.forEach((n, i) => {
      const s = this.S[n.p]; if (!s) return; const hot = i === this.hover, r = (hot ? 5.5 : 3) * Math.max(0.7, s / base);
      ctx.fillStyle = n.col; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(this.X[n.p], this.Y[n.p], r * 1.9, 0, 6.29); ctx.globalAlpha = hot ? 0.5 : 0.28; ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.X[n.p], this.Y[n.p], r * 0.7, 0, 6.29); ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------- Cerebro: grafo 3D de notas ----------
class BrainSec {
  constructor(v) { this.v = v; this.cam = new Cam(); this.cam.zoom = 2.1; this.hover = -1; this.focus = null; this.kept = null; }
  mount(el, opts) {
    const v = this.v; this.el = el; this.cv = h(el, 'canvas', 'cb-canvas');
    this.pill = h(el, 'div', 'cb-bpill'); this.pill.style.display = 'none';
    this.tip = h(el, 'div', 'cb-tip'); this.tip.style.display = 'none';
    const ft = h(el, 'div', 'cb-foot-stats'); this.s1 = h(ft, 'div'); this.s2 = h(ft, 'div', 'is-dim');
    this.empty = h(el, 'div', 'cb-emptybig', 'Tu cerebro está vacío: crea tu primera nota.'); this.empty.style.display = 'none';
    this.drag = attachCam(this, this.cv, this.cam, {
      onHover: (e) => this.onHover(e), onLeave: () => { this.hover = -1; this.tip.style.display = 'none'; }, onDrag: () => { this.tip.style.display = 'none'; },
      onClick: () => { if (this.hover < 0) return; const n = this.nodes[this.hover]; if (!this.focus && n.folder) this.setFocus(n.folder.name); else v.core.open(n.path); },
    });
    this.rebuild(); this.resize(); this.setFocus(opts.folder || null, true);
  }
  again(opts) { this.setFocus(opts && opts.folder ? opts.folder : null); }
  destroy() {}
  resize() { const f = this.v.fit(this.cv, this.el); this.w = f.w; this.h = f.h; this.dpr = f.dpr; }
  refresh() { this.rebuild(); this.setFocus(this.focus, true); }
  rebuild() {
    const m = this.m = this.v.core.model(), N = m.nodes.length, nodes = this.nodes = m.nodes; const P = this.P = new Float32Array(N * 3), r = rng(5), g = () => (r() + r() + r() - 1.5);
    this.X = new Float32Array(N); this.Y = new Float32Array(N); this.S = new Float32Array(N);
    const K = Math.max(1, m.folders.length), C = m.folders.map((f, i) => { if (K === 1) return [0, 0, 0]; const y = 1 - (i + 0.5) * 2 / K, rr = Math.sqrt(1 - y * y), a = i * 2.39996; return [rr * Math.cos(a) * 0.75, y * 0.75, rr * Math.sin(a) * 0.75]; });
    const cen = nodes.map((n) => (n.folder ? C[n.folder.i] : [0, 0, 0]));
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = cen[i][k] + g() * 0.3;
    const F = new Float32Array(N * 3), M = Math.min(N - 1, 22), its = N > 4000 ? 25 : 60;
    for (let it = 0; it < its; it++) {
      F.fill(0);
      for (const [a, b] of m.links) for (let k = 0; k < 3; k++) { const d = P[b * 3 + k] - P[a * 3 + k]; F[a * 3 + k] += d * 0.03; F[b * 3 + k] -= d * 0.03; }
      for (let i = 0; i < N; i++) {
        for (let q = 0; q < M; q++) {
          const j = Math.floor(r() * N); if (j === i) continue;
          const dx = P[i * 3] - P[j * 3], dy = P[i * 3 + 1] - P[j * 3 + 1], dz = P[i * 3 + 2] - P[j * 3 + 2], d2 = dx * dx + dy * dy + dz * dz + 0.004, f = 0.0006 / d2;
          F[i * 3] += dx * f; F[i * 3 + 1] += dy * f; F[i * 3 + 2] += dz * f;
        }
        for (let k = 0; k < 3; k++) F[i * 3 + k] += (cen[i][k] - P[i * 3 + k]) * 0.015;
      }
      for (let i = 0; i < N * 3; i++) P[i] += clamp(F[i], -0.05, 0.05);
    }
    const rs = []; for (let i = 0; i < N; i++) rs.push(Math.hypot(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); rs.sort((a, b) => a - b); const mx = Math.max(0.01, rs[Math.floor(N * 0.92)] || 0.01); for (let i = 0; i < N * 3; i++) P[i] /= mx;
    this.sprites = m.folders.map((f) => sprite(f.color, 48)); this.sprites.push(sprite('#c9d4ff', 48));
    this.top = nodes.slice().sort((a, b) => b.nl - a.nl); this.empty.style.display = N ? 'none' : 'block';
    this.s1.innerHTML = ''; this.s2.innerHTML = ''; h(this.s1, 'span', 'cb-num', m.files.length.toLocaleString('es-ES')); h(this.s1, 'span', 'is-dim', ' notas'); this.s1.appendChild(document.createTextNode(' · '));
    h(this.s1, 'span', 'cb-num', m.nLinks.toLocaleString('es-ES')); h(this.s1, 'span', 'is-dim', ' enlaces');
  }
  setFocus(name, quiet) {
    this.focus = name && this.m.fi[name] ? name : null; this.v.brainFolder = this.focus; this.v.updSide();
    const cam = this.cam, pill = this.pill; pill.innerHTML = '';
    if (!this.focus) { pill.style.display = 'none'; this.tz = 2.1; this.ttg = [0, 0, 0]; }
    else {
      const f = this.m.fi[name], mem = this.nodes.filter((n) => n.folder === f); let c = [0, 0, 0];
      mem.forEach((n) => { for (let k = 0; k < 3; k++) c[k] += this.P[n.i * 3 + k] / (mem.length || 1); });
      let rf = 0.2; mem.forEach((n) => { rf = Math.max(rf, Math.hypot(this.P[n.i * 3] - c[0], this.P[n.i * 3 + 1] - c[1], this.P[n.i * 3 + 2] - c[2])); });
      this.ttg = c; this.tz = clamp(1.25 / rf, 1.6, 5);
      btn(pill, 'cb-bback', '← Todo el cerebro', () => this.setFocus(null)); h(pill, 'span', 'cb-bsep');
      const d = h(pill, 'span', 'cb-dot'); d.style.background = f.color; d.style.color = f.color; h(pill, 'span', 'cb-bname', f.name); h(pill, 'span', 'cb-mono is-dim', f.n + (f.n === 1 ? ' nota' : ' notas'));
      pill.style.display = 'flex'; pill.classList.remove('cb-in'); void pill.offsetWidth; pill.classList.add('cb-in');
    }
    if (quiet && this.v.reduced) { cam.zoom = this.tz; cam.tg = this.ttg.slice(); }
    this.v.redraw();
  }
  onHover(e) {
    const r = this.cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = -1, bd = 150;
    this.nodes.forEach((n, i) => { if (this.focus && n.folder && n.folder.name !== this.focus) return; const d = (this.X[i] - mx) ** 2 + (this.Y[i] - my) ** 2; if (this.S[i] && d < bd) { bd = d; best = i; } });
    this.hover = best;
    if (best >= 0) { const n = this.nodes[best], t = this.tip; t.innerHTML = ''; h(t, 'div', 'cb-tname', n.name); h(t, 'div', 'cb-tmeta', (n.folder ? n.folder.name + ' · ' : '') + n.nl + ' enlaces'); t.style.display = 'block'; t.style.left = this.X[best] + 14 + 'px'; t.style.top = this.Y[best] - 10 + 'px'; }
    else this.tip.style.display = 'none';
    this.cv.style.cursor = best >= 0 ? 'pointer' : '';
  }
  frame(now, dt) {
    if (!this.w) return; const cam = this.cam, k = this.v.reduced ? 1 : Math.min(1, dt * 4);
    cam.zoom += (this.tz - cam.zoom) * k; for (let i = 0; i < 3; i++) cam.tg[i] += (this.ttg[i] - cam.tg[i]) * k;
    if (this.v.st.auto && !this.v.reduced && !this.drag()) cam.ry += dt * 0.08;
    const N = this.nodes.length, ctx = this.cv.getContext('2d'), w = this.w, hh = this.h, base = cam.project(this.P, N, w, hh, this.X, this.Y, this.S);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, w, hh);
    const fo = this.focus, inF = (n) => !fo || (n.folder && n.folder.name === fo);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = 1;
    // líneas: tenues fuera de foco, algo más claras dentro
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? 'rgba(210,200,255,.30)' : 'rgba(180,180,220,' + (fo ? 0.03 : 0.2) + ')'; ctx.beginPath();
      for (const [a, b] of this.m.links) {
        if (!this.S[a] || !this.S[b]) continue; const on = inF(this.nodes[a]) && inF(this.nodes[b]); if (!!fo && on !== !!pass) continue; if (!fo && pass) continue;
        ctx.moveTo(this.X[a], this.Y[a]); ctx.lineTo(this.X[b], this.Y[b]);
      }
      ctx.stroke();
    }
    const lab = [];
    for (let i = 0; i < N; i++) {
      const s = this.S[i]; if (!s) continue; const n = this.nodes[i], on = inF(n), sc = s / base, z = (on ? 22 : 9) * (0.55 + Math.min(n.nl, 8) * 0.12) * Math.max(0.6, sc);
      ctx.globalAlpha = on ? 1 : 0.35; ctx.drawImage(this.sprites[n.folder ? n.folder.i : this.sprites.length - 1], this.X[i] - z, this.Y[i] - z, z * 2, z * 2);
      if (i === this.hover) { ctx.globalAlpha = 1; ctx.drawImage(this.sprites[n.folder ? n.folder.i : this.sprites.length - 1], this.X[i] - 26, this.Y[i] - 26, 52, 52); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // etiquetas
    const pool = fo ? this.top.filter((n) => n.folder && n.folder.name === fo) : this.top.slice(0, 14), cut = fo ? Math.ceil(pool.length * 0.22) : 99;
    ctx.font = '500 13px Inter, -apple-system, "Segoe UI", system-ui, sans-serif'; ctx.textBaseline = 'middle';
    const used = [];
    pool.slice(0, 70).forEach((n, q) => {
      const s = this.S[n.i]; if (!s) return;
      const tw = ctx.measureText(n.name).width, bx = this.X[n.i] + 12, by = this.Y[n.i];
      if (used.some((u) => bx < u[2] && bx + tw > u[0] && Math.abs(by - u[1]) < 14)) return; used.push([bx, by, bx + tw]); const dep = clamp(0.35 + (s / base) * 0.45, 0.25, 1), hi = q < cut;
      ctx.fillStyle = 'rgba(255,255,255,' + (hi ? 0.95 : fo ? 0.32 : 0.5) * (hi ? 1 : dep) + ')'; ctx.fillText(n.name, this.X[n.i] + 12, this.Y[n.i]);
      if (hi) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(this.X[n.i], this.Y[n.i], 3, 0, 6.29); ctx.fill(); }
    });
  }
}

// ---------- Asistente local (sin API) ----------
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const WCODE = [[0, 'despejado'], [3, 'parcialmente nublado'], [48, 'niebla'], [57, 'llovizna'], [67, 'lluvia'], [77, 'nieve'], [82, 'chubascos'], [86, 'nieve'], [99, 'tormenta']];
const wtext = (c) => (WCODE.find((x) => c <= x[0]) || [0, 'variable'])[1];
const wicon = (c) => (c === 0 ? 'sun' : c <= 3 ? 'cloud-sun' : c <= 48 ? 'cloud-fog' : c <= 67 || (c >= 80 && c <= 82) ? 'cloud-rain' : c <= 77 ? 'snowflake' : 'cloud-lightning');

class Assistant {
  constructor(v) { this.v = v; this.busy = false; this.lastReply = ''; this.wcache = null; this.logs = []; }
  get core() { return this.v.core; }
  greeting() {
    const hr = new Date().getHours(), n = this.v.st.greet;
    return (hr < 6 || hr >= 21 ? 'Buenas noches' : hr < 13 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Hola') + (n ? ', ' + n : '') + '.';
  }
  async weather(force) {
    const s = this.v.st; if (!s.weather) return null;
    if (this.wcache && !force && Date.now() - this.wcache.t < 600000 && this.wcache.k === s.lat + ',' + s.lon) return this.wcache.d;
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + s.lat + '&longitude=' + s.lon + '&current=temperature_2m,weather_code&hourly=temperature_2m,precipitation_probability&timezone=auto&forecast_days=2';
    try {
      const j = requestUrl ? (await requestUrl({ url })).json : await (await fetch(url)).json();
      const d = { temp: Math.round(j.current.temperature_2m), code: j.current.weather_code, hours: j.hourly.time.map((t, i) => ({ t, temp: j.hourly.temperature_2m[i], p: j.hourly.precipitation_probability[i] })) };
      this.wcache = { t: Date.now(), k: s.lat + ',' + s.lon, d }; return d;
    } catch (e) { return null; }
  }
  async geocode(city) {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=' + encodeURIComponent(city);
    try {
      const j = requestUrl ? (await requestUrl({ url })).json : await (await fetch(url)).json(); const r = j.results && j.results[0]; if (!r) return false;
      Object.assign(this.v.st, { city: r.name, lat: r.latitude, lon: r.longitude }); this.v.save(); this.wcache = null; return true;
    } catch (e) { return false; }
  }
  rainFrom(w) {
    const now = new Date(), cur = ymd(now) + 'T' + pad(now.getHours()), hs = w.hours.filter((x) => x.t >= cur).slice(0, 24), r = hs.find((x) => x.p >= 50);
    return r ? 'lluvia desde las ' + r.t.slice(11, 16) : wtext(w.code);
  }
  async step(title, sub, ic, fn) {
    const v = this.v, ui = v.aiui, t0 = performance.now(), row = ui ? ui.addStep(title, sub, ic) : null;
    await sleep(v.reduced ? 0 : 420); let r; try { r = fn ? await fn() : null; } catch (e) { r = null; }
    const secs = (performance.now() - t0) / 1000; row && row.done(secs); v.toast(ic, title, sub, secs); v.logAction(); ui && ui.updDone(); return r;
  }
  async run(text) {
    const v = this.v; if (this.busy || !text.trim()) return; this.busy = true;
    const q = text.trim(), n = norm(q); v.aiui && v.aiui.begin(q);
    let reply = '';
    try { reply = await this.intent(q, n); } catch (e) { reply = 'Algo ha fallado: ' + e.message; }
    this.lastReply = reply; this.logs.unshift({ q, a: reply, t: new Date() }); this.logs.length = Math.min(this.logs.length, 40);
    this.busy = false; v.aiui && v.aiui.end(); v.sec && v.sec.said && v.sec.said(q, reply);
    v.aiui && v.aiui.say(reply); speak(reply, v.st.voice); v.speakToast(reply, () => v.go('ask'));
    return reply;
  }
  async intent(q, n) {
    const v = this.v, c = this.core;
    let m;
    if (/diario|journal/.test(n)) {
      await this.step('Abriendo el diario', 'hoy', 'book-open', () => { v.jDate = new Date(); v.jPart = /tarde|noche/.test(n) ? 'tarde' : /manana/.test(n) ? 'manana' : null; v.go('journal'); });
      return 'Abro el diario de hoy. Cuéntame cómo va ' + (/tarde|noche/.test(n) ? 'la tarde' : 'la mañana') + '.';
    }
    if (/(escribe|crea|crear|haz|nueva|apunta|anota).*\bnota\b/.test(n) || /^nota\b/.test(n)) {
      const plan = /plan/.test(n), tk = plan ? await c.tasks() : [];
      const title = plan ? 'Plan ' + ymd(new Date()) : ((m = q.match(/nota\s+(?:sobre|de|llamada|titulada|con)?\s*(.+)$/i)) ? cap(m[1].replace(/[.?!]+$/, '').slice(0, 60)) : 'Sin título');
      const body = plan ? '# Plan de hoy\n\n' + (tk.slice(0, 6).map((t) => '- [ ] ' + t.text).join('\n') || '- [ ] ') + '\n' : '';
      const f = await this.step('Escribiendo una nota', title, 'file-plus', () => c.newNote(title, body, ''));
      if (!f) return 'No he podido crear la nota.'; c.open(f.path); return 'Listo: he creado «' + title + '» y la he abierto.';
    }
    if ((m = n.match(/^(?:busca|buscar|encuentra|buscame)\s+(?:notas?\s+)?(?:sobre\s+|de\s+)?(.+)$/))) return this.find(m[1]);
    if ((m = n.match(/^abre\s+(?:la\s+nota\s+)?(.+)$/))) {
      const r = await this.step('Buscando la nota', m[1], 'search', () => c.search(m[1], 1));
      if (r && r[0]) { c.open(r[0].f.path); return 'Abro «' + baseName(r[0].f.path) + '».'; } return 'No encuentro ninguna nota que se llame «' + m[1] + '».';
    }
    if (/tiempo|clima|llover|llueve|temperatura|lluvia/.test(n)) {
      const w = await this.step('Consultando el tiempo', v.st.city, 'cloud-sun', () => this.weather());
      v.aiui && v.aiui.panel('weather'); if (!w) return v.st.weather ? 'No he podido consultar el tiempo ahora mismo.' : 'El tiempo está desactivado en Personalizar.';
      return 'En ' + v.st.city + ' hay ' + w.temp + ' grados, ' + this.rainFrom(w) + '.';
    }
    if (/correo|mail|email|bandeja/.test(n)) {
      const sv = v.plugin.svc, on = sv.cfg.mail.on; await this.step('Revisando tu correo', on ? 'solo lectura' : 'sin conexión', 'mail', () => (on ? sv.mailCheck() : null)); v.aiui && v.aiui.panel('inbox');
      if (!on || !sv.mail.ok) return on ? 'No he podido revisar el correo: ' + sv.mail.err + '.' : 'El correo no está conectado. Conéctalo en Conexiones.'; const l = sv.mail.msgs[0];
      return sv.mail.unseen ? 'Tienes ' + sv.mail.unseen + (sv.mail.unseen === 1 ? ' correo sin leer' : ' correos sin leer') + (l ? '. El último es de ' + l.from + ': ' + l.subject + '.' : '.') : 'No tienes correos sin leer.';
    }
    if (/musica|reproduce|canci|pon\b/.test(n)) { const t = await this.step('Abriendo la música', '', 'music', () => v.aiui && v.aiui.panel('music')); const ml = this.audioFiles(); void t; return ml.length ? 'Tienes ' + ml.length + ' pistas de audio en el vault.' : 'No hay archivos de audio en el vault. Añade un mp3 y vuelve a intentarlo.'; }
    if (/calendario|semana/.test(n)) { await this.step('Revisando el calendario', 'esta semana', 'calendar', () => v.aiui && v.aiui.panel('week')); return 'Aquí tienes tu semana.'; }
    if (/grab(a|ar|e)|micro/.test(n)) { await this.step('Grabando audio', '', 'mic', () => v.toggleRec()); return v.rec ? 'Grabando. Pulsa Detener cuando acabes.' : 'Grabación detenida.'; }
    if (/hoy|pendiente|tareas?|agenda|que tengo|que hay/.test(n)) {
      const tk = await this.step('Mirando tus tareas', 'hoy', 'check-square', () => c.tasks()) || [], today = ymd(new Date()), td = tk.filter((t) => t.due === today), rest = tk.filter((t) => t.due !== today);
      const dn = c.daily(new Date()); await this.step('Mirando el diario', dn ? 'hay nota de hoy' : 'aún sin nota de hoy', 'calendar', null);
      const pick = (td.length ? td : rest).slice(0, 3).map((t) => (t.time ? t.time + ' ' : '') + t.text);
      if (!tk.length) return 'No tienes tareas pendientes. ' + (dn ? '' : 'Y aún no hay nota diaria de hoy.');
      return (td.length ? 'Hoy tienes ' + td.length + (td.length === 1 ? ' tarea' : ' tareas') + ': ' : 'Nada con fecha de hoy; pendientes: ') + pick.join('; ') + '.';
    }
    return this.find(q);
  }
  async find(q) {
    const res = await this.step('Buscando en tus notas', q, 'search', () => this.core.search(q, 6)) || [];
    if (!res.length) return 'No he encontrado nada sobre «' + q + '». Prueba con otras palabras.';
    const names = res.slice(0, 3).map((r) => baseName(r.f.path)); if (res.length === 1) this.core.open(res[0].f.path);
    return (res.length === 1 ? 'Encontré una nota: ' : 'Encontré ' + res.length + ' notas, por ejemplo: ') + names.join(', ') + '.';
  }
  audioFiles() { return this.v.app.vault.getFiles().filter((f) => /^(mp3|m4a|ogg|wav|flac|webm|aac)$/i.test(f.extension)); }
}

// ---------- IA: orbe de partículas, satélites, widgets y paneles ----------
const SATS = [['Calendario', 'calendar', 'week'], ['Recordatorios', 'list', 'tasks'], ['Música', 'music', 'music'], ['Atajos', 'layers', 'palette'], ['Pantalla', 'monitor', 'fullscreen'],
  ['Web', 'globe', 'web'], ['Tiempo', 'cloud-sun', 'weather'], ['Personas', 'user', 'people'], ['Correo', 'mail', 'inbox'], ['Chat', 'message-circle', 'chat']];
const SAT_POS = [[-2.06, 0.66], [-1.91, 0.26], [-1.65, -0.15], [-1.28, -0.52], [-0.85, -0.87], [0.85, -0.87], [1.28, -0.52], [1.65, -0.15], [1.91, 0.26], [2.06, 0.66]];
class AiSec {
  constructor(v) { this.v = v; this.tab = 'overview'; this.panels = {}; this.talk = false; this.audio = null; this.pulse = 0; this.t0 = performance.now(); }
  get as() { return this.v.assistant; }
  mount(el) {
    const v = this.v; this.el = el; v.aiui = this;
    // pestañas
    const top = h(el, 'div', 'cb-aitop'), tabs = h(top, 'div', 'cb-tabs');
    [['overview', 'Resumen', 'layout-grid'], ['memory', 'Memoria', 'shield'], ['links', 'Conexiones', 'link'], ['activity', 'Actividad', 'activity']].forEach(([k, l, ic]) => {
      const b = btn(tabs, 'cb-tab' + (k === 'overview' ? ' is-active' : ''), null, () => this.setTab(k)); icon(b, ic, 'cb-ic-sm'); h(b, 'span', null, l); b.dataset.k = k;
    });
    const pe = btn(top, 'cb-roundbtn', null, () => v.quickNote()); pe.setAttribute('aria-label', 'Nueva nota'); icon(pe, 'pencil');
    const se = btn(top, 'cb-roundbtn', null, () => v.go('custom')); se.setAttribute('aria-label', 'Ajustes'); icon(se, 'sliders-horizontal');
    const sp = h(el, 'div', 'cb-status'); h(sp, 'i'); sp.appendChild(document.createTextNode(' Modelo local · sin API')); h(sp, 'span', 'cb-chev', '⌄');
    // escenario
    this.stage = h(el, 'div', 'cb-orbstage'); this.cv = h(this.stage, 'canvas', 'cb-canvas'); this.satEl = h(this.stage, 'div', 'cb-sats');
    this.tabBody = h(el, 'div', 'cb-tabbody'); this.tabBody.style.display = 'none';
    this.left = h(el, 'div', 'cb-leftcards'); this.now = null; this.doneCard = null;
    this.pan = h(el, 'div', 'cb-panels');
    // zona inferior
    const bot = this.bot = h(el, 'div', 'cb-aibot');
    this.talkEl = btn(bot, 'cb-talk', null, () => this.listen()); h(this.talkEl, 'i'); this.talkTxt = h(this.talkEl, 'span', null, 'Pulsa para hablar');
    this.say_ = h(bot, 'div', 'cb-say'); this.say(this.as.greeting());
    this.wrow = h(bot, 'div', 'cb-widgets'); this.buildWidgets();
    const svc = v.plugin.svc; this.un = svc.on((k) => { if (v.aiui !== this) return; k === 'mus' ? this.refreshMusic() : this.refresh(); });
    this.mt = setInterval(() => { if (v.vis && !(v.cbDoc || document).hidden && v.aiui === this) svc.musicPoll(); }, 2000); svc.musicPoll(true);
    const chips = h(bot, 'div', 'cb-chips'); SUGGEST.forEach((s) => { const c = btn(chips, 'cb-chip', null, () => this.as.run(s)); icon(c, 'sparkles', 'cb-ic-sm'); h(c, 'span', null, s); });
    const bar = h(bot, 'div', 'cb-inbar');
    const vb = btn(bar, 'cb-voice', null, () => { v.st.voice = !v.st.voice; v.save(); this.upVoice(); if (!v.st.voice) try { window.speechSynthesis.cancel(); } catch (e) { /* nada */ } });
    this.vbtn = vb; this.upVoice();
    this.inp = h(bar, 'input', 'cb-input'); this.inp.placeholder = 'Pregunta o di su nombre…'; this.inp.setAttribute('aria-label', 'Pregunta al asistente');
    this.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && this.inp.value.trim()) { const q = this.inp.value; this.inp.value = ''; this.as.run(q); } });
    const mic = btn(bar, 'cb-mic', null, () => this.listen()); mic.setAttribute('aria-label', 'Dictar'); icon(mic, 'mic');
    const doc = btn(bar, 'cb-docbtn', null, async () => { if (!this.as.lastReply) return new Notice('Aún no hay ninguna respuesta que guardar.'); const f = await v.core.newNote('Respuesta ' + ymd(new Date()) + ' ' + pad(new Date().getHours()) + pad(new Date().getMinutes()), this.as.lastReply + '\n', ''); v.core.open(f.path); });
    doc.setAttribute('aria-label', 'Guardar la última respuesta como nota'); icon(doc, 'file-text');
    // orbe
    const r = rng(21), NP = 1900; this.sph = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { const y = 1 - (i + 0.5) * 2 / NP, q = Math.sqrt(1 - y * y), a = i * 2.39996; this.sph.set([q * Math.cos(a), y, q * Math.sin(a)], i * 3); }
    this.ringsP = []; for (let k = 0; k < 9; k++) { const rad = 1.2 + k * 0.15, n = Math.round(90 + k * 34); for (let i = 0; i < n; i++) this.ringsP.push([rad, (i / n) * 6.2832 + k * 0.4, k]); }
    this.dust = []; for (let i = 0; i < 160; i++) this.dust.push([r(), r(), 0.3 + r() * 1.1, r() * 6.28]);
    this.resize(); this.refresh();
    // entrada escalonada
    if (!v.reduced) [...this.wrow.children, ...chips.children, bar].forEach((e, i) => { e.classList.add('cb-pop'); e.style.animationDelay = 0.05 + i * 0.05 + 's'; });
    this.hideT = null;
  }
  destroy() { this.v.aiui = null; clearInterval(this.mt); clearInterval(this.pTimer); this.un && this.un(); if (this.audio) { this.audio.pause(); this.audio = null; } clearTimeout(this.hideT); }
  upVoice() { const on = this.v.st.voice; this.vbtn.innerHTML = ''; icon(this.vbtn, on ? 'audio-lines' : 'volume-x', 'cb-ic-sm'); h(this.vbtn, 'span', null, on ? 'voz · Español' : 'voz apagada'); h(this.vbtn, 'span', 'cb-chev', '⌄'); }
  say(t) { const e = this.say_; e.classList.remove('cb-in'); void e.offsetWidth; e.textContent = t; e.classList.add('cb-in'); }
  said() {}
  listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { new Notice('El dictado por voz no está disponible aquí. Escribe tu pregunta.'); this.inp.focus(); return; }
    try {
      const r = new SR(); r.lang = 'es-ES'; this.talkTxt.textContent = 'Escuchando…'; this.talkEl.classList.add('is-on');
      const end = () => { this.talkTxt.textContent = 'Pulsa para hablar'; this.talkEl.classList.remove('is-on'); };
      r.onresult = (e) => { const t = e.results[0][0].transcript; this.as.run(t); }; r.onend = end; r.onerror = () => { end(); new Notice('No se pudo usar el micrófono para dictar. Escribe tu pregunta.'); }; r.start();
    } catch (e) { new Notice('No se pudo iniciar el dictado.'); }
  }
  setTab(k) {
    this.tab = k; this.el.dataset.tab = k; [...this.el.querySelectorAll('.cb-tab')].forEach((b) => b.classList.toggle('is-active', b.dataset.k === k));
    const tb = this.tabBody; tb.innerHTML = ''; tb.style.display = k === 'overview' ? 'none' : 'block'; if (k === 'overview') return;
    tb.classList.remove('cb-in'); void tb.offsetWidth; tb.classList.add('cb-in'); const c = this.v.core, m = c.model();
    const list = (title, rows) => { h(tb, 'div', 'cb-tbtitle', title); const l = h(tb, 'div', 'cb-tblist'); if (!rows.length) h(l, 'div', 'cb-empty', 'Todavía no hay nada aquí.'); rows.forEach(([a, b, p]) => { const r = btn(l, 'cb-row', null, p ? () => c.open(p) : null); h(r, 'span', 'cb-trunc', a); h(r, 'span', 'cb-mono is-dim', b); }); };
    if (k === 'memory') list('Memoria · notas recientes', c.recent(10).map((f) => [baseName(f.path), new Date(f.stat.mtime).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }), f.path]));
    if (k === 'links') ConnSec.render(tb, this.v);
    if (k === 'activity') list('Actividad del asistente', this.as.logs.slice(0, 10).map((l) => [l.q, pad(l.t.getHours()) + ':' + pad(l.t.getMinutes()), null]));
  }
  // ----- widgets -----
  buildWidgets() {
    const w = this.wrow; w.innerHTML = ''; const v = this.v;
    const mk = (cls, ic, title, tr, fn) => { const c = btn(w, 'cb-widget ' + cls, null, fn); const hd = h(c, 'div', 'cb-whead'); icon(hd, ic, 'cb-ic-sm'); h(hd, 'span', null, title); if (tr) h(hd, 'span', 'cb-wtr', tr); return h(c, 'div', 'cb-wbody'); };
    this.wTime = mk('w-time', 'cloud-sun', v.st.city, '', () => this.panel('weather')); this.wAgenda = mk('w-agenda', 'calendar', 'Agenda', '', () => this.panel('week'));
    this.wMusic = mk('w-music', 'music', 'Música', '', () => this.panel('music')); this.wMail = mk('w-mail', 'inbox', 'Bandeja', '', () => this.panel('inbox'));
    this.headers = [...w.querySelectorAll('.cb-whead')];
  }
  async refresh() {
    if (!this.wTime) return; const v = this.v, c = v.core;
    // tiempo
    const wb = this.wTime; wb.innerHTML = ''; this.headers[0].children[1].textContent = v.st.city;
    const w = await this.as.weather(); if (v.closed || v.aiui !== this) return;
    if (!v.st.weather) h(wb, 'div', 'cb-wsub', 'Tiempo desactivado'); else if (!w) h(wb, 'div', 'cb-wsub', 'Sin conexión con Open-Meteo');
    else {
      const row = h(wb, 'div', 'cb-wrow'); row.appendChild(dots(w.temp + '°', 5.4)); const now = ymd(new Date()) + 'T' + pad(new Date().getHours()), hs = w.hours.filter((x) => x.t >= now).slice(0, 24).filter((x, i) => i % 3 === 0).slice(0, 8);
      const mn = Math.min(...hs.map((x) => x.temp)), mx = Math.max(...hs.map((x) => x.temp)), NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 80 36'); s.setAttribute('class', 'cb-colchart');
      hs.forEach((x, i) => { const n = 1 + Math.round(((x.temp - mn) / Math.max(1, mx - mn)) * 5); for (let k = 0; k < 6; k++) { const ci = document.createElementNS(NS, 'circle'); ci.setAttribute('cx', 5 + i * 10); ci.setAttribute('cy', 31 - k * 5.4); ci.setAttribute('r', 1.5); ci.setAttribute('fill', k < n ? (i === 0 ? '#fbbf24' : '#fff') : 'rgba(255,255,255,.18)'); s.appendChild(ci); } });
      row.appendChild(s); h(wb, 'div', 'cb-wsub', this.as.rainFrom(w));
    }
    // agenda
    const ab = this.wAgenda; ab.innerHTML = ''; const tk = await c.tasks(), today = ymd(new Date()), td = tk.filter((t) => t.due === today), nx = (td.find((t) => t.time && t.time >= pad(new Date().getHours()) + ':' + pad(new Date().getMinutes())) || td.find((t) => !t.time) || td[0] || tk[0]);
    this.headers[1].children[1].textContent = 'Agenda'; let tr = this.headers[1].querySelector('.cb-wtr'); if (!tr) tr = h(this.headers[1], 'span', 'cb-wtr'); tr.textContent = td.length + ' hoy';
    if (!nx) { ab.appendChild(dots('--:--', 5.4)); h(ab, 'div', 'cb-wsub', 'Sin tareas pendientes'); } else { ab.appendChild(dots(nx.time || pad(new Date().getHours()) + ':' + pad(new Date().getMinutes()), 5.4)); h(ab, 'div', 'cb-wsub cb-trunc', nx.text || '(sin texto)'); }
    this.refreshMusic();
    // correo (si hay conexión) o bandeja local
    const bb = this.wMail; bb.innerHTML = ''; const ml = v.plugin.svc.mail, on = v.plugin.svc.cfg.mail.on && ml.ok; this.headers[3].children[1].textContent = on ? 'Correo' : 'Bandeja';
    if (on) { bb.appendChild(dots(String(ml.unseen), 5.4)); const last = ml.msgs[0]; h(bb, 'div', 'cb-wsub cb-trunc', ml.unseen ? 'sin leer' + (last ? ' · ' + last.from : '') : 'todo leído'); }
    else { const rec = c.recent(40).filter((f) => Date.now() - f.stat.mtime < 864e5); bb.appendChild(dots(String(rec.length || c.recent(3).length), 5.4)); h(bb, 'div', 'cb-wsub', rec.length ? 'recientes (24 h)' : 'sin cambios hoy'); }
    this.updDone();
  }
  refreshMusic() {
    const mb = this.wMusic; if (!mb) return; mb.innerHTML = ''; const au = this.as.audioFiles(), sv = this.v.plugin.svc, sm = sv.mus;
    if (sv.cfg.music.on && sm.ok) { h(mb, 'div', 'cb-wtitle cb-trunc', sm.m.title || 'Sin título'); h(mb, 'div', 'cb-wsub cb-trunc', sm.m.artist || sm.m.name); const pb = h(mb, 'span', 'cb-wplay'); icon(pb, sm.m.status === 'Playing' ? 'pause' : 'play', 'cb-ic-sm'); pb.addEventListener('click', (e) => { e.stopPropagation(); sv.musicCmd('play-pause'); }); } else if (!au.length) { h(mb, 'div', 'cb-wtitle', 'Sin audio'); h(mb, 'div', 'cb-wsub', 'Añade un mp3 al vault'); } else {
      const cur = this.track != null ? au[this.track % au.length] : au[0]; h(mb, 'div', 'cb-wtitle cb-trunc', baseName(cur.path)); h(mb, 'div', 'cb-wsub', topFolder(cur.path) || 'Vault');
      const pb = h(mb, 'span', 'cb-wplay'); icon(pb, this.audio && !this.audio.paused ? 'pause' : 'play', 'cb-ic-sm'); pb.addEventListener('click', (e) => { e.stopPropagation(); this.toggleAudio(); });
    }
    this.sysUp && this.sysUp();
  }
  // ----- orbe y satélites -----
  resize() {
    const f = this.v.fit(this.cv, this.stage); this.w = f.w; this.h = f.h; this.dpr = f.dpr;
    this.R = Math.min(this.h * 0.27, this.w * 0.14, 190); this.ox = this.w / 2; this.oy = this.h * 0.52;
    this.satEl.innerHTML = '';
    SATS.forEach(([label, ic, act], i) => {
      const [px, py] = SAT_POS[i], R = this.R * 0.8, x = this.ox + px * R, y = this.oy + py * R - R * 0.15, dx = px * R;
      const end = this.oy + R * (0.95 + 0.32 * Math.sqrt(Math.max(0, 1 - (dx / (2.6 * R)) ** 2))) - (i % 3) * 6, len = Math.max(30, end - y);
      const s = h(this.satEl, 'div', 'cb-sat'); s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.animationDelay = (i * 0.04) + 's, ' + (-i * 0.9) + 's';
      const lab = h(s, 'div', 'cb-satlabel', label), b = btn(s, 'cb-satbtn', null, () => this.action(act)); b.setAttribute('aria-label', label); icon(b, ic);
      const th = h(s, 'div', 'cb-thread'); th.style.height = len + 'px'; h(th, 'i'); void lab;
    });
    this.v.redraw();
  }
  action(a) {
    const v = this.v, c = v.core;
    if (a === 'palette') v.palette(); else if (a === 'fullscreen') { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) { new Notice('No se pudo cambiar a pantalla completa.'); } }
    else if (a === 'tasks') this.as.run('¿Qué tengo hoy?'); else if (a === 'chat') v.go('ask');
    else if (a === 'people') { const f = c.model().folders.find((x) => /personas|people|contactos/i.test(x.name)); f ? v.go('brain', { folder: f.name }) : this.as.run('busca @'); }
    else if (a === 'web') this.as.run('busca http'); else this.panel(a);
  }
  frame(now) {
    if (!this.w) return; const t = (now - this.t0) / 1000, ctx = this.cv.getContext('2d'), w = this.w, hh = this.h, R = this.R, cx = this.ox, cy = this.oy, acc = this.v.st.accent, ar = hexRgb(acc);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); ctx.clearRect(0, 0, w, hh);
    this.pulse += ((this.as.busy ? 1 : 0) - this.pulse) * 0.05;
    const br = 1 + 0.03 * Math.sin(t * 1.25) + this.pulse * 0.025 * Math.sin(t * 6);
    for (const d of this.dust) { const x = ((d[0] * w + t * 3 * d[2]) % w), y = d[1] * hh + Math.sin(t * 0.3 + d[3]) * 6; ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + 0.16 * (0.5 + 0.5 * Math.sin(t + d[3]))) + ')'; ctx.fillRect(x, y, d[2], d[2]); }
    // halo
    const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 2.2); g.addColorStop(0, 'rgba(' + ar.join(',') + ',.07)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh);
    // anillos de puntos (elipses bajo el orbe)
    const ringY = cy + R * 1.02, a0 = t * 0.06;
    for (const [rad, ang, k] of this.ringsP) {
      const a = ang + a0 * (1 + k * 0.15) * (k % 2 ? -1 : 1), x = cx + Math.cos(a) * rad * R * 1.18, y = ringY + Math.sin(a) * rad * R * 0.26 * br, back = Math.sin(a) < 0;
      const al = (back ? 0.3 : 0.95) * (1 - k * 0.09); ctx.fillStyle = 'rgba(255,255,255,' + al + ')'; const s = back ? 1.2 : 1.3 + (1 - k / 9) * 1.1; ctx.fillRect(x, y, s, s);
    }
    // esfera
    const rot = t * 0.22, cr = Math.cos(rot), sr = Math.sin(rot), tilt = 0.35, ct = Math.cos(tilt), st = Math.sin(tilt), P = this.sph, rr = R * br;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i] * cr + P[i + 2] * sr, z = -P[i] * sr + P[i + 2] * cr, y = P[i + 1] * ct - z * st, z2 = P[i + 1] * st + z * ct, f = (z2 + 1) / 2;
      const edge = 1 - Math.abs(z2); ctx.fillStyle = 'rgba(255,255,255,' + (0.12 + 0.6 * f + 0.45 * edge * edge) + ')'; const s = 1 + f * 1.3; ctx.fillRect(cx + x * rr - s / 2, cy - y * rr - s / 2, s, s);
    }
  }
  // ----- tarjetas "Ahora" y "Hecho hoy" y paneles -----
  begin(q) {
    clearTimeout(this.hideT); this.left.innerHTML = ''; this.steps = 0;
    const c = this.now = h(this.left, 'div', 'cb-card cb-in'); const hd = h(c, 'div', 'cb-chead'), ic = h(hd, 'span', 'cb-cic'); icon(ic, 'zap'); h(hd, 'span', 'cb-ctitle', 'Ahora'); this.stepCnt = h(hd, 'span', 'cb-cright', '0 pasos'); this.stepList = h(c, 'div', 'cb-steps');
    this.doneCard = h(this.left, 'div', 'cb-card cb-in'); this.doneCard.style.animationDelay = '.12s'; const dh = h(this.doneCard, 'div', 'cb-chead'), di = h(dh, 'span', 'cb-cic'); icon(di, 'activity'); h(dh, 'span', 'cb-ctitle', 'Hecho hoy'); this.doneCnt = h(dh, 'span', 'cb-cright', ''); this.bars = h(this.doneCard, 'div', 'cb-bars'); this.updDone();
    this.talkTxt.textContent = 'Trabajando…'; this.talkEl.classList.add('is-on'); void q;
  }
  addStep(title, sub, ic) {
    const r = h(this.stepList, 'div', 'cb-step cb-in'), c = h(r, 'span', 'cb-stepic'); icon(c, ic); const b = h(r, 'div', 'cb-stepb'); h(b, 'div', 'cb-steptitle', title); if (sub) h(b, 'div', 'cb-stepsub cb-trunc', sub);
    const rt = h(r, 'div', 'cb-steprt'); this.steps++; this.stepCnt.textContent = this.steps + (this.steps === 1 ? ' paso' : ' pasos');
    return { done: (s) => { const k = h(rt, 'span', 'cb-ic'); try { setIcon(k, 'check'); } catch (e) { /* nada */ } h(rt, 'span', 'cb-mono', s.toFixed(1) + ' s'); r.classList.add('is-done'); } };
  }
  end() { this.talkTxt.textContent = 'Pulsa para hablar'; this.talkEl.classList.remove('is-on'); clearTimeout(this.hideT); this.hideT = setTimeout(() => { if (this.left) { this.left.classList.add('is-out'); setTimeout(() => { if (this.left) { this.left.innerHTML = ''; this.left.classList.remove('is-out'); } this.now = this.doneCard = null; }, 400); } }, 9000); }
  updDone() {
    if (!this.bars || !this.doneCard) return; const s = this.v.st, c = s.done.d === ymd(new Date()) ? s.done.c : [], hr = new Date().getHours(); this.bars.innerHTML = ''; let tot = 0; c.forEach((x) => { tot += x || 0; });
    const max = Math.max(1, ...c.map((x) => x || 0)); this.doneCnt.textContent = tot + (tot === 1 ? ' acción' : ' acciones');
    for (let i = hr - 7; i <= hr; i++) { const n = c[i] || 0, col = h(this.bars, 'div', 'cb-bar'), b = h(col, 'i'); b.style.height = n ? 8 + (n / max) * 60 + 'px' : '3px'; if (n && i === hr) b.classList.add('is-hot'); h(col, 'span', 'cb-mono', i >= 0 ? String(i) : ''); }
  }
  panel(kind) {
    const v = this.v, c = v.core; if (kind === 'tasks') return this.as.run('¿Qué tengo hoy?'); if (kind === 'chat') return v.go('ask');
    if (this.panels[kind]) { this.closePanel(kind); return; }
    const spec = { weather: ['cloud-sun', 'Tiempo', v.st.city], week: ['calendar', 'Semana', 'tareas y notas diarias'], music: ['music', 'Música', 'reproductor'], inbox: v.plugin.svc.mail.ok && v.plugin.svc.cfg.mail.on ? ['inbox', 'Correo', v.plugin.svc.mail.unseen + ' sin leer · ' + PRESETS[v.plugin.svc.cfg.mail.preset].name] : ['inbox', 'Bandeja', 'notas recientes'] }[kind]; if (!spec) return;
    const p = h(this.pan, 'div', 'cb-panel cb-slide'), hd = h(p, 'div', 'cb-phead'), ic = h(hd, 'span', 'cb-cic'); icon(ic, spec[0]); const tt = h(hd, 'div', 'cb-ptt'); h(tt, 'div', 'cb-ptitle', spec[1]); h(tt, 'div', 'cb-psub', spec[2]);
    const x = btn(hd, 'cb-iconbtn', null, () => this.closePanel(kind)); x.setAttribute('aria-label', 'Cerrar'); icon(x, 'x'); const body = h(p, 'div', 'cb-pbody'); this.panels[kind] = p;
    while (this.pan.children.length > 2) { const k = Object.keys(this.panels)[0]; this.closePanel(k, true); }
    this.el.classList.add('has-panels'); this['p_' + kind](body, p);
  }
  closePanel(k, now) { const p = this.panels[k]; if (!p) return; delete this.panels[k]; p.classList.add('is-out'); setTimeout(() => p.remove(), now ? 0 : 260); if (!Object.keys(this.panels).length) this.el.classList.remove('has-panels'); if (k === 'music') { clearInterval(this.pTimer); this.sysUp = null; } }
  async p_weather(b) {
    h(b, 'div', 'cb-wsub', 'Cargando…'); const w = await this.as.weather(); b.innerHTML = '';
    if (!w) return void h(b, 'div', 'cb-empty', this.v.st.weather ? 'No se pudo consultar Open-Meteo.' : 'El tiempo está desactivado en Personalizar.');
    const row = h(b, 'div', 'cb-wrow'); row.appendChild(dots(w.temp + '°', 7)); const tx = h(row, 'div'); h(tx, 'div', 'cb-ptitle', cap(wtext(w.code))); h(tx, 'div', 'cb-psub', this.as.rainFrom(w));
    const now = ymd(new Date()) + 'T' + pad(new Date().getHours()), hs = w.hours.filter((x) => x.t >= now).slice(0, 24); if (!hs.length) return;
    const mn = Math.min(...hs.map((x) => x.temp)) - 1, mx = Math.max(...hs.map((x) => x.temp)) + 1, NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 300 110'); s.setAttribute('class', 'cb-chart');
    const pts = hs.map((x, i) => [8 + (i / (hs.length - 1)) * 284, 90 - ((x.temp - mn) / (mx - mn)) * 70]);
    const pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', 'M' + pts.map((p) => p.join(',')).join(' L')); pa.setAttribute('class', 'cb-line'); s.appendChild(pa);
    const ar = document.createElementNS(NS, 'path'); ar.setAttribute('d', 'M' + pts.map((p) => p.join(',')).join(' L') + ' L292,100 L8,100 Z'); ar.setAttribute('class', 'cb-area'); s.insertBefore(ar, pa);
    hs.forEach((x, i) => { if (i % 4) return; const t = document.createElementNS(NS, 'text'); t.setAttribute('x', pts[i][0]); t.setAttribute('y', 106); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'cb-axis'); t.textContent = x.t.slice(11, 13); s.appendChild(t); const tp = document.createElementNS(NS, 'text'); tp.setAttribute('x', pts[i][0]); tp.setAttribute('y', pts[i][1] - 7); tp.setAttribute('text-anchor', 'middle'); tp.setAttribute('class', 'cb-axis cb-axis-t'); tp.textContent = Math.round(x.temp) + '°'; s.appendChild(tp); });
    b.appendChild(s);
  }
  async p_week(b) {
    const c = this.v.core, tk = await c.tasks(), today = new Date(), g = h(b, 'div', 'cb-weekgrid');
    for (let i = 0; i < 7; i++) {
      const d = addDays(today, i), k = ymd(d), col = h(g, 'div', 'cb-wday' + (i === 0 ? ' is-today' : '')); h(col, 'div', 'cb-wdn', cap(DAYS[d.getDay()]).slice(0, 3)); h(col, 'div', 'cb-wdd', String(d.getDate()));
      const f = c.daily(d); if (f) { const e = btn(col, 'cb-wev', 'Diario', () => c.open(f.path)); e.title = 'Abrir nota diaria'; }
      tk.filter((t) => t.due === k).slice(0, 3).forEach((t) => { const e = btn(col, 'cb-wev is-task', t.time ? t.time + ' ' + t.text : t.text, t.f ? () => c.open(t.f.path) : null); e.title = t.text; });
    }
  }
  p_inbox(b) {
    const sv = this.v.plugin.svc, ml = sv.mail;
    if (sv.cfg.mail.on && ml.ok) {
      const l = h(b, 'div', 'cb-tblist'), web = sv.mailWeb(); if (!ml.msgs.length) h(l, 'div', 'cb-empty', 'La bandeja de entrada está vacía.');
      ml.msgs.forEach((m) => { const r = btn(l, 'cb-inrow', null, () => (web ? window.open(web) : new Notice('Este servidor no tiene página web asociada.'))); const d = h(r, 'span', 'cb-dot'); d.style.background = m.unseen ? '#fff' : 'rgba(255,255,255,.2)'; const tx = h(r, 'div', 'cb-intx'); h(tx, 'div', 'cb-inn cb-trunc', m.from); h(tx, 'div', 'cb-ins cb-trunc', m.subject); h(r, 'span', 'cb-mono is-dim', m.date ? (ymd(m.date) === ymd(new Date()) ? pad(m.date.getHours()) + ':' + pad(m.date.getMinutes()) : m.date.getDate() + ' ' + MONTHS[m.date.getMonth()].slice(0, 3)) : ''); });
      return;
    }
    const c = this.v.core, l = h(b, 'div', 'cb-tblist'), rec = c.recent(8); if (!rec.length) h(l, 'div', 'cb-empty', 'Aún no hay notas.');
    rec.forEach((f) => { const r = btn(l, 'cb-inrow', null, () => c.open(f.path)); const d = h(r, 'span', 'cb-dot'); d.style.background = '#fff'; const tx = h(r, 'div', 'cb-intx'); h(tx, 'div', 'cb-inn cb-trunc', baseName(f.path)); h(tx, 'div', 'cb-ins cb-trunc', topFolder(f.path) || 'Raíz'); h(r, 'span', 'cb-mono is-dim', new Date(f.stat.mtime).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })); });
  }
  p_sys(b) {
    const sv = this.v.plugin.svc, disc = h(b, 'div', 'cb-player'), dk = h(disc, 'div', 'cb-disc'); h(dk, 'i'); const tx = h(disc, 'div'), tt = h(tx, 'div', 'cb-ptitle cb-big'), ar = h(tx, 'div', 'cb-psub'), al = h(tx, 'div', 'cb-psub is-dim');
    const pr = h(b, 'div', 'cb-prog'), tl = h(pr, 'span', 'cb-mono', '0:00'), bar = h(pr, 'div', 'cb-pbar'), fill = h(bar, 'i'), tr = h(pr, 'span', 'cb-mono', '0:00');
    const ct = h(b, 'div', 'cb-pctl'), pv = btn(ct, 'cb-iconbtn', null, () => sv.musicCmd('previous')), pl = btn(ct, 'cb-playbig', null, () => sv.musicCmd('play-pause')), nx = btn(ct, 'cb-iconbtn', null, () => sv.musicCmd('next'));
    pv.setAttribute('aria-label', 'Anterior'); nx.setAttribute('aria-label', 'Siguiente'); icon(pv, 'skip-back'); icon(nx, 'skip-forward');
    const vol = h(b, 'div', 'cb-vol'); icon(vol, 'volume-2', 'cb-ic-sm'); const vi = h(vol, 'input'); vi.type = 'range'; vi.min = 0; vi.max = 100; vi.setAttribute('aria-label', 'Volumen'); vi.addEventListener('input', () => sv.musicSet('volume', vi.value / 100));
    const sel = h(b, 'select', 'cb-text cb-plsel'); sel.setAttribute('aria-label', 'Reproductor'); sel.style.display = 'none'; sel.addEventListener('change', () => { sv.cfg.music.player = sel.value; this.v.plugin.save(); sv.musicPoll(); });
    const fmt = (s) => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60)); let len = 0;
    bar.addEventListener('click', (e) => { if (len) { const r = bar.getBoundingClientRect(); sv.musicSet('position', ((e.clientX - r.left) / r.width) * len); } });
    this.sysUp = () => {
      const m = sv.mus.m; if (!m) return; tt.textContent = m.title || 'Sin título'; ar.textContent = m.artist; al.textContent = m.album || m.name; len = m.len; tl.textContent = fmt(m.pos); tr.textContent = fmt(m.len); fill.style.width = (m.len ? Math.min(100, (m.pos / m.len) * 100) : 0) + '%';
      const p = m.status === 'Playing'; if (pl.dataset.p !== String(p)) { pl.dataset.p = String(p); pl.innerHTML = ''; icon(pl, p ? 'pause' : 'play'); } if ((vi.doc || document).activeElement !== vi) vi.value = Math.round(m.vol * 100);
      dk.style.backgroundImage = /^https:/.test(m.art) ? 'url("' + m.art.replace(/"/g, '%22') + '")' : ''; dk.classList.toggle('is-spin', p);
      const pls = sv.mus.players; if (pls.length > 1) { sel.style.display = ''; if (sel.options.length !== pls.length + 1) { sel.innerHTML = ''; ['', ...pls].forEach((x) => { const o = h(sel, 'option', null, x || 'Automático'); o.value = x; }); } sel.value = sv.cfg.music.player || ''; }
    };
    this.sysUp(); sv.musicPoll(true);
  }
  p_music(b) {
    const v = this.v, au = this.as.audioFiles(); if (v.plugin.svc.cfg.music.on && v.plugin.svc.mus.ok) return this.p_sys(b); if (!au.length) { h(b, 'div', 'cb-empty', 'No hay archivos de audio (mp3, m4a, ogg, wav) en el vault. Las grabaciones de Cerebro también aparecen aquí.'); return; }
    this.track = this.track || 0; const t = au[this.track % au.length], disc = h(b, 'div', 'cb-player'), dk = h(disc, 'div', 'cb-disc'); h(dk, 'i'); const tx = h(disc, 'div');
    h(tx, 'div', 'cb-ptitle cb-big', baseName(t.path)); h(tx, 'div', 'cb-psub', topFolder(t.path) || 'Vault'); h(tx, 'div', 'cb-psub is-dim', t.extension.toUpperCase());
    const pr = h(b, 'div', 'cb-prog'); const tl = h(pr, 'span', 'cb-mono', '0:00'), bar = h(pr, 'div', 'cb-pbar'), fill = h(bar, 'i'), tr = h(pr, 'span', 'cb-mono', '0:00');
    const ct = h(b, 'div', 'cb-pctl'); const pv = btn(ct, 'cb-iconbtn', null, () => this.skip(-1)), pl = btn(ct, 'cb-playbig', null, () => this.toggleAudio()), nx = btn(ct, 'cb-iconbtn', null, () => this.skip(1));
    icon(pv, 'skip-back'); icon(nx, 'skip-forward'); this.plBtn = pl; const vol = h(b, 'div', 'cb-vol'); icon(vol, 'volume-2', 'cb-ic-sm'); const vi = h(vol, 'input'); vi.type = 'range'; vi.min = 0; vi.max = 100; vi.value = 60; vi.setAttribute('aria-label', 'Volumen');
    vi.addEventListener('input', () => { if (this.audio) this.audio.volume = vi.value / 100; this.vol = vi.value / 100; }); this.vol = 0.6;
    const fmt = (s) => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));
    bar.addEventListener('click', (e) => { if (this.audio && this.audio.duration) { const r = bar.getBoundingClientRect(); this.audio.currentTime = ((e.clientX - r.left) / r.width) * this.audio.duration; } });
    this.pTimer = setInterval(() => { const a = this.audio; if (!a) return; tl.textContent = fmt(a.currentTime || 0); tr.textContent = fmt(a.duration || 0); fill.style.width = (a.duration ? (a.currentTime / a.duration) * 100 : 0) + '%'; this.updPlay(); }, 400);
    this.updPlay(); void v;
  }
  updPlay() { if (!this.plBtn) return; const pl = !!(this.audio && !this.audio.paused); if (this.plBtn.dataset.p !== String(pl)) { this.plBtn.dataset.p = String(pl); this.plBtn.innerHTML = ''; icon(this.plBtn, pl ? 'pause' : 'play'); } }
  skip(d) { const n = this.as.audioFiles().length; if (!n) return; this.track = ((this.track || 0) + d + n) % n; const was = this.audio && !this.audio.paused; if (this.audio) { this.audio.pause(); this.audio = null; } if (was) this.toggleAudio(); const p = this.panels.music; if (p) { const b = p.querySelector('.cb-pbody'); b.innerHTML = ''; this.p_music(b); } this.refresh(); }
  toggleAudio() {
    const au = this.as.audioFiles(); if (!au.length) return new Notice('No hay audio en el vault.');
    if (!this.audio) { const f = au[(this.track || 0) % au.length]; this.audio = new Audio(this.v.app.vault.getResourcePath(f)); this.audio.volume = this.vol == null ? 0.6 : this.vol; this.audio.addEventListener('ended', () => this.skip(1)); this.audio.addEventListener('error', () => new Notice('No se pudo reproducir ' + baseName(f.path))); }
    this.audio.paused ? this.audio.play().catch(() => new Notice('El navegador bloqueó la reproducción.')) : this.audio.pause(); setTimeout(() => { this.updPlay(); this.refresh(); }, 80);
  }
}

// ---------- Diario ----------
class JournalSec {
  constructor(v) { this.v = v; this.timer = 0; }
  get d() { return this.v.jDate; }
  mount(el) { this.el = el; const v = this.v; this.part = v.jPart || (new Date().getHours() < 15 ? 'manana' : 'tarde'); v.jPart = null; this.card = h(el, 'div', 'cb-jcard'); this.render(); }
  destroy() { clearTimeout(this.timer); this.flush(); }
  again() { this.part = this.v.jPart || this.part; this.v.jPart = null; this.render(); }
  refresh() { this.side(); }
  flush() { if (this.pend) { clearTimeout(this.timer); const p = this.pend; this.pend = null; this.v.core.saveJournal(p.d, p.part, p.val).catch((e) => new Notice('No se pudo guardar el diario: ' + e.message)); } }
  render() {
    this.flush(); const v = this.v, d = this.d, card = this.card, c = v.core; card.innerHTML = '';
    this.val = c.readJournal(d, this.part); const main = h(card, 'div', 'cb-jmain'); this.right = h(card, 'div', 'cb-jside');
    const today = ymd(d) === ymd(new Date()), head = h(main, 'div', 'cb-jhead'), hl = h(head, 'div');
    h(hl, 'div', 'cb-jkick', (today ? 'Hoy' : cap(DAYS[d.getDay()]) + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '')) + ' · ' + DAYS[d.getDay()]);
    h(hl, 'div', 'cb-jdate', d.getDate() + ' de ' + MONTHS[d.getMonth()]);
    const nav = h(head, 'div', 'cb-jnav'); const pv = btn(nav, 'cb-iconbtn', null, () => { v.jDate = addDays(d, -1); this.render(); }), nx = btn(nav, 'cb-iconbtn', null, () => { v.jDate = addDays(d, 1); this.render(); }), x = btn(nav, 'cb-iconbtn', null, () => v.go('home'));
    pv.setAttribute('aria-label', 'Día anterior'); nx.setAttribute('aria-label', 'Día siguiente'); x.setAttribute('aria-label', 'Cerrar'); icon(pv, 'chevron-left'); icon(nx, 'chevron-right'); icon(x, 'x');
    const q = QUOTES[(Math.floor(d / 864e5) + 7) % QUOTES.length], qe = h(main, 'blockquote', 'cb-jquote'); h(qe, 'p', null, q[0]); h(qe, 'cite', null, q[1]);
    const tabs = h(main, 'div', 'cb-jtabs');
    [['manana', 'Mañana', 'sun'], ['tarde', 'Tarde', 'moon']].forEach(([k, l, ic]) => { const t = btn(tabs, 'cb-jtab' + (k === this.part ? ' is-active' : ''), null, () => { this.part = k; this.render(); }); icon(t, ic, 'cb-ic-sm'); h(t, 'span', null, l); });
    const box = h(main, 'div', 'cb-jbox cb-in'), top = h(box, 'div', 'cb-jmood');
    this.ring = h(top, 'div', 'cb-jring'); this.ringDot = h(this.ring, 'i'); const sl = h(top, 'div', 'cb-jslide');
    h(sl, 'div', 'cb-jq', '¿Cómo describirías tu día?'); h(sl, 'div', 'cb-jhelp', 'Desliza por la línea, de un día pesado a uno brillante');
    const inp = h(sl, 'input', 'cb-range'); inp.type = 'range'; inp.min = 0; inp.max = 100; inp.value = this.val.animo; inp.setAttribute('aria-label', 'Estado de ánimo');
    const lb = h(sl, 'div', 'cb-jlabels'); h(lb, 'span', null, 'Un día pesado'); h(lb, 'span', null, 'Un día brillante');
    inp.addEventListener('input', () => { this.val.animo = +inp.value; this.val.set = true; this.paintMood(inp); this.queue(); }); this.paintMood(inp);
    h(box, 'div', 'cb-jq cb-jq2', '¿Qué describe mejor este sentimiento?'); const eg = h(box, 'div', 'cb-chips2'); let more = false;
    const drawE = () => { eg.innerHTML = ''; (more ? EMOTIONS.concat(MORE_EMO) : EMOTIONS).forEach((e) => this.chip(eg, e, this.val.emociones)); const m = btn(eg, 'cb-chip2 is-ghost', more ? 'Mostrar menos ‹' : 'Mostrar más ›', () => { more = !more; drawE(); }); void m; };
    drawE();
    h(box, 'div', 'cb-jq cb-jq2', '¿Qué te influye más?'); const ig = h(box, 'div', 'cb-chips2'); INFLU.forEach((e) => this.chip(ig, e, this.val.influencias));
    this.side();
  }
  chip(p, label, arr) {
    const b = btn(p, 'cb-chip2' + (arr.includes(label) ? ' is-on' : ''), label); b.setAttribute('aria-pressed', arr.includes(label));
    b.addEventListener('click', () => { const i = arr.indexOf(label); i < 0 ? arr.push(label) : arr.splice(i, 1); b.classList.toggle('is-on', i < 0); b.setAttribute('aria-pressed', i < 0); this.queue(); });
  }
  paintMood(inp) { const a = this.val.animo, col = moodColor(a); inp.style.setProperty('--p', a + '%'); inp.style.setProperty('--mc', col); this.ringDot.style.background = col; this.ringDot.style.transform = 'scale(' + (0.15 + a / 100 * 0.85) + ')'; this.ringDot.style.boxShadow = '0 0 ' + (10 + a * 0.5) + 'px ' + col; }
  queue() { clearTimeout(this.timer); this.pend = { d: new Date(this.d), part: this.part, val: { animo: this.val.animo, emociones: this.val.emociones.slice(), influencias: this.val.influencias.slice() } }; this.timer = setTimeout(() => { this.flush(); setTimeout(() => this.v.changed(), 200); }, 600); }
  async side() {
    const v = this.v, c = v.core, r = this.right; if (!r) return; const st = c.journalStats(this.d); r.innerHTML = '';
    const sec = (t) => { const s = h(r, 'section', 'cb-jsec'); h(s, 'div', 'cb-jh', t); return s; };
    let s = sec('Racha'); const big = h(s, 'div', 'cb-jstreak'); big.appendChild(dots(String(st.streak), 10)); h(big, 'span', 'cb-psub', st.streak === 1 ? 'día' : 'días');
    const row = h(s, 'div', 'cb-dotrow'); st.days.forEach((x, i) => { const dd = h(row, 'i', x.has ? 'is-on' : ''); if (i === 29) dd.classList.add('is-last'); });
    const cap2 = h(s, 'div', 'cb-jcap'); h(cap2, 'span', null, 'hace 30 días'); h(cap2, 'span', null, 'hoy'); h(s, 'div', 'cb-jcap2', 'Más larga ' + st.best + ' · ' + st.month + (st.month === 1 ? ' entrada' : ' entradas') + ' este mes');
    s = sec('Ánimo · últimos 30 días'); const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 270 76'); sv.setAttribute('class', 'cb-moodchart');
    [['alto', 8], ['bajo', 66]].forEach(([l, y]) => { const t = document.createElementNS(NS, 'text'); t.setAttribute('x', 0); t.setAttribute('y', y); t.setAttribute('class', 'cb-axis'); t.textContent = l; sv.appendChild(t); });
    st.days.forEach((x, i) => { if (x.mood == null) return; const ci = document.createElementNS(NS, 'circle'); ci.setAttribute('cx', 30 + i * 8); ci.setAttribute('cy', 66 - (x.mood / 100) * 56); ci.setAttribute('r', 3); ci.setAttribute('fill', moodColor(x.mood)); sv.appendChild(ci); });
    s.appendChild(sv); const last = [...st.days].reverse().find((x) => x.mood != null); const lc = h(s, 'div', 'cb-jcap2', 'Último registro: '); if (last) { const w = last.mood > 66 ? 'Genial' : last.mood > 33 ? 'Normal' : 'Pesado'; const b = h(lc, 'b', null, w); b.style.color = moodColor(last.mood); } else lc.textContent = 'Aún sin registros de ánimo';
    s = sec('Lo que más has sentido'); if (!st.top.length) h(s, 'div', 'cb-empty', 'Elige emociones para verlas aquí.'); const mx = Math.max(1, ...st.top.map((t) => t[1]));
    st.top.forEach(([name, n]) => { const rw = h(s, 'div', 'cb-felt'); h(rw, 'span', null, name.toLowerCase()); const dr = h(rw, 'span', 'cb-feltdots'); for (let i = 0; i < 10; i++) h(dr, 'i', i < Math.ceil((n / mx) * 10) ? 'is-on' : ''); h(rw, 'span', 'cb-mono is-dim', n + '×'); });
    s = sec('Hace una semana'); const wk = addDays(this.d, -7), wf = c.daily(wk);
    if (!wf) h(s, 'div', 'cb-empty', 'No hay entrada de ese día.'); else {
      let txt = ''; try { txt = (await v.app.vault.cachedRead(wf)).replace(/^---[\s\S]*?---\s*/, '').replace(/^#.*\n/gm, '').trim().slice(0, 140); } catch (e) { /* nada */ }
      if (v.closed || this.right !== r) return; h(s, 'div', 'cb-jcap2', cap(DAYS[wk.getDay()]) + ' ' + wk.getDate() + ' de ' + MONTHS[wk.getMonth()]); if (txt) h(s, 'div', 'cb-jweek', txt); btn(s, 'cb-link', 'Leer →', () => c.open(wf.path));
    }
  }
}

// ---------- Inicio ----------
class HomeSec {
  constructor(v) { this.v = v; }
  mount(el) { this.el = el; this.wrap = h(el, 'div', 'cb-scroll'); this.build(); }
  refresh() { this.build(); }
  async build() {
    const v = this.v, c = v.core, m = c.model(), w = this.wrap; w.innerHTML = '';
    const now = new Date(), hd = h(w, 'div', 'cb-ptop'); h(hd, 'div', 'cb-bigtitle', v.assistant.greeting()); h(hd, 'div', 'cb-psub', cap(DAYS[now.getDay()]) + ', ' + now.getDate() + ' de ' + MONTHS[now.getMonth()]);
    const st = c.journalStats(now), row = h(w, 'div', 'cb-stats');
    const stat = (t, big, sub, go) => { const k = btn(row, 'cb-widget cb-pop', null, go); h(k, 'div', 'cb-whead', t); const b = h(k, 'div', 'cb-wbody'); b.appendChild(dots(String(big), 5.4)); h(b, 'div', 'cb-wsub', sub); k.style.animationDelay = row.children.length * 0.07 + 's'; };
    stat('Notas', m.files.length, 'en ' + m.folders.length + ' carpetas', () => v.go('notes')); stat('Enlaces', m.nLinks, 'entre tus notas', () => v.go('brain')); stat('Racha', st.streak, st.streak === 1 ? 'día de diario' : 'días de diario', () => v.go('journal')); stat('Hoy', ymd(now).slice(8), MONTHS[now.getMonth()], () => v.go('calendar'));
    const cols = h(w, 'div', 'cb-cols2'), a = h(cols, 'section', 'cb-gcard cb-pop'), b = h(cols, 'section', 'cb-gcard cb-pop'), cc = h(cols, 'section', 'cb-gcard cb-pop'); b.style.animationDelay = '.1s'; cc.style.animationDelay = '.2s';
    h(a, 'div', 'cb-jh', 'Recientes'); c.recent(7).forEach((f) => { const r = btn(a, 'cb-row', null, () => c.open(f.path)); h(r, 'span', 'cb-trunc', baseName(f.path)); h(r, 'span', 'cb-mono is-dim', topFolder(f.path)); });
    if (!m.files.length) h(a, 'div', 'cb-empty', 'Aún no hay notas.');
    h(b, 'div', 'cb-jh', 'Tareas pendientes'); const tk = await c.tasks(); if (v.closed || this.wrap !== w) return;
    if (!tk.length) h(b, 'div', 'cb-empty', 'Sin tareas pendientes.'); tk.slice(0, 7).forEach((t) => { const r = btn(b, 'cb-row', null, t.f ? () => c.open(t.f.path) : null); h(r, 'span', 'cb-trunc', t.text || '(sin texto)'); h(r, 'span', 'cb-mono is-dim', t.time || t.due.slice(5)); });
    h(cc, 'div', 'cb-jh', 'Carpetas'); const mx = Math.max(1, ...m.folders.map((f) => f.n)); m.folders.slice(0, 9).forEach((f) => { const r = btn(cc, 'cb-bar-row', null, () => v.go('brain', { folder: f.name })); const d = h(r, 'span', 'cb-dot'); d.style.background = f.color; d.style.color = f.color; h(r, 'span', 'cb-trunc', f.name); const tr = h(r, 'span', 'cb-track'), i = h(tr, 'i'); i.style.width = (f.n / mx) * 100 + '%'; i.style.background = f.color; h(r, 'span', 'cb-mono is-dim', String(f.n)); });
  }
}

// ---------- Notas ----------
class NotesSec {
  constructor(v) { this.v = v; this.folder = null; this.q = ''; this.lim = 80; }
  mount(el) { this.el = el; const w = h(el, 'div', 'cb-scroll'); const hd = h(w, 'div', 'cb-ptop'); h(hd, 'div', 'cb-bigtitle', 'Notas'); this.chips = h(w, 'div', 'cb-chips2'); const s = h(w, 'input', 'cb-bigsearch'); s.placeholder = 'Filtrar por nombre…'; s.setAttribute('aria-label', 'Filtrar notas'); s.addEventListener('input', () => { this.q = s.value.toLowerCase(); this.lim = 80; this.list(); }); this.listEl = h(w, 'div', 'cb-nlist'); this.refresh(); }
  refresh() {
    const m = this.v.core.model(); this.chips.innerHTML = '';
    const mk = (label, f, col) => { const b = btn(this.chips, 'cb-chip2' + (this.folder === f ? ' is-on' : ''), null, () => { this.folder = f; this.lim = 80; this.refresh(); }); if (col) { const d = h(b, 'span', 'cb-dot'); d.style.background = col; d.style.color = col; } h(b, 'span', null, label); };
    mk('Todas', null); m.folders.forEach((f) => mk(f.name, f.name, f.color)); this.list();
  }
  list() {
    const c = this.v.core, m = c.model(), l = this.listEl; l.innerHTML = '';
    const fs = m.files.filter((f) => (!this.folder || topFolder(f.path) === this.folder) && (!this.q || f.path.toLowerCase().includes(this.q))).sort((a, b) => b.stat.mtime - a.stat.mtime);
    if (!fs.length) h(l, 'div', 'cb-empty cb-pad', 'No hay notas con ese filtro.');
    fs.slice(0, this.lim).forEach((f) => {
      const r = h(l, 'div', 'cb-nrow'), o = btn(r, 'cb-nopen', null, () => c.open(f.path)), fo = m.fi[topFolder(f.path)], d = h(o, 'span', 'cb-dot'); if (fo) { d.style.background = fo.color; d.style.color = fo.color; }
      h(o, 'span', 'cb-trunc', baseName(f.path)); h(o, 'span', 'cb-mono is-dim', new Date(f.stat.mtime).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
      const pinned = this.v.st.pinned.includes(f.path), p = btn(r, 'cb-iconbtn' + (pinned ? ' is-on' : ''), null, () => { const a = this.v.st.pinned, i = a.indexOf(f.path); i < 0 ? a.push(f.path) : a.splice(i, 1); this.v.save(); this.v.updSide(); this.list(); }); p.setAttribute('aria-label', pinned ? 'Quitar de fijadas' : 'Fijar nota'); icon(p, 'pin');
    });
    if (fs.length > this.lim) btn(l, 'cb-link cb-pad', 'Mostrar más (' + (fs.length - this.lim) + ')', () => { this.lim += 120; this.list(); });
  }
}

// ---------- Calendario ----------
class CalendarSec {
  constructor(v) { this.v = v; this.m = new Date(); this.m.setDate(1); }
  mount(el) { this.el = el; this.wrap = h(el, 'div', 'cb-scroll'); this.build(); }
  refresh() { this.build(); }
  build() {
    const v = this.v, c = v.core, w = this.wrap, m = this.m; w.innerHTML = '';
    const hd = h(w, 'div', 'cb-ptop cb-flex'), t = h(hd, 'div'); h(t, 'div', 'cb-bigtitle', cap(MONTHS[m.getMonth()]) + ' ' + m.getFullYear()); h(t, 'div', 'cb-psub', 'Las notas diarias aparecen marcadas');
    const nv = h(hd, 'div', 'cb-jnav'), pv = btn(nv, 'cb-iconbtn', null, () => { m.setMonth(m.getMonth() - 1); this.build(); }), td = btn(nv, 'cb-chip2', 'Hoy', () => { this.m = new Date(); this.m.setDate(1); this.build(); }), nx = btn(nv, 'cb-iconbtn', null, () => { m.setMonth(m.getMonth() + 1); this.build(); });
    pv.setAttribute('aria-label', 'Mes anterior'); nx.setAttribute('aria-label', 'Mes siguiente'); icon(pv, 'chevron-left'); icon(nx, 'chevron-right');
    const g = h(w, 'div', 'cb-cal'); ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((d) => h(g, 'div', 'cb-calh', d));
    const first = (m.getDay() + 6) % 7, n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), today = ymd(new Date());
    for (let i = 0; i < first; i++) h(g, 'div', 'cb-calc is-blank');
    for (let d = 1; d <= n; d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d), f = c.daily(dt), fm = c.fm(f), mood = fm.animo, cell = btn(g, 'cb-calc' + (ymd(dt) === today ? ' is-today' : '') + (f ? ' has' : ''), null, () => { v.jDate = dt; v.go('journal'); });
      h(cell, 'span', 'cb-caln', String(d)); if (f) { const dot = h(cell, 'i'); if (mood !== '' && mood != null && !isNaN(+mood)) dot.style.background = moodColor(+mood); }
      cell.setAttribute('aria-label', d + ' de ' + MONTHS[m.getMonth()] + (f ? ', con nota diaria' : ''));
    }
  }
}

// ---------- Hoy ----------
class TodaySec {
  constructor(v) { this.v = v; }
  mount(el) { this.el = el; this.wrap = h(el, 'div', 'cb-scroll'); this.build(); }
  refresh() { this.build(); }
  async build() {
    const v = this.v, c = v.core, w = this.wrap, now = new Date(); w.innerHTML = '';
    const hd = h(w, 'div', 'cb-ptop'); h(hd, 'div', 'cb-bigtitle', 'Hoy'); h(hd, 'div', 'cb-psub', cap(DAYS[now.getDay()]) + ', ' + now.getDate() + ' de ' + MONTHS[now.getMonth()]);
    const cols = h(w, 'div', 'cb-cols2 is-two'), a = h(cols, 'section', 'cb-gcard cb-pop'), b = h(cols, 'section', 'cb-gcard cb-pop'); b.style.animationDelay = '.1s';
    h(a, 'div', 'cb-jh', 'Nota diaria'); const f = c.daily(now);
    if (!f) { h(a, 'div', 'cb-empty', 'Aún no hay nota diaria de hoy.'); btn(a, 'cb-btn', 'Crear la nota de hoy', async () => { const n = await c.ensureDaily(now); c.open(n.path); this.build(); }); }
    else { let t = ''; try { t = (await v.app.vault.cachedRead(f)).replace(/^---[\s\S]*?---\s*/, '').trim(); } catch (e) { /* nada */ } if (v.closed || this.wrap !== w) return; h(a, 'pre', 'cb-pre', t.slice(0, 700) || '(la nota está vacía)'); const r = h(a, 'div', 'cb-btnrow'); btn(r, 'cb-btn', 'Abrir nota diaria', () => c.open(f.path)); btn(r, 'cb-btn is-ghost', 'Hacer el diario', () => { v.jDate = now; v.go('journal'); }); }
    h(b, 'div', 'cb-jh', 'Tareas'); const tk = await c.tasks(), today = ymd(now); if (v.closed || this.wrap !== w) return;
    const own = tk.filter((t) => t.due === today), list = own.length ? own : tk.slice(0, 10); if (!own.length && tk.length) h(b, 'div', 'cb-psub', 'Nada con fecha de hoy; estas son tus pendientes:');
    if (!list.length) h(b, 'div', 'cb-empty', 'Sin tareas pendientes.');
    list.slice(0, 12).forEach((t) => { const r = h(b, 'div', 'cb-task'), k = btn(r, 'cb-check' + (t.ev ? ' is-ev' : ''), null, t.ev ? null : async () => { k.classList.add('is-on'); await c.toggleTask(t); v.logAction(); setTimeout(() => this.build(), 350); }); k.setAttribute('aria-label', 'Completar tarea'); const o = btn(r, 'cb-nopen', null, t.f ? () => c.open(t.f.path) : null); h(o, 'span', 'cb-trunc', t.text || '(sin texto)'); if (t.time) h(o, 'span', 'cb-mono is-dim', t.time); });
    const add = h(b, 'input', 'cb-bigsearch'); add.placeholder = 'Añadir tarea a la nota diaria y pulsar Enter…'; add.setAttribute('aria-label', 'Nueva tarea');
    add.addEventListener('keydown', async (e) => { if (e.key !== 'Enter' || !add.value.trim()) return; const n = await c.ensureDaily(now), txt = await v.app.vault.read(n); await v.app.vault.modify(n, txt.replace(/\s*$/, '\n') + '- [ ] ' + add.value.trim() + '\n'); c.invalidate(); add.value = ''; setTimeout(() => this.build(), 300); });
  }
}

// ---------- Buscar ----------
class SearchSec {
  constructor(v) { this.v = v; this.seq = 0; }
  mount(el) {
    this.el = el; const w = h(el, 'div', 'cb-scroll'), hd = h(w, 'div', 'cb-ptop'); h(hd, 'div', 'cb-bigtitle', 'Buscar');
    this.inp = h(w, 'input', 'cb-bigsearch cb-xl'); this.inp.placeholder = 'Busca en el título y el contenido de tus notas…'; this.inp.setAttribute('aria-label', 'Buscar en las notas');
    this.out = h(w, 'div', 'cb-results'); this.inp.addEventListener('input', () => this.run()); this.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && this.first) this.v.core.open(this.first); });
    this.run(); setTimeout(() => this.inp.focus(), 60);
  }
  refresh() { this.run(); }
  async run() {
    const my = ++this.seq, c = this.v.core, q = this.inp.value, res = q.trim() ? await c.search(q, 40) : c.recent(12).map((f) => ({ f, snip: '' }));
    if (my !== this.seq) return; const o = this.out; o.innerHTML = ''; this.first = res[0] && res[0].f.path; h(o, 'div', 'cb-jh', q.trim() ? res.length + (res.length === 1 ? ' resultado' : ' resultados') : 'Recientes');
    if (!res.length) h(o, 'div', 'cb-empty', 'No hay resultados.');
    res.forEach((r, i) => { const row = btn(o, 'cb-result cb-pop', null, () => c.open(r.f.path)); row.style.animationDelay = Math.min(i, 10) * 0.025 + 's'; const fo = c.model().fi[topFolder(r.f.path)], d = h(row, 'span', 'cb-dot'); if (fo) { d.style.background = fo.color; d.style.color = fo.color; } const tx = h(row, 'div', 'cb-paltx'); h(tx, 'div', 'cb-palname', baseName(r.f.path)); if (r.snip) h(tx, 'div', 'cb-palsnip', r.snip); h(row, 'span', 'cb-mono is-dim', r.f.path.includes('/') ? r.f.path.split('/').slice(0, -1).join('/') : ''); });
  }
}

// ---------- Preguntar ----------
class AskSec {
  constructor(v) { this.v = v; }
  mount(el) {
    this.el = el; const w = h(el, 'div', 'cb-ask'); h(w, 'div', 'cb-bigtitle', 'Preguntar'); h(w, 'div', 'cb-psub', 'Asistente local: busca notas, crea notas, abre el diario o dice qué tienes hoy. No usa ninguna API.');
    this.log = h(w, 'div', 'cb-asklog'); const chips = h(w, 'div', 'cb-chips'); SUGGEST.concat(['Busca ideas', '¿Qué tiempo hace?']).forEach((s) => { const c = btn(chips, 'cb-chip', null, () => this.v.assistant.run(s)); icon(c, 'sparkles', 'cb-ic-sm'); h(c, 'span', null, s); });
    const bar = h(w, 'div', 'cb-inbar cb-askbar'); this.inp = h(bar, 'input', 'cb-input'); this.inp.placeholder = 'Escribe tu pregunta o instrucción…'; this.inp.setAttribute('aria-label', 'Pregunta');
    this.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && this.inp.value.trim()) { const q = this.inp.value; this.inp.value = ''; this.v.assistant.run(q); } });
    const s = btn(bar, 'cb-mic', null, () => { if (this.inp.value.trim()) { const q = this.inp.value; this.inp.value = ''; this.v.assistant.run(q); } }); s.setAttribute('aria-label', 'Enviar'); icon(s, 'arrow-up'); this.paint(); setTimeout(() => this.inp.focus(), 60);
  }
  said() { this.paint(); }
  paint() {
    const l = this.log; l.innerHTML = ''; const logs = this.v.assistant.logs.slice().reverse();
    if (!logs.length) h(l, 'div', 'cb-empty', 'Aún no hay conversación. Prueba una de las sugerencias.');
    logs.forEach((m) => { h(l, 'div', 'cb-msg is-me', m.q); const a = h(l, 'div', 'cb-msg is-ai cb-in', m.a); void a; }); l.scrollTop = l.scrollHeight;
  }
}

// ---------- Personalizar ----------
class CustomSec {
  constructor(v) { this.v = v; }
  mount(el) {
    const v = this.v, st = v.st; this.el = el; const w = h(el, 'div', 'cb-scroll cb-narrow'); h(w, 'div', 'cb-bigtitle', 'Personalizar'); h(w, 'div', 'cb-psub', 'Todo se guarda en este vault.');
    const grp = (t) => { const g = h(w, 'section', 'cb-gcard cb-pop'); h(g, 'div', 'cb-jh', t); g.style.animationDelay = w.children.length * 0.04 + 's'; return g; };
    const sw = (g, label, key, fn) => { const l = h(g, 'label', 'cb-switch'); h(l, 'span', null, label); const i = h(l, 'input'); i.type = 'checkbox'; i.checked = !!st[key]; i.addEventListener('change', () => { st[key] = i.checked; v.save(); fn && fn(); }); };
    let g = grp('Color de acento'); const sr = h(g, 'div', 'cb-swatches'); ACCENTS.forEach((a) => { const b = btn(sr, 'cb-swatch' + (st.accent === a ? ' is-on' : ''), null, () => { st.accent = a; v.setAccent(a); v.save(); [...sr.children].forEach((x) => x.classList.toggle('is-on', x === b)); }); b.style.background = a; b.setAttribute('aria-label', 'Acento ' + a); });
    g = grp('Saludo'); const nr = h(g, 'div', 'cb-field'); h(nr, 'span', null, 'Nombre'); const ni = h(nr, 'input', 'cb-text'); ni.value = st.greet; ni.addEventListener('change', () => { st.greet = ni.value.trim(); v.save(); }); sw(g, 'Respuestas habladas (síntesis de voz)', 'voice');
    ConnSec.render(w, v);
    g = grp('Densidad de partículas'); const dr = h(g, 'div', 'cb-chips2'); [['Ligera', 3000], ['Media', 6000], ['Alta', 9000], ['Muy alto', 12000]].forEach(([l, n]) => { const b = btn(dr, 'cb-chip2' + (st.density === n ? ' is-on' : ''), l + ' · ' + n.toLocaleString('es-ES'), () => { st.density = n; v.save(); [...dr.children].forEach((x) => x.classList.toggle('is-on', x === b)); }); });
    if (Platform.isDesktopApp) { g = grp('Fuente del universo'); const fr = h(g, 'div', 'cb-chips2'); [['vault', 'Vault'], ['pc', 'Ordenador']].forEach(([k, l]) => { const b = btn(fr, 'cb-chip2' + ((st.source || 'vault') === k ? ' is-on' : ''), l, () => { st.source = k; v.save(); [...fr.children].forEach((x) => x.classList.toggle('is-on', x === b)); }); }); h(g, 'div', 'cb-psub', 'Ordenador: dibuja las carpetas y archivos de tu carpeta personal (solo nombres, nada se guarda ni se lee).'); }
    g = grp('Figura del universo'); const gr = h(g, 'div', 'cb-shapes'), bs = {}; SHAPES.forEach(([k, name]) => { const b = btn(gr, 'cb-shape' + (st.shape === k ? ' is-active' : ''), null, () => { st.shape = k; v.save(); for (const x in bs) bs[x].classList.toggle('is-active', x === k); }); const c = h(b, 'canvas', 'cb-mini'); c.width = 112; c.height = 76; h(b, 'span', null, name); bs[k] = b; this.mini(c, k); });
    sw(g, 'Giro automático', 'auto'); sw(g, 'Partículas', 'particles'); sw(g, 'Enlaces', 'links');
    g = grp('Notas fijadas'); const pl = h(g, 'div', 'cb-tblist'), paint = () => { pl.innerHTML = ''; if (!st.pinned.length) h(pl, 'div', 'cb-empty', 'Fija una nota para tenerla aquí'); st.pinned.forEach((p) => { const r = h(pl, 'div', 'cb-nrow'); const o = btn(r, 'cb-nopen', null, () => v.core.open(p)); h(o, 'span', 'cb-trunc', baseName(p)); const x = btn(r, 'cb-iconbtn', null, () => { st.pinned.splice(st.pinned.indexOf(p), 1); v.save(); v.updSide(); paint(); }); x.setAttribute('aria-label', 'Quitar'); icon(x, 'x'); }); }; paint();
    const pr = h(g, 'div', 'cb-field'), pi = h(pr, 'input', 'cb-text'); pi.placeholder = 'Nombre de la nota que quieres fijar…'; pi.setAttribute('list', 'cb-notes'); const dl = h(pr, 'datalist'); dl.id = 'cb-notes'; v.core.model().files.slice(0, 500).forEach((f) => { const o = h(dl, 'option'); o.value = baseName(f.path); });
    btn(pr, 'cb-btn', 'Fijar', () => { const f = v.core.model().files.find((x) => baseName(x.path).toLowerCase() === pi.value.trim().toLowerCase()); if (!f) return new Notice('No encuentro esa nota.'); if (!st.pinned.includes(f.path)) st.pinned.push(f.path); v.save(); v.updSide(); pi.value = ''; paint(); });
  }
  mini(c, k) {
    const g = c.getContext('2d'), p = makeShape(k, 420), cy = Math.cos(0.6), sy = Math.sin(0.6), cx = Math.cos(0.35), sx = Math.sin(0.35), P = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 420; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * cx - Z * sx; P.push(X, Y); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const sc = Math.min(104 / (x1 - x0 || 1), 68 / (y1 - y0 || 1)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 420; i++) g.fillRect(56 + (P[i * 2] - mx) * sc, 38 - (P[i * 2 + 1] - my) * sc, 1.8, 1.8);
  }
}

const SECTIONS = { home: HomeSec, notes: NotesSec, universe: UniverseSec, brain: BrainSec, custom: CustomSec, connections: ConnSec, ai: AiSec, journal: JournalSec, calendar: CalendarSec, today: TodaySec, search: SearchSec, ask: AskSec };

// vistas guardadas de versiones anteriores: se convierten en la vista única
class LegacyView extends ItemView {
  getViewType() { return LEGACY; }
  getDisplayText() { return 'Cerebro'; }
  async onOpen() { const p = this.plugin; setTimeout(() => { this.leaf.detach(); p.activate('universe'); }, 0); }
}

module.exports = class CerebroPlugin extends Plugin {
  async onload() {
    const d = (await this.loadData()) || {};
    this.settings = Object.assign({}, DEFAULTS, d);
    if (!Array.isArray(this.settings.pinned)) this.settings.pinned = [];
    if (!this.settings.done || typeof this.settings.done !== 'object') this.settings.done = { d: '', c: [] };
    if (!SHAPES.some((s) => s[0] === this.settings.shape)) this.settings.shape = 'cerebro';
    if (d.v !== 4) { this.settings.v = 4; await this.saveData(this.settings); }
    const dc = DEFAULTS.conn, c0 = this.settings.conn || {};
    this.settings.conn = { mail: Object.assign({}, dc.mail, c0.mail), cal: Object.assign({}, dc.cal, c0.cal), music: Object.assign({}, dc.music, c0.music) };
    this.svc = new Svc(this); this.app.workspace.onLayoutReady(() => this.svc.start());
    this.registerView(VIEW, (leaf) => new CerebroView(leaf, this));
    this.registerView(LEGACY, (leaf) => { const l = new LegacyView(leaf); l.plugin = this; return l; });
    this.addRibbonIcon('brain', 'Abrir Cerebro', () => this.activate());
    this.addCommand({ id: 'abrir-cerebro', name: 'Abrir Cerebro', callback: () => this.activate() });
    this.addCommand({ id: 'abrir-universo', name: 'Abrir Universo', callback: () => this.activate('universe') });
    this.app.workspace.onLayoutReady(() => { if (!this.app.workspace.getLeavesOfType(VIEW).length) this.activate(); });
  }
  save() { return this.saveData(this.settings); }
  async activate(sec) {
    const ex = this.app.workspace.getLeavesOfType(VIEW)[0], leaf = ex || this.app.workspace.getLeaf('tab');
    if (!ex) { if (sec) { this.settings.section = sec; } await leaf.setViewState({ type: VIEW, active: true }); }
    this.app.workspace.revealLeaf(leaf); if (ex && sec && leaf.view && leaf.view.go) leaf.view.go(sec);
  }
  onunload() { this.pcs = null; this.app.workspace.detachLeavesOfType(VIEW); this.app.workspace.detachLeavesOfType(LEGACY); }
};
