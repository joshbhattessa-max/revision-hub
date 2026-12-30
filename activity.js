/* Activity, on every page of the main site and the subject sites it serves while you're signed in (the main site's
   middleware adds this script). It tells /api/activity which page you open (its address and title) and, once a minute
   while the page is on screen, that you're still there. The admin console's Activity tab shows it; see the Privacy
   Policy. Nothing you type and none of your answers are sent.
   On the subject sites it also times, for the admin's Stats page only (nothing is shown here): a mock paper from when its
   PDF is made to when it's handed in, and a question from opening its page to marking it, with the score. */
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
  // a mock's PDF is being made (study.js keeps it on the site through /api/print): the mock on the go starts its timer
  function mockStart() {
    var id = null;
    try { id = localStorage.getItem('jbr-mock-cur-' + SUBJ + ':' + who()); } catch (e) { /* blocked */ }
    if (!id) { var list = read('jbr-mocks-' + SUBJ + ':' + who()) || []; id = list.length ? list[list.length - 1].id : null; }
    if (!id || sentMock[id]) return;
    sentMock[id] = 1;
    send('mock', { id: String(id) });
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
    window.fetch = function (input) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url) || '';
        if (/^(https?:\/\/[^/]+)?\/api\/print(\?|$)/.test(u)) mockStart();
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
