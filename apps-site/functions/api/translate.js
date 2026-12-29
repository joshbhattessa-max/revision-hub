// POST /api/translate: a short sentence between English, French and Spanish, by Cloudflare Workers AI (binding AI).
const LANGS = { en: 'english', fr: 'french', es: 'spanish' };
const MAX = 240, HOURLY = 60;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequestGet(ctx) { return json({ on: !!ctx.env.AI }); }

async function tooMany(ctx) {
  try {
    const ip = ctx.request.headers.get('cf-connecting-ip') || 'none';
    const key = new Request('https://translate.limit/' + encodeURIComponent(ip) + '/' + Math.floor(Date.now() / 36e5));
    const was = await caches.default.match(key), n = was ? +(await was.text()) || 0 : 0;
    if (n >= HOURLY) return true;
    await caches.default.put(key, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=3600' } }));
  } catch (e) {}
  return false;
}

export async function onRequestPost(ctx) {
  if (!ctx.env.AI) return json({ error: 'The translator isn’t switched on yet.', off: true }, 503);
  let body;
  try { body = await ctx.request.json(); } catch (e) { return json({ error: 'Send JSON.' }, 400); }
  const text = String(body.text || '').trim(), from = String(body.from || ''), to = String(body.to || '');
  if (!text) return json({ error: 'Type a sentence.' }, 400);
  if (text.length > MAX) return json({ error: 'Keep it under ' + MAX + ' characters.' }, 400);
  if (!LANGS[from] || !LANGS[to] || from === to) return json({ error: 'Pick two different languages.' }, 400);
  if (await tooMany(ctx)) return json({ error: 'That’s a lot of sentences. Try again in an hour.' }, 429);
  try {
    const out = await ctx.env.AI.run('@cf/meta/m2m100-1.2b', { text, source_lang: LANGS[from], target_lang: LANGS[to] });
    const t = out && (out.translated_text || out.response);
    if (!t) return json({ error: 'No translation came back. Try again.' }, 502);
    return json({ text: String(t).trim() });
  } catch (e) { return json({ error: 'The translator is busy. Try again in a moment.' }, 502); }
}
