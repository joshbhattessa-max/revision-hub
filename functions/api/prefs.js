// The signed-in person's settings, kept with their account so they follow them to every device and subject site.
//   GET /api/prefs   {theme, look, csLang, darkPapers, darkQuestions, examinerReports, t}
//   PUT /api/prefs   any of {theme, look, csLang, darkPapers, darkQuestions, examinerReports}: saves those, leaves the rest
// look.js (on every page of the hub and the subject sites) copies them into the browser's own keys (hub-theme,
// jbr-look, jbr-cs-lang) and saves a change made with the light/dark or look button; Settings (/settings) edits them all.
// darkPapers (on/off, only in Settings) is read by the server: past papers open as dark copies (functions/_lib/papers.js).
// darkQuestions (on/off, only in Settings) is copied into the browser by look.js (jbr-dark-questions) and read by the
// subject sites' darkq.js: a question's own page shows it and its mark scheme as light writing on black.
// examinerReports (on/off, only in Settings; missing = off) is read by the subject sites' study.js: the examiner
// report's comments under each part of a mark scheme (question pages, mock marking, printed mock mark schemes).
import { json } from '../_lib/auth.js';

const OK = {
  theme: ['light', 'dark', 'device'],
  look: ['soft', 'bold'],
  csLang: ['cs', 'py', 'vb', 'java'],
  darkPapers: ['off', 'on'],
  darkQuestions: ['off', 'on'],
  examinerReports: ['off', 'on'],
};
const key = s => 'prefs:' + s.accountId;

export async function onRequestGet(ctx) {
  const s = ctx.data.session;
  if (!s.accountId) return json({});
  return json((await ctx.env.HUB_KV.get(key(s), 'json')) || {});
}

export async function onRequestPut(ctx) {
  const s = ctx.data.session;
  if (!s.accountId) return json({ error: 'Sign in with your username and password to save settings.' }, 403);
  const body = await ctx.request.json().catch(() => ({}));
  const prefs = (await ctx.env.HUB_KV.get(key(s), 'json')) || {};
  let changed = false;
  for (const [k, allowed] of Object.entries(OK)) {
    if (body[k] === undefined) continue;
    if (!allowed.includes(body[k])) return json({ error: 'Unknown ' + k + '.' }, 400);
    if (prefs[k] !== body[k]) { prefs[k] = body[k]; changed = true; }
  }
  if (changed) { prefs.t = Date.now(); await ctx.env.HUB_KV.put(key(s), JSON.stringify(prefs)); }
  const res = json(prefs);
  // papers opened before were kept by this browser (they used to be sent with a week's max-age), so it would show
  // those instead of asking the site for the dark (or normal) copy: empty this browser's cache of the site
  if (body.darkPapers !== undefined) res.headers.set('clear-site-data', '"cache"');
  return res;
}
