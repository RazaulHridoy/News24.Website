/* =====================================================================
   PhotoCard Studio — importer.js  (v3.1)
   টপ বারে নিউজ / ইউটিউব লিংক পেস্ট → শিরোনাম আনা → রিরাইট → টেমপ্লেটের
   শিরোনামে বসানো + লিংকের ছবি ছবির স্লটে বসানো।

   • লিংক না হলে (সাধারণ লেখা পেস্ট করলে) সেটাকেই শিরোনাম ধরে রিরাইট করে।
   • রিরাইট: AI কী দিলে (Claude/Gemini) সত্যিকারের রিরাইট; না দিলে শিরোনাম
     পরিষ্কার করে টেমপ্লেটের লাইন সংখ্যায় সুন্দর করে ভাগ হয়।
   • ব্রাউজার থেকে সরাসরি অন্য সাইট পড়া CORS-এ আটকায়, তাই একাধিক পাবলিক
     সেবা পরপর চেষ্টা হয়; নিজের প্রক্সি (worker/cors-proxy.js) দিলে সেটাই আগে।
   • API কী শুধু এই ব্রাউজারের localStorage-এ থাকে; ফাইলে/GitHub-এ যায় না।
   সেটিংস কনফিগ (ঐচ্ছিক): config.js এ PCS_CONFIG.import = { proxy:'…' }
   ===================================================================== */
