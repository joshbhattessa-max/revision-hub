// POST /api/print: a PDF made in the page, kept for an hour at /print/<id>.pdf so a phone can open it from a web address.
// Kept in KV when the project has PRINT_KV, otherwise in Cloudflare's cache (same data centre, so best effort).
const MAX = 24 * 1024 * 1024;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequestPost(ctx) {
  const type = ctx.request.headers.get('content-type') || '';
  if (!type.startsWith('application/pdf')) return json({ error: 'Send the PDF.' }, 400);
  const body = await ctx.request.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX) return json({ error: 'The PDF is too big to keep.' }, 413);
  if (String.fromCharCode(...new Uint8Array(body, 0, 5)) !== '%PDF-') return json({ error: 'That isn\'t a PDF.' }, 400);
  const name = (ctx.request.headers.get('x-name') || 'paper.pdf').replace(/[^\w .()-]/g, '').slice(0, 120) || 'paper.pdf';
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  if (ctx.env.PRINT_KV) await ctx.env.PRINT_KV.put('print:' + id, body, { expirationTtl: 3600, metadata: { name } });
  else await caches.default.put(new Request('https://print.keep/' + id), new Response(body, { headers: { 'cache-control': 'max-age=3600', 'x-name': name } }));
  return json({ url: '/print/' + id + '.pdf' });
}
