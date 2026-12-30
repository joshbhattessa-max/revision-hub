// Activity: what each signed-in account opens on the site and when, for the admin console's Activity tab. Kept in a
// Cloudflare D1 database bound as ACTIVITY_DB (KV's free plan only allows 1,000 writes a day; D1 allows 100,000 rows).
// Without the binding nothing is recorded and the tab explains how to set it up.
//   events:   one row per page opened (the account, when, which subject site, the page's address and title, and the
//             exam paper when it's a question page). Kept 90 days.
//   presence: one row per account: the page it's on now and when it was last active (a heartbeat every minute while
//             a page is open and on screen).
//   usage:    minutes on the site per account, day and subject site (each heartbeat adds one), for your own
//             "time on the site" in Download your data. Kept while the account exists.
//   timers:   hidden timings for the admin Stats page (/stats), never shown to the account itself. A mock: from the
//             first time its PDF is made (printed/downloaded) to when it's handed in with its marks. A question: from
//             opening its page to marking it. Kept while the account exists. Timings longer than the limits below
//             (a paper left in a bag, a tab left open overnight) are kept but discarded from the stats.
//   taken:    one row per mock printed or started on the site, whether or not it's ever handed in: when, and which
//             questions are on it (never the answers), for the admin console's lists of mocks. Kept while the account
//             exists, or until its progress is cleared.

export const KEEP_DAYS = 90;
export const SITES = { chemistry: 'Chemistry', biology: 'Biology', physics: 'Physics', maths: 'Maths', geography: 'Geography',
  'computer-science': 'Computer Science', spanish: 'Spanish',
  'english-language': 'English Language', 'english-literature': 'English Literature',
  history: 'History', 'religious-studies': 'Religion and Philosophy', pe: 'Sports Science', 'design-technology': 'Design and Technology', french: 'French' };

// longer than this and the timing doesn't count (the stats page says how many were discarded)
export const LIMITS = { mock: 3 * 864e5, q: 60 * 60000 };

export const db = env => env.ACTIVITY_DB || null;

let ready = null;
// the tables are made the first time they're needed (once per worker)
export function schema(d) {
  if (!ready) {
    ready = d.batch([
      d.prepare(`CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, account TEXT NOT NULL, username TEXT,
        t INTEGER NOT NULL, site TEXT, page TEXT, title TEXT, paper TEXT, device TEXT)`),
      d.prepare('CREATE INDEX IF NOT EXISTS events_account_t ON events (account, t)'),
      d.prepare('CREATE INDEX IF NOT EXISTS events_t ON events (t)'),
      d.prepare(`CREATE TABLE IF NOT EXISTS presence (account TEXT PRIMARY KEY, username TEXT, t INTEGER NOT NULL, since INTEGER,
        site TEXT, page TEXT, title TEXT, device TEXT)`),
      d.prepare(`CREATE TABLE IF NOT EXISTS usage (account TEXT NOT NULL, day TEXT NOT NULL, site TEXT NOT NULL, minutes INTEGER NOT NULL,
        PRIMARY KEY (account, day, site))`),
      d.prepare(`CREATE TABLE IF NOT EXISTS timers (account TEXT NOT NULL, username TEXT, kind TEXT NOT NULL, site TEXT NOT NULL,
        ref TEXT NOT NULL, v INTEGER NOT NULL, title TEXT, start INTEGER NOT NULL, end INTEGER, ms INTEGER, got REAL, max REAL,
        minutes INTEGER, PRIMARY KEY (account, kind, site, ref, v))`),
      d.prepare('CREATE INDEX IF NOT EXISTS timers_start ON timers (start)'),
      d.prepare(`CREATE TABLE IF NOT EXISTS taken (account TEXT NOT NULL, username TEXT, site TEXT NOT NULL, ref TEXT NOT NULL,
        t INTEGER NOT NULL, printed INTEGER, sat INTEGER, done INTEGER, paper TEXT, PRIMARY KEY (account, site, ref))`),
      d.prepare('CREATE INDEX IF NOT EXISTS taken_t ON taken (t)'),
    ]).catch(e => { ready = null; throw e; });
  }
  return ready;
}

// "/chemistry/" -> "chemistry"; the hub's own pages -> ""
export function siteOf(path) {
  const m = String(path || '').match(/^\/([a-z-]+)(\/|$)/);
  return m && SITES[m[1]] ? m[1] : '';
}

// a question page's title is "ChemQ: GCSE Chemistry - AQA June 2023 - Paper 1 - 01.2": the paper is everything but the
// site name and the question number
export function paperOf(hash, title) {
  if (!/^#\/question\//.test(hash || '')) return '';
  const parts = String(title || '').replace(/^[^:]{1,20}:\s*/, '').split(' - ');
  return parts.length >= 4 ? parts.slice(0, -1).join(' - ').slice(0, 200) : '';
}

export async function forget(env, accountId) {
  const d = db(env);
  if (!d) return;
  await schema(d);
  await d.batch([
    d.prepare('DELETE FROM events WHERE account = ?').bind(accountId),
    d.prepare('DELETE FROM presence WHERE account = ?').bind(accountId),
    d.prepare('DELETE FROM usage WHERE account = ?').bind(accountId),
    d.prepare('DELETE FROM timers WHERE account = ?').bind(accountId),
    d.prepare('DELETE FROM taken WHERE account = ?').bind(accountId),
  ]);
}

// Mocks printed or started, newest first: one account's, or everyone's (the latest `limit`). Ones printed before the
// taken table was kept come from the timers, without their questions.
export async function takenMocks(env, account, limit) {
  const d = db(env);
  if (!d) return [];
  await schema(d);
  const who = account ? 'account = ? AND ' : '', args = account ? [account, limit] : [limit];
  const [a, b] = await d.batch([
    d.prepare(`SELECT account, username, site, ref, t, printed, sat, done, paper FROM taken WHERE ${who}1 = 1 ORDER BY t DESC LIMIT ?`).bind(...args),
    d.prepare(`SELECT account, username, site, ref, start AS t, start AS printed, end AS done FROM timers WHERE ${who}kind = 'mock' ORDER BY start DESC LIMIT ?`).bind(...args),
  ]);
  const key = x => x.account + '|' + x.site + '|' + x.ref, have = new Set(a.results.map(key));
  return a.results.map(x => {
    let paper = null;
    try { paper = JSON.parse(x.paper); } catch (e) { /* none kept */ }
    return { ...x, paper };
  }).concat(b.results.filter(x => !have.has(key(x))).map(x => ({ ...x, sat: null, paper: null })))
    .sort((x, y) => y.t - x.t).slice(0, limit);
}

// an account's progress was cleared: the mocks it took out go too
export async function forgetTaken(env, accountId) {
  const d = db(env);
  if (!d) return;
  await schema(d);
  await d.prepare('DELETE FROM taken WHERE account = ?').bind(accountId).run();
}
