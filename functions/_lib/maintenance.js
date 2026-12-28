// Maintenance mode: while it's on, everyone except admins sees a "down for maintenance" page instead of the site.
// It's on when the admin console turns it on (KV key "maintenance") or when maintenance.json in the site says so
// (switched on by an update while it deploys).

import { LOGO_PATHS } from './scene.js';
import { ICON_LINKS } from './icons.js';

let cache = { at: 0, state: null };

export async function maintenance(ctx, fresh = false) {
  if (!fresh && cache.state && Date.now() - cache.at < 15000) return cache.state;
  let kv = null, file = null;
  try { kv = await ctx.env.HUB_KV.get('maintenance', 'json'); } catch (e) { /* treat as off */ }
  try {
    const r = await ctx.env.ASSETS.fetch(new URL('/maintenance.json', ctx.request.url));
    if (r.ok) file = await r.json();
  } catch (e) { /* no file: off */ }
  // a countdown ends maintenance by itself the moment it reaches 0, whether an admin set it or a release did
  const now = Date.now();
  const byAdmin = !!(kv && kv.on && !(kv.until && kv.until <= now));
  const byUpdate = !!(file && file.on && !(file.until && file.until <= now));
  const state = {
    on: byAdmin || byUpdate, byAdmin, byUpdate,
    message: (byAdmin && kv.message) || (byUpdate && file.message) || '',
    since: (byAdmin && kv.since) || null,
    // earliest the site comes back (ms since 1970); shown as a countdown on the maintenance page
    until: Math.max(Number(byAdmin && kv.until) || 0, Number(byUpdate && file.until) || 0) || null,
  };
  // never keep a cached "on" past the moment a countdown ends
  const ends = [byAdmin && kv.until, byUpdate && file.until].filter(Boolean).map(Number);
  const soonest = ends.length ? Math.min(...ends) : Infinity;
  cache = { at: now - Math.max(0, 15000 - (soonest - now)), state };
  return state;
}

export function forgetMaintenance() { cache = { at: 0, state: null }; }

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function maintenancePage(state) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="color-scheme" content="light dark">
<title>Down for maintenance · JB Revision</title>
<script>try { var t = localStorage.getItem('hub-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) {}</script>
${ICON_LINKS}
<link rel="stylesheet" href="/fonts.css?v=4">
<style>
:root { --bg: #fff; --ink: #000; --muted: #6b6b6b; color-scheme: light; }
:root[data-theme="dark"] { --bg: #000; --ink: #fff; --muted: #969696; color-scheme: dark; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #000; --ink: #fff; --muted: #969696; color-scheme: dark; } }
* { box-sizing: border-box; border-radius: 0; }
body { margin: 0; min-height: 100vh; padding: 26px clamp(16px, 2.6vw, 36px) 40px; background: var(--bg); color: var(--ink); font: 500 16px/1.45 'Inter Tight', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: -.006em; -webkit-font-smoothing: antialiased; }
.logo { display: block; width: 44px; height: 44px; margin: 0 0 16vh -3px; } .jbr-ink { fill: var(--ink); } .jbr-ring { stroke: var(--ink); }
h1 { font-size: clamp(40px, 6.8vw, 120px); font-weight: 500; line-height: 1.05; letter-spacing: -.055em; margin: 0 0 24px -.05em; max-width: 12em; text-wrap: balance; }
p { color: var(--muted); margin: 0 0 14px; max-width: 60ch; } .ink { color: var(--ink); }
a, button { display: inline-flex; align-items: center; min-height: 44px; font: inherit; color: var(--ink); background: none; border: 0; padding: 0; margin: 0 24px 0 0; cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }
</style></head>
<body>
<svg class="logo" viewBox="0 0 248 248" aria-hidden="true">${LOGO_PATHS}</svg>
<main>
<h1>Down for maintenance</h1>
<p>JB Revision is being updated with new questions and fixes. It'll be back in a few minutes, and this page will reload by itself when it is.</p>
${state.message ? `<p class="ink">${esc(state.message)}</p>` : ''}
${state.until ? `<p class="clock-text ink" role="timer" aria-live="off">Back in about <b>--:--</b></p>` : ''}
<button type="button" onclick="location.reload()">Try again</button><a href="/login?admin=1">Admin sign-in</a>
</main>
<script>
var until = ${state.until ? `Date.now() + ${Math.max(0, Number(state.until) - Date.now())}` : 'null'};  // server time, so a wrong device clock doesn't matter
function tick() {
  var el = document.querySelector('.clock-text');
  if (!el || !until) return;
  var left = Math.round((until - Date.now()) / 1000);
  if (left <= 0) { el.innerHTML = '<b>Back now…</b>'; if (!window.soon) { check(); window.soon = setInterval(check, 1000); } return; }
  el.innerHTML = 'Back in about <b>' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') + '</b>';
}
tick(); setInterval(tick, 1000);
function check() {
  fetch('/api/status', { cache: 'no-store' }).then(function (r) { return r.json(); })
    .then(function (s) { if (!s.maintenance) location.reload(); }).catch(function () {});
}
setInterval(check, 30000);
</script>
</body></html>`;
}
