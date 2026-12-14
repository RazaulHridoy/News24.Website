/* =====================================================================
   PhotoCard Studio — ui.js
   প্যানেল, ইন্সপেক্টর, দ্রুত ফর্ম, লেয়ার, এক্সপোর্ট, শর্টকাট।
   ইন্সপেক্টরের ফিল্ড data-prop="..." দিয়ে এলিমেন্টের প্রপার্টির সাথে বাঁধা —
   নতুন কন্ট্রোল যোগ করতে index.html এ data-prop দিয়ে ইনপুট বসালেই কাজ করবে।
   ===================================================================== */
(function () {
  'use strict';
  const P = window.PCS, S = P.state, CFG = window.PCS_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const BN = '০১২৩৪৫৬৭৮৯';
  const bnum = (n) => String(n).replace(/\d/g, (d) => BN[d]);
  const TYPE_LABEL = { text: 'লেখা', image: 'ছবি', rect: 'শেপ', ellipse: 'বৃত্ত', poly: 'শেপ', dots: 'প্যাটার্ন', group: 'গ্রুপ' };
  const isShape = (t) => t === 'rect' || t === 'ellipse' || t === 'poly';

  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
  const typing = () => /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && document.activeElement.type !== 'range' && document.activeElement.type !== 'color';

  function pickFiles(multiple, cb) {
    const inp = multiple ? $('#fileImgs') : $('#fileOne');
    inp.onchange = () => { const f = [...inp.files]; inp.value = ''; if (f.length) cb(f); };
    inp.click();
  }

  /* ───────── ট্যাব ───────── */
  $$('.rb').forEach((b) => (b.onclick = () => {
    $$('.rb').forEach((x) => x.classList.toggle('on', x === b));
    $$('.tab').forEach((t) => (t.hidden = t.id !== 'tab-' + b.dataset.tab));
  }));

  /* ───────── টেমপ্লেট গ্রিড ───────── */
  function buildTplGrid() {
    const g = $('#tplGrid'); g.innerHTML = '';
    P.TEMPLATES.forEach((t, i) => {
      const b = document.createElement('button'); b.className = 'tpl'; b.dataset.id = t.id; b.title = t.name;
      const c = P.renderThumb(t, 300); c.className = 'tpl-c'; b.append(c);
      const n = document.createElement('span'); const k = document.createElement('i'); k.textContent = bnum(i + 1); n.append(k, t.name); b.append(n);
      b.onclick = () => P.loadTemplate(t.id);
      g.append(b);
    });
    markTpl();
  }
  const markTpl = () => $$('.tpl').forEach((b) => b.classList.toggle('on', b.dataset.id === S.tid));
  let thumbT; P.on('fonts', () => { clearTimeout(thumbT); thumbT = setTimeout(buildTplGrid, 250); });

  /* ───────── ফন্ট সিলেক্ট ───────── */
  function fillFonts() {
    ['#tFont', '#fontAll'].forEach((sel) => {
      const s = $(sel), cur = s.value; s.innerHTML = '';
      P.fonts.forEach((f) => { const o = document.createElement('option'); o.value = f; o.textContent = f; o.style.fontFamily = `"${f}"`; s.append(o); });
      if (cur) s.value = cur;
    });
  }
  P.on('fontlist', () => { fillFonts(); syncInsp(); });
  $('#fontAll').onchange = (e) => P.setFontAll(e.target.value);

  /* ───────── দ্রুত ফর্ম ───────── */
  let formMap = [];
  function buildForm() {
    const box = $('#formFields'); box.innerHTML = ''; formMap = [];
    S.elements.forEach((el) => {
      if (!el.key || el.type === 'dots') return;
      const f = document.createElement('div'); f.className = 'ff';
      const lab = document.createElement('label'); lab.textContent = el.name; f.append(lab);
      if (el.type === 'text') {
        const inp = document.createElement(el.key === 'headline' ? 'textarea' : 'input');
        if (el.key === 'headline') inp.rows = 3; inp.value = el.text; inp.spellcheck = false;
        inp.oninput = () => { P.update(el, { text: inp.value }, true); };
        inp.onfocus = () => P.select(el.id);
        f.append(inp); formMap.push({ el, inp });
      } else if (isShape(el.type)) {
        const row = document.createElement('div'); row.className = 'ffimg';
        const th = document.createElement('div'); th.className = 'th';
        const b1 = document.createElement('button'); b1.className = 'btn sm'; b1.textContent = 'ছবি বাছুন';
        const b2 = document.createElement('button'); b2.className = 'btn sm ghost'; b2.textContent = 'সরান';
        b1.onclick = () => pickFiles(false, (fl) => P.addFiles(fl, el));
        b2.onclick = () => P.update(el, { imgSrc: null, imgZoom: 1, imgOx: 0, imgOy: 0 });
        th.onclick = b1.onclick; lab.textContent = el.name + ' — ছবি (ঐচ্ছিক)';
        row.append(th, b1, b2); f.append(row); formMap.push({ el, th, shape: true });
      } else if (el.type === 'image') {
        const row = document.createElement('div'); row.className = 'ffimg';
        const th = document.createElement('div'); th.className = 'th';
        const b1 = document.createElement('button'); b1.className = 'btn sm'; b1.textContent = 'ছবি বাছুন';
        const b2 = document.createElement('button'); b2.className = 'btn sm ghost'; b2.textContent = 'মুছুন';
        b1.onclick = () => pickFiles(el.key === 'photo', (fl) => { P.addFiles(fl, el); });
        b2.onclick = () => P.update(el, { src: null, zoom: 1, ox: 0, oy: 0 });
        th.onclick = b1.onclick;
        row.append(th, b1, b2); f.append(row); formMap.push({ el, th });
      }
      box.append(f);
    });
    syncForm();
    const tv = $('#themeVars'); tv.innerHTML = '';
    Object.keys(S.varLabels || {}).forEach((k) => {
      const l = document.createElement('label'); l.className = 'vr';
      const i = document.createElement('input'); i.type = 'color'; i.value = P.colorHex(S.vars[k]); i.dataset.k = k;
      i.oninput = () => P.setVar(k, i.value);
      l.append(i, document.createTextNode(S.varLabels[k])); tv.append(l);
    });
  }
  function syncForm() {
    formMap.forEach((m) => {
      if (m.inp && document.activeElement !== m.inp) m.inp.value = m.el.text;
      if (m.th) { const u = P.srcUrl(m.shape ? m.el.imgSrc : m.el.src); m.th.style.backgroundImage = u ? `url("${u}")` : ''; m.th.classList.toggle('blank', !u); }
    });
    $$('#themeVars input').forEach((i) => { if (document.activeElement !== i) i.value = P.colorHex(S.vars[i.dataset.k]); });
  }

  /* ───────── যোগ করুন ───────── */
  $('#addImages').onclick = () => pickFiles(true, (f) => P.addFiles(f, null));
  $$('[data-add]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.add;
    if (k === 'heading' || k === 'text') P.addText(k); else if (k === 'dots') P.addDots(); else P.addShape(k);
  }));
  $$('[data-size]').forEach((b) => (b.onclick = () => { const [w, h] = b.dataset.size.split(',').map(Number); P.setCanvasSize(w, h); }));
  $('#applySize').onclick = () => { const w = +$('#cw').value, h = +$('#ch').value; if (w >= 200 && h >= 200) P.setCanvasSize(w, h); };

  /* ───────── লেয়ার (গ্রুপসহ) ───────── */
  const checked = new Set();
  function buildLayers() {
    const ul = $('#layerList'); ul.innerHTML = '';
    const mk = (txt, title, fn) => { const b = document.createElement('button'); b.className = 'lb'; b.textContent = txt; b.title = title; b.onclick = (e) => { e.stopPropagation(); fn(); }; return b; };
    const seenG = new Set();
    S.elements.slice().reverse().forEach((el) => {
      if (el.group && !seenG.has(el.group)) {
        seenG.add(el.group);
        const g = P.groupProxy(el.group), id = 'G:' + el.group;
        const li = document.createElement('li'); li.className = 'gh' + (S.sel === id ? ' on' : '') + (g.hidden ? ' off' : '');
        const name = document.createElement('span'); name.className = 'ln'; name.textContent = '▣ ' + g.name;
        const ty = document.createElement('em'); ty.textContent = 'গ্রুপ';
        li.append(mk(g.hidden ? '◌' : '●', 'দেখান/লুকান', () => P.update(P.groupProxy(el.group), { hidden: !g.hidden })), mk(g.locked ? '🔒' : '🔓', 'তালা', () => P.update(P.groupProxy(el.group), { locked: !g.locked })), name, ty);
        li.onclick = () => P.select(id); ul.append(li);
      }
      const li = document.createElement('li'); li.className = (el.id === S.sel ? 'on' : '') + (el.hidden ? ' off' : '') + (el.group ? ' gm' : '');
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = checked.has(el.id); cb.disabled = !!(el.fb || el.full); cb.title = 'গ্রুপের জন্য বাছুন';
      cb.onclick = (e) => e.stopPropagation(); cb.onchange = () => { cb.checked ? checked.add(el.id) : checked.delete(el.id); updateGrpBtn(); };
      const name = document.createElement('span'); name.className = 'ln'; name.textContent = el.name;
      const ty = document.createElement('em'); ty.textContent = TYPE_LABEL[el.type];
      li.append(cb, mk(el.hidden ? '◌' : '●', 'দেখান/লুকান', () => { P.update(el, { hidden: !el.hidden }); P.emit('structure'); }), mk(el.locked ? '🔒' : '🔓', 'তালা', () => { P.update(el, { locked: !el.locked }); P.emit('structure'); }), name, ty,
        mk('↑', 'সামনে', () => P.reorder(el, 1)), mk('↓', 'পেছনে', () => P.reorder(el, -1)));
      li.onclick = () => P.select(el.id);
      ul.append(li);
    });
    updateGrpBtn();
  }
  function updateGrpBtn() {
    [...checked].forEach((id) => { if (!P.getEl(id)) checked.delete(id); });
    $('#grpMake').disabled = checked.size < 2;
    const s = P.sel(); $('#grpOpen').disabled = !(s && (s.type === 'group' || s.group));
  }
  $('#grpMake').onclick = () => { const g = P.groupIds([...checked]); checked.clear(); if (g) toast('গ্রুপ তৈরি হয়েছে'); };
  const openGroup = () => { const s = P.sel(); const gid = s && (s.type === 'group' ? s.gid : s.group); if (gid) { P.ungroup(gid); toast('গ্রুপ খোলা হয়েছে'); } };
  $('#grpOpen').onclick = openGroup; $('#grpOpen2').onclick = openGroup;
  $('#grpName').oninput = (e) => { const s = P.sel(); if (s && s.type === 'group') { P.update(s, { name: e.target.value }, true); } };

  /* ───────── ব্লক ট্যাব ───────── */
  function buildBlocks() {
    const ul = $('#bandList'); ul.innerHTML = '';
    const bs = P.bands();
    $$('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === S.mode));
    $('#modeHint').textContent = S.mode === 'auto' ? 'কার্ডের মাপ নিজে বদলায়: অংশ মুছলে ছোট, বাড়ালে বড় হয়।' : 'কার্ডের মাপ ঠিক থাকে (' + bnum(S.fixedH) + ' px); ছবির অংশ বাকি জায়গা নেয়।';
    if (!bs.length) { ul.innerHTML = '<li><span class="bn">এই প্রজেক্টে ব্লক নেই</span><span class="hint">টেমপ্লেট আবার বেছে নিলে অটো-লেআউট চালু হবে।</span></li>'; return; }
    bs.forEach((b, i) => {
      const li = document.createElement('li'); li.dataset.id = b.id;
      const n = document.createElement('span'); n.className = 'bn'; n.innerHTML = ''; n.textContent = b.name;
      if (b.flex) { const sm = document.createElement('small'); sm.textContent = S.mode === 'fixed' ? '(বাকি জায়গা)' : ''; n.append(sm); }
      const bb = document.createElement('div'); bb.className = 'bb';
      const mkb = (t, ti, fn, dis) => { const x = document.createElement('button'); x.className = 'lb'; x.textContent = t; x.title = ti; x.disabled = !!dis; x.onclick = fn; return x; };
      bb.append(mkb('↑', 'উপরে', () => P.moveBand(b.id, -1), i === 0), mkb('↓', 'নিচে', () => P.moveBand(b.id, 1), i === bs.length - 1), mkb('🗑', 'ব্লক মুছুন', () => { if (!P.removeBand(b.id)) toast('ছবির ব্লক মোছা যায় না'); }, b.flex));
      const bc = document.createElement('div'); bc.className = 'bc';
      const num = document.createElement('input'); num.type = 'number'; num.min = 24; num.max = 2400; num.value = Math.round(b.h); num.dataset.h = b.id; num.title = 'উচ্চতা (px)';
      num.oninput = () => { const v = +num.value; if (v >= 24) P.setBandH(b.id, v, true); };
      num.onchange = () => P.commit();
      const px = document.createElement('span'); px.className = 'hint'; px.textContent = 'px উচ্চতা';
      bc.append(num, px);
      if (b.hug !== undefined) {
        const lb = document.createElement('label'); lb.className = 'ck'; const ck = document.createElement('input'); ck.type = 'checkbox'; ck.checked = !!b.hug; ck.dataset.hug = b.id;
        ck.onchange = () => P.setBandHug(b.id, ck.checked); lb.append(ck, document.createTextNode('অটো')); lb.title = 'ভেতরের লেখা অনুযায়ী উচ্চতা নিজে ঠিক হবে'; bc.append(lb);
      }
      li.append(n, bb, bc); ul.append(li);
    });
  }
  function syncBlocks() {
    P.bands().forEach((b) => {
      const n = $(`input[data-h="${b.id}"]`); if (n && document.activeElement !== n) n.value = Math.round(b.h);
      const c = $(`input[data-hug="${b.id}"]`); if (c) c.checked = !!b.hug;
    });
  }
  $$('#modeSeg button').forEach((b) => (b.onclick = () => { P.setMode(b.dataset.v); }));
  $$('[data-band]').forEach((b) => (b.onclick = () => { if (!P.addBand(b.dataset.band)) toast('আগে একটি টেমপ্লেট বাছুন'); }));
  $('#resetLayout').onclick = () => { P.resetLayout(); toast('লেআউট মূল অবস্থায় ফিরেছে'); };

  /* ───────── ব্র্যান্ড / লাইব্রেরি ───────── */
  function useAsset(src) {
    const el = P.sel();
    if (el && el.type === 'image') P.setSrc(el, src); else P.addAsset(src);
  }
  function libTile(src, label) {
    const b = document.createElement('button'); b.className = 'lt'; b.title = label || '';
    const u = P.srcUrl(src); b.style.backgroundImage = `url("${u}")`; b.onclick = () => useAsset(src); return b;
  }
  function addTile(cb) { const b = document.createElement('button'); b.className = 'lt plus'; b.textContent = '＋'; b.title = 'আপলোড'; b.onclick = cb; return b; }
  function buildLib() {
    const bl = $('#brandLogo'); bl.innerHTML = '';
    if (CFG.logo) bl.append(libTile(CFG.logo, 'ব্র্যান্ড লোগো')); else bl.innerHTML = '<small class="hint">config.js এ logo সেট করুন</small>';
    const ba = $('#brandAds'); ba.innerHTML = '';
    (CFG.ads || []).forEach((a) => ba.append(libTile(a, a)));
    if (!(CFG.ads || []).length) ba.innerHTML = '<small class="hint">config.js এর ads তালিকায় ব্যানার যোগ করুন</small>';
    const lg = $('#libGrid'); lg.innerHTML = '';
    Object.keys(P.assets).forEach((id) => lg.append(libTile('asset:' + id, P.assets[id].name)));
    lg.append(addTile(() => pickFiles(true, async (fl) => { for (const f of fl) await P.fileToSrc(f); toast('লাইব্রেরিতে যোগ হয়েছে'); })));
  }
  P.on('assets', buildLib);
  $('#addFont').onclick = () => { const i = $('#fileFont'); i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; try { const n = await P.registerFont(f); $('#fontMsg').textContent = '“' + n + '” যোগ হয়েছে — লেখার ফন্ট তালিকায় পাবেন।'; toast('ফন্ট যোগ হয়েছে'); } catch (e) { toast('ফন্ট পড়া যায়নি'); } }; i.click(); };

  /* ───────── ইন্সপেক্টর ───────── */
  const hexOf = (v) => (v ? P.colorHex(v) : '#000000');
  function setCtl(c, el) {
    const p = c.dataset.prop; if (!(p in el) && el[p] === undefined) return;
    let v = el[p];
    if (c.classList.contains('seg')) { const val = c.dataset.bool ? (v ? '1' : '0') : String(v); $$('button', c).forEach((b) => b.classList.toggle('on', b.dataset.v === val)); return; }
    if (c.dataset.kind === 'toggle') { c.classList.toggle('on', !!v); return; }
    if (document.activeElement === c) return;
    if (c.type === 'checkbox') c.checked = !!v;
    else if (c.type === 'color') c.value = hexOf(v);
    else if (c.type === 'number' || c.type === 'range') { if (c.dataset.scale) v = v * +c.dataset.scale; c.value = c.dataset.round || c.dataset.scale ? Math.round(v) : Math.round(v * 100) / 100; }
    else c.value = v == null ? '' : v;
  }
  function syncInsp() {
    const el = P.sel();
    $('#inspEmpty').hidden = !!el; $('#inspBody').hidden = !el;
    syncForm(); updateStatus();
    if (!el) return;
    $('#inspTitle').textContent = el.name; $('#inspType').textContent = TYPE_LABEL[el.type];
    const isShapeT = ['rect', 'ellipse', 'poly', 'dots'].includes(el.type);
    const isGrp = el.type === 'group';
    $('#sec-group').hidden = !isGrp; if (isGrp && document.activeElement !== $('#grpName')) $('#grpName').value = el.name;
    $('#sec-text').hidden = el.type !== 'text'; $('#sec-image').hidden = el.type !== 'image'; $('#sec-shape').hidden = !isShapeT; $('#sec-common').hidden = false;
    $('#rotRow').hidden = isGrp || !!el.fb; $('#fbNote').hidden = !el.fb;
    $$('#sec-common .four input').forEach((i, k) => { i.disabled = !!(el.fb && k !== 3) || !!el.full; });
    $('#shImg').hidden = !isShape(el.type);
    if (isShape(el.type)) {
      const su = P.srcUrl(el.imgSrc), st = $('#shImgThumb'); st.style.backgroundImage = su ? `url("${su}")` : ''; st.classList.toggle('blank', !su);
      $('#shImgOpts').hidden = !su;
    }
    if (isShapeT) {
      const g = el.fill && typeof el.fill === 'object';
      $('#fillSolid').hidden = g || el.type === 'dots'; $('#fillGrad').hidden = !g; $('#dotColor').hidden = el.type !== 'dots'; $('#radRow').hidden = el.type === 'ellipse' || el.type === 'dots' || el.type === 'poly';
      if (g) { $('#g1').value = hexOf(el.fill.s[0][0]); $('#g2').value = hexOf(el.fill.s[el.fill.s.length - 1][0]); $('#gAngle').value = el.fill.a == null ? 180 : el.fill.a; }
    }
    $$('[data-prop]', $('#insp')).forEach((c) => setCtl(c, el));
    $('#bgOn').checked = !!el.bg;
    const u = P.srcUrl(el.src); const th = $('#imgThumb'); th.style.backgroundImage = u ? `url("${u}")` : ''; th.classList.toggle('blank', !u);
    $('#opLock').textContent = el.locked ? 'তালা খুলুন' : 'তালা'; $('#opHide').textContent = el.hidden ? 'দেখান' : 'লুকান';
    $('#opLock').classList.toggle('on', el.locked);
    updateGrpBtn();
  }
  function readCtl(c) {
    if (c.type === 'checkbox') return c.checked;
    if (c.type === 'number' || c.type === 'range') { let n = parseFloat(c.value); if (isNaN(n)) return undefined; if (c.dataset.scale) n /= +c.dataset.scale; return c.dataset.round ? Math.round(n) : n; }
    if (c.dataset.num) return +c.value;
    return c.value;
  }
  $('#insp').addEventListener('input', (e) => {
    const c = e.target; const el = P.sel(); if (!el) return;
    if (c.id === 'g1' || c.id === 'g2' || c.id === 'gAngle') {
      const f = JSON.parse(JSON.stringify(el.fill));
      if (c.id === 'g1') f.s[0][0] = c.value; else if (c.id === 'g2') f.s[f.s.length - 1][0] = c.value; else f.a = +c.value;
      P.update(el, { fill: f }, true); return;
    }
    if (!c.dataset.prop || c.closest('.seg') || c.dataset.kind === 'toggle') return;
    const v = readCtl(c); if (v === undefined) return;
    P.update(el, { [c.dataset.prop]: v }, true); syncInsp();
  });
  $('#insp').addEventListener('change', (e) => { if (e.target.dataset && (e.target.dataset.prop || /^g/.test(e.target.id))) P.commit(); });
  $$('#insp .seg').forEach((seg) => seg.addEventListener('click', (e) => {
    const b = e.target.closest('button'); const el = P.sel(); if (!b || !el) return;
    P.update(el, { [seg.dataset.prop]: seg.dataset.bool ? b.dataset.v === '1' : b.dataset.v }); syncInsp();
  }));
  $$('#insp .tg').forEach((b) => b.addEventListener('click', () => { const el = P.sel(); if (el) { P.update(el, { [b.dataset.prop]: !el[b.dataset.prop] }); syncInsp(); } }));
  $('#bgOn').onchange = (e) => { const el = P.sel(); if (el) { P.update(el, { bg: e.target.checked ? (el._bgLast || '#111111') : null }); if (!e.target.checked) el._bgLast = null; syncInsp(); } };
  $('#btnHl').onclick = () => {
    const el = P.sel(), t = $('#tText'); if (!el || el.type !== 'text') return;
    const s = t.selectionStart, e = t.selectionEnd; if (s === e) { toast('আগে টেক্সট বক্সে কিছু অংশ সিলেক্ট করুন'); return; }
    P.update(el, { text: P.wrapSelection(el, s, e) }); syncInsp();
  };
  $('#imgReplace').onclick = () => { const el = P.sel(); if (el) pickFiles(false, (f) => P.addFiles(f, el)); };
  $('#imgClear').onclick = () => { const el = P.sel(); if (el) P.update(el, { src: null, zoom: 1, ox: 0, oy: 0 }); };
  $('#shImgPick').onclick = () => { const el = P.sel(); if (el) pickFiles(false, (f) => P.addFiles(f, el)); };
  $('#shImgClear').onclick = () => { const el = P.sel(); if (el) P.update(el, { imgSrc: null, imgZoom: 1, imgOx: 0, imgOy: 0 }); };
  $('#opDup').onclick = () => { const el = P.sel(); if (el) P.duplicate(el); };
  $('#opDel').onclick = () => { const el = P.sel(); if (el) P.remove(el); };
  $('#opFront').onclick = () => { const el = P.sel(); if (el) P.moveTo(el, 'front'); };
  $('#opBack').onclick = () => { const el = P.sel(); if (el) P.moveTo(el, 'back'); };
  $('#opLock').onclick = () => { const el = P.sel(); if (el) { P.update(el, { locked: !el.locked }); P.emit('structure'); syncInsp(); } };
  $('#opHide').onclick = () => { const el = P.sel(); if (el) { P.update(el, { hidden: !el.hidden }); P.emit('structure'); syncInsp(); } };
  $$('[data-align]').forEach((b) => (b.onclick = () => { const el = P.sel(); if (el) P.alignTo(el, b.dataset.align); }));

  P.on('dblclick', (el) => {
    if (el.type === 'text') { const t = $('#tText'); t.focus(); t.select(); }
    else if (el.type === 'image') pickFiles(false, (f) => P.addFiles(f, el));
  });

  /* ───────── হেডার ───────── */
  $('#undo').onclick = P.undo; $('#redo').onclick = P.redo;
  function updateHistoryBtns() { $('#undo').disabled = !P.canUndo(); $('#redo').disabled = !P.canRedo(); }
  const stamp = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
  function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  $('#btnExport').onclick = async () => {
    if (P.emptySlots()) toast('সতর্কতা: কিছু ছবির স্লট এখনো ফাঁকা');
    const fmt = $('#expFmt').value;
    try {
      const c = await P.exportCanvas(+$('#expScale').value);
      c.toBlob((b) => { if (!b) return toast(FILE_MSG); download(b, `photocard-${stamp()}.${fmt === 'png' ? 'png' : 'jpg'}`); toast('ডাউনলোড শুরু হয়েছে'); }, fmt === 'png' ? 'image/png' : 'image/jpeg', 0.93);
    } catch (e) { toast(FILE_MSG); }
  };
  const FILE_MSG = 'এক্সপোর্ট আটকে গেছে: ফাইল ডাবল-ক্লিক না করে VS Code Live Server বা GitHub Pages থেকে খুলুন।';
  $('#btnCopy').onclick = async () => {
    try { const c = await P.exportCanvas(1); const b = await new Promise((r) => c.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toast('ছবি কপি হয়েছে — সরাসরি পেস্ট করুন'); }
    catch (e) { toast(location.protocol === 'file:' ? FILE_MSG : 'কপি করা যায়নি, ডাউনলোড ব্যবহার করুন'); }
  };
  $('#btnSaveProject').onclick = () => { download(new Blob([P.projectJSON()], { type: 'application/json' }), `photocard-project-${stamp()}.json`); toast('প্রজেক্ট ফাইল সেভ হয়েছে'); };
  $('#btnOpenProject').onclick = () => { const i = $('#fileProject'); i.onchange = async () => { const f = i.files[0]; i.value = ''; if (!f) return; try { P.openProject(await f.text()); toast('প্রজেক্ট খোলা হয়েছে'); } catch (e) { toast('এটি PhotoCard প্রজেক্ট ফাইল নয়'); } }; i.click(); };
  function setTheme(t) { document.documentElement.dataset.theme = t; try { localStorage.setItem('pcs-theme', t); } catch (e) {} }
  $('#btnTheme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  try { const t = localStorage.getItem('pcs-theme'); if (t) setTheme(t); } catch (e) {}

  /* ───────── জুম ───────── */
  $('#zIn').onclick = () => { P.autoFit = false; P.setZoom(P.zoom() * 1.15); };
  $('#zOut').onclick = () => { P.autoFit = false; P.setZoom(P.zoom() / 1.15); };
  $('#zFit').onclick = () => { P.autoFit = true; P.fit(); };
  P.on('zoom', () => { $('#zVal').textContent = bnum(Math.round(P.zoom() * 100)) + '%'; });

  /* ───────── স্ট্যাটাস ───────── */
  function updateStatus() {
    const el = P.sel();
    $('#status').textContent = `${bnum(S.w)}×${bnum(S.h)} px · ${bnum(S.elements.length)} লেয়ার` + (el ? ` · ${el.name}: ${bnum(Math.round(el.w))}×${bnum(Math.round(el.h))}` : '');
    $('#cw').value = S.w; $('#ch').value = S.h;
    if (P.bands().length) $('#status').textContent += ' · ' + (S.mode === 'auto' ? 'অটো সাইজ' : 'ফিক্সড সাইজ');
    const t = P.TEMPLATES.find((x) => x.id === S.tid); $('#tplName').textContent = t ? 'টেমপ্লেট: ' + t.name : 'বাংলা নিউজ কার্ড';
  }

  /* ───────── ড্র্যাগ-ড্রপ, পেস্ট, কিবোর্ড ───────── */
  const stage = $('#stage');
  ['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); $('#board').classList.add('dragging'); } }));
  ['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, () => $('#board').classList.remove('dragging')));
  stage.addEventListener('drop', (e) => {
    e.preventDefault(); const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/')); if (!files.length) return;
    const t = P.pickAtClient(e.clientX, e.clientY); P.addFiles(files, t && t.type === 'image' ? t : null);
  });
  document.addEventListener('paste', (e) => {
    if (typing()) return; const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter((f) => f.type.startsWith('image/')); if (!files.length) return;
    e.preventDefault(); const t = P.sel(); P.addFiles(files, t && t.type === 'image' ? t : null);
  });
  document.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { if (typing()) return; e.preventDefault(); e.shiftKey ? P.redo() : P.undo(); return; }
    if (mod && k === 'y') { if (typing()) return; e.preventDefault(); P.redo(); return; }
    if (typing()) return;
    const el = P.sel();
    if (mod && k === 'd' && el) { e.preventDefault(); P.duplicate(el); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && el) { e.preventDefault(); P.remove(el); }
    else if (e.key === 'Escape') P.select(null);
    else if (e.key.startsWith('Arrow') && el) { e.preventDefault(); const d = e.shiftKey ? 10 : 1; P.nudge(e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0); }
  });

  /* ───────── ইভেন্ট জোড়া ───────── */
  P.on('structure', () => { buildForm(); buildLayers(); buildBlocks(); markTpl(); updateStatus(); });
  P.on('legacy', () => toast('পুরনো প্রজেক্ট খোলা হয়েছে — অটো-লেআউট চালু করতে টেমপ্লেটটি আবার বেছে নিন (ছবি-শিরোনাম থাকবে)'));
  P.on('select', () => { buildLayers(); syncInsp(); });
  P.on('change', () => { syncInsp(); syncBlocks(); updateHistoryBtns(); });
  P.on('fontlist', buildForm);

  /* ───────── শুরু ───────── */
  P.initEngine($('#cv'), $('#ov'), $('#stage'));
  fillFonts(); buildTplGrid(); buildLib(); buildBlocks();
  (async () => {
    const ok = await P.restoreAutosave();
    if (ok) toast('আগের কাজ ফিরিয়ে আনা হয়েছে — নতুন শুরু করতে একটি টেমপ্লেট বাছুন');
    else P.loadTemplate(CFG.defaultTemplate || 't1', false);
    buildLib(); updateHistoryBtns(); P.emit('zoom');
    if (location.protocol === 'file:') setTimeout(() => toast('টিপস: ডাউনলোড চালু রাখতে Live Server বা GitHub Pages ব্যবহার করুন (গাইড দেখুন)'), 2800);
  })();
  window.addEventListener('beforeunload', () => {});
})();
