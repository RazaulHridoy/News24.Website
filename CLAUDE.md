# CLAUDE.md — AI সহকারীর জন্য নির্দেশিকা

PhotoCard Studio v3: স্ট্যাটিক, ডিপেন্ডেন্সিহীন বাংলা ফটোকার্ড এডিটর। GitHub Pages-এ ডিপ্লয় হয়। **কোনো বিল্ড স্টেপ, npm, ফ্রেমওয়ার্ক বা ES module ব্যবহার করবে না** (`file://` ও Pages দুটোতেই চলতে হবে)।

## আর্কিটেকচার
- `js/config.js` → `window.PCS_CONFIG` (ব্র্যান্ড: লোগো, url, ads, social, fonts)
- `js/templates.js` → `PCS.TEMPLATES` (শুধু ডেটা; হেল্পার: `TX`, `RC`, `IM`, `photo`, `logo`, `ad`, `headline`, `grad`)
- `js/engine.js` → `window.PCS`: scene state (`PCS.state`), রেন্ডার, হিট-টেস্ট, ড্র্যাগ/রিসাইজ/রোটেট, হিস্টরি, IndexedDB অটোসেভ, এক্সপোর্ট। UI সম্পর্কে কিছু জানে না; `PCS.on/emit` ইভেন্ট (`change`, `structure`, `select`, `zoom`, `fonts`, `assets`, `fontlist`, `dblclick`)।
- `js/ui.js` → DOM বাইন্ডিং। ইন্সপেক্টরে `data-prop="প্রপার্টি"` যুক্ত ইনপুট সরাসরি `PCS.sel()` এর প্রপার্টিতে বাঁধা (`data-scale`, `data-round`, `data-num`, `data-bool` সহায়ক)।
- `js/importer.js` → টপ বারের লিংক ইমপোর্ট (URL/ইউটিউব → শিরোনাম+ছবি → রিরাইট → `headline`/`photo` স্লট)। AI কী শুধু `localStorage`-এ; কখনো ফাইলে লিখবে না।
- `worker/cors-proxy.js` → ঐচ্ছিক Cloudflare Worker প্রক্সি (নিজের ডোমেইন allow-list)।
- স্ক্রিপ্ট লোড ক্রম (`index.html`): config → templates → engine → ui → importer

## ডেটা মডেল
- Scene: `{ w, h, vars, varLabels, elements[] }`; এলিমেন্ট = প্লেইন JSON (`id, type, name, x, y, w, h, rot, opacity, locked, hidden, key?`)। ক্যাশ কী `_` দিয়ে শুরু (সিরিয়ালাইজে বাদ)।
- টাইপ: `text | image | rect | ellipse | poly | dots`। ডিফল্ট `PCS.normalize()` এ।
- রং স্ট্রিং: `#hex`, `$var`, `$varDark`, `$varLight`, `$var@alpha`; গ্রেডিয়েন্ট `{g:'linear', a:deg, s:[[color,pos],...]}`।
- লেখায় `{...}` = accent রং; টোকেন `%date% %dateShort% %dateComma% %dateFull% %url% %siteName% %fb% %yt% %fbHandle% %ytHandle%` টেমপ্লেট লোডের সময় ভরে।
- ছবি: `fit, zoom, ox, oy` (অফসেট = ফ্রেম-আকারের ভগ্নাংশ), `shape`, `pan` (ড্র্যাগ=প্যান)। আপলোড করা ছবির `src` = `asset:<id>` (ডেটা `PCS.assets`), পাথ হলে সরাসরি URL।
- `key` (`photo, photo2, logo, ad, headline`) থাকলে টেমপ্লেট বদলে ছবি/শিরোনাম carry-over হয় এবং "দ্রুত ফর্মে" আসে।

