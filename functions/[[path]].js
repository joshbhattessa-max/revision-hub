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
  const upstream = await upstreamFetch(origin + m[2] + url.search, { method: ctx.request.method, headers, redirect: 'manual' });
  const out = new Headers(upstream.headers);
  const loc = out.get('location');
  if (loc) {
    // keep redirects inside this site's folder
    const target = new URL(loc, origin + '/');
    if (target.origin === new URL(origin).origin) out.set('location', `/${site.path}${target.pathname}${target.search}`);
  }
  return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: out });
}
