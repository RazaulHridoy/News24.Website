/* =====================================================================
   PhotoCard Studio — engine.js  (v3.1)
   Zero-dependency canvas scene engine.
   - Scene = { w, h, vars, elements[], bands[], groups{}, mode }
   - Element types: text | image | rect | ellipse | poly | dots
   - v3.1: ব্লক (bands) + অটো-লেআউট, গ্রুপ, হিট-টেস্ট ফিক্স, শেপে ছবি-ফিল
   UI panels live in ui.js. Templates live in templates.js.
   ===================================================================== */
(function () {
  'use strict';
  const PCS = (window.PCS = window.PCS || {});
  const CFG = window.PCS_CONFIG || {};
  const DEG = Math.PI / 180;
  const MIN = 16;

  /* ---------- tiny helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => 'e' + Math.random().toString(36).slice(2, 9);
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (s) => String(s).replace(/\d/g, (d) => BN[d]);
  const MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const bus = {};
  PCS.on = (n, f) => (bus[n] = bus[n] || []).push(f);
  const emit = (n, a) => (bus[n] || []).forEach((f) => f(a));
  PCS.emit = emit;

  /* ---------- text tokens used inside template text: %date% etc ---------- */
  function tokens(d = new Date()) {
    const dd = d.getDate(), m = MONTHS[d.getMonth()], y = d.getFullYear();
    const social = CFG.social || {};
    const handle = (u) => (u || '').split('/').filter(Boolean).pop() || '';
    return {
      '%date%': bn(String(dd).padStart(2, '0')) + ' ' + m + ' ' + bn(y),
      '%dateShort%': bn(dd) + ' ' + m + ' ' + bn(y),
      '%dateComma%': bn(String(dd).padStart(2, '0')) + ' ' + m + ', ' + bn(y),
      '%dateFull%': DAYS[d.getDay()] + ', ' + bn(dd) + ' ' + m + ', ' + bn(y),
      '%url%': CFG.url || 'yourwebsite.com',
      '%siteName%': CFG.siteName || 'আপনার সাইট',
      '%fb%': social.facebook || 'facebook.com/yourpage',
      '%yt%': social.youtube || 'youtube.com/@yourchannel',
      '%fbHandle%': '/' + handle(social.facebook || 'yourpage'),
      '%ytHandle%': '/' + handle(social.youtube || '@yourchannel'),
    };
  }
  PCS.todayText = (style) => tokens()['%' + (style || 'date') + '%'];
  const fillTokens = (s) => { const T = tokens(); return String(s).replace(/%\w+%/g, (k) => (T[k] !== undefined ? T[k] : k)); };
  PCS.fillTokens = fillTokens;

  /* ---------- colours: "$name", "$name@0.5" ($name + alpha) ---------- */
  function normHex(c) {
    if (typeof c !== 'string') return null;
    c = c.trim();
    if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map((x) => x + x).join('').toLowerCase();
    if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)) return c.slice(0, 7).toLowerCase();
    return null;
  }
  function mix(hex, t) {
    const h = normHex(hex); if (!h) return hex;
    const n = parseInt(h.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const target = t < 0 ? 0 : 255, k = Math.abs(t);
    r = Math.round(r + (target - r) * k); g = Math.round(g + (target - g) * k); b = Math.round(b + (target - b) * k);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function rgba(hex, a) {
    const h = normHex(hex); if (!h) return hex;
    const n = parseInt(h.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function resolveVars(vars) {
    const o = Object.assign({}, vars);
    for (const k in vars) { const h = normHex(vars[k]); if (h) { o[k + 'Dark'] = mix(h, -0.28); o[k + 'Light'] = mix(h, 0.22); } }
    return o;
  }
  function col(c, V) {
    if (typeof c !== 'string' || c[0] !== '$') return c;
    const [name, a] = c.slice(1).split('@');
    const base = V[name] || '#000000';
    return a !== undefined ? rgba(base, +a) : base;
  }

  /* ---------- state ---------- */
  const state = (PCS.state = { w: 1080, h: 1080, tid: null, vars: {}, varLabels: {}, elements: [], sel: null, bands: [], groups: {}, mode: 'auto', fixedH: 1080 });
  PCS.colorHex = (c) => normHex(col(c, resolveVars(state.vars))) || '#000000';
  const view = { zoom: 1, dpr: Math.min(window.devicePixelRatio || 1, 2) };
  let cv, ov, cx, ux, stage;
  let hoverId = null, guides = [], drag = null;

  /* ----- গ্রুপ: সিলেকশন আইডি 'G:<gid>' একটি প্রক্সি অবজেক্ট দেয় ----- */
  const isG = (id) => typeof id === 'string' && id.startsWith('G:');
  function groupProxy(gid) {
    const m = state.elements.filter((e) => e.group === gid); if (!m.length) return null;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    m.forEach((e) => { x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + e.w); y1 = Math.max(y1, e.y + e.h); });
    const g = state.groups[gid] || { name: 'গ্রুপ' };
    return { id: 'G:' + gid, type: 'group', gid, name: g.name, x: x0, y: y0, w: x1 - x0, h: y1 - y0, rot: 0, opacity: m[0].opacity, locked: m.every((e) => e.locked), hidden: m.every((e) => e.hidden), members: m };
  }
  const getEl = (id) => (isG(id) ? groupProxy(id.slice(2)) : state.elements.find((e) => e.id === id) || null);
  PCS.getEl = getEl;
  PCS.sel = () => getEl(state.sel);
  PCS.groupProxy = groupProxy;

  /* ---------- assets (uploaded images) ---------- */
  const assets = (PCS.assets = {});
  const imgCache = new Map();
  let aseq = Date.now();
  const srcUrl = (src) => (!src ? null : src.startsWith('asset:') ? (assets[src.slice(6)] || {}).url || null : src);
  PCS.srcUrl = srcUrl;
  function getImg(src) {
    const url = srcUrl(src); if (!url) return null;
    let c = imgCache.get(url);
    if (!c) {
      c = { img: new Image(), ok: false };
      c.img.onload = () => { c.ok = true; requestRender(); emit('imgloaded'); };
      c.img.onerror = () => { c.err = true; };
      c.img.src = url;
      imgCache.set(url, c);
    }
    return c.ok ? c.img : null;
  }
  const loadImage = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const readDataURL = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
  async function fileToSrc(file) {
    let url = await readDataURL(file);
    const img = await loadImage(url);
    let w = img.naturalWidth || 300, h = img.naturalHeight || 150;
    const max = 3200;
    if (Math.max(w, h) > max && file.type !== 'image/svg+xml') {
      const k = max / Math.max(w, h), c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      url = c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.92); w = c.width; h = c.height;
    }
    const id = 'a' + (aseq++).toString(36);
    assets[id] = { url, name: file.name, w, h };
    emit('assets');
    return 'asset:' + id;
  }
  PCS.fileToSrc = fileToSrc;

  /* ---------- element defaults ---------- */
  const isShapeType = (t) => t === 'rect' || t === 'ellipse' || t === 'poly';
  function normalize(el) {
    const d = { rot: 0, opacity: 1, locked: false, hidden: false };
    if (el.type === 'text') Object.assign(d, { text: '', font: CFG.defaultFont || 'Hind Siliguri', weight: 700, italic: false, size: 40, color: '$text', accent: '$accent', align: 'center', lh: 1.25, valign: 'top', autoFit: false, shadow: false, bg: null });
    if (el.type === 'image') Object.assign(d, { src: null, fit: 'cover', zoom: 1, ox: 0, oy: 0, flipX: false, shape: 'rect', radius: 0, pan: !!el.slot && /^photo/.test(el.key || '') });
    if (isShapeType(el.type)) Object.assign(d, { fill: '#000000', radius: 0, imgSrc: null, imgFit: 'cover', imgZoom: 1, imgOx: 0, imgOy: 0, keepFill: false });
    if (el.type === 'dots') Object.assign(d, { color: '#ffffff22', gap: 22, r: 3 });
    for (const k in d) if (el[k] === undefined) el[k] = d[k];
    if (el.type === 'text' && el.h == null) el.h = Math.max(20, Math.round(el.size * el.lh * String(el.text).split('\n').length));
    if (!el.id) el.id = uid();
    if (!el.name) el.name = { text: 'লেখা', image: 'ছবি', rect: 'শেপ', ellipse: 'বৃত্ত', poly: 'শেপ', dots: 'ডট প্যাটার্ন' }[el.type];
    return el;
  }
  PCS.normalize = normalize;

  /* ---------- drawing primitives ---------- */
  function rrect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r);
    c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
  }
  function shapePath(c, el) {
    const w = el.w, h = el.h;
    c.beginPath();
    if (el.type === 'ellipse' || el.shape === 'circle') c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if ((el.type === 'poly' || el.shape === 'poly') && el.poly) { el.poly.forEach((p, i) => (i ? c.lineTo(p[0] * w, p[1] * h) : c.moveTo(p[0] * w, p[1] * h))); c.closePath(); }
    else if (el.radius > 0) rrect(c, 0, 0, w, h, el.radius);
    else c.rect(0, 0, w, h);
  }
  function fillOf(c, f, w, h, V) {
    if (!f) return null;
    if (typeof f === 'string') return col(f, V);
    if (f.g === 'linear') {
      const a = (f.a == null ? 180 : f.a) * DEG, dx = Math.sin(a), dy = -Math.cos(a);
      const L = Math.abs(w * dx) + Math.abs(h * dy), mx = w / 2, my = h / 2;
      const g = c.createLinearGradient(mx - (dx * L) / 2, my - (dy * L) / 2, mx + (dx * L) / 2, my + (dy * L) / 2);
      f.s.forEach(([cc, p]) => g.addColorStop(clamp(p, 0, 1), col(cc, V)));
      return g;
    }
    return '#000';
  }

  /* ---------- text layout ---------- */
  const mctx = document.createElement('canvas').getContext('2d');
  const fontStr = (el, size) => `${el.italic ? 'italic ' : ''}${el.weight || 400} ${size}px "${el.font}", "Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  function parseRuns(text) {
    const paras = []; let acc = false;
    String(text || '').split('\n').forEach((line) => {
      const words = []; let cur = '';
      const push = () => { if (cur) { words.push({ t: cur, acc }); cur = ''; } };
      for (const ch of line) {
        if (ch === '{') { push(); acc = true; } else if (ch === '}') { push(); acc = false; }
        else if (ch === ' ') { push(); words.push({ sp: true }); } else cur += ch;
      }
      push(); paras.push(words);
    });
    return paras;
  }
  function wrapAt(el, size, paras) {
    mctx.font = fontStr(el, size);
    const spaceW = mctx.measureText(' ').width || size * 0.25;
    const lines = []; let widest = 0, overflow = false;
    paras.forEach((words) => {
      let line = { items: [], w: 0 }, pend = 0;
      words.forEach((tk) => {
        if (tk.sp) { pend += spaceW; return; }
        const ww = mctx.measureText(tk.t).width;
        if (ww > el.w + 0.5) overflow = true;
        if (line.items.length && line.w + pend + ww > el.w + 0.5) { lines.push(line); line = { items: [], w: 0 }; pend = 0; }
        const x = line.items.length ? line.w + pend : 0;
        line.items.push({ t: tk.t, acc: tk.acc, x, w: ww }); line.w = x + ww; pend = 0;
      });
      lines.push(line);
    });
    lines.forEach((l) => (widest = Math.max(widest, l.w)));
    return { lines, widest, overflow, size, lineH: size * el.lh, height: lines.length * size * el.lh };
  }
  function layoutText(el) {
    const key = [el.text, el.font, el.weight, el.italic, el.size, el.w, el.autoFit ? el.h : 0, el.autoFit, el.lh].join('|');
    if (el._lk === key && el._lay) return el._lay;
    const paras = parseRuns(el.text);
    let size = el.size, L = wrapAt(el, size, paras);
    if (el.autoFit) {
      let n = 0;
      while ((L.height > el.h + 0.5 || L.overflow) && size > 10 && n++ < 200) { size -= 1; L = wrapAt(el, size, paras); }
    } else el.h = Math.max(20, Math.round(L.height));
    el._lk = key; el._lay = L;
    return L;
  }

  /* ---------- drawing elements ---------- */
  function drawText(c, el, V) {
    const L = layoutText(el), size = L.size;
    c.font = fontStr(el, size); c.textBaseline = 'alphabetic';
    const m = c.measureText('অগ');
    const asc = m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : size * 0.95;
    const desc = m.fontBoundingBoxDescent != null ? m.fontBoundingBoxDescent : size * 0.3;
    const free = Math.max(0, el.h - L.height);
    const y0 = el.autoFit ? (el.valign === 'middle' ? free / 2 : el.valign === 'bottom' ? free : 0) : 0;
    if (el.shadow) { c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = size * 0.12; c.shadowOffsetX = 0; c.shadowOffsetY = size * 0.05; }
    L.lines.forEach((ln, i) => {
      if (!ln.items.length) return;
      const top = y0 + i * L.lineH, base = top + (L.lineH - (asc + desc)) / 2 + asc;
      const ox = el.align === 'center' ? (el.w - ln.w) / 2 : el.align === 'right' ? el.w - ln.w : 0;
      if (el.bg) {
        const pad = el.bgPad != null ? el.bgPad : 8;
        c.save(); c.shadowColor = 'transparent'; c.fillStyle = col(el.bg, V); c.beginPath();
        rrect(c, ox - pad, top + L.lineH * 0.06, ln.w + pad * 2, L.lineH * 0.88, el.bgRadius != null ? el.bgRadius : 6); c.fill(); c.restore();
      }
      ln.items.forEach((it) => { c.fillStyle = col(it.acc ? el.accent : el.color, V); c.fillText(it.t, ox + it.x, base); });
    });
    c.shadowColor = 'transparent';
  }
  function imgDrawSize(el, img) {
    const iw = img.naturalWidth || img.width || 1, ih = img.naturalHeight || img.height || 1;
    if (el.fit === 'fill') return [el.w * el.zoom, el.h * el.zoom];
    const s = el.fit === 'contain' ? Math.min(el.w / iw, el.h / ih) : Math.max(el.w / iw, el.h / ih);
    return [iw * s * el.zoom, ih * s * el.zoom];
  }
  function clampPan(el) {
    if (el.fit !== 'cover') return;
    const img = getImg(el.src); if (!img) return;
    const [sw, sh] = imgDrawSize(el, img);
    const mx = Math.max(0, (sw - el.w) / 2) / el.w, my = Math.max(0, (sh - el.h) / 2) / el.h;
    el.ox = clamp(el.ox, -mx, mx); el.oy = clamp(el.oy, -my, my);
  }
  function drawImageEl(c, el, V, o) {
    c.save(); shapePath(c, el); c.clip();
    if (el.bg) { c.fillStyle = fillOf(c, el.bg, el.w, el.h, V); c.fillRect(0, 0, el.w, el.h); }
    const img = getImg(el.src);
    if (img) {
      const [sw, sh] = imgDrawSize(el, img);
      c.translate(el.w / 2 + el.ox * el.w, el.h / 2 + el.oy * el.h);
      if (el.flipX) c.scale(-1, 1);
      c.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    } else if (!o.export) {
      c.fillStyle = el.bg ? 'rgba(255,255,255,.35)' : 'rgba(120,130,150,.16)'; c.fillRect(0, 0, el.w, el.h);
      c.strokeStyle = 'rgba(100,110,130,.35)'; c.lineWidth = 2; c.beginPath();
      for (let i = -el.h; i < el.w; i += 26) { c.moveTo(i, el.h); c.lineTo(i + el.h, 0); }
      c.stroke();
      if (!o.thumb) {
        const fs = clamp(Math.min(el.w, el.h) * 0.14, 15, 30);
        c.fillStyle = 'rgba(40,48,64,.85)'; c.font = `600 ${fs}px "Hind Siliguri", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (el.w > 70 && el.h > 50) {
          c.fillText(el.hint || 'ছবি যোগ করুন', el.w / 2, el.h / 2 - fs * 0.5);
          c.font = `400 ${fs * 0.72}px "Hind Siliguri", sans-serif`; c.fillStyle = 'rgba(40,48,64,.6)';
          c.fillText('ডাবল-ক্লিক বা ড্র্যাগ-ড্রপ', el.w / 2, el.h / 2 + fs * 0.75);
        }
      }
    }
    c.restore();
    if (el.border && el.border.w) { c.save(); shapePath(c, el); c.strokeStyle = col(el.border.c, V); c.lineWidth = el.border.w * 2; c.clip(); c.stroke(); c.restore(); }
  }
  /* শেপের ভেতরে ছবি (গ্রেডিয়েন্টের বদলে/সাথে) */
  function drawShapeImg(c, el, img) {
    const iw = img.naturalWidth || 1, ih = img.naturalHeight || 1;
    const s = (el.imgFit === 'contain' ? Math.min(el.w / iw, el.h / ih) : Math.max(el.w / iw, el.h / ih)) * (el.imgZoom || 1);
    const sw = iw * s, sh = ih * s;
    c.drawImage(img, el.w / 2 + (el.imgOx || 0) * el.w - sw / 2, el.h / 2 + (el.imgOy || 0) * el.h - sh / 2, sw, sh);
  }
  function drawElement(c, el, V, o) {
    c.save();
    c.translate(el.x + el.w / 2, el.y + el.h / 2); c.rotate(el.rot * DEG); c.translate(-el.w / 2, -el.h / 2);
    c.globalAlpha = el.opacity;
    if (el.type === 'text') drawText(c, el, V);
    else if (el.type === 'image') drawImageEl(c, el, V, o);
    else if (el.type === 'dots') {
      c.fillStyle = col(el.color, V);
      for (let y = el.gap / 2; y < el.h; y += el.gap) for (let x = el.gap / 2; x < el.w; x += el.gap) { c.beginPath(); c.arc(x, y, el.r, 0, 7); c.fill(); }
    } else {
      const img = el.imgSrc ? getImg(el.imgSrc) : null;
      if (img) { c.save(); shapePath(c, el); c.clip(); drawShapeImg(c, el, img); c.restore(); }
      shapePath(c, el);
      if (!img || el.keepFill) { const f = fillOf(c, el.fill, el.w, el.h, V); if (f) { c.fillStyle = f; c.fill(); } }
      if (el.stroke && el.stroke.w) { c.save(); c.clip(); c.strokeStyle = col(el.stroke.c, V); c.lineWidth = el.stroke.w * 2; c.stroke(); c.restore(); }
    }
    c.restore();
  }
  function renderScene(c, st, o) {
    const V = resolveVars(st.vars);
    c.fillStyle = V.bg || '#ffffff'; c.fillRect(0, 0, st.w, st.h);
    st.elements.forEach((el) => { if (!el.hidden) drawElement(c, el, V, o); });
  }
  PCS.renderScene = renderScene;

  /* =====================================================================
     ব্লক (bands) ও অটো-লেআউট
     ---------------------------------------------------------------------
     কার্ড = উপর থেকে নিচে সাজানো ব্লকের সারি (ছবি · শিরোনাম · ফুটার · অ্যাড …)।
     এলিমেন্টের ফ্ল্যাগ:
       band   : কোন ব্লকে আছে           fb   : ব্লকের উচ্চতা ধরে নিজে লম্বা হয় {t,b,to}
       ab     : ব্লকের নিচের সাথে আটকানো   fullW: পুরো প্রস্থ
       attach : অন্য এলিমেন্টের (key) নিচে লেগে থাকে
       decor  : শুধু সাজ (ব্লক "খালি" গণনায় ধরা হয় না)   nohug: উচ্চতা গণনায় ধরা হয় না
       full   : পুরো ক্যানভাস জুড়ে
     ===================================================================== */
  const bandOf = (id) => state.bands.find((b) => b.id === id) || null;
  function relayout() {
    const B = state.bands; if (!B.length) return false;
    const byId = {}; B.forEach((b) => (byId[b.id] = b));
    const els = state.elements;
    /* ১) অনুসারী (attach) — টার্গেটের নিচের প্রান্ত যতটা সরেছে ততটা সরে */
    els.forEach((e) => {
      if (!e.attach) return;
      const t = els.find((x) => x.key === e.attach && x !== e); if (!t) return;
      const bot = t.y + t.h; if (e._pb !== undefined) e.y += bot - e._pb; e._pb = bot;
    });
    /* ২) প্রতিটি ব্লকের নতুন উচ্চতা */
    B.forEach((b) => {
      if (b.hug) {
        let m = -Infinity;
        els.forEach((e) => {
          if (e.band !== b.id || e.hidden || e.decor || e.ab || e.fb || e.nohug || e.full) return;
          if (e.type === 'text' && !e.autoFit) layoutText(e);
          m = Math.max(m, e.y + e.h);
        });
        b.nh = m === -Infinity ? b.minH || 0 : Math.max(b.minH || 0, Math.round(m + (b.padB || 0) - b.top));
      } else b.nh = Math.round(b.h);
    });
    const flex = B.find((b) => b.flex);
    if (state.mode === 'fixed' && flex) {
      const others = B.reduce((s, b) => (b === flex ? s : s + b.nh), 0);
      flex.nh = Math.max(120, Math.round(state.fixedH - others));
    }
    let y = 0; B.forEach((b) => { b.nt = y; y += b.nh; });
    const total = y;
    /* ৩) এলিমেন্ট বসানো */
    els.forEach((e) => {
      if (e.full) { e.x = 0; e.y = 0; e.w = state.w; e.h = total; return; }
      if (e.fullW) { e.x = 0; e.w = state.w; }
      const b = byId[e.band]; if (!b) return;
      if (e.fb) {
        const end = byId[e.fb.to] || b;
        const y0 = b.nt + e.fb.t, bot = end.nt + end.nh - e.fb.b;
        e.y = y0; e.h = Math.max(6, bot - y0);
      } else e.y += (b.nt - b.top) + (e.ab ? b.nh - b.ph : 0);
    });
    B.forEach((b) => { b.top = b.nt; b.ph = b.nh; b.h = b.nh; });
    els.forEach((e) => { if (e.attach) { const t = els.find((x) => x.key === e.attach && x !== e); if (t) e._pb = t.y + t.h; } });
    const changed = state.h !== total; state.h = total;
    return changed;
  }
  /* অনুসারী (attach) এর রেফারেন্স প্রান্ত ঠিক করা — টেমপ্লেট লোড/রিস্টোরের পর */
  function initPB() {
    state.elements.forEach((e) => { if (e.attach) { const t = state.elements.find((x) => x.key === e.attach && x !== e); if (t) e._pb = t.y + t.h; } });
  }
  /* লেআউট চালাও; কার্ডের উচ্চতা বদলালে ক্যানভাস রিসাইজ। */
  function reflow() {
    if (!state.bands.length) return false;
    const ch = relayout();
    if (ch && cv) { sizeCanvas(); render(); }
    return ch;
  }
  const reflowFit = () => { if (reflow() && PCS.autoFit !== false) fit(); };

  /* ব্লক খালি হলে (সব কনটেন্ট মুছে গেলে) বাদ — নিচের অংশ উপরে উঠে আসে */
  function pruneBands() {
    let any = false;
    for (let guard = 0; guard < 20; guard++) {
      const b = state.bands.find((x) => x.collapsible && !x.spacer && !state.elements.some((e) => e.band === x.id && !e.decor && !e.full));
      if (!b) break;
      state.elements.forEach((e) => {
        if (e.fb && e.fb.to === b.id) {
          const own = bandOf(e.band);
          e.fb.b = own ? Math.max(0, own.top + own.h - (e.y + e.h)) : 0; e.fb.to = null;
        }
      });
      state.elements = state.elements.filter((e) => e.band !== b.id);
      state.bands = state.bands.filter((x) => x !== b);
      any = true;
    }
    if (any) cleanGroups();
    return any;
  }
  function cleanGroups() {
    const used = new Set(state.elements.map((e) => e.group).filter(Boolean));
    Object.keys(state.groups).forEach((g) => { if (!used.has(g)) delete state.groups[g]; });
    if (state.sel && !getEl(state.sel)) state.sel = null;
  }
  function bandAtY(y) {
    const B = state.bands; if (!B.length) return null;
    for (const b of B) if (y >= b.top && y < b.top + b.h) return b;
    return y < 0 ? B[0] : B[B.length - 1];
  }
  function assignBand(el) {
    if (!state.bands.length || el.band || el.full) return;
    const b = bandAtY(el.y + el.h / 2); if (b) el.band = b.id;
  }
  /* ব্লক ড্র্যাগ শেষে এলিমেন্ট যে ব্লকের উপর আছে সেটার সদস্য হয় */
  function rebandEl(el) {
    if (!state.bands.length || el.fb || el.full || el.attach) return;
    const b = bandAtY(el.y + el.h / 2); if (b && b.id !== el.band) el.band = b.id;
  }

  /* ব্লক API (ব্লক ট্যাবের জন্য) */
  PCS.bands = () => state.bands;
  function afterBandChange(live) {
    reflowFit(); requestRender(); emit('change'); live ? commitSoon() : commit(); if (!live) emit('structure');
  }
  PCS.setBandH = (id, h, live) => {
    const b = bandOf(id); if (!b) return;
    b.h = Math.max(24, Math.round(h)); if (b.hug) b.hug = false;
    if (live) { reflow(); requestRender(); emit('change'); commitSoon(); } else afterBandChange(false);
  };
  PCS.setBandHug = (id, on) => { const b = bandOf(id); if (!b) return; b.hug = !!on; afterBandChange(false); };
  PCS.moveBand = (id, dir) => {
    const B = state.bands, i = B.findIndex((b) => b.id === id), j = i + dir; if (i < 0 || j < 0 || j >= B.length) return;
    [B[i], B[j]] = [B[j], B[i]];
    afterBandChange(false); /* relayout প্রতিটি ব্লকের এলিমেন্ট নতুন top-এ সরায় */
  };
  PCS.removeBand = (id) => {
    const b = bandOf(id); if (!b || b.flex) return false;
    state.elements.forEach((e) => {
      if (e.fb && e.fb.to === b.id) { const own = bandOf(e.band); e.fb.b = own ? Math.max(0, own.top + own.h - (e.y + e.h)) : 0; e.fb.to = null; }
    });
    state.elements = state.elements.filter((e) => e.band !== id);
    state.bands = state.bands.filter((x) => x !== b); cleanGroups(); pruneBands();
    afterBandChange(false); emit('select'); return true;
  };
  PCS.addBand = (kind) => {
    if (!state.bands.length) return null;
    const B = state.bands, last = B[B.length - 1], top = last.top + last.h, id = 'b' + uid().slice(1);
    const hasAd = state.elements.filter((e) => e.type === 'image' && /^ad/.test(e.key || '')).length;
    let band, els = [];
    if (kind === 'ad') {
      band = { id, name: 'অ্যাড ব্যানার' + (hasAd ? ' ' + (hasAd + 1) : ''), top, h: 140, ph: 140, collapsible: true };
      els.push({ type: 'image', key: hasAd ? 'ad' + (hasAd + 1) : 'ad', name: band.name, slot: true, band: id, fb: { t: 0, b: 0, to: null }, fullW: true, x: 0, y: top, w: state.w, h: 140, bg: '#ffffff', hint: 'অ্যাড ব্যানার', fit: 'cover', src: CFG.ads && CFG.ads[0] ? CFG.ads[0] : null });
    } else if (kind === 'bar') {
      band = { id, name: 'টেক্সট বার', top, h: 52, ph: 52, collapsible: true };
      els.push({ type: 'rect', name: 'বারের রং', band: id, fb: { t: 0, b: 0, to: null }, fullW: true, decor: true, locked: true, x: 0, y: top, w: state.w, h: 52, fill: '$panel' });
      els.push({ type: 'text', name: 'বারের লেখা', band: id, x: 20, y: top + 10, w: state.w - 40, size: 26, weight: 600, align: 'center', color: '#ffffff', text: fillTokens('%siteName% · %url%') });
    } else {
      band = { id, name: 'খালি জায়গা', top, h: 48, ph: 48, spacer: true };
    }
    B.push(band); els.forEach((e) => state.elements.push(normalize(e)));
    state.sel = els.length ? els[els.length - 1].id : null;
    afterBandChange(false); emit('select'); return band;
  };
  PCS.setMode = (m) => {
    state.mode = m === 'fixed' ? 'fixed' : 'auto';
    if (state.mode === 'fixed') state.fixedH = state.h;
    afterBandChange(false);
  };
  PCS.resetLayout = () => { if (state.tid) loadTemplate(state.tid, true); };

  /* ---------- templates ---------- */
  function instantiate(t, brand) {
    const st = {
      w: t.w, h: t.h, tid: t.id, vars: Object.assign({}, t.vars, (CFG.themeOverrides || {})[t.id] || {}), varLabels: t.varLabels || {}, elements: [],
      bands: [], groups: {}, mode: 'auto', fixedH: t.h,
    };
    let y = 0;
    (t.bands || []).forEach((b) => { st.bands.push({ id: b.id, name: b.name, top: y, h: b.h, ph: b.h, hug: b.hug ? true : undefined, flex: !!b.flex, padB: b.padB || 0, minH: b.minH || 0, collapsible: !!b.collapsible }); y += b.h; });
    if (st.bands.length && y !== t.h) console.warn('template', t.id, 'band sum', y, '!=', t.h);
    const byId = {}; st.bands.forEach((b) => (byId[b.id] = b));
    Object.keys(t.groups || {}).forEach((g) => (st.groups[g] = { name: t.groups[g] }));
    st.elements = t.elements.map((e) => {
      const el = JSON.parse(JSON.stringify(e));
      if (el.type === 'image' && el.key) el.slot = true;
      if (el.type === 'text') el.text = fillTokens(el.text);
      normalize(el);
      if (brand && el.type === 'image') {
        if (el.key === 'logo' && CFG.logo) el.src = CFG.logo;
        if (el.key === 'ad' && CFG.ads && CFG.ads[0]) el.src = CFG.ads[0];
      }
      if (st.bands.length && !el.full && !el.band) { const b = st.bands.find((b) => el.y + el.h / 2 >= b.top && el.y + el.h / 2 < b.top + b.h) || st.bands[st.bands.length - 1]; el.band = b.id; }
      if (el.fb && byId[el.band]) {
        const own = byId[el.band], to = typeof el.fb === 'object' && el.fb.to ? el.fb.to : null, end = byId[to] || own;
        el.fb = { t: el.y - own.top, b: end.top + end.h - (el.y + el.h), to };
      } else delete el.fb;
      return el;
    });
    return st;
  }
  PCS.renderThumb = function (t, width) {
    const st = instantiate(t, false), k = width / st.w;
    const c = document.createElement('canvas'); c.width = Math.round(st.w * k); c.height = Math.round(st.h * k);
    const g = c.getContext('2d'); g.scale(k, k); renderScene(g, st, { thumb: true, export: false });
    return c;
  };
  function loadTemplate(id, carry) {
    const t = (PCS.TEMPLATES || []).find((x) => x.id === id); if (!t) return;
    const keep = {};
    if (carry !== false && state.tid) state.elements.forEach((e) => {
      if (!e.key) return;
      if (e.type === 'image' && e.src) keep[e.key] = { src: e.src };
      else if (e.key === 'headline') keep[e.key] = { text: e.text };
      else if (e.key === 'panelbg' && e.imgSrc) keep[e.key] = { imgSrc: e.imgSrc, imgZoom: e.imgZoom, imgOx: e.imgOx, imgOy: e.imgOy, keepFill: e.keepFill };
    });
    const st = instantiate(t, true);
    Object.assign(state, { w: st.w, h: st.h, tid: id, vars: st.vars, varLabels: st.varLabels, elements: st.elements, sel: null, bands: st.bands, groups: st.groups, mode: 'auto', fixedH: st.h });
    state.elements.forEach((e) => { const k = e.key && keep[e.key]; if (k) { if (e.type === 'image') e.src = k.src; else Object.assign(e, k); } });
    initPB();
    applySize(); fit(); ensureFonts(); commit(); emit('structure'); emit('select');
  }
  PCS.loadTemplate = loadTemplate;

  /* ---------- fonts ---------- */
  PCS.fonts = ['Hind Siliguri', 'Noto Sans Bengali', 'Noto Serif Bengali', 'Anek Bangla', 'Baloo Da 2', 'Mukta', 'Tiro Bangla', 'Galada', 'Atma', 'Inter', 'Arial', 'Georgia'];
  (CFG.fonts || []).forEach((f) => {
    try {
      const face = new FontFace(f.family, `url(${f.file})`, { weight: String(f.weight || '400') });
      document.fonts.add(face); face.load().then(() => invalidateText()).catch(() => {});
      if (!PCS.fonts.includes(f.family)) PCS.fonts.unshift(f.family);
    } catch (e) { console.warn(e); }
  });
  function invalidateText() { state.elements.forEach((e) => { delete e._lk; }); reflow(); requestRender(); emit('fonts'); }
  function ensureFonts() {
    const seen = new Set(), jobs = [];
    state.elements.forEach((e) => {
      if (e.type !== 'text') return;
      const k = e.font + e.weight + e.italic; if (seen.has(k)) return; seen.add(k);
      jobs.push(document.fonts.load(fontStr(e, 40), 'অআকখ' + (e.text || '').slice(0, 20)).catch(() => {}));
    });
    Promise.all(jobs).then(invalidateText);
  }
  PCS.ensureFonts = ensureFonts;
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', invalidateText);
  PCS.registerFont = async function (file) {
    const family = file.name.replace(/\.[^.]+$/, '');
    const buf = await file.arrayBuffer();
    addFontData(family, buf); customFonts.push({ family, data: buf }); scheduleSave();
    return family;
  };
  const customFonts = [];
  function addFontData(family, buf) {
    const face = new FontFace(family, buf); document.fonts.add(face);
    face.load().then(() => { if (!PCS.fonts.includes(family)) PCS.fonts.unshift(family); invalidateText(); emit('fontlist'); });
  }

  /* ---------- history & autosave ---------- */
  let hist = [], hi = -1, saveT = 0, commitT = 0;
  const ser = () => JSON.stringify({ w: state.w, h: state.h, tid: state.tid, vars: state.vars, varLabels: state.varLabels, elements: state.elements, bands: state.bands, groups: state.groups, mode: state.mode, fixedH: state.fixedH }, (k, v) => (k[0] === '_' || k === 'nh' || k === 'nt' ? undefined : v));
  function applyLoaded(o) {
    Object.assign(state, { w: o.w, h: o.h, tid: o.tid, vars: o.vars, varLabels: o.varLabels, elements: o.elements, bands: o.bands || [], groups: o.groups || {}, mode: o.mode || 'auto', fixedH: o.fixedH || o.h, sel: null });
    state.elements.forEach(normalize); initPB();
    if (!o.bands) setTimeout(() => emit('legacy'), 300);
  }
  function commit() {
    clearTimeout(commitT);
    const s = ser(); if (hist[hi] === s) return;
    hist = hist.slice(0, hi + 1); hist.push(s); if (hist.length > 80) hist.shift(); hi = hist.length - 1;
    scheduleSave(); emit('change');
  }
  const commitSoon = () => { clearTimeout(commitT); commitT = setTimeout(commit, 500); };
  function restore(s) {
    const keepSel = state.sel;
    applyLoaded(JSON.parse(s)); state.sel = getEl(keepSel) ? keepSel : null;
    applySize(); ensureFonts(); requestRender(); emit('structure'); emit('select'); emit('change');
  }
  PCS.undo = () => { if (hi > 0) { hi--; restore(hist[hi]); scheduleSave(); } };
  PCS.redo = () => { if (hi < hist.length - 1) { hi++; restore(hist[hi]); scheduleSave(); } };
  PCS.canUndo = () => hi > 0; PCS.canRedo = () => hi < hist.length - 1;
  PCS.commit = commit; PCS.commitSoon = commitSoon;

  function idb() { return new Promise((res, rej) => { const r = indexedDB.open('photocard-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function kvSet(k, v) { try { const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch (e) { console.warn('save failed', e); } }
  async function kvGet(k) { try { const db = await idb(); return await new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); } catch (e) { return null; } }
  function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(() => kvSet('autosave', { state: ser(), assets, fonts: customFonts }), 700); }
  PCS.restoreAutosave = async function () {
    const d = await kvGet('autosave'); if (!d || !d.state) return false;
    (d.fonts || []).forEach((f) => { customFonts.push(f); addFontData(f.family, f.data); });
    Object.assign(assets, d.assets || {});
    applyLoaded(JSON.parse(d.state));
    applySize(); fit(); ensureFonts(); hist = []; hi = -1; commit(); emit('structure'); emit('select');
    return true;
  };
  PCS.projectJSON = () => JSON.stringify({ app: 'photocard-studio', v: 4, state: JSON.parse(ser()), assets });
  PCS.openProject = function (text) {
    const o = JSON.parse(text); if (o.app !== 'photocard-studio') throw new Error('not a project');
    Object.assign(assets, o.assets || {});
    applyLoaded(o.state);
    applySize(); fit(); ensureFonts(); commit(); emit('structure'); emit('select'); emit('assets');
  };

  /* ---------- element operations ---------- */
  PCS.touch = () => { requestRender(); emit('change'); };

  /* গ্রুপ: বক্স বদল (সরানো/স্কেল) */
  const snapMembers = (m) => m.map((e) => ({ e, x: e.x, y: e.y, w: e.w, h: e.h, size: e.size }));
  function applyGroupBox(snap, ob, nb, scaleText) {
    const kx = ob.w ? nb.w / ob.w : 1, ky = ob.h ? nb.h / ob.h : 1;
    snap.forEach((s) => {
      const e = s.e;
      e.x = nb.x + (s.x - ob.x) * kx; e.y = nb.y + (s.y - ob.y) * ky; e.w = Math.max(4, s.w * kx);
      if (e.type === 'text' && !e.autoFit) { if (scaleText) e.size = Math.max(8, Math.round(s.size * kx)); }
      else e.h = Math.max(4, s.h * ky);
      if (e.type === 'image') clampPan(e);
    });
    fixFollowers(snap.map((s) => s.e));
  }
  /* একই গ্রুপে থাকা টার্গেট + অনুসারী একসাথে সরলে দ্বিগুণ সরা আটকানো */
  function fixFollowers(list) {
    list.forEach((e) => { if (e.attach) { const t = state.elements.find((x) => x.key === e.attach && x !== e); if (t && list.includes(t)) e._pb = t.y + t.h; } });
  }
  function groupPatch(g, patch) {
    const m = g.members;
    if ('name' in patch && state.groups[g.gid]) state.groups[g.gid].name = patch.name;
    ['locked', 'hidden', 'opacity'].forEach((k) => { if (k in patch) m.forEach((e) => (e[k] = patch[k])); });
    const nb = { x: 'x' in patch ? patch.x : g.x, y: 'y' in patch ? patch.y : g.y, w: 'w' in patch ? Math.max(MIN, patch.w) : g.w, h: 'h' in patch ? Math.max(MIN, patch.h) : g.h };
    if (nb.x !== g.x || nb.y !== g.y || nb.w !== g.w || nb.h !== g.h) applyGroupBox(snapMembers(m), g, nb, false);
  }
  PCS.update = (el, patch, live) => {
    if (el.type === 'group') groupPatch(el, patch);
    else {
      patch = Object.assign({}, patch);
      if (el.full) { delete patch.x; delete patch.y; delete patch.w; delete patch.h; }
      if (el.fb) {
        if ('h' in patch) { const b = bandOf(el.band); if (b) { b.h = Math.max(24, Math.round(b.h + (patch.h - el.h))); b.hug = b.hug ? false : b.hug; } }
        delete patch.x; delete patch.y; delete patch.w; delete patch.h;
        if (el.fullW) { delete patch.x; delete patch.w; }
      }
      Object.assign(el, patch);
      if (el.type === 'image') clampPan(el);
    }
    reflowFit(); requestRender(); emit('change'); if (!live) commit(); else commitSoon();
  };
  PCS.select = (id) => { state.sel = id; requestRender(); emit('select'); };
  function addEl(el, select) {
    normalize(el); assignBand(el); state.elements.push(el); if (select !== false) state.sel = el.id;
    reflowFit(); requestRender(); commit(); emit('structure'); emit('select'); return el;
  }
  PCS.addText = (kind) => addEl({ type: 'text', name: kind === 'heading' ? 'শিরোনাম' : 'লেখা', text: kind === 'heading' ? 'আপনার শিরোনাম এখানে লিখুন' : 'এখানে আপনার লেখা', x: state.w * 0.08, y: state.h * 0.4, w: state.w * 0.84, h: 120, size: kind === 'heading' ? 64 : 36, color: '#111111', align: 'center', weight: kind === 'heading' ? 700 : 500 });
  PCS.addShape = (kind) => addEl(kind === 'circle'
    ? { type: 'ellipse', name: 'বৃত্ত', x: state.w / 2 - 110, y: state.h / 2 - 110, w: 220, h: 220, fill: '#e11d48' }
    : { type: 'rect', name: kind === 'line' ? 'রেখা' : 'আয়তক্ষেত্র', x: state.w / 2 - (kind === 'line' ? 250 : 200), y: state.h / 2 - (kind === 'line' ? 2 : 90), w: kind === 'line' ? 500 : 400, h: kind === 'line' ? 4 : 180, fill: '#e11d48', radius: kind === 'round' ? 24 : 0 });
  PCS.addDots = () => addEl({ type: 'dots', name: 'ডট প্যাটার্ন', x: state.w - 300, y: 80, w: 220, h: 220, color: '#ffffff33', locked: false });
  function addFreeImage(src, natW, natH) {
    const k = Math.min(1, Math.min(state.w * 0.8, 700) / natW, Math.min(state.h * 0.8, 700) / natH);
    const w = Math.round(natW * k), h = Math.round(natH * k);
    return addEl({ type: 'image', name: 'ছবি', src, x: Math.round((state.w - w) / 2), y: Math.round((state.h - h) / 2), w, h, fit: 'cover' });
  }
  PCS.setSrc = (el, src) => { el.src = src; el.zoom = 1; el.ox = 0; el.oy = 0; requestRender(); commit(); emit('structure'); emit('select'); };
  PCS.setShapeImg = (el, src) => { el.imgSrc = src; el.imgZoom = 1; el.imgOx = 0; el.imgOy = 0; requestRender(); commit(); emit('structure'); emit('select'); };
  PCS.addAsset = async (src) => { const url = srcUrl(src); const i = await loadImage(url); return addFreeImage(src, i.naturalWidth || 300, i.naturalHeight || 150); };
  PCS.addFiles = async function (files, target) {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    for (let i = 0; i < list.length; i++) {
      const src = await fileToSrc(list[i]);
      if (i === 0 && target && isShapeType(target.type)) { target.imgSrc = src; target.imgZoom = 1; target.imgOx = 0; target.imgOy = 0; state.sel = target.id; continue; }
      let slot = i === 0 && target && target.type === 'image' ? target : state.elements.find((e) => e.type === 'image' && /^photo/.test(e.key || '') && !e.src && !e.hidden);
      if (slot) { slot.src = src; slot.zoom = 1; slot.ox = 0; slot.oy = 0; state.sel = slot.id; }
      else { const im = await loadImage(srcUrl(src)); addFreeImage(src, im.naturalWidth || 300, im.naturalHeight || 150); }
    }
    requestRender(); commit(); emit('structure'); emit('select');
  };
  function afterRemove() {
    cleanGroups(); pruneBands(); reflowFit(); requestRender(); commit(); emit('structure'); emit('select');
  }
  PCS.remove = (el) => {
    if (el.type === 'group') state.elements = state.elements.filter((e) => e.group !== el.gid);
    else state.elements = state.elements.filter((e) => e !== el);
    if (state.sel === el.id) state.sel = null;
    afterRemove();
  };
  function cloneEl(el) { const c = JSON.parse(JSON.stringify(el, (k, v) => (k[0] === '_' ? undefined : v))); c.id = uid(); return c; }
  PCS.duplicate = (el) => {
    const members = el.type === 'group' ? el.members : [el];
    const gid = el.type === 'group' ? 'g' + uid().slice(1) : null, out = [];
    members.forEach((m) => {
      const c = cloneEl(m); c.x += 24; c.y += 24; c.name = m.name + ' কপি'; c.locked = false;
      delete c.key; delete c.fb; delete c.attach; delete c.full; delete c.fullW; delete c.group; delete c.slot;
      if (gid) c.group = gid;
      state.elements.push(c); out.push(c);
    });
    if (gid) { state.groups[gid] = { name: (state.groups[el.gid] || {}).name + ' কপি' }; state.sel = 'G:' + gid; } else state.sel = out[0].id;
    reflowFit(); requestRender(); commit(); emit('structure'); emit('select');
  };
  PCS.reorder = (el, dir) => {
    if (el.type === 'group') return;
    const a = state.elements, i = a.indexOf(el), j = clamp(i + dir, 0, a.length - 1); if (i === j) return;
    a.splice(i, 1); a.splice(j, 0, el); requestRender(); commit(); emit('structure');
  };
  PCS.moveTo = (el, where) => {
    const members = el.type === 'group' ? el.members : [el];
    state.elements = state.elements.filter((e) => !members.includes(e));
    where === 'front' ? state.elements.push(...members) : state.elements.unshift(...members);
    requestRender(); commit(); emit('structure');
  };
  PCS.alignTo = (el, how) => {
    const W = state.w, H = state.h;
    const p = { l: { x: 0 }, c: { x: (W - el.w) / 2 }, r: { x: W - el.w }, t: { y: 0 }, m: { y: (H - el.h) / 2 }, b: { y: H - el.h } }[how];
    PCS.update(el, p);
  };
  PCS.nudge = (dx, dy) => {
    const el = PCS.sel(); if (!el || el.locked || el.fb || el.full) return;
    PCS.update(el, { x: el.x + dx, y: el.y + dy }, true);
  };
  PCS.setVar = (name, val) => { state.vars[name] = val; requestRender(); emit('change'); commitSoon(); };
  PCS.setFontAll = (font) => { state.elements.forEach((e) => { if (e.type === 'text') e.font = font; }); ensureFonts(); requestRender(); commit(); emit('change'); };
  PCS.setCanvasSize = (w, h) => {
    state.w = w;
    if (state.bands.length) { state.mode = 'fixed'; state.fixedH = h; relayout(); } else state.h = h;
    applySize(); fit(); commit(); emit('change'); emit('structure');
  };
  PCS.clampPan = clampPan;
  PCS.imgDrawSize = imgDrawSize;
  PCS.wrapSelection = (el, s, e) => { const t = el.text; return t.slice(0, s) + '{' + t.slice(s, e) + '}' + t.slice(e); };

  /* ---------- গ্রুপ তৈরি/ভাঙা ---------- */
  PCS.groupIds = (ids) => {
    const els = ids.map((i) => state.elements.find((e) => e.id === i)).filter((e) => e && !e.fb && !e.full);
    if (els.length < 2) return null;
    const gid = 'g' + uid().slice(1);
    state.groups[gid] = { name: 'গ্রুপ ' + bn(Object.keys(state.groups).length + 1) };
    els.forEach((e) => (e.group = gid));
    cleanGroups(); state.sel = 'G:' + gid; commit(); requestRender(); emit('structure'); emit('select'); return gid;
  };
  PCS.ungroup = (gid) => {
    const m = state.elements.filter((e) => e.group === gid); m.forEach((e) => delete e.group); delete state.groups[gid];
    state.sel = m[0] ? m[0].id : null; commit(); requestRender(); emit('structure'); emit('select');
  };

  /* ---------- geometry ---------- */
  const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; };
  const center = (el) => ({ x: el.x + el.w / 2, y: el.y + el.h / 2 });
  function toLocal(el, p) { const c = center(el), r = rot({ x: p.x - c.x, y: p.y - c.y }, -el.rot * DEG); return { x: r.x + el.w / 2, y: r.y + el.h / 2 }; }
  /* শুধু বর্ডার/স্ট্রোকওয়ালা (ভেতর ফাঁকা) শেপ শুধু কিনারায় ধরা যায় — T9 এর সমস্যার সমাধান */
  const strokeOnly = (el) => isShapeType(el.type) && !el.fill && !el.imgSrc;
  function hitEl(el, p) {
    const l = toLocal(el, p);
    if (!(l.x >= 0 && l.y >= 0 && l.x <= el.w && l.y <= el.h)) return false;
    if (strokeOnly(el)) {
      const m = ((el.stroke && el.stroke.w) || 0) + 6 / view.zoom;
      return l.x < m || l.y < m || l.x > el.w - m || l.y > el.h - m;
    }
    return true;
  }
  function pick(p, alt) {
    const un = [], lk = [];
    for (let i = state.elements.length - 1; i >= 0; i--) {
      const e = state.elements[i]; if (e.hidden || e.type === 'dots') continue;
      if (hitEl(e, p)) (e.locked ? lk : un).push(e);
    }
    const order = un.concat(lk);
    return order[alt ? 1 : 0] || null;
  }
  function handleList(el) {
    const H = [];
    if (el.fb) H.push(['s', 0, 1]);
    else {
      const corners = [['nw', -1, -1], ['ne', 1, -1], ['se', 1, 1], ['sw', -1, 1]];
      const edges = [['w', -1, 0], ['e', 1, 0], ['n', 0, -1], ['s', 0, 1]];
      corners.forEach((h) => H.push(h));
      const smallV = el.h * view.zoom < 46, smallH = el.w * view.zoom < 46; /* ছোট বক্সে এজ-হ্যান্ডেল বাদ — নইলে সরানো যায় না */
      edges.forEach((h) => { if (el.type === 'text' && !el.autoFit && h[2] !== 0) return; if ((h[2] !== 0 && smallV) || (h[1] !== 0 && smallH)) return; H.push(h); });
    }
    const c = center(el), a = el.rot * DEG;
    return H.map(([id, dx, dy]) => { const r = rot({ x: (dx * el.w) / 2, y: (dy * el.h) / 2 }, a); return { id, dx, dy, x: c.x + r.x, y: c.y + r.y }; });
  }
  const canRotate = (el) => !el.fb && el.type !== 'group';
  function rotHandle(el) { const r = rot({ x: 0, y: -el.h / 2 - 30 / view.zoom }, el.rot * DEG), c = center(el); return { x: c.x + r.x, y: c.y + r.y }; }
  function hitHandle(el, p) {
    const t = 10 / view.zoom;
    if (canRotate(el)) { const rh = rotHandle(el); if (Math.hypot(p.x - rh.x, p.y - rh.y) < t) return { id: 'rot' }; }
    return handleList(el).find((h) => Math.abs(p.x - h.x) < t && Math.abs(p.y - h.y) < t) || null;
  }

  /* ---------- pointer interaction ---------- */
  function toScene(e) { const r = ov.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * state.w, y: ((e.clientY - r.top) / r.height) * state.h }; }
  const canPan = (el) => el.type === 'image' && el.src && (el.pan || el.fb);
  function onDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const p = toScene(e), sel = PCS.sel();
    ov.setPointerCapture(e.pointerId);
    if (sel && !sel.locked) {
      const hh = hitHandle(sel, p);
      if (hh) {
        const c = center(sel);
        if (hh.id === 'rot') { drag = { kind: 'rot', el: sel }; return; }
        if (sel.fb) { const b = bandOf(sel.band); if (b) { drag = { kind: 'bandh', band: b, sy: p.y, h0: b.h, moved: false }; return; } }
        const a = sel.rot * DEG, r = rot({ x: (-hh.dx * sel.w) / 2, y: (-hh.dy * sel.h) / 2 }, a);
        drag = { kind: 'resize', el: sel, h: hh, s: { x: sel.x, y: sel.y, w: sel.w, h: sel.h, size: sel.size }, anchor: { x: c.x + r.x, y: c.y + r.y }, snap: sel.type === 'group' ? snapMembers(sel.members) : null, moved: false };
        return;
      }
    }
    const hit = pick(p, e.altKey);
    if (hit) {
      let tgt = hit;
      if (hit.group && !e.altKey && state.sel !== hit.id) tgt = groupProxy(hit.group) || hit;
      if (state.sel !== tgt.id) { state.sel = tgt.id; emit('select'); }
      if (!tgt.locked) {
        if (tgt.type === 'group') drag = { kind: 'move', el: tgt, sp: p, ex: tgt.x, ey: tgt.y, snap: tgt.members.map((m) => ({ e: m, x: m.x, y: m.y })) };
        else if (canPan(tgt)) drag = { kind: 'pan', el: tgt, sp: p, ox: tgt.ox, oy: tgt.oy };
        else if (!tgt.fb && !tgt.full) drag = { kind: 'move', el: tgt, sp: p, ex: tgt.x, ey: tgt.y };
        if (drag) drag.moved = false;
      }
    } else if (state.sel) { state.sel = null; emit('select'); }
    requestRender();
  }
  function snapMove(el, nx, ny) {
    const T = 6 / view.zoom; guides = [];
    const xs = [0, state.w / 2, state.w], ys = [0, state.h / 2, state.h];
    state.elements.forEach((o) => { if (o === el || (el.type === 'group' && o.group === el.gid) || o.hidden || o.type === 'dots' || o.full || (o.w > state.w * 0.97 && o.h > state.h * 0.97)) return; xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
    let bx = null, by = null;
    [nx, nx + el.w / 2, nx + el.w].forEach((v) => xs.forEach((t) => { const d = t - v; if (Math.abs(d) < T && (!bx || Math.abs(d) < Math.abs(bx.d))) bx = { d, t }; }));
    [ny, ny + el.h / 2, ny + el.h].forEach((v) => ys.forEach((t) => { const d = t - v; if (Math.abs(d) < T && (!by || Math.abs(d) < Math.abs(by.d))) by = { d, t }; }));
    if (bx) { nx += bx.d; guides.push({ x: bx.t }); }
    if (by) { ny += by.d; guides.push({ y: by.t }); }
    return [nx, ny];
  }
  const cursorFor = (el) => (el.locked ? 'default' : canPan(el) ? 'grab' : el.fb || el.full ? 'default' : 'move');
  function onMove(e) {
    const p = toScene(e);
    if (!drag) {
      const sel = PCS.sel(); let cur = 'default';
      if (sel && !sel.locked) { const hh = hitHandle(sel, p); if (hh) cur = hh.id === 'rot' ? 'grab' : { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize' }[hh.id]; }
      const hit = cur === 'default' ? pick(p) : null;
      if (hit) cur = cursorFor(hit);
      ov.style.cursor = cur;
      const id = hit ? hit.id : null; if (id !== hoverId) { hoverId = id; requestRender(); }
      return;
    }
    const el = drag.el; drag.moved = true;
    if (drag.kind === 'move') {
      let nx = drag.ex + (p.x - drag.sp.x), ny = drag.ey + (p.y - drag.sp.y);
      if (!e.altKey) [nx, ny] = snapMove(el, nx, ny); else guides = [];
      if (drag.snap) {
        drag.snap.forEach((s) => { s.e.x = s.x + (nx - drag.ex); s.e.y = s.y + (ny - drag.ey); });
        fixFollowers(drag.snap.map((s) => s.e));
      } else { el.x = nx; el.y = ny; }
    } else if (drag.kind === 'pan') {
      const d = rot({ x: p.x - drag.sp.x, y: p.y - drag.sp.y }, -el.rot * DEG);
      el.ox = drag.ox + d.x / el.w; el.oy = drag.oy + d.y / el.h; clampPan(el);
    } else if (drag.kind === 'rot') {
      const c = center(el); let a = Math.atan2(p.y - c.y, p.x - c.x) / DEG + 90;
      a = ((a % 360) + 540) % 360 - 180;
      if (e.shiftKey) a = Math.round(a / 15) * 15; else { const n = Math.round(a / 45) * 45; if (Math.abs(a - n) < 3) a = n; }
      el.rot = Math.round(a * 10) / 10;
    } else if (drag.kind === 'resize') applyResize(drag, p, e.shiftKey);
    else if (drag.kind === 'bandh') { const b = drag.band; b.h = Math.max(24, Math.round(drag.h0 + (p.y - drag.sy))); if (b.hug) b.hug = false; }
    if (drag.kind !== 'rot' && drag.kind !== 'pan') { const ch = reflow(); if (ch) drag.sized = true; }
    requestRender(); emit('change');
  }
  function applyResize(d, p, shift) {
    const el = d.el, s = d.s, a = el.rot * DEG, { dx, dy } = d.h;
    const v = rot({ x: p.x - d.anchor.x, y: p.y - d.anchor.y }, -a);
    let nw = s.w, nh = s.h;
    if (dx) nw = Math.max(MIN, v.x * dx);
    if (dy) nh = Math.max(MIN, v.y * dy);
    const corner = dx && dy;
    if (corner) {
      const free = el.type === 'text' ? false : el.type === 'image' ? shift : !shift;
      if (!free) { const k = Math.max(nw / s.w, nh / s.h); nw = s.w * k; nh = s.h * k; }
    }
    if (el.type === 'text' && corner) { const k = nw / s.w; el.size = Math.max(8, Math.round(s.size * k)); if (!el.autoFit) nh = s.h * k; }
    const off = rot({ x: (-dx * nw) / 2, y: (-dy * nh) / 2 }, a);
    const nx = d.anchor.x - off.x - nw / 2, ny = d.anchor.y - off.y - nh / 2;
    if (el.type === 'group') { applyGroupBox(d.snap, s, { x: nx, y: ny, w: nw, h: nh }, !!corner); return; }
    el.w = nw; el.h = nh; el.x = nx; el.y = ny;
    if (el.type === 'image') clampPan(el);
  }
  function onUp() {
    if (!drag) return;
    const d = drag, moved = d.moved || d.kind === 'rot'; drag = null; guides = [];
    if (moved) {
      if (d.kind === 'move') (d.snap ? d.snap.map((s) => s.e) : [d.el]).forEach(rebandEl);
      reflow();
      if (d.sized && PCS.autoFit !== false) fit();
      commit(); emit('structure');
    }
    requestRender();
  }
  PCS.pickAtClient = (x, y) => pick(toScene({ clientX: x, clientY: y }), false);
  function onDbl(e) {
    const el = pick(toScene(e), false); if (!el) return;
    state.sel = el.id; emit('select'); emit('dblclick', el);
  }
  function onWheel(e) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(view.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); return; }
    const el = PCS.sel();
    if (el && el.type === 'image' && el.src && !el.locked && hitEl(el, toScene(e))) {
      e.preventDefault(); el.zoom = clamp(el.zoom * (e.deltaY < 0 ? 1.06 : 0.94), 0.2, 8); clampPan(el);
      requestRender(); emit('change'); commitSoon();
    }
  }

  /* ---------- canvas sizing, zoom, render loop ---------- */
  function sizeCanvas() {
    if (!cv) return;
    const cw = state.w * view.zoom, ch = state.h * view.zoom, W = Math.round(cw * view.dpr), H = Math.round(ch * view.dpr);
    [cv, ov].forEach((c) => { c.style.width = cw + 'px'; c.style.height = ch + 'px'; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } });
  }
  function applySize() { setZoom(view.zoom, true); }
  function setZoom(z, keep) {
    if (!cv) return;
    view.zoom = clamp(z, 0.08, 3);
    sizeCanvas(); render(); if (!keep) emit('zoom');
  }
  function fit() {
    if (!stage) return;
    const aw = stage.clientWidth - 56, ah = stage.clientHeight - 56;
    setZoom(Math.max(0.08, Math.min(aw / state.w, ah / state.h, 1)));
  }
  PCS.setZoom = (z) => setZoom(z); PCS.fit = fit; PCS.zoom = () => view.zoom;
  let raf = 0;
  function requestRender() { if (!raf) raf = requestAnimationFrame(render); }
  PCS.requestRender = requestRender;
  function render() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    const z = view.zoom * view.dpr;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(z, 0, 0, z, 0, 0);
    renderScene(cx, state, { export: false });
    drawUI(z);
  }
  function outline(el, color, w, dash) {
    const c = center(el); ux.save(); ux.translate(c.x, c.y); ux.rotate(el.rot * DEG);
    ux.strokeStyle = color; ux.lineWidth = w; ux.setLineDash(dash || []); ux.strokeRect(-el.w / 2, -el.h / 2, el.w, el.h); ux.restore();
  }
  function drawUI(z) {
    ux.setTransform(1, 0, 0, 1, 0, 0); ux.clearRect(0, 0, ov.width, ov.height); ux.setTransform(z, 0, 0, z, 0, 0);
    const px = 1 / view.zoom, ACC = '#4a55e8';
    const hov = getEl(hoverId); if (hov && hov.id !== state.sel) outline(hov, 'rgba(74,85,232,.8)', 1.5 * px);
    const el = PCS.sel();
    if (el) {
      if (el.type === 'group') el.members.forEach((m) => outline(m, 'rgba(74,85,232,.45)', 1 * px, [4 * px, 3 * px]));
      outline(el, el.locked ? 'rgba(110,116,130,.95)' : ACC, 2 * px, el.locked ? [6 * px, 5 * px] : null);
      if (!el.locked && !drag) {
        const hs = 9 * px, c = center(el);
        if (canRotate(el)) {
          const rh = rotHandle(el), top = rot({ x: 0, y: -el.h / 2 }, el.rot * DEG);
          ux.strokeStyle = ACC; ux.lineWidth = 1.5 * px; ux.beginPath(); ux.moveTo(c.x + top.x, c.y + top.y); ux.lineTo(rh.x, rh.y); ux.stroke();
          ux.fillStyle = '#fff'; ux.beginPath(); ux.arc(rh.x, rh.y, 6 * px, 0, 7); ux.fill(); ux.stroke();
        }
        handleList(el).forEach((h) => { ux.fillStyle = '#fff'; ux.strokeStyle = ACC; ux.lineWidth = 1.5 * px; ux.beginPath(); ux.rect(h.x - hs / 2, h.y - hs / 2, hs, hs); ux.fill(); ux.stroke(); });
      }
    }
    if (guides.length) { ux.strokeStyle = '#ff3d81'; ux.lineWidth = 1 * px; ux.setLineDash([]); guides.forEach((g) => { ux.beginPath(); if (g.x != null) { ux.moveTo(g.x, 0); ux.lineTo(g.x, state.h); } else { ux.moveTo(0, g.y); ux.lineTo(state.w, g.y); } ux.stroke(); }); }
    /* ব্লকের সীমারেখা (ড্র্যাগের সময় দেখায়) */
    if (drag && (drag.kind === 'bandh' || drag.kind === 'move' || drag.kind === 'resize') && state.bands.length > 1) {
      ux.strokeStyle = 'rgba(74,85,232,.5)'; ux.lineWidth = 1 * px; ux.setLineDash([8 * px, 6 * px]);
      state.bands.slice(1).forEach((b) => { ux.beginPath(); ux.moveTo(0, b.top); ux.lineTo(state.w, b.top); ux.stroke(); }); ux.setLineDash([]);
    }
  }

  /* ---------- export ---------- */
  PCS.exportCanvas = async function (scale) {
    await ensureFontsAsync();
    const c = document.createElement('canvas'); c.width = Math.round(state.w * scale); c.height = Math.round(state.h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); state.elements.forEach((e) => { delete e._lk; });
    renderScene(g, state, { export: true }); return c;
  };
  function ensureFontsAsync() {
    const jobs = []; state.elements.forEach((e) => { if (e.type === 'text') jobs.push(document.fonts.load(fontStr(e, 40), 'অআকখ').catch(() => {})); });
    return Promise.all(jobs);
  }
  PCS.emptySlots = () => state.elements.filter((e) => e.type === 'image' && e.slot && !e.src && !e.hidden && /^photo/.test(e.key || '')).length;

  /* ---------- init ---------- */
  PCS.initEngine = function (canvas, overlay, stageEl) {
    cv = canvas; ov = overlay; stage = stageEl; cx = cv.getContext('2d'); ux = ov.getContext('2d');
    ov.addEventListener('pointerdown', onDown); ov.addEventListener('pointermove', onMove);
    ov.addEventListener('pointerup', onUp); ov.addEventListener('pointercancel', onUp);
    ov.addEventListener('pointerleave', () => { if (hoverId) { hoverId = null; requestRender(); } });
    ov.addEventListener('dblclick', onDbl); ov.addEventListener('wheel', onWheel, { passive: false });
    new ResizeObserver(() => { if (PCS.autoFit !== false && !drag) fit(); }).observe(stage);
    PCS.autoFit = true; applySize();
  };
})();