## নিয়ম
1. বিদ্যমান ১০টি টেমপ্লেটের লেআউট নষ্ট করবে না; নতুন টেমপ্লেট `t11…` হিসেবে যোগ করবে।
2. কোনো সংবাদমাধ্যমের আসল লোগো/ব্র্যান্ড-চিহ্ন আঁকবে না বা ছবি হিসেবে যোগ করবে না — সবসময় `logo()` স্লট।
3. টেক্সট ড্র করতে ক্যানভাসের নেটিভ `fillText` (শেপিং ব্রাউজার করে)। `letterSpacing` ব্যবহার করবে না — বাংলা যুক্তাক্ষর ভাঙে।
4. নতুন প্রপার্টি যোগ করলে: `normalize()` ডিফল্ট → রেন্ডার (`drawElement`/`drawText`) → `index.html` এ `data-prop` ইনপুট। `ui.js` সাধারণত বদলাতে হয় না।
5. বদলের পর `PCS.commit()` (হিস্টরি/অটোসেভ); লাইভ ড্র্যাগে `PCS.update(el, patch, true)`।
6. UI রং শুধু `css/style.css` এর `:root` টোকেনে; লাইট + ডার্ক দুটোই আপডেট করবে।
7. UI টেক্সট বাংলায়, বাক্য-ধাঁচে, সক্রিয় ক্রিয়া ("ডাউনলোড", "মুছুন")।

## যাচাই (প্রতিবার)
```bash
python3 -m http.server 8765   # প্রজেক্ট ফোল্ডারে
```
Playwright/Chromium দিয়ে: পেজ লোড → কনসোলে `pageerror` নেই → প্রতিটি টেমপ্লেটে `PCS.loadTemplate('tN',false); (await PCS.exportCanvas(1)).toDataURL()` → স্ক্রিনশট দেখো। ইন্টারঅ্যাকশন: ছবি আপলোড (`PCS.addFiles`), স্লটে স্ক্রল-জুম ও প্যান, কোণা টেনে রিসাইজ, আনডু/রিডু, এক্সপোর্ট।

## v3.1 — ব্লক (অটো-লেআউট) ও গ্রুপ
- টেমপ্লেটে `bands:[B(id,নাম,h,{hug,flex,padB,minH,collapsible})]` (উচ্চতার যোগফল = `h`) ও `groups:{gid:'নাম'}`। এলিমেন্টে `inB('band',{flags},...els)`।
- ফ্ল্যাগ: `band`, `fb`(ব্লক-উচ্চতা ধরে লম্বা, `{to:'ব্লক'}`; অফসেট instantiate-এ স্থানাঙ্ক থেকে নিজে হিসাব হয়), `ab`(ব্লকের নিচে আটকানো), `fullW`, `attach:'key'`, `decor`(খালি-গণনায় ধরা হয় না), `nohug`, `full`(পুরো ক্যানভাস), `group`।
- `relayout()` (engine.js): attach অনুসারী সরায় → hug ব্লকের উচ্চতা (ভেতরের নিচের প্রান্ত + padB) → ফিক্সড মোডে flex ব্লক বাকি জায়গা নেয় → নতুন top → এলিমেন্ট বসায়। `pruneBands()` খালি collapsible ব্লক বাদ দেয়। `reflow()` প্রতিটি পরিবর্তনের পর চলে (update/drag/remove/add)।
- নতুন টেমপ্লেট যোগ করলে: বদলের পর অবশ্যই `bands` এর h-যোগফল `h` এর সমান রাখো (কনসোলে warn দেয়) এবং pixel-diff দিয়ে মিলিয়ে দেখো।
- গ্রুপ: `el.group = gid`; সিলেকশন আইডি `'G:<gid>'` → `PCS.groupProxy()` প্রক্সি; সরানো/স্কেল/মুছা/ডুপ্লিকেট/তালা/লুকানো সব `PCS.update/remove/duplicate` এ।
- হিট-টেস্ট: আনলকড আগে, লকড পরে; ফিল-ছাড়া (শুধু স্ট্রোক) শেপ শুধু কিনারায় ধরা যায় (T9 বর্ডারের সমস্যা)।
- শেপে ছবি: `imgSrc, imgFit, imgZoom, imgOx, imgOy, keepFill`; ফর্মে `key:'panelbg'` শেপে দেখায়।
- নতুন প্রপার্টি যোগ করলে `ser()` (hist/autosave) ও `applyLoaded()` দেখো; `_` দিয়ে শুরু কী সিরিয়ালাইজ হয় না।
