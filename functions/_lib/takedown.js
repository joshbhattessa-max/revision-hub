// Takedown mode: while it's on, everyone except a signed-in admin gets a plain server-error-style page (generic "Error 522, Connection timed out", no real company branding)
// for every address on the site (pages, subject sites, API). It has no name, logo, icon or colours, and it stays on
// until an admin turns it off in the admin console (KV key "takedown"): no countdown, and an update never ends it.
// The "m" in "timed" is a hidden link: clicking it shows a sign-in form that only lets admin accounts in.

let cache = { at: 0, on: false };

export async function takedown(env, fresh = false) {
  if (!fresh && cache.at && Date.now() - cache.at < 15000) return cache.on;
  let on = false;
  try { const v = await env.HUB_KV.get('takedown', 'json'); on = !!(v && v.on); } catch (e) { /* treat as off */ }
  cache = { at: Date.now(), on };
  return on;
}

export function forgetTakedown() { cache = { at: 0, on: false }; }

export async function takedownState(env) {
  let v = null;
  try { v = await env.HUB_KV.get('takedown', 'json'); } catch (e) { /* off */ }
  return { on: !!(v && v.on), since: (v && v.on && v.since) || null };
}

export const TAKEDOWN_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="referrer" content="no-referrer">
<link rel="icon" href="data:,">
<title>522: Connection timed out</title>
<style>
body { margin: 0; min-height: 100vh; background: #fff; color: #333; font: 16px/1.5 "Helvetica Neue", Arial, sans-serif; display: flex; flex-direction: column; }
header { padding: 28px 8vw 18px; }
h1 { margin: 0; font-size: clamp(40px, 8vw, 60px); font-weight: 300; line-height: 1.1; color: #222; display: inline; }
.ray { font: 12px/1.4 Menlo, Consolas, monospace; color: #444; margin-left: 10px; white-space: nowrap; }
h2 { margin: 4px 0 0; font-size: 24px; font-weight: 300; color: #888; }
.band { background: #ebebeb; border-top: 1px solid #ddd; border-bottom: 1px solid #ddd; padding: 40px 4vw 38px; }
.row { display: flex; justify-content: center; align-items: flex-start; gap: clamp(8px, 4vw, 40px); max-width: 900px; margin: 0 auto; }
.node { width: 140px; text-align: center; }
.node svg { width: 100px; height: 80px; }
.node .name { font-size: 12px; color: #333; margin-top: 10px; }
.node .kind { font-size: 22px; font-weight: 300; color: #999; line-height: 1.3; }
.ok { color: #9bca3e; font-size: 18px; font-weight: 300; }
.bad { color: #bd2426; font-size: 18px; font-weight: 300; }
.arrow { width: clamp(30px, 8vw, 80px); height: 26px; margin-top: 28px; flex: none; }
.info { display: grid; grid-template-columns: 1fr 1fr; gap: 6vw; padding: 36px 8vw; max-width: 1000px; box-sizing: border-box; width: 100%; margin: 0 auto; }
.info h3 { margin: 0 0 8px; font-size: 24px; font-weight: 400; color: #333; }
.info p { margin: 0; font-size: 14px; color: #555; }
footer { margin-top: auto; text-align: center; font-size: 12px; color: #777; padding: 18px; border-top: 1px solid #eee; }
@media (max-width: 640px) { .info { grid-template-columns: 1fr; gap: 20px; } .node { width: 96px; } .node .kind { font-size: 17px; } .ok, .bad { font-size: 15px; } .node svg { width: 70px; } }
#k { cursor: text; }
form { display: grid; gap: 8px; width: min(260px, 100%); margin: 0 auto 28px; }
form[hidden] { display: none; }
input, button { font: inherit; font-size: 15px; padding: 7px 9px; border: 1px solid #bbb; border-radius: 3px; background: #fff; color: #222; }
button { cursor: pointer; background: #f2f2f2; }
#e { min-height: 1.4em; font-size: 14px; color: #a00; text-align: center; }
</style></head>
<body>
<header><h1>Error 522</h1><span class="ray">Ray ID: <span id="r"></span> &bull; <span id="t"></span></span>
<h2>Connection ti<span id="k">m</span>ed out</h2></header>
<div class="band"><div class="row">
<div class="node">
<svg viewBox="0 0 100 80"><rect x="4" y="4" width="92" height="64" rx="5" fill="#999"/><rect x="10" y="22" width="80" height="40" fill="#ebebeb"/><rect x="10" y="10" width="40" height="6" fill="#ebebeb"/><circle cx="50" cy="56" r="14" fill="#9bca3e"/><path d="M43 56l5 5 9-10" stroke="#fff" stroke-width="3.5" fill="none"/></svg>
<div class="name">You</div><div class="kind">Browser</div><div class="ok">Working</div></div>
<svg class="arrow" viewBox="0 0 80 26"><path d="M2 13l16-11v7h44V2l16 11-16 11v-7H18v7z" fill="#999"/></svg>
<div class="node">
<svg viewBox="0 0 100 80"><path d="M26 62a18 18 0 0 1-2-36 24 24 0 0 1 46-4 20 20 0 0 1 6 40z" fill="#999"/><circle cx="50" cy="56" r="14" fill="#bd2426"/><path d="M44 50l12 12M56 50L44 62" stroke="#fff" stroke-width="3.5" fill="none"/></svg>
<div class="name">Edge network</div><div class="kind">Network</div><div class="bad">Error</div></div>
<svg class="arrow" viewBox="0 0 80 26"><path d="M2 13l16-11v7h44V2l16 11-16 11v-7H18v7z" fill="#999"/></svg>
<div class="node">
<svg viewBox="0 0 100 80"><path d="M14 30L26 8h48l12 22v34H14z" fill="#999"/><rect x="14" y="36" width="72" height="28" fill="#999"/><circle cx="50" cy="52" r="14" fill="#9bca3e"/><path d="M43 52l5 5 9-10" stroke="#fff" stroke-width="3.5" fill="none"/><circle cx="78" cy="56" r="2.5" fill="#ebebeb"/></svg>
<div class="name" id="h"></div><div class="kind">Host</div><div class="ok">Working</div></div>
</div></div>
<div class="info">
<div><h3>What happened?</h3><p>The connection to the web server timed out before it could respond.</p></div>
<div><h3>What can I do?</h3><p>Please try again in a few minutes.</p></div>
</div>
<footer>Server timeout</footer>
<form id="f" hidden autocomplete="on">
<input name="username" autocomplete="username" placeholder="Username" aria-label="Username" required>
<input name="password" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required>
<button type="submit">Sign in</button>
<div id="e" role="status"></div>
</form>
<script>
document.getElementById('r').textContent = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
document.getElementById('h').textContent = location.hostname;
document.getElementById('t').textContent = new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
var f = document.getElementById('f');
document.getElementById('k').addEventListener('click', function () { f.hidden = false; f.username.focus(); });
f.addEventListener('submit', function (ev) {
  ev.preventDefault();
  var e = document.getElementById('e'); e.textContent = '';
  fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin',
    body: JSON.stringify({ username: f.username.value, password: f.password.value }) })
    .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
    .then(function (x) { if (x.ok) location.reload(); else e.textContent = x.j.error || 'No.'; })
    .catch(function () { e.textContent = 'Try again.'; });
});
</script>
</body></html>`;
