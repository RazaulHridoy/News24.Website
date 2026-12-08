/* =====================================================================
   config.js — আপনার ব্র্যান্ডের সেটিংস। শুধু এই ফাইল বদলালেই লোগো, ওয়েবসাইট,
   অ্যাড ব্যানার, ফন্ট সব টেমপ্লেটে নিজে থেকে বসে যাবে।
   ===================================================================== */
window.PCS_CONFIG = {
  siteName: 'News24.Website',            // %siteName% টোকেনে বসবে
  url: 'news24.website',                 // %url% টোকেনে বসবে (ফুটারের ওয়েবসাইট লেখা)
  logo: 'assets/brand/logo.svg',         // আপনার লোগো (PNG/SVG/WebP) — assets/brand/ এ রাখুন
  ads: [                                 // অ্যাড ব্যানার (১০৮০ চওড়া ছবি সবচেয়ে ভালো)
    // 'assets/ads/walton.png',
  ],
  social: {
    facebook: 'facebook.com/yourpage',
    youtube: 'youtube.com/@yourchannel',
  },
  defaultFont: 'Hind Siliguri',          // সব টেমপ্লেটের ডিফল্ট ফন্ট
  defaultTemplate: 't1',

  // নিজের ফন্ট ফাইল assets/fonts/ এ রেখে এখানে লিখুন:
  fonts: [
    // { family: 'Kalpurush', file: 'assets/fonts/Kalpurush.ttf', weight: '400' },
  ],

  // নির্দিষ্ট টেমপ্লেটের রং স্থায়ীভাবে বদলাতে:
  themeOverrides: {
    // t1: { panel: '#0a5c36', accent: '#ffd400' },
  },
};
