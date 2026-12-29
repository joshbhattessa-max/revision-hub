// GET /print/<id>.pdf: a PDF kept by /api/print for an hour. ?download saves it as a file.
export async function onRequestGet({ env, params, request }) {
  const m = /^([0-9a-f]{32})(\.pdf)?$/.exec(params.id || '');
  if (!m) return new Response('Not found', { status: 404 });
  let value, name = 'paper.pdf';
  if (env.PRINT_KV) { const r = await env.PRINT_KV.getWithMetadata('print:' + m[1], 'arrayBuffer'); value = r.value; name = (r.metadata && r.metadata.name) || name; }
  else { const hit = await caches.default.match(new Request('https://print.keep/' + m[1])); if (hit) { name = hit.headers.get('x-name') || name; value = await hit.arrayBuffer(); } }
  if (!value) return new Response('This PDF has expired (they are kept for an hour). Go back and print it again.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  const download = new URL(request.url).searchParams.has('download');
  return new Response(value, { headers: { 'content-type': 'application/pdf', 'cache-control': 'private, no-store',
    'content-disposition': (download ? 'attachment' : 'inline') + '; filename="' + name.replace(/"/g, '') + '"', 'x-robots-tag': 'noindex' } });
}
