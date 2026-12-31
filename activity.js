/* Activity, on every page of the main site and the subject sites it serves while you're signed in (the main site's
   middleware adds this script). It tells /api/activity which page you open (its address and title) and, once a minute
   while the page is on screen, that you're still there. The admin console's Activity tab shows it; see the Privacy
   Policy. Nothing you type and none of your answers are sent.
   On the subject sites it also times, for the admin's Stats page only (nothing is shown here): a mock paper from when its
   PDF is made to when it's handed in, and a question from opening its page to marking it, with the score. And when a mock
   is printed or started on the site, which questions are on it (not your answers), for the admin's list of mocks. */
(function () {
  'use strict';
  if (window.JBR_ACTIVITY) return;
  window.JBR_ACTIVITY = true;
  var BEAT = 60000, last = '', wait = null;

  function send(kind, more) {
    var o = { k: kind, p: location.pathname, h: location.hash.slice(0, 200), t: (document.title || '').slice(0, 200) };
    if (more) Object.keys(more).forEach(function (k) { o[k] = more[k]; });
    var body = JSON.stringify(o);
    var ok = false;
    try { ok = navigator.sendBeacon && navigator.sendBeacon('/api/activity', new Blob([body], { type: 'application/json' })); } catch (e) { ok = false; }
    if (!ok) { try { fetch('/api/activity', { method: 'POST', credentials: 'same-origin', keepalive: true, headers: { 'content-type': 'application/json' }, body: body }).catch(function () {}); } catch (e) { /* offline */ } }
  }
  // back to a page the browser kept in memory: still signed in?
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { if (r.status === 401) location.replace('/login'); }).catch(function () { /* offline */ });
  });
  // a moment after the address changes, so the page has drawn and set its title (a question page's title names the paper)
  function view() {
    clearTimeout(wait);
    wait = setTimeout(function () {
      var here = location.pathname + location.hash;
      if (here === last || document.visibilityState === 'hidden') return;
      last = here;
      send('view');
    }, 1000);
  }
  // The hidden timers (functions/api/activity.js). The subject site's own copy of your work is read from this
  // browser's storage (the same keys its study.js uses), so the subject sites need no changes.
  var SUBJ = (/^\/(chemistry|biology|physics|maths|geography|computer-science|spanish|english-language|english-literature|history|religious-studies|pe|design-technology|french)(\/|$)/
    .exec(location.pathname) || [])[1] || '', sentMock = {}, qcur = null, qwait = null;
  function who() { var m = /(?:^|;\s*)jbr_who=([0-9a-f]+)/.exec(document.cookie); return m ? m[1] : 'none'; }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function progress() { var p = read('jbr-progress-v1:' + who()); return p && p.v === 1 ? p : null; }
  // the mock on the go: its id, and the paper itself if this browser has it
  function mockNow() {
    var id = null, list = read('jbr-mocks-' + SUBJ + ':' + who()) || [], last = list[list.length - 1];
    try { id = localStorage.getItem('jbr-mock-cur-' + SUBJ + ':' + who()); } catch (e) { /* blocked */ }
    return { id: id || (last ? last.id : null), m: list.filter(function (x) { return x.id === id; })[0] || (id ? null : last) || null };
  }
  // what's on it, for the admin's list: its questions and their marks, never your answers
  function paper(m) {
    var its = m.items || (m.qids || []).map(function (q) { return { q: q }; });
    return { board: m.board || '', total: m.total || null, minutes: m.minutes || null, from: m.from || '',
      items: its.map(function (x) { return { q: x.q, p: x.parts || undefined, mk: x.mk }; }) };
  }
  // a mock's PDF is being made (study.js keeps it on the site through /api/print): the mock on the go starts its timer.
  // The mark scheme's own PDF starts the timer too, but isn't the paper being printed
  function mockStart(name) {
    var c = mockNow(), printed = c.m && !(/mark scheme\.pdf$/.test(name) && !/with mark scheme\.pdf$/.test(name));
    if (!c.id || sentMock[c.id] === 2 || (sentMock[c.id] && !printed)) return;
    sentMock[c.id] = printed ? 2 : 1;
    send('mock', { id: String(c.id), paper: printed ? paper(c.m) : undefined });
  }
  // the mock on the go is being sat on the site (a moment after its page opens, once study.js has started it)
  function mockSit() {
    setTimeout(function () {
      var c = mockNow();
      if (!/^#\/mock\/run/.test(location.hash) || !c.m || c.m.state !== 'running' || sentMock['sit' + c.id]) return;
      sentMock['sit' + c.id] = 1;
      send('sit', { id: String(c.id), paper: paper(c.m) });
    }, 1000);
  }
  // a mock was just handed in (study.js then opens #/mock/past/<id>): its timer stops, with the score
  function mockDone(id) {
    var p = progress(), m = p && (p.mocks || []).filter(function (x) { return x.id === id; })[0];
    if (!m || Date.now() - m.t > 5 * 60000 || sentMock['done' + id]) return;
    sentMock['done' + id] = 1;
    send('mockdone', { id: String(id), got: m.got, max: m.max, minutes: m.minutes || null });
  }
  // a question's page: its timer runs from opening it (moving between its parts keeps the same timer)
  function route() {
    var h = location.hash, q = /^#\/question\/([^/?]+)/.exec(h), d = /^#\/mock\/past\/([^/?]+)/.exec(h);
    if (d) { try { mockDone(decodeURIComponent(d[1])); } catch (e) { /* bad address */ } }
    if (/^#\/mock\/run/.test(h)) mockSit();
    var id = null;
    if (q) { try { id = decodeURIComponent(q[1]); } catch (e) { id = null; } }
    if (!id) qcur = null; else if (!qcur || qcur.q !== id) qcur = { q: id, at: Date.now() };
  }
  // study.js says when a question (or one of its parts) is marked; marks given close together are sent once
  function marked(e) {
    var id = e && e.detail && String(e.detail.id || '');
    if (!qcur || !id || (id !== qcur.q && id.indexOf(qcur.q + '/') !== 0)) return;
    var cur = qcur, now = Date.now();
    clearTimeout(qwait);
    qwait = setTimeout(function () {
      var p = progress(), got = 0, max = 0, pre = SUBJ + '|' + cur.q;
      if (p) Object.keys(p.items || {}).forEach(function (k) {
        var it = p.items[k];
        if ((k === pre || k.indexOf(pre + '/') === 0) && it.t >= cur.at) { got += +it.g || 0; max += +it.m || 0; }
      });
      send('q', { id: cur.q, v: cur.at, ms: now - cur.at, got: max ? got : null, max: max || null });
    }, 1500);
  }
  if (SUBJ && window.fetch) {
    var realFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url) || '';
        if (/^(https?:\/\/[^/]+)?\/api\/print(\?|$)/.test(u)) mockStart(String((init && init.headers && init.headers['x-name']) || ''));
      } catch (e) { /* never stop the real request */ }
      return realFetch.apply(this, arguments);
    };
    document.addEventListener('jbr-marked', marked);
  }

  function start() {
    view();
    if (SUBJ) { route(); window.addEventListener('hashchange', route); }
    window.addEventListener('hashchange', view);
    setInterval(function () { if (document.visibilityState === 'visible') send('beat'); }, BEAT);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      if (location.pathname + location.hash !== last) view(); else send('beat');
    });
  }
  // a page the browser is building ahead of a click hasn't been opened yet
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
