// Cloudflare Pages Function: serve each subject site under one address.
//   https://<hub>.pages.dev/chemistry/...  ->  https://chemq.pages.dev/...
// The path -> site mapping comes from the "sites" list in the hub's content (hub.json, or the copy saved
// in the admin console). Only signed-in people get this far (_middleware.js).
import { hubContent } from './_lib/auth.js';

let cache = { at: 0, sites: [] };

async function sites(ctx) {
  if (Date.now() - cache.at < 60000 && cache.sites.length) return cache.sites;
  try {
    const cfg = await hubContent(ctx);
    const list = (cfg.sites || []).filter(s => s.path && s.origin);
    if (list.length || !cache.sites.length) cache = { at: Date.now(), sites: list };
  } catch (e) {
    // a hiccup reading the hub's content must not make every subject page and picture 404 for a minute: keep the
    // list we had and ask again on the next request
  }
  return cache.sites;
}

// one more try when the subject site can't be reached or has a passing fault, so a picture in a mock paper isn't lost
async function upstreamFetch(url, init) {
  try {
    const r = await fetch(url, init);
    if (r.status < 500 || init.method !== 'GET') return r;
  } catch (e) {
    if (init.method !== 'GET') throw e;
  }
  await new Promise(ok => setTimeout(ok, 300));
  return fetch(url, init);
}

const PASS_HEADERS = ['accept', 'accept-encoding', 'accept-language', 'range', 'if-none-match', 'if-modified-since', 'user-agent'];

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const m = url.pathname.match(/^\/([A-Za-z0-9_-]+)(\/.*)?$/);
  if (!m || !['GET', 'HEAD'].includes(ctx.request.method)) return ctx.next();
  const site = (await sites(ctx)).find(s => s.path === m[1]);
  if (!site) return ctx.next();
  // the sites use relative links, so they must be opened as /chemistry/ (with the slash)
  if (!m[2]) return Response.redirect(`${url.origin}/${site.path}/${url.search}`, 301);

  const origin = site.origin.replace(/\/+$/, '');
  const headers = new Headers();
  for (const h of PASS_HEADERS) {
    const v = ctx.request.headers.get(h);
    if (v) headers.set(h, v);
  }
  // the subject sites only answer requests carrying the shared secret, so they can't be opened directly
  if (ctx.env.HUB_SECRET) headers.set('x-hub-secret', ctx.env.HUB_SECRET);
  // when the subject sites sit behind Cloudflare Access, the hub signs in with a service token
  if (ctx.env.ACCESS_CLIENT_ID && ctx.env.ACCESS_CLIENT_SECRET) {
    headers.set('CF-Access-Client-Id', ctx.env.ACCESS_CLIENT_ID);
    headers.set('CF-Access-Client-Secret', ctx.env.ACCESS_CLIENT_SECRET);
  }
  // A file named by its fingerprint (tools/stamp.js) or a picture named by its paper's version never changes at that
  // address, so Cloudflare keeps a copy near the reader and it isn't fetched from the subject site again. (The copies
  // are in a store of their own that only this code reads, so they still need a sign-in.)
  const h = ctx.request.headers, keep = ctx.request.method === 'GET' && !h.get('range') && /^\?v=([0-9a-f]{12}|[0-9a-f]{4})$/.test(url.search);
  let store = null, key = null;
  if (keep) {
    try {
      store = await caches.open('jbr-files');
      key = new Request('https://files.jbr.invalid' + url.pathname + url.search);
      const hit = await store.match(key);
      if (hit) return new Response(hit.body, hit);
    } catch (e) { store = null; }
    // the whole file, not "not changed", so there's something to keep; and not compressed, as a kept compressed answer
    // comes back scrambled (Cloudflare compresses it on its way to the reader)
    headers.delete('if-none-match'); headers.delete('if-modified-since');
    headers.set('accept-encoding', 'identity');
  }
  const upstream = await upstreamFetch(origin + m[2] + url.search, { method: ctx.request.method, headers, redirect: 'manual' });
  const out = new Headers(upstream.headers);
  const loc = out.get('location');
  if (loc) {
    // keep redirects inside this site's folder
    const target = new URL(loc, origin + '/');
    if (target.origin === new URL(origin).origin) out.set('location', `/${site.path}${target.pathname}${target.search}`);
  }
  const res = new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
  const v = url.search.slice(3);
  if (store && upstream.status === 200 && !out.get('content-encoding') && (v.length === 12 ? out.get('x-hash') === v : /\.webp$/.test(m[2]) && /^image\//.test(out.get('content-type') || ''))) {
    const copy = res.clone(), kept = new Response(copy.body, copy);
    kept.headers.set('cache-control', 'public, max-age=2592000');
    kept.headers.delete('set-cookie'); kept.headers.delete('vary');
    ctx.waitUntil(store.put(key, kept).catch(() => {}));
  }
  return res;
}
