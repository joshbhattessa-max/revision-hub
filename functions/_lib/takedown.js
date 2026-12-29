// Takedown mode: while it's on, everyone except a signed-in admin gets a plain server-error-style page (generic "Error 500, Internal server error", no real company branding)
// for every address on the site (pages, subject sites, API). It has no name, logo, icon or colours, and it stays on
// until an admin turns it off in the admin console (KV key "takedown"): no countdown, and an update never ends it.
// The "v" in "server" is a hidden link: clicking it shows a sign-in form that only lets admin accounts in.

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
<title>Error 500: Internal server error</title>
<style>
:root {
  --text: #404040;
  --muted: #999;
  --band: #ebebeb;
  --ok: #9bca3e;
  --ok-text: #6f9a1f;
  --error: #a5352c;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: #fff;
  color: var(--text);
  font-family: "Open Sans", "Helvetica Neue", Arial, sans-serif;
  font-size: 15px;
  line-height: 1.5;
  -webkit-text-size-adjust: 100%;
}

.wrap { width: 100%; max-width: 1040px; margin: 0 auto; padding: 0 24px; }

/* Header */
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 16px;
  padding-top: 28px;
  padding-bottom: 28px;
}
.top h1 { font-size: 60px; font-weight: 300; line-height: 1.1; }
.meta { font-family: Menlo, Consolas, "Courier New", monospace; font-size: 14px; }
.subtitle { flex-basis: 100%; color: #737373; font-size: 30px; font-weight: 300; line-height: 1.3; }

/* Grey status band */
.status {
  background: var(--band);
  border-bottom: 1px solid #dedede;
  box-shadow: inset 0 5px 5px -4px rgba(0, 0, 0, .18);
  padding: 56px 0;
}
.chain { display: flex; justify-content: space-between; }
.node { position: relative; flex: 1 1 0; min-width: 0; text-align: center; }
.icon { position: relative; height: 92px; color: var(--muted); }
.shape { height: 78px; max-width: 100%; }
.badge { position: absolute; left: 50%; bottom: 0; width: 46px; height: 46px; transform: translateX(-50%); }
.badge path { fill: none; stroke: #fff; stroke-width: 4; }
.ok .badge circle { fill: var(--ok); }
.error .badge circle { fill: var(--error); }
.arrow { flex: 0 0 98px; width: 98px; height: 34px; margin-top: 25px; color: var(--muted); }

.where { margin-top: 26px; overflow-wrap: anywhere; }
.what { margin-top: 10px; color: #737373; font-size: 24px; font-weight: 300; }
.state { font-size: 22px; line-height: 1.4; }
.ok .state { color: var(--ok-text); }
.error .state { color: var(--error); }

/* White notch pointing at the part that failed */
.error::after {
  content: "";
  position: absolute;
  left: 50%;
  bottom: -57px;
  transform: translateX(-50%);
  border: 18px solid transparent;
  border-top: 0;
  border-bottom-color: #fff;
}

/* Text columns */
.info { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; padding-top: 32px; padding-bottom: 48px; }
.info h2 { margin-bottom: 14px; font-size: 30px; font-weight: 400; line-height: 1.3; }

/* Mobile: stack everything, icon beside its label */
@media (max-width: 720px) {
  .top { padding-top: 24px; padding-bottom: 24px; }
  .top h1 { font-size: 46px; }
  .subtitle { font-size: 24px; }

  .status { padding: 32px 0; }
  .chain { flex-direction: column; align-items: center; }
  .node { display: flex; flex: none; align-items: center; gap: 24px; width: 100%; max-width: 320px; text-align: left; }
  .icon { flex: 0 0 110px; height: 76px; text-align: center; }
  .shape { height: 60px; }
  .badge { width: 36px; height: 36px; }
  .labels { min-width: 0; }
  .where { margin-top: 0; }
  .what { margin-top: 0; font-size: 22px; line-height: 1.3; }
  .state { font-size: 18px; }
  .arrow { flex: none; width: 52px; height: 18px; margin: 28px 0; transform: rotate(90deg); }
  .error::after { display: none; }

  .info { grid-template-columns: 1fr; gap: 28px; }
  .info h2 { margin-bottom: 8px; font-size: 25px; }
}

#k { cursor: text; }
.login { padding-bottom: 40px; }
form { display: grid; gap: 8px; width: min(260px, 100%); }
form[hidden] { display: none; }
input, button { font: inherit; font-size: 15px; padding: 7px 9px; border: 1px solid #bbb; border-radius: 3px; background: #fff; color: #222; }
button { cursor: pointer; background: #f2f2f2; }
#e { min-height: 1.4em; font-size: 14px; color: #a00; }
</style></head>
<body>
<header class="wrap top">
<h1>Error 500</h1><span class="meta">Ray ID: <span id="r"></span> &bull; <span id="t"></span></span>
<p class="subtitle">Internal ser<span id="k">v</span>er error</p>
</header>
<section class="status"><div class="wrap chain">
<div class="node ok"><div class="icon"><svg class="shape" viewBox="0 0 120 78" aria-hidden="true"><rect x="2" y="2" width="116" height="74" rx="4" fill="currentColor"/><rect x="9" y="24" width="102" height="46" fill="#ebebeb"/><rect x="9" y="9" width="50" height="8" fill="#ebebeb"/></svg><svg class="badge" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="23"/><path d="M13 24l7 7 13-15"/></svg></div><div class="labels"><div class="where">You</div><div class="what">Browser</div><div class="state">Working</div></div></div><svg class="arrow" viewBox="0 0 98 34" aria-hidden="true"><path fill="currentColor" d="M0 17L22 1v10h54V1l22 16-22 16V23H22v10z"/></svg>
<div class="node error"><div class="icon"><svg class="shape" viewBox="0 -10 130 90" aria-hidden="true"><path fill="currentColor" d="M32 74a26 26 0 0 1-4-52 36 36 0 0 1 70-6 28 28 0 0 1 6 58z"/></svg><svg class="badge" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="23"/><path d="M15 15l16 16M31 15L15 31"/></svg></div><div class="labels"><div class="where">Our end</div><div class="what">Server</div><div class="state">Error</div></div></div><svg class="arrow" viewBox="0 0 98 34" aria-hidden="true"><path fill="currentColor" d="M0 17L22 1v10h54V1l22 16-22 16V23H22v10z"/></svg>
<div class="node ok"><div class="icon"><svg class="shape" viewBox="0 0 120 78" aria-hidden="true"><path fill="currentColor" d="M2 40L18 4h84l16 36v36H2z"/><circle cx="104" cy="60" r="3.5" fill="#ebebeb"/></svg><svg class="badge" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="23"/><path d="M13 24l7 7 13-15"/></svg></div><div class="labels"><div class="where">Your site</div><div class="what">Host</div><div class="state">Working</div></div></div>
</div></section>
<section class="wrap info">
<div><h2>What happened?</h2><p>There is an internal server error on our server.</p></div>
<div><h2>What can I do?</h2><p>Please try again in a few minutes.</p></div>
</section>
<div class="wrap login">
<form id="f" hidden autocomplete="on">
<input name="username" autocomplete="username" placeholder="Username" aria-label="Username" required>
<input name="password" type="password" autocomplete="current-password" placeholder="Password" aria-label="Password" required>
<button type="submit">Sign in</button>
<div id="e" role="status"></div>
</form>
</div>
<script>
document.getElementById('r').textContent = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (n) { return ('0' + n.toString(16)).slice(-2); }).join('');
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
