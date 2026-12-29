// GET /api/apps-config (no sign-in; read by the Apps site on its own pages.dev address): which apps show and in what
// order, as set in the admin console's Apps tab. {hidden: [app ids], order: [app ids]}
export async function onRequestGet({ env }) {
  let c = null;
  try { c = JSON.parse(await env.HUB_KV.get('apps-config')); } catch (e) {}
  const ids = a => Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, 100) : [];
  return new Response(JSON.stringify({ hidden: ids(c && c.hidden), order: ids(c && c.order) }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=30', 'access-control-allow-origin': '*' } });
}