(function () {
  'use strict';
  const P = window.PCS, S = P.state, CFG = window.PCS_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const KEY = 'pcs-import-settings';
  const DEF = { provider: 'none', claudeKey: '', claudeModel: 'claude-haiku-5-5', geminiKey: '', geminiModel: 'gemini-2.0-flash', proxy: '', withImage: true, style: '' };
  const settings = () => { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {} return Object.assign({}, DEF, CFG.import || {}, o); };
  const saveSettings = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };

  let toastT;
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3800); };
  const form = $('#importForm'), input = $('#importUrl');
  const status = (m) => { $('#status').textContent = m; };

  /* ───────── সেটিংস ডায়ালগ ───────── */
  const dlg = $('#importDlg');
  function showProv() { const v = $('#impProv').value; $('#impClaude').hidden = v !== 'claude'; $('#impGemini').hidden = v !== 'gemini'; }
  $('#importSet').onclick = () => {
    const s = settings();
    $('#impProv').value = s.provider; $('#impClaudeKey').value = s.claudeKey; $('#impClaudeModel').value = s.claudeModel;
    $('#impGeminiKey').value = s.geminiKey; $('#impGeminiModel').value = s.geminiModel; $('#impProxy').value = s.proxy;
    $('#impImg').checked = !!s.withImage; $('#impStyle').value = s.style; showProv();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  };
  $('#impProv').onchange = showProv;
  $('#impSave').onclick = () => {
    saveSettings({ provider: $('#impProv').value, claudeKey: $('#impClaudeKey').value.trim(), claudeModel: $('#impClaudeModel').value.trim() || DEF.claudeModel,
      geminiKey: $('#impGeminiKey').value.trim(), geminiModel: $('#impGeminiModel').value.trim() || DEF.geminiModel, proxy: $('#impProxy').value.trim(), withImage: $('#impImg').checked, style: $('#impStyle').value.trim() });
    toast('ইমপোর্ট সেটিংস সেভ হয়েছে');
  };

  /* ───────── লিংক বিশ্লেষণ ───────── */
  const isUrl = (t) => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(t.trim()) && !/\s/.test(t.trim());
  const normUrl = (t) => (/^https?:\/\//i.test(t) ? t.trim() : 'https://' + t.trim());
  function ytId(u) {
    try {
      const x = new URL(u), h = x.hostname.replace(/^www\.|^m\./, '');
      if (h === 'youtu.be') return x.pathname.slice(1).split('/')[0];
      if (/(^|\.)youtube\.com$/.test(h)) { if (x.searchParams.get('v')) return x.searchParams.get('v'); const m = x.pathname.match(/\/(shorts|embed|live)\/([\w-]{6,})/); if (m) return m[2]; }
    } catch (e) {}
    return null;
  }
  async function fj(url, opt, ms) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 12000);
    try { const r = await fetch(url, Object.assign({ signal: ctl.signal }, opt || {})); if (!r.ok) throw new Error('HTTP ' + r.status); return r; } finally { clearTimeout(t); }
  }
  function metaFromHtml(html, base) {
    const d = new DOMParser().parseFromString(html, 'text/html');
    const m = (...names) => { for (const n of names) { const e = d.querySelector(`meta[property="${n}"],meta[name="${n}"]`); if (e && e.content) return e.content.trim(); } return ''; };
    let img = m('og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src');
    try { if (img) img = new URL(img, base).href; } catch (e) {}
    return { title: m('og:title', 'twitter:title') || (d.title || '').trim(), image: img, site: m('og:site_name'), desc: m('og:description', 'description') };
  }
  async function fetchMeta(url, st) {
    const s = settings(), id = ytId(url), tries = [];
    if (id) {
      tries.push(async () => { const j = await (await fj('https://noembed.com/embed?url=' + encodeURIComponent(url))).json(); if (!j.title) throw 0; return { title: j.title, image: j.thumbnail_url, site: j.author_name || 'YouTube' }; });
      tries.push(async () => { const j = await (await fj('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url))).json(); return { title: j.title, image: j.thumbnail_url, site: j.author_name || 'YouTube' }; });
    }
    if (s.proxy) tries.push(async () => metaFromHtml(await (await fj(s.proxy + encodeURIComponent(url))).text(), url));
    tries.push(async () => { const j = (await (await fj('https://api.microlink.io/?url=' + encodeURIComponent(url))).json()).data || {}; if (!j.title) throw 0; return { title: j.title, image: j.image && j.image.url, site: j.publisher, desc: j.description }; });
    tries.push(async () => metaFromHtml(await (await fj('https://api.allorigins.win/raw?url=' + encodeURIComponent(url))).text(), url));
    tries.push(async () => metaFromHtml(await (await fj('https://corsproxy.io/?url=' + encodeURIComponent(url))).text(), url));
    let meta = null;
    for (const t of tries) { try { const m = await t(); if (m && m.title) { meta = m; break; } } catch (e) { /* পরের চেষ্টা */ } }
    if (meta && id && !meta.image) meta.image = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    if (meta && id) meta.ytId = id;
    return meta;
  }
  async function fetchImageFile(url, ytid) {
    const s = settings(), list = [];
    if (ytid) list.push(`https://i.ytimg.com/vi/${ytid}/maxresdefault.jpg`);
    list.push(url);
    const cands = [];
    list.forEach((u) => { cands.push(u); cands.push('https://images.weserv.nl/?url=' + encodeURIComponent(u.replace(/^https?:\/\//, '')) + '&output=jpg&q=92'); if (s.proxy) cands.push(s.proxy + encodeURIComponent(u)); cands.push('https://api.allorigins.win/raw?url=' + encodeURIComponent(u)); });
    if (ytid) cands.push('https://i.ytimg.com/vi/' + ytid + '/hqdefault.jpg', 'https://images.weserv.nl/?url=' + encodeURIComponent('i.ytimg.com/vi/' + ytid + '/hqdefault.jpg') + '&output=jpg');
    for (const u of cands) {
      try {
        const b = await (await fj(u, {}, 15000)).blob();
        if (b.type.startsWith('image/') && b.size > 3000) { const ext = b.type.split('/')[1].split('+')[0] || 'jpg'; return new File([b], 'import.' + ext, { type: b.type }); }
      } catch (e) { /* পরেরটা */ }
    }
    return null;
  }

  /* ───────── শিরোনাম পরিষ্কার ও ভাগ ───────── */
  function cleanTitle(t, site) {
    t = String(t || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
    const sep = /\s+(\||–|—|::|-|•)\s+/;
    const parts = t.split(sep).filter((_, i) => i % 2 === 0);
    if (parts.length > 1) {
      const last = parts[parts.length - 1], first = parts[0];
      const looksSite = (x) => x.length <= 28 || (site && x.toLowerCase().includes(String(site).toLowerCase())) || /(\.com|\.net|\.org|\.bd|news|টিভি|পত্রিকা|ডটকম|২৪|24)/i.test(x);
      if (looksSite(last) && first.length >= 12) parts.pop();
      else if (looksSite(first) && parts[1] && parts[1].length >= 12) parts.shift();
      t = parts.join(' – ');
    }
    return t.replace(/\s*\.{3,}$|…$/, '').replace(/[“”]/g, '"').trim();
  }
  function splitLines(t, n) {
    const words = t.split(' ').filter(Boolean); n = Math.max(1, Math.min(n, words.length));
    if (n === 1) return [words.join(' ')];
    const total = words.join(' ').length; const out = []; let cur = [], len = 0, left = n;
    for (let i = 0; i < words.length; i++) {
      cur.push(words[i]); len += words[i].length + 1;
      const target = (total - out.join(' ').length) / left;
      const next = words[i + 1];
      if (left > 1 && next && (len >= target || words.length - i - 1 <= left - 1)) {
        if (len - target > (target - (len - words[i].length - 1)) && cur.length > 1) { const w = cur.pop(); out.push(cur.join(' ')); cur = [w]; len = w.length + 1; }
        else { out.push(cur.join(' ')); cur = []; len = 0; }
        left--;
      }
    }
    if (cur.length) out.push(cur.join(' '));
    return out;
  }
  /* টেমপ্লেটের শিরোনামে কোন লাইনে {হাইলাইট} আছে তার ধাঁচ */
  function accentPattern(text) { return String(text).split('\n').map((l) => /\{.*\}/.test(l)); }
  function applyPattern(lines, pat) {
    return lines.map((l, i) => { const c = l.replace(/[{}]/g, ''); return pat[i] ? '{' + c + '}' : c; }).join('\n');
  }

  /* ───────── AI রিরাইট ───────── */
  const hasBn = (t) => /[ঀ-৿]/.test(t);
  function prompt(title, desc, n, maxChars, style) {
    return `আপনি একটি বাংলা অনলাইন নিউজ পোর্টালের অভিজ্ঞ সম্পাদক। নিচের মূল শিরোনাম (ও সারসংক্ষেপ) থেকে ফটোকার্ডের জন্য নতুন করে লেখা (রিরাইট) বাংলা শিরোনাম তৈরি করুন।
নিয়ম:
- মূল তথ্য ও অর্থ অপরিবর্তিত রাখুন; কোনো নতুন তথ্য, সংখ্যা বা অভিযোগ যোগ করবেন না।
- মূল বাক্য হুবহু কপি করবেন না; শব্দ ও বাক্যগঠন নতুন করুন। সংক্ষিপ্ত, স্পষ্ট ও জোরালো হোক; ক্লিকবেইট নয়।
- মূল শিরোনাম অন্য ভাষায় হলে স্বাভাবিক বাংলায় অনুবাদ করে লিখুন।
- ঠিক ${n} লাইনে ভাগ করুন; প্রতি লাইনে সর্বোচ্চ প্রায় ${maxChars} অক্ষর; লাইন ভাঙুন অর্থের স্বাভাবিক জায়গায়।
${style ? '- অতিরিক্ত নির্দেশনা: ' + style + '\n' : ''}শুধু এই JSON ফেরত দিন, অন্য কিছু নয়: {"lines":["লাইন ১","লাইন ২"]}

মূল শিরোনাম: ${title}
${desc ? 'সারসংক্ষেপ: ' + String(desc).slice(0, 400) : ''}`;
  }
  function parseLines(txt) {
    const m = String(txt).match(/\{[\s\S]*\}/); if (!m) throw new Error('JSON নেই');
    const j = JSON.parse(m[0]); const a = (j.lines || []).map((x) => String(x).replace(/[{}]/g, '').trim()).filter(Boolean);
    if (!a.length) throw new Error('খালি'); return a;
  }
  async function aiRewrite(title, desc, n, maxChars, s) {
    const p = prompt(title, desc, n, maxChars, s.style);
    if (s.provider === 'claude' && s.claudeKey) {
      const r = await fj('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': s.claudeKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: s.claudeModel, max_tokens: 400, messages: [{ role: 'user', content: p }] }) }, 25000);
      const j = await r.json(); return parseLines((j.content || []).map((c) => c.text || '').join(''));
    }
    if (s.provider === 'gemini' && s.geminiKey) {
      const r = await fj(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(s.geminiModel)}:generateContent?key=${encodeURIComponent(s.geminiKey)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: p }] }], generationConfig: { temperature: 0.6, responseMimeType: 'application/json' } }) }, 25000);
      const j = await r.json(); return parseLines((((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map((x) => x.text || '').join(''));
    }
    throw new Error('AI কী নেই');
  }

  /* ───────── টেমপ্লেটে বসানো ───────── */
  const headlineEl = () => S.elements.find((e) => e.key === 'headline' && e.type === 'text');
  const photoEl = () => S.elements.find((e) => e.key === 'photo' && e.type === 'image') || S.elements.find((e) => /^photo/.test(e.key || '') && e.type === 'image');
  async function run(raw) {
    raw = raw.trim(); if (!raw) return;
    if (!P.state.tid) { toast('আগে একটি টেমপ্লেট বেছে নিন'); return; }
    const s = settings(), h = headlineEl();
    if (!h) { toast('এই টেমপ্লেটে শিরোনামের জায়গা নেই'); return; }
    form.classList.add('busy');
    try {
      let meta, url = null;
      if (isUrl(raw)) {
        url = normUrl(raw); status('লিংক থেকে শিরোনাম আনা হচ্ছে…');
        meta = await fetchMeta(url);
        if (!meta) { toast('লিংক পড়া গেল না (সাইট আটকাচ্ছে)। শিরোনামটি কপি করে এখানে পেস্ট করুন — সেটাই রিরাইট হবে।'); return; }
      } else meta = { title: raw, image: null };
      const title = cleanTitle(meta.title, meta.site);
      const n = Math.max(1, Math.min(3, String(h.text).split('\n').length));
      const maxChars = Math.max(14, Math.round(h.w / (h.size * 0.5)));
      let lines, how = 'পরিষ্কার করে সাজানো হয়েছে';
      const aiOn = (s.provider === 'claude' && s.claudeKey) || (s.provider === 'gemini' && s.geminiKey);
      if (aiOn) {
        status('শিরোনাম রিরাইট হচ্ছে…');
        try { lines = await aiRewrite(title, meta.desc, n, maxChars, s); how = 'AI দিয়ে রিরাইট হয়েছে'; }
        catch (e) { console.warn('AI rewrite failed', e); toast('AI রিরাইট ব্যর্থ — পরিষ্কার শিরোনাম বসানো হচ্ছে (কী/মডেল/নেটওয়ার্ক দেখুন)'); }
      }
      if (!lines) lines = splitLines(title, n);
      P.update(h, { text: applyPattern(lines, accentPattern(h.text)) });
      let imgNote = '';
      if (s.withImage && meta.image) {
        status('ছবি আনা হচ্ছে…');
        const f = await fetchImageFile(meta.image, meta.ytId);
        const slot = photoEl();
        if (f && slot) { await P.addFiles([f], slot); imgNote = ' · ছবিও বসেছে'; }
        else imgNote = ' · ছবি আনা যায়নি (নিজে আপলোড করুন)';
      }
      toast('শিরোনাম বসেছে — ' + how + imgNote + (aiOn || !hasBn(title) ? '' : ' · সত্যিকারের রিরাইটের জন্য ⚙ থেকে AI কী দিন'));
      input.value = '';
    } catch (e) {
      console.error(e); toast('ইমপোর্ট ব্যর্থ: ' + (e && e.message ? e.message : 'অজানা সমস্যা'));
    } finally { form.classList.remove('busy'); P.emit('change'); }
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); });
  input.addEventListener('paste', () => setTimeout(() => { if (input.value.trim() && isUrl(input.value)) run(input.value); }, 30));
  P.importFromText = run; P.importHelpers = { cleanTitle, splitLines, applyPattern, accentPattern, ytId, isUrl };
})();
