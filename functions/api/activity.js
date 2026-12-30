// POST /api/activity {k: "view" | "beat", p: path, h: hash, t: title}: sent by activity.js on every page of the main
// site and the subject sites while you're signed in. "view" is a page opened (a row in the timeline and the page
// you're on now); "beat" says the page is still open and on screen (last activity, and a minute of time on the site).
// {k: "mock" | "sit" | "mockdone" | "q", ...}: the hidden timers for the admin Stats page (see timer() below).
// GET /api/activity: your own time on the site, { setup, since, total, sites: { site: minutes } } (for Download your data).
// See functions/_lib/activity.js.
import { json } from '../_lib/auth.js';
import { db, paperOf, schema, siteOf } from '../_lib/activity.js';

const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const num = (v, lo, hi) => typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? v : null;

export async function onRequestGet(ctx) {
  const d = db(ctx.env), s = ctx.data.session;
  if (!s) return json({ error: 'Sign in first.' }, 401);
  if (!d) return json({ setup: false });
  await schema(d);
  const r = await d.prepare('SELECT site, SUM(minutes) AS m, MIN(day) AS since FROM usage WHERE account = ? GROUP BY site').bind(s.accountId).all();
  const sites = {};
  let total = 0, since = null;
  (r.results || []).forEach(x => { sites[x.site] = x.m; total += x.m; if (!since || x.since < since) since = x.since; });
  return json({ setup: true, since, total, sites }, 200, { 'cache-control': 'no-store' });
}

export async function onRequestPost(ctx) {
  const d = db(ctx.env), s = ctx.data.session;
  if (!d || !s) return json({ ok: false }, 202);
  const body = await ctx.request.json().catch(() => null);
  if (body && ['mock', 'sit', 'mockdone', 'q'].includes(body.k)) return timer(ctx, d, s, body);
  if (!body || !['view', 'beat'].includes(body.k)) return json({ error: 'Nothing to record.' }, 400);
  const path = str(body.p, 200), hash = str(body.h, 200), title = str(body.t, 200).trim();
  if (!path.startsWith('/')) return json({ error: 'Nothing to record.' }, 400);
  const site = siteOf(path), page = path + hash, now = Date.now();
  const device = (ctx.request.headers.get('user-agent') || '').slice(0, 160);
  await schema(d);
  if (body.k === 'view') {
    await d.batch([
      d.prepare('INSERT INTO events (account, username, t, site, page, title, paper, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(s.accountId, s.username, now, site, page, title, paperOf(hash, title), device),
      d.prepare(`INSERT INTO presence (account, username, t, since, site, page, title, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (account) DO UPDATE SET username = excluded.username, t = excluded.t, since = excluded.since, site = excluded.site,
        page = excluded.page, title = excluded.title, device = excluded.device`)
        .bind(s.accountId, s.username, now, now, site, page, title, device),
    ]);
  } else {
    // a minute on the site, for this account, today and this subject site ('' = the main site's own pages)
    const day = new Date(now).toISOString().slice(0, 10);
    await d.prepare(`INSERT INTO usage (account, day, site, minutes) VALUES (?, ?, ?, 1)
      ON CONFLICT (account, day, site) DO UPDATE SET minutes = minutes + 1`).bind(s.accountId, day, site).run();
    // a heartbeat only moves "last active" on, unless it comes from a different page (another tab), which becomes current
    await d.prepare(`INSERT INTO presence (account, username, t, since, site, page, title, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (account) DO UPDATE SET t = excluded.t,
        since = CASE WHEN presence.page = excluded.page THEN presence.since ELSE excluded.since END,
        site = excluded.site, page = excluded.page, title = CASE WHEN excluded.title = '' THEN presence.title ELSE excluded.title END,
        device = excluded.device`)
      .bind(s.accountId, s.username, now, now, site, page, title, device).run();
  }
  return json({ ok: true });
}

// The hidden timers (functions/_lib/activity.js, table timers), sent by activity.js:
//   mock      a mock's PDF was made: its timer starts now (only the first time; later prints change nothing)
//   sit       a mock was started on the site
//             (mock and sit also carry what's on the paper, kept in the table taken for the admin's list of mocks)
//   mockdone  that mock was handed in with its marks: its timer stops now, with the score
//   q         a question was marked: how long since its page was opened (v, the page's own clock when it opened,
//             tells visits apart; marking more parts in the same visit updates the same row)
async function timer(ctx, d, s, body) {
  const site = siteOf(str(body.p, 200)), ref = str(body.id, 120), now = Date.now();
  if (!site || !ref) return json({ error: 'Nothing to record.' }, 400);
  const title = str(body.t, 200).trim(), got = num(body.got, 0, 1e4), max = num(body.max, 0, 1e4);
  await schema(d);
  if (body.k === 'mock') {
    await d.prepare(`INSERT INTO timers (account, username, kind, site, ref, v, title, start) VALUES (?, ?, 'mock', ?, ?, 0, ?, ?)
      ON CONFLICT DO NOTHING`).bind(s.accountId, s.username, site, ref, title, now).run();
    if (body.paper) await took(d, s, site, ref, body.paper, now, null);
  } else if (body.k === 'sit') {
    await took(d, s, site, ref, body.paper, null, now);
  } else if (body.k === 'mockdone') {
    await d.prepare('UPDATE taken SET done = ? WHERE account = ? AND site = ? AND ref = ? AND done IS NULL').bind(now, s.accountId, site, ref).run();
    await d.prepare(`UPDATE timers SET end = ?, ms = ? - start, got = ?, max = ?, minutes = ? WHERE account = ? AND kind = 'mock'
      AND site = ? AND ref = ? AND v = 0 AND end IS NULL`).bind(now, now, got, max, num(body.minutes, 0, 1000), s.accountId, site, ref).run();
  } else {
    const ms = num(body.ms, 0, 30 * 864e5), v = num(body.v, 0, 1e14);
    if (ms === null || v === null) return json({ error: 'Nothing to record.' }, 400);
    await d.prepare(`INSERT INTO timers (account, username, kind, site, ref, v, title, start, end, ms, got, max) VALUES (?, ?, 'q', ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (account, kind, site, ref, v) DO UPDATE SET end = excluded.end, ms = MAX(timers.ms, excluded.ms), got = excluded.got, max = excluded.max`)
      .bind(s.accountId, s.username, site, ref, Math.round(v), title, now - ms, now, Math.round(ms), got, max).run();
  }
  return json({ ok: true });
}

// a mock printed or started: the first time of each is kept, with what's on the paper
async function took(d, s, site, ref, paper, printed, sat) {
  const p = paper && typeof paper === 'object' ? paper : {};
  const keep = { board: str(p.board, 40), total: num(p.total, 0, 1e4), minutes: num(p.minutes, 0, 1000), from: str(p.from, 200),
    items: (Array.isArray(p.items) ? p.items : []).slice(0, 150).filter(x => x && typeof x.q === 'string').map(x => ({ q: x.q.slice(0, 120),
      p: Array.isArray(x.p) ? x.p.slice(0, 40).map(k => String(k).slice(0, 20)) : undefined, mk: num(x.mk, 0, 1000) })) };
  await d.prepare(`INSERT INTO taken (account, username, site, ref, t, printed, sat, paper) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (account, site, ref) DO UPDATE SET printed = COALESCE(taken.printed, excluded.printed), sat = COALESCE(taken.sat, excluded.sat)`)
    .bind(s.accountId, s.username, site, ref, printed || sat, printed, sat, JSON.stringify(keep)).run();
}
