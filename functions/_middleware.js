// Every request to the hub (its pages, the subject sites it serves and the API) needs a signed-in session.
import { getSession, json } from './_lib/auth.js';
import { maintenance, maintenancePage } from './_lib/maintenance.js';
import { notFoundPage } from './_lib/notfound.js';
import { keySession } from './_lib/keys.js';
import { NEW_SITE, isOldAddress, movedPage } from './_lib/moved.js';
import { canSend } from './_lib/email.js';
import { tagSession } from './_lib/bans.js';
import { TAKEDOWN_PAGE, takedown } from './_lib/takedown.js';
import { fixKey, fixScript } from './_lib/mockfix.js';
import { whoCookie, whoTag } from './_lib/who.js';
import { hubContent } from './_lib/auth.js';
import { meInfo } from './api/me.js';

const APPS_SITE = 'https://tools-bir.pages.dev';

// what anyone can open without signing in (the login page, Privacy, Terms)
const OPEN = new Set(['/login', '/login.html', '/login.js', '/plain.css', '/hub.css', '/look.js', '/keys.js', '/fonts.css', '/favicon.svg', '/favicon-32.png', '/favicon-32-dark.png',
  '/apple-touch-icon.png', '/og.png', '/sitemap.xml', '/api/login', '/api/signup', '/api/status',
  '/privacy', '/privacy.html', '/terms', '/terms.html', '/consent.js', '/press.js', '/api/reset', '/api/apps-config']);
// what still works for everyone during maintenance (so an admin can sign in)
const DURING_MAINTENANCE = new Set(['/press.js', '/og.png', '/sitemap.xml', '/login.js', '/plain.css', '/hub.css', '/look.js', '/keys.js', '/fonts.css', '/favicon.svg', '/favicon-32.png', '/favicon-32-dark.png', '/apple-touch-icon.png',
  '/api/login', '/api/logout', '/api/status', '/privacy', '/privacy.html', '/terms', '/terms.html']);
const ADMIN = p => p === '/admin' || p === '/admin.html' || p === '/admin.js' || p === '/admin.css' || /^\/stats(\.html|\.js|\.css)?$/.test(p) || p.startsWith('/api/admin/') || p.startsWith('/v/');
// the deployment log's CSV and PDF records for the owner's Google Sheet: no sign-in (Google fetches them), the key in
// the address protects them (functions/deploys/)
const SHEET = p => p.startsWith('/deploys/');
// a printed mock paper kept for an hour (functions/print/): a phone's PDF viewer fetches it without the site's cookies;
// its random address protects it
const PRINT = p => /^\/print\/[0-9a-f]{32}(\.pdf)?$/.test(p);
// a subject site's static files (served through functions/[[path]].js): its question and mark-scheme pictures, scripts and data
const SUBJECT_FILE = p => /^\/(?!api\/|papers\/|vendor\/|v\/)[A-Za-z0-9_-]+\/(img|data|assets|ms)\/[^?]*\.(webp|png|jpe?g|svg|js|css|json|woff2?|ttf|mp3)$/.test(p);
// the apps (/apps): a site of their own that anyone can use without an account, with what they load (the shared look and
// script, the maths libraries in vendor/, the subject list and each subject's grade boundaries for the grade calculator)
const APPS = p => p === '/apps' || p.startsWith('/apps/') || p === '/tools' || p.startsWith('/tools/') || p.startsWith('/vendor/') || p === '/plain.js' ||
  p === '/hub.json' || p === '/api/translate' || /^\/[a-z0-9_-]+\/data\/boundaries\.js$/.test(p);
// all a new account can reach until it has checked its email address (the page that does it, and leaving)
const UNCHECKED = p => ['/verify', '/verify.html', '/verify.js', '/api/me', '/api/logout'].includes(p) || p.startsWith('/api/email/');

