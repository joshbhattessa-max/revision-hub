// Signing in to Google Tasks for the To-do list app (apps/todo.js).
//   GET  status    {on, connected}
//   GET  start     off to Google's sign-in page
//   GET  callback  back from it: swaps the code for a refresh token
//   POST token     a short-lived access token, which the app uses to call the Tasks API itself
//   POST off       disconnect: revokes the token and forgets it
// Nothing is stored here. The refresh token stays in an HttpOnly cookie in the person's own browser, and is no use
// without the client secret (GOOGLE_TASKS_CLIENT_ID and GOOGLE_TASKS_CLIENT_SECRET, set by deploy-cloudflare.yml).
const SCOPE = 'https://www.googleapis.com/auth/tasks';
const TOKEN = 'https://oauth2.googleapis.com/token';
const HOME = '/apps/#/todo';
const AREA = '; Path=/api/gtasks; HttpOnly; Secure; SameSite=';

const json = (o, status = 200, cookies = []) => reply(JSON.stringify(o), status, { 'content-type': 'application/json' }, cookies);
const go = (to, cookies = []) => reply(null, 302, { location: to, 'referrer-policy': 'no-referrer' }, cookies);
function reply(body, status, headers, cookies) {
  const h = new Headers({ 'cache-control': 'no-store', ...headers });
  cookies.forEach((c) => h.append('set-cookie', c));
  return new Response(body, { status, headers: h });
}
function cookie(req, name) {
  const m = new RegExp('(?:^|;\\s*)' + name + '=([^;]*)').exec(req.headers.get('cookie') || '');
  return m ? decodeURIComponent(m[1]) : '';
}
const keep = (t) => 'gt_refresh=' + encodeURIComponent(t) + AREA + 'Strict; Max-Age=34560000';
const FORGET = 'gt_refresh=' + AREA + 'Strict; Max-Age=0';
const DONE = 'gt_flow=' + AREA + 'Lax; Max-Age=0';

function b64(bytes) { return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const form = (o) => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });

export async function onRequest(ctx) {
  const { request: req, env } = ctx, url = new URL(req.url), step = req.method + ' ' + ctx.params.step;
  const id = env.GOOGLE_TASKS_CLIENT_ID, secret = env.GOOGLE_TASKS_CLIENT_SECRET, on = !!(id && secret);
  const back = url.origin + '/api/gtasks/callback', refresh = cookie(req, 'gt_refresh');

  if (step === 'GET status') return json({ on, connected: on && !!refresh });
  if (!on) return json({ error: 'Google Tasks isn’t set up yet.' }, 503);

  if (step === 'GET start') {
    const state = random(), verifier = random();
    const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    return go('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: id, redirect_uri: back, response_type: 'code', scope: SCOPE, state,
      code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', prompt: 'select_account consent'
    }), ['gt_flow=' + state + '.' + verifier + AREA + 'Lax; Max-Age=900']);
  }

  if (step === 'GET callback') {
    const [state, verifier] = cookie(req, 'gt_flow').split('.'), code = url.searchParams.get('code');
    const fail = (why) => go(HOME + '/' + why, [DONE]);
    if (url.searchParams.get('error')) return fail('cancelled');
    if (!code || !state || state !== url.searchParams.get('state')) return fail('failed');
    const r = await fetch(TOKEN, form({ client_id: id, client_secret: secret, code, code_verifier: verifier, redirect_uri: back, grant_type: 'authorization_code' })).catch(() => null);
    const t = r && r.ok ? await r.json().catch(() => null) : null;
    if (!t || !t.refresh_token) return fail('failed');
    if (!String(t.scope || '').split(' ').includes(SCOPE)) return fail('noaccess');   // the box for Tasks wasn't ticked
    return go(HOME + '/connected', [DONE, keep(t.refresh_token)]);
  }

  if (req.method === 'POST' && req.headers.get('origin') !== url.origin) return json({ error: 'Not from here.' }, 403);

  if (step === 'POST token') {
    if (!refresh) return json({ signedOut: true }, 401);
    const r = await fetch(TOKEN, form({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' })).catch(() => null);
    const t = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok && t.access_token) return json({ token: t.access_token, seconds: t.expires_in || 3600 }, 200, [keep(t.refresh_token || refresh)]);
    if (t.error === 'invalid_grant') return json({ signedOut: true }, 401, [FORGET]);   // access was taken away, or ran out
    return json({ error: 'Google didn’t answer.' }, 502);
  }

  if (step === 'POST off') {
    if (refresh) await fetch('https://oauth2.googleapis.com/revoke', form({ token: refresh })).catch(() => null);
    return json({ ok: true }, 200, [FORGET]);
  }
  return json({ error: 'Not found' }, 404);
}
