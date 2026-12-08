/* =====================================================================
   templates.js — ১০টি ডিফল্ট টেমপ্লেট (স্ক্রিনশট ১–১০ এর লেআউট অনুযায়ী)।
   নতুন টেমপ্লেট যোগ করতে একটি ব্লক কপি করে id বদলান ও TEMPLATES-এ যোগ করুন।

   রং:   '$panel'  → টেমপ্লেটের vars থেকে (দ্রুত ফর্মে রং বদলালে সব জায়গায় বদলাবে)
         '$panelDark' / '$panelLight' → ওই রঙের গাঢ়/হালকা রূপ (স্বয়ংক্রিয়)
         '$panel@0.4' → ওই রঙ ৪০% অপাসিটিতে
   লেখা: {হাইলাইট অংশ}  → accent রঙে দেখাবে;  %date% %url% %siteName% ইত্যাদি টোকেন
   key:  photo / photo2 / logo / ad / headline — টেমপ্লেট বদলালেও ছবি-শিরোনাম সাথে যায়
   ===================================================================== */
(function () {
  const W = 1080;
  const TX = (o) => Object.assign({ type: 'text', align: 'center', weight: 700, lh: 1.25 }, o);
  const RC = (o) => Object.assign({ type: 'rect', locked: true }, o);
  const IM = (o) => Object.assign({ type: 'image', fit: 'cover' }, o);
  const photo = (o) => IM(Object.assign({ key: 'photo', name: 'মূল ছবি', bg: '#c9ced6', hint: 'মূল ছবি' }, o));
  const logo = (x, y, w, h, o) => IM(Object.assign({ key: 'logo', name: 'লোগো', x, y, w, h, fit: 'contain', hint: 'আপনার লোগো' }, o));
  const ad = (y, h, bg, o) => IM(Object.assign({ key: 'ad', name: 'অ্যাড ব্যানার', x: 0, y, w: W, h, bg, hint: 'অ্যাড ব্যানার ' + W + '×' + h }, o));
  const headline = (o) => TX(Object.assign({ key: 'headline', name: 'শিরোনাম', autoFit: true, valign: 'middle' }, o));
  const grad = (a, ...s) => ({ g: 'linear', a, s });
  const SAMPLE1 = 'এখানে আপনার সংবাদের শিরোনামের প্রথম লাইন\nদ্বিতীয় লাইন এখানে লিখুন';

  const TEMPLATES = [
    /* ───────── ১ · ডাবল ফটো + রেড প্যানেল (১০৮০×১২০০) ───────── */
    {
      id: 't1', name: 'ডাবল ফটো · রেড প্যানেল', w: 1080, h: 1200,
      vars: { panel: '#ad0f14', accent: '#ffe14d', text: '#ffffff', bg: '#ffffff' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: 600, h: 730, shape: 'poly', poly: [[0, 0], [1, 0], [0.8667, 1], [0, 1]], name: 'ছবি ১ (বাম)' }),
        photo({ key: 'photo2', x: 520, y: 0, w: 560, h: 730, shape: 'poly', poly: [[0.1429, 0], [1, 0], [1, 1], [0, 1]], name: 'ছবি ২ (ডান)', hint: 'দ্বিতীয় ছবি' }),
        RC({ name: 'রেড প্যানেল', x: 0, y: 730, w: W, h: 355, fill: grad(180, ['$panel', 0], ['$panelDark', 1]) }),
        RC({ name: 'উপরের লাইন', x: 0, y: 728, w: W, h: 4, fill: '$panelLight' }),
        headline({ x: 20, y: 770, w: 1040, h: 200, size: 60, lh: 1.32, text: SAMPLE1 }),
        TX({ name: 'কোড', key: 'code', x: 18, y: 985, w: 200, size: 17, weight: 400, align: 'left', color: '#ffffff44', text: 'SWN1021' }),
        RC({ name: 'ফুটার স্ট্রিপ', x: 0, y: 1033, w: W, h: 52, fill: '$panelDark' }),
        TX({ name: 'তারিখ', key: 'date', x: 18, y: 1044, w: 400, size: 23, weight: 500, align: 'left', color: '$text', text: '%dateFull%' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 390, y: 1044, w: 300, size: 23, weight: 500, color: '$text', text: 'বিস্তারিত কমেন্টে' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 690, y: 1043, w: 372, size: 26, align: 'right', color: '$text', text: '%url%' }),
        ad(1085, 115, '#ffffff'),
        RC({ name: 'লাল দাগ', x: 950, y: 35, w: 3, h: 36, fill: '$panel' }),
        TX({ name: 'সংগৃহীত', key: 'credit', x: 962, y: 36, w: 110, size: 21, weight: 500, align: 'left', color: '#ffffff', text: 'সংগৃহীত', bg: '#00000066', bgPad: 8, bgRadius: 4 }),
        logo(36, 24, 230, 96),
      ],
    },

    /* ───────── ২ · সেন্টার লোগো + রেড ব্রডকাস্ট (১০৮০×১৩০০) ───────── */
    {
      id: 't2', name: 'সেন্টার লোগো · রেড', w: 1080, h: 1300,
      vars: { panel: '#b50f12', accent: '#ffe600', text: '#ffffff', bg: '#ffffff' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 705 }),
        RC({ name: 'রেড প্যানেল', x: 0, y: 705, w: W, h: 377, fill: grad(180, ['$panel', 0], ['$panelDark', 1]) }),
        RC({ name: 'গোল্ড লাইন', x: 0, y: 703, w: W, h: 3, fill: '#e8a400' }),
        { type: 'dots', name: 'ডট প্যাটার্ন', locked: true, x: 700, y: 900, w: 380, h: 180, color: '#ffffff14', gap: 20, r: 2.5 },
        logo(430, 664, 220, 132),
        headline({ x: 30, y: 822, w: 1020, h: 200, size: 60, lh: 1.3, color: '$text', text: 'এখানে আপনার শিরোনামের প্রথম লাইন\n{দ্বিতীয় লাইন হলুদ হাইলাইটে}' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 30, y: 1036, w: 1020, size: 22, weight: 500, color: '$text', text: 'বিস্তারিত কমেন্টের লিংকে' }),
        ad(1082, 185, '#0b2a6a'),
        RC({ name: 'নিচের বার', x: 0, y: 1267, w: W, h: 33, fill: '#0e0e10' }),
        TX({ name: 'তারিখ', key: 'date', x: 14, y: 1273, w: 220, size: 15, weight: 600, align: 'left', color: '#fff', text: '%dateShort%' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 250, y: 1273, w: 220, size: 15, weight: 500, color: '#fff', text: '%url%' }),
        TX({ name: 'ইউটিউব', x: 500, y: 1273, w: 300, size: 15, weight: 500, color: '#fff', text: '%ytHandle%' }),
        TX({ name: 'ফেসবুক', x: 810, y: 1273, w: 250, size: 15, weight: 500, color: '#fff', text: '%fbHandle%' }),
      ],
    },

    /* ───────── ৩ · ডিপ ম্যারুন ফেড (১০৮০×১২২০) ───────── */
    {
      id: 't3', name: 'ম্যারুন ফেড · ছোট ফুটার', w: 1080, h: 1220,
      vars: { panel: '#7d0000', accent: '#ffd400', text: '#ffffff', bg: '#ffffff' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 722 }),
        RC({ name: 'ফেড', x: 0, y: 500, w: W, h: 222, fill: grad(180, ['$panel@0', 0], ['$panel', 1]) }),
        RC({ name: 'ম্যারুন প্যানেল', x: 0, y: 720, w: W, h: 362, fill: '$panel' }),
        { type: 'dots', name: 'ডট ডান', locked: true, x: 880, y: 655, w: 200, h: 360, color: '#ffffff1f', gap: 24, r: 3 },
        { type: 'dots', name: 'ডট বাম', locked: true, x: 0, y: 700, w: 130, h: 320, color: '#ffffff1a', gap: 24, r: 3 },
        logo(40, 28, 200, 76, { hint: 'লোগো' }),
        headline({ x: 28, y: 768, w: 1024, h: 170, size: 48, lh: 1.5, color: '$text', text: 'এখানে আপনার সংবাদের শিরোনামের প্রথম লাইন\nদ্বিতীয় লাইন এখানে লিখুন' }),
        TX({ name: 'তারিখ', key: 'date', x: 38, y: 1038, w: 320, size: 25, weight: 500, align: 'left', color: '$text', text: '%date%' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 380, y: 1038, w: 320, size: 23, weight: 500, color: '$text', text: 'নিউজ লিংক কমেন্টে' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 690, y: 1034, w: 352, size: 29, weight: 500, align: 'right', color: '$text', text: '%url%' }),
        ad(1082, 138, '#ffffff'),
      ],
    },

    /* ───────── ৪ · ম্যারুন গ্লোব + সোশ্যাল বার (১০৮০×১০৮০) ───────── */
    {
      id: 't4', name: 'ম্যারুন · সোশ্যাল বার', w: 1080, h: 1080,
      vars: { panel: '#8a0d20', accent: '#ffd91f', text: '#ffffff', bg: '#ffffff', bar: '#1c2051' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড', bar: 'সোশ্যাল বার' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 680 }),
        RC({ name: 'ম্যারুন প্যানেল', x: 0, y: 679, w: W, h: 268, fill: grad(180, ['$panelDark', 0], ['$panel', 1]) }),
        { type: 'dots', name: 'ডট প্যাটার্ন', locked: true, x: 0, y: 690, w: 1080, h: 170, color: '#ffffff0d', gap: 26, r: 3 },
        RC({ name: 'তারিখ ট্যাগ', x: 850, y: 636, w: 230, h: 44, fill: '$panel', type: 'poly', poly: [[0.1, 0], [1, 0], [1, 1], [0, 1]] }),
        TX({ name: 'তারিখ', key: 'date', x: 872, y: 641, w: 200, size: 24, weight: 500, color: '$text', text: '%dateShort%' }),
        RC({ name: 'সংগৃহীত চিপ', x: 32, y: 30, w: 175, h: 40, radius: 9, fill: '#ffffff55' }),
        TX({ name: 'সংগৃহীত', key: 'credit', x: 40, y: 34, w: 160, size: 20, weight: 500, color: '#fff', text: 'সংগৃহীত ছবি' }),
        logo(790, 40, 250, 78),
        headline({ x: 30, y: 698, w: 1020, h: 162, size: 66, lh: 1.25, color: '$text', text: '{এখানে আপনার শিরোনামের প্রথম অংশ}\nদ্বিতীয় লাইন এখানে লিখুন' }),
        RC({ name: 'বিস্তারিত ব্যান্ড', x: 0, y: 862, w: W, h: 42, fill: '$panelDark' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 0, y: 867, w: W, size: 24, weight: 500, color: '$text', text: '»  বিস্তারিত কমেন্টে  «' }),
        ad(947, 71, '#e12029'),
        RC({ name: 'সোশ্যাল বার', x: 0, y: 1018, w: W, h: 62, fill: '$bar' }),
        { type: 'ellipse', name: 'ফেসবুক আইকন', locked: true, x: 160, y: 1030, w: 38, h: 38, fill: '#ffffff' },
        TX({ name: 'f', x: 160, y: 1033, w: 38, size: 26, weight: 800, color: '#1877f2', text: 'f' }),
        TX({ name: 'ফেসবুক', x: 206, y: 1037, w: 236, size: 17, weight: 500, align: 'left', color: '#fff', text: '%fb%' }),
        { type: 'ellipse', name: 'ইউটিউব আইকন', locked: true, x: 468, y: 1030, w: 38, h: 38, fill: '#ffffff' },
        TX({ name: '▶', x: 468, y: 1034, w: 38, size: 20, weight: 800, color: '#e11d1d', text: '▶' }),
        TX({ name: 'ইউটিউব', x: 514, y: 1037, w: 236, size: 17, weight: 500, align: 'left', color: '#fff', text: '%yt%' }),
        { type: 'ellipse', name: 'ওয়েব আইকন', locked: true, x: 776, y: 1030, w: 38, h: 38, fill: '#ffffff' },
        TX({ name: 'www', x: 776, y: 1040, w: 38, size: 11, weight: 800, color: '#1c8fd4', text: 'www' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 822, y: 1037, w: 240, size: 17, weight: 500, align: 'left', color: '#fff', text: '%url%' }),
      ],
    },

    /* ───────── ৫ · নেভি ব্লু নচ (১০৮০×১০৮০) ───────── */
    {
      id: 't5', name: 'নেভি ব্লু · তারিখ নচ', w: 1080, h: 1080,
      vars: { panel: '#0a1f7a', accent: '#ffe600', text: '#ffffff', bg: '#ffffff' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 716 }),
        RC({ name: 'নেভি প্যানেল', x: 0, y: 716, w: W, h: 364, fill: grad(170, ['$panelLight', 0], ['$panel', 0.35], ['$panelDark', 1]) }),
        RC({ name: 'সাদা বর্ডার', x: 0, y: 714, w: W, h: 4, fill: '#ffffff' }),
        RC({ name: 'তারিখ নচ', x: 392, y: 703, w: 296, h: 36, fill: '#ffffff', type: 'poly', poly: [[0, 0], [1, 0], [0.93, 1], [0.07, 1]] }),
        TX({ name: 'তারিখ', key: 'date', x: 392, y: 708, w: 296, size: 21, weight: 600, color: '$panel', text: '%dateComma%' }),
        logo(888, 56, 126, 126, { bg: '#00000033' }),
        headline({ x: 30, y: 762, w: 1020, h: 230, size: 66, lh: 1.32, color: '$text', text: '{এখানে আপনার শিরোনামের প্রথম লাইন}\nদ্বিতীয় লাইন সাদা রঙে লিখুন' }),
        RC({ name: 'ইউটিউব আইকন', x: 52, y: 1037, w: 30, h: 21, radius: 6, fill: '#ff0000' }),
        TX({ name: '▶', x: 52, y: 1038, w: 30, size: 12, weight: 700, color: '#fff', text: '▶' }),
        TX({ name: 'ইউটিউব', x: 92, y: 1033, w: 260, size: 21, weight: 500, align: 'left', color: '#fff', text: '%ytHandle%' }),
        RC({ name: 'বাম লাইন', x: 330, y: 1047, w: 90, h: 1, fill: '#ffffffaa' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 410, y: 1031, w: 260, size: 23, weight: 600, color: '$text', text: 'বিস্তারিত কমেন্টে' }),
        RC({ name: 'ডান লাইন', x: 660, y: 1047, w: 90, h: 1, fill: '#ffffffaa' }),
        RC({ name: 'ফেসবুক আইকন', x: 800, y: 1036, w: 24, h: 24, radius: 5, fill: '#1877f2' }),
        TX({ name: 'f', x: 800, y: 1036, w: 24, size: 19, weight: 800, color: '#fff', text: 'f' }),
        TX({ name: 'ফেসবুক', x: 830, y: 1033, w: 230, size: 21, weight: 500, align: 'left', color: '#fff', text: '%fbHandle%' }),
      ],
    },

    /* ───────── ৬ · ডুয়াল ফটো ডার্ক (১০৮০×১০৮০) ───────── */
    {
      id: 't6', name: 'ডুয়াল ফটো · ডার্ক', w: 1080, h: 1080,
      vars: { panel: '#2b0a0a', accent: '#ffa400', text: '#ffffff', bg: '#1c0505' },
      varLabels: { panel: 'প্যানেল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: 544, h: 661, name: 'ছবি ১ (বাম)' }),
        photo({ key: 'photo2', x: 549, y: 0, w: 531, h: 661, name: 'ছবি ২ (ডান)', hint: 'দ্বিতীয় ছবি' }),
        RC({ name: 'ডার্ক প্যানেল', x: 0, y: 661, w: W, h: 419, fill: grad(180, ['$panel', 0], ['$bg', 1]) }),
        RC({ name: 'সাদা লাইন', x: 0, y: 660, w: W, h: 4, fill: '#ffffff' }),
        logo(40, 34, 96, 96),
        RC({ name: 'সোশ্যাল চিপ', x: 770, y: 34, w: 290, h: 38, radius: 7, fill: '#00000066' }),
        TX({ name: 'সোশ্যাল হ্যান্ডেল', x: 790, y: 40, w: 250, size: 21, weight: 500, align: 'left', color: '#fff', text: '%fbHandle%' }),
        headline({ x: 40, y: 712, w: 1000, h: 220, size: 66, lh: 1.32, color: '$text', text: 'এখানে আপনার শিরোনামের প্রথম লাইন\n{দ্বিতীয় লাইন কমলা রঙে}' }),
        TX({ name: 'তারিখ', key: 'date', x: 34, y: 1006, w: 320, size: 22, weight: 500, align: 'left', color: '#ffffff99', text: '%date%' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 340, y: 1004, w: 400, size: 25, weight: 700, color: '#ffffffaa', text: '%url%' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 730, y: 1006, w: 316, size: 22, weight: 500, align: 'right', color: '#ffffffcc', text: 'বিস্তারিত কমেন্টে' }),
        RC({ name: 'ফুটার লাইন', x: 24, y: 1038, w: 1032, h: 1, fill: '#ffffff33' }),
      ],
    },

    /* ───────── ৭ · সিনেমাটিক ফেড (১০৮০×১০৮০) ───────── */
    {
      id: 't7', name: 'সিনেমাটিক ফেড', w: 1080, h: 1080,
      vars: { panel: '#5e0808', accent: '#ffe14d', text: '#ffffff', bg: '#090000' },
      varLabels: { panel: 'নিচের রং', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 660 }),
        RC({ name: 'ফেড', x: 0, y: 400, w: W, h: 680, fill: grad(180, ['$bg@0', 0], ['$bg', 0.38], ['$panel', 1]) }),
        TX({ name: 'তারিখ', key: 'date', x: 290, y: 598, w: 500, size: 22, weight: 400, color: '$text', text: '%date%' }),
        headline({ x: 40, y: 668, w: 1000, h: 210, size: 58, lh: 1.38, color: '$text', text: 'এখানে আপনার শিরোনামের প্রথম লাইন\n{দ্বিতীয় লাইন হলুদ রঙে}' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 42, y: 928, w: 400, size: 22, weight: 400, align: 'left', color: '$text', text: 'বিস্তারিত কমেন্টে ...' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 42, y: 958, w: 640, size: 30, weight: 600, align: 'left', color: '#ffffffdd', text: 'www.%url%' }),
        logo(760, 925, 280, 100),
      ],
    },

    /* ───────── ৮ · নেভি ট্যাগ (১০৮০×১৩৫০) ───────── */
    {
      id: 't8', name: 'নেভি · ব্লু ট্যাগ', w: 1080, h: 1350,
      vars: { panel: '#0b1226', accent: '#1e88e5', text: '#ffffff', bg: '#0b1226' },
      varLabels: { panel: 'চার্ট', accent: 'ট্যাগের রং', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 770 }),
        RC({ name: 'ফেড', x: 0, y: 520, w: W, h: 252, fill: grad(180, ['$bg@0', 0], ['$bg', 1]) }),
        RC({ name: 'তারিখ বার', x: 0, y: 52, w: 330, h: 42, fill: grad(90, ['#ffffff66', 0], ['#ffffff11', 1]) }),
        TX({ name: 'তারিখ', key: 'date', x: 24, y: 58, w: 290, size: 22, weight: 500, align: 'left', color: '#fff', text: '%date%' }),
        logo(780, 52, 112, 112, { shape: 'circle', bg: '#ffffff', zoom: 0.8, name: 'লোগো (গোল)' }),
        RC({ name: 'ট্যাগ', x: 292, y: 764, w: 496, h: 84, fill: '$accent', type: 'poly', poly: [[0.08, 0], [1, 0], [0.92, 1], [0, 1]] }),
        RC({ name: 'ট্যাগ লাইন', x: 330, y: 856, w: 440, h: 4, fill: '$accent', type: 'poly', poly: [[0.08, 0], [1, 0], [0.92, 1], [0, 1]] }),
        TX({ name: 'ট্যাগের লেখা', key: 'tag', x: 292, y: 778, w: 496, h: 58, size: 44, weight: 800, color: '#fff', text: '%siteName%', autoFit: true, valign: 'middle' }),
        headline({ x: 60, y: 900, w: 960, h: 180, size: 52, weight: 500, lh: 1.38, color: '$text', text: SAMPLE1 }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 62, y: 1236, w: 420, size: 24, weight: 400, align: 'left', color: '#fff', text: '●  বিস্তারিত লিংকে' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 600, y: 1233, w: 420, size: 26, weight: 400, align: 'right', color: '#fff', text: '%url%' }),
      ],
    },

    /* ───────── ৯ · লাইট ফ্রেম (১০৮০×১২০৬) ───────── */
    {
      id: 't9', name: 'লাইট · রাউন্ডেড ফ্রেম', w: 1080, h: 1206,
      vars: { panel: '#d41920', accent: '#d41920', text: '#14161a', bg: '#e8e8e8' },
      varLabels: { panel: 'লাল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        RC({ name: 'ব্যাকগ্রাউন্ড', x: 0, y: 0, w: W, h: 1206, fill: grad(180, ['#ffffff', 0], ['$bg', 1]) }),
        photo({ x: 35, y: 38, w: 1010, h: 570, shape: 'rounded', radius: 26 }),
        logo(405, 548, 270, 116),
        headline({ x: 40, y: 716, w: 1000, h: 200, size: 62, lh: 1.3, color: '$text', text: 'এখানে আপনার শিরোনামের প্রথম লাইন\n{দ্বিতীয় লাইন লাল রঙে}' }),
        RC({ name: 'ডিভাইডার', x: 38, y: 1010, w: 1004, h: 1, fill: '#00000022' }),
        TX({ name: 'তারিখ', key: 'date', x: 40, y: 1038, w: 320, size: 23, weight: 500, align: 'left', color: '#2b2b2b', text: '%date%' }),
        RC({ name: 'পিল', x: 392, y: 1025, w: 256, h: 42, radius: 6, fill: '$panel' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 392, y: 1031, w: 256, size: 21, weight: 600, color: '#fff', text: 'নিউজ লিংক কমেন্টে' }),
        TX({ name: 'ওয়েবসাইট', key: 'url', x: 680, y: 1034, w: 362, size: 26, weight: 500, align: 'right', color: '#1b1b1b', text: '%url%' }),
        ad(1085, 121, '#ffffff'),
        RC({ name: 'বর্ডার', x: 0, y: 0, w: W, h: 1206, fill: null, stroke: { c: '$panel', w: 4 } }),
      ],
    },

    /* ───────── ১০ · ক্লিন হোয়াইট ফেড (১০৮০×১৩৫০) ───────── */
    {
      id: 't10', name: 'হোয়াইট ফেড · রেড পিল', w: 1080, h: 1350,
      vars: { panel: '#e3262d', accent: '#e3262d', text: '#111111', bg: '#ffffff' },
      varLabels: { panel: 'লাল', accent: 'হাইলাইট', text: 'লেখা', bg: 'ব্যাকগ্রাউন্ড' },
      elements: [
        photo({ x: 0, y: 0, w: W, h: 720 }),
        RC({ name: 'সাদা ফেড', x: 0, y: 470, w: W, h: 252, fill: grad(180, ['$bg@0', 0], ['$bg', 0.9]) }),
        { type: 'dots', name: 'ডট গ্রিড', locked: true, x: 0, y: 760, w: W, h: 420, color: '#00000010', gap: 30, r: 1.6 },
        RC({ name: 'পিল', x: 400, y: 634, w: 280, h: 46, radius: 12, fill: '$panel' }),
        TX({ name: 'বিস্তারিত', key: 'more', x: 400, y: 641, w: 280, size: 24, weight: 600, color: '#fff', text: 'বিস্তারিত কমেন্টে' }),
        headline({ x: 40, y: 724, w: 1000, h: 272, size: 62, lh: 1.28, color: '$text', text: 'এখানে আপনার শিরোনামের\n{দ্বিতীয় লাইন লাল রঙে}\nতৃতীয় লাইন এখানে' }),
        logo(470, 1008, 140, 96),
        RC({ name: 'লাল লাইন', x: 405, y: 1122, w: 270, h: 1, fill: '$panel' }),
        TX({ name: 'তারিখ ও সূত্র', key: 'date', x: 100, y: 1136, w: 880, size: 21, weight: 500, color: '#333', text: '%date% । %siteName%' }),
        ad(1185, 165, '#0b1f4d'),
      ],
    },
  ];

  window.PCS = window.PCS || {};
  window.PCS.TEMPLATES = TEMPLATES;
})();