const SETUP = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Setup needed</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 16px">
<h1>Sign-in isn't set up yet</h1><p>This site needs a Cloudflare KV namespace bound as <code>HUB_KV</code>
(Pages project → Settings → Bindings). See the README.</p></body>`;

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  // the site has moved to jbrevision.co.uk: www.jbrevision.co.uk goes to the address without www, and the old
  // address (josh-b-revision.pages.dev) no longer works: every page there is the "we've moved" popup and its API
  // answers 410 Gone
  if (url.hostname === 'www.jbrevision.co.uk') return Response.redirect(NEW_SITE + url.pathname + url.search, 301);
  if (isOldAddress(url.hostname)) {
    const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' };
    if (path.startsWith('/api/')) return json({ error: 'This site has moved to ' + NEW_SITE, moved: NEW_SITE }, 410, headers);
    return new Response(movedPage(url), { status: 410, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
  }
  // the Apps are a site of their own now (APPS_SITE): the old /apps and /tools addresses go there. Only the app list the
  // admin console's Apps tab reads stays here.
  if ((path === '/apps' || path.startsWith('/apps/') || path === '/tools' || path.startsWith('/tools/')) && path !== '/apps/list.js') {
    const rest = path.startsWith('/tools') ? '/apps/' : path === '/apps' ? '/apps/' : path;
    return Response.redirect(APPS_SITE + rest + url.search, 302);
  }
  // without its store the sign-in can't work, so nothing is served (fail closed)
  if (!ctx.env.HUB_KV) return new Response(SETUP, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });

  // Google Search Console ownership check: answered word for word, without a sign-in and even during maintenance
  // (Pages would otherwise redirect *.html to the address without .html, which Google doesn't accept)
  if (path === '/google4ee74d39786946b2.html') {
    return new Response('google-site-verification: google4ee74d39786946b2.html', { headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  // these are asked for together, so the page waits for one answer from the store instead of three in a row
  const down = takedown(ctx.env), maint = maintenance(ctx);
  let session = await getSession(ctx.env, ctx.request), keyCookie = null;
  // agents can use an access key instead of the login form (a standard, non-admin sign-in)
  if (!session) {
    const ks = await keySession(ctx.env, ctx.request, url);
    if (ks) { session = ks.session; keyCookie = ks.setCookie; }
  }
  // takedown mode (admin console): every address is the plain "taken down" page, except for a signed-in admin. Only
  // signing in (the page's own hidden form, which lets admins in only) and out still work.
  if (await down && !(session && session.role === 'admin') && !['/api/login', '/api/logout'].includes(path)) {
    const headers = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' };
    if (path.startsWith('/api/')) return json({ error: 'Not available.' }, 503, headers);
    return new Response(ctx.request.method === 'HEAD' ? null : TAKEDOWN_PAGE, { status: 503, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
  }
  const isLogin = path === '/login' || path === '/login.html';
  const m = await maint;
  if (m.on && !(session && session.role === 'admin')) {
    const adminLogin = isLogin && url.searchParams.has('admin');
    if (!adminLogin && !DURING_MAINTENANCE.has(path) && !path.startsWith('/fonts/') && !SHEET(path)) {
      const headers = { 'cache-control': 'no-store', 'retry-after': '120' };
      if (path.startsWith('/api/')) return json({ error: 'Down for maintenance', maintenance: true }, 503, headers);
      return new Response(maintenancePage(m), { status: 503, headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } });
    }
    if (adminLogin) return ctx.next();
  }
  if (PRINT(path)) return ctx.next();
  if (APPS(path)) {
    if (!path.startsWith('/vendor/') && !path.endsWith('/boundaries.js')) return fresh(ctx, path);
    const res = await ctx.next();
    if (!forGood(url, res)) return res;
    const out = new Response(res.body, { status: res.status, headers: res.headers, encodeBody: res.headers.get('x-packed') ? 'manual' : 'automatic' });
    out.headers.set('cache-control', FOR_GOOD);
    return out;
  }
  if (OPEN.has(path) || path.startsWith('/fonts/') || SHEET(path)) {
    if (session && isLogin) return Response.redirect(url.origin + safeNext(url), 302);  // (a key's cookie is set on its next page)
    const open = await fresh(ctx, path);
    // the subject sites' "it's on the main site" page borrows the typeface from here
    if (path.startsWith('/fonts/')) {
      const font = new Response(open.body, open);
      font.headers.set('access-control-allow-origin', '*');
      return font;
    }
    return withConsent(open);
  }
  if (!session) {
    if (path.startsWith('/api/')) return json({ error: 'Signed out' }, 401);
    return Response.redirect(`${url.origin}/login?next=${encodeURIComponent(url.pathname + url.search)}`, 302);
  }
  if (session.mustVerify && canSend(ctx.env) && !UNCHECKED(path)) {
    if (path.startsWith('/api/')) return json({ error: 'Check your email address first.', verify: true }, 403);
    return Response.redirect(`${url.origin}/verify?next=${encodeURIComponent(url.pathname + url.search)}`, 302);
  }
  if (ADMIN(path) && session.role !== 'admin') {
    return path.startsWith('/api/') ? json({ error: 'Admin only' }, 403) : Response.redirect(url.origin + '/', 302);
  }
  // the revision planner was removed: old links and bookmarks go to the home page
  if (path === '/planner' || path === '/planner.html') return Response.redirect(url.origin + '/', 302);
  // a past version of the site (/v/) only reads: nothing it sends can change anything
  if (!['GET', 'HEAD'].includes(ctx.request.method) && /^\/v\//.test(refererPath(ctx.request, url))) {
    return json({ error: 'This is a past version of the site, so nothing is saved.' }, 403);
  }
  ctx.data.session = session;
  const devCookie = await tagSession(ctx.env, ctx.request, session).catch(() => null);
  // which account this browser's copy of study progress belongs to (_lib/who.js)
  const who = await whoCookie(ctx.request, session).catch(() => null);
  const res = await ctx.next();
  // pages that don't exist get the 404 page (404.html only makes Pages answer 404 instead of the home page)
  if (res.status === 404 && (ctx.request.headers.get('accept') || '').includes('text/html')) {
    const nf = new Response(notFoundPage(url.pathname), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    if (keyCookie) nf.headers.append('set-cookie', keyCookie);
    if (devCookie) nf.headers.append('set-cookie', devCookie);
    if (who) nf.headers.append('set-cookie', who);
    return nf;
  }
  // (x-packed: compressed already, functions/[[path]].js, so it isn't compressed again)
  const out = res.headers.get('x-packed') ? new Response(res.body, { status: res.status, headers: res.headers, encodeBody: 'manual' }) : new Response(res.body, res);
  const page = res.status === 200 && (res.headers.get('content-type') || '').includes('text/html');
  // past papers set their own caching (functions/_lib/papers.js); vendor/ files have the version in their name, so the
  // browser may keep them (Pages' own revalidate-every-time default)
  // A subject site's pictures, scripts and data may be kept by the browser but are checked with the site every time
  // they're used (a quick "not changed"), so an update still shows at once. With no-store, every mock paper's question
  // and mark-scheme sheets were downloaded again on each page (sitting, marking, printing): megabytes on a phone, and
  // a likely reason figures sometimes didn't load.
  // One named by its fingerprint (tools/stamp.js) never changes at that address, so the browser keeps it for good.
  if (forGood(url, res)) out.headers.set('cache-control', FOR_GOOD);
  else if (SUBJECT_FILE(path) && res.headers.get('etag')) out.headers.set('cache-control', 'private, no-cache');
  // The home page, Progress and the subjects: asked for every time, but the browser may keep the page itself in memory,
  // so Back and Forward are instant (no-store rules that out; activity.js checks you're still signed in). Without an
  // etag the whole page is always sent, with the scripts added below for this moment.
  else if (page && KEEPS(path)) { out.headers.set('cache-control', 'private, no-cache'); out.headers.delete('etag'); out.headers.delete('last-modified'); }
  else if (!path.startsWith('/papers/') && !path.startsWith('/vendor/')) out.headers.set('cache-control', 'private, no-store');
  if (keyCookie) out.headers.append('set-cookie', keyCookie);
  if (devCookie) out.headers.append('set-cookie', devCookie);
  if (who) out.headers.append('set-cookie', who);
  // (a past version keeps its own pages as they were, without today's cookie popup; the admin console stays bare HTML
  // with no CSS, so it gets none of the styled popups either)
  if (path.startsWith('/v/') || path === '/admin' || path === '/admin.html' || path === '/stats' || path === '/stats.html') return out;
  const shown = withConsent(path === '/' ? await withHome(out, ctx) : out, true, session.note);
  const done = session.role === 'admin' && page ? withApps(shown) : shown;
  return session.mockfix ? withFix(done, ctx.env, session.accountId) : done;
}

// Apps, before Progress at the top of every page, for admins only: nobody else is sent any of this. It goes in straight
// after plain.js, which draws the top of every page here and on the subject sites, so it's there from the first draw.
const APPS_LINK = `<script>(function (P) {
  if (!P) return;
  var draw = P.frame, at = '<a class="step" href="/progress"';
  P.frame = function (o) {
    var links = o.site || at + '>Progress</a><a class="step" href="/settings">Settings</a>';
    return draw(Object.assign({}, o, { site: links.replace(at, '<a class="step" href="${APPS_SITE}/apps/" rel="noreferrer">Apps</a>' + at) }));
  };
})(window.JBR_PLAIN)</script>`;
function withApps(res) {
  return new HTMLRewriter().on('script[src*="plain.js"]', { element(e) { e.after(APPS_LINK, { html: true }); } }).transform(res);
}

// the home page comes with what it shows (the subjects, and who's signed in), so it draws at once instead of asking
// /api/hub and /api/me first
async function withHome(res, ctx) {
  if (res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  try {
    const [hub, me] = await Promise.all([hubContent(ctx), meInfo(ctx)]);
    const boot = '<script>window.JBR_HOME=' + JSON.stringify({ hub, me }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + '</script>';
    return new HTMLRewriter().on('head', { element(e) { e.append(boot, { html: true }); } }).transform(res);
  } catch (e) { return res; }   // the page asks for them itself
}

// the admin removed or corrected one of this account's mocks: the page fixes the browser's copy of its progress first,
// at the very top, before the subject site's own script reads it (_lib/mockfix.js)
async function withFix(res, env, accountId) {
  if (res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const fix = await env.HUB_KV.get(fixKey(accountId), 'json');
  if (!fix) return res;
  const script = fixScript(fix, await whoTag(accountId));
  return new HTMLRewriter().on('head', { element(e) { e.prepend(script, { html: true }); } }).transform(res);
}

// the pages, styles and scripts anyone can open (sign-in, Privacy Policy, Terms, hub.css...) are fetched fresh every
// time, like the rest of the site, so an update shows straight away. (On jbrevision.co.uk, Cloudflare would otherwise
// let browsers keep them for 4 hours; it leaves "private, no-store" alone.) The whole file is always sent, never
// "not changed since your copy", so a copy Cloudflare kept from before is replaced too. Fonts and pictures still keep.
async function fresh(ctx, path) {
  // (one named by its fingerprint can be kept for good: a change gets a new address)
  const url = new URL(ctx.request.url), named = /^\?v=[0-9a-f]{12}$/.test(url.search);
  if (!named && (path.startsWith('/fonts/') || /\.(png|webp|svg|ico|woff2?)$/.test(path))) return ctx.next();
  const headers = new Headers(ctx.request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  const res = await ctx.next(new Request(ctx.request, { headers }));
  const out = new Response(res.body, res);
  out.headers.set('cache-control', named && forGood(url, res) ? FOR_GOOD : 'private, no-store');
  return out;
}

// an address with a file's own fingerprint (tools/stamp.js, added as each site is deployed) and an answer that is that
// file; or a question or mark scheme picture with its paper's version (app.js adds it from questions.js)
const FOR_GOOD = 'private, max-age=31536000, immutable';
function forGood(url, res) {
  if (res.status !== 200) return false;
  const v = /^\?v=([0-9a-f]{12})$/.exec(url.search);
  if (v) return res.headers.get('x-hash') === v[1];
  return /^\?v=[0-9a-f]{4}$/.test(url.search) && /^\/[a-z-]+\/img\/[^?]+\.webp$/.test(url.pathname);
}
const KEEPS = p => p === '/' || p === '/progress' || /^\/(chemistry|biology|physics|maths|geography|computer-science|spanish|english-language|english-literature|history|religious-studies|pe|design-technology|french)$/.test(p);
// pointing at (or starting to tap) a link to the home page or a subject has the browser build that whole page out of
// sight, so the click only has to show it; Progress and Settings are fetched ahead. Browsers that don't know this skip
// it. (The page waits to be shown before it counts as opened or plays its move: activity.js, hub.js, plain.js.)
const ahead = l => [{ source: 'document', eagerness: 'moderate', where: { or: l.map(href_matches => ({ href_matches })) } }];
const AHEAD = '<script type="speculationrules">' + JSON.stringify({ prerender: ahead(['/', '/:subject/']), prefetch: ahead(['/progress', '/settings']) }) + '</script>';

// every page (the main site's and the subject sites' it serves) gets the cookie popup, consent.js; signed-in pages
// also get activity.js, which tells the admin console's Activity tab what's being opened (functions/api/activity.js),
// and note.js while a message from the admin console is waiting for them (functions/api/note.js)
function withConsent(res, signedIn, note) {
  if (res.status !== 200 || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const scripts = (signedIn ? AHEAD : '') + '<script src="/consent.js?v=3" defer></script><script src="/press.js?v=2" defer></script>' + (signedIn ? '<script src="/activity.js?v=3" defer></script>' : '') +
    (note ? '<script src="/note.js?v=6" defer></script>' : '');
  return new HTMLRewriter().on('body', { element(e) { e.append(scripts, { html: true }); } }).transform(res);
}

function refererPath(request, url) {
  try { const r = new URL(request.headers.get('referer') || ''); return r.origin === url.origin ? r.pathname : ''; } catch (e) { return ''; }
}

// only same-site paths, never another site
export function safeNext(url) {
  const n = url.searchParams.get('next') || '/';
  return /^\/(?!\/)/.test(n) ? n : '/';
}
