/* ঐচ্ছিক: নিজের CORS প্রক্সি (Cloudflare Workers — বিনামূল্যের প্ল্যানে চলে)
   ব্যবহার: Workers-এ নতুন Worker বানিয়ে এই কোড বসান → ডিপ্লয় → URL পাবেন
   যেমন https://my-proxy.you.workers.dev/ ; ইমপোর্ট সেটিংসে বসান:
   https://my-proxy.you.workers.dev/?url=
   নিরাপত্তা: নিচের ALLOW তালিকায় শুধু নিজের ওয়েবসাইট দিন যাতে অন্য কেউ আপনার প্রক্সি অপব্যবহার না করে। */
const ALLOW_ORIGINS = ['https://news24.website', 'http://localhost:8765']; // আপনার সাইট/লোকাল
export default {
  async fetch(req) {
    const origin = req.headers.get('Origin') || '';
    const okOrigin = ALLOW_ORIGINS.includes(origin) ? origin : ALLOW_ORIGINS[0];
    const cors = { 'Access-Control-Allow-Origin': okOrigin, 'Access-Control-Allow-Methods': 'GET', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    const target = new URL(req.url).searchParams.get('url');
    if (!target || !/^https?:\/\//i.test(target)) return new Response('url দিন', { status: 400, headers: cors });
    if (!ALLOW_ORIGINS.includes(origin)) return new Response('অনুমতি নেই', { status: 403, headers: cors });
    const r = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PhotoCardBot/1.0)', 'Accept-Language': 'bn,en;q=0.8' }, redirect: 'follow' });
    const h = new Headers(r.headers); Object.entries(cors).forEach(([k, v]) => h.set(k, v)); h.delete('content-security-policy'); h.delete('x-frame-options');
    return new Response(r.body, { status: r.status, headers: h });
  },
};
