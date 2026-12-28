/* Your progress: every subject together, over time. The questions you've done each week, the share of the marks you
   got, and your mock papers with the grade logged for each when you handed it in. Drawn by charts.js from the same
   saved progress the subject sites use. */
(function () {
  'use strict';
  var S = window.JBR_PROGRESS, C = window.JBR_CHARTS;
  var app = document.getElementById('app');
  // ?s=<subject> (from a subject site's "See your progress") opens with that subject picked
  var META = null, range = '3m', only = (/[?&]s=([\w-]+)/.exec(location.search) || [])[1] || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function subj(s) { return META.subjects[s] || { subject: s, color: '#888' }; }
  // a handed-in mock opens on its own subject site; a past paper mark you recorded opens that subject's papers
  function mockHref(m) {
    if (!META.subjects[m.s]) return null;
    return m.paper ? '/' + m.s + '/#/mock/past/' + encodeURIComponent(m.id) : m.kind === 'pp' ? '/' + m.s + '/#/papers' : null;
  }
  // a chart card whose title is drawn by the page (like the ones with subjects to pick), so all titles match
  function titled(fig, title) { fig.insertBefore(el('<div><h3 class="pc-h">' + esc(title) + '</h3></div>'), fig.firstChild); return fig; }

  function render() {
    var P = S.get(), keys = Object.keys(META.subjects), y = window.scrollY;
    var all = C.attempts(P, only || null), mocks = (P.mocks || []).filter(function (m) { return !only || m.s === only; });
    var root = el('<div class="pg"><h1 class="sr">Your progress</h1><div class="pg-tot"></div><div class="pc-tools"></div><div class="pc-grid"></div></div>'), INK = 'currentColor';
    var tools = root.querySelector('.pc-tools'), grid = root.querySelector('.pc-grid');
    tools.appendChild(C.rangeButtons(range, function (r) { range = r; render(); }));
    // on a phone, where the column of subjects has no room, they are a line of choices instead
    if (!only) tools.appendChild(el('<div class="pg-subj">' + [['', 'All subjects']].concat(keys.map(function (k) { return [k, subj(k).subject]; })).map(function (x) {
      return '<a class="o" href="/progress' + (x[0] ? '?s=' + x[0] : '') + '"' + (x[0] === only ? ' aria-current="page"' : '') + '>' + esc(x[1]) + '</a>';
    }).join('') + '</div>'));

    // the totals for the time and subject picked: this page is the one place figures are large
    var since = C.window(range, Date.now()).from, wide = range === 'all', on = all.filter(function (x) { return wide || x.t >= since; }), mk = mocks.filter(function (m) { return wide || m.t >= since; });
    var sum = on.reduce(function (a, x) { a.g += Math.min(x.g, x.m); a.m += x.m; return a; }, { g: 0, m: 0 }), P1 = window.JBR_PLAIN.plural;
    root.querySelector('.pg-tot').innerHTML = '<p>' + P1(on.length, 'question') + '</p>' + (sum.m ? '<p>' + Math.round(sum.g / sum.m * 100) + '% of the marks</p>' : '') + (mk.length ? '<p>' + P1(mk.length, 'paper') + '</p>' : '');

    if (!all.length && !mocks.length) {
      grid.appendChild(el('<p class="pl-empty">Nothing yet. Mark yourself on a few questions on any subject site, or hand in a mock paper, and your charts appear here.</p>'));
    } else {
      var first = Math.min(all.length ? all[0].t : Date.now(), mocks.length ? mocks[0].t : Date.now());
      var w = C.window(range, first), bs = C.buckets(w), unit = bs[0].unit;
      var shown = (only ? [only] : keys).filter(function (k) { return all.some(function (x) { return x.s === k; }); });
      var per = shown.map(function (k) {
        var t = C.tally(all.filter(function (x) { return x.s === k; }), bs);
        return { name: subj(k).subject, color: INK, n: t.map(function (x) { return x.n; }), pct: t.map(function (x) { return x.pct; }),
          g: t.map(function (x) { return x.g; }), m: t.map(function (x) { return x.m; }) };
      });
      var label = only ? subj(only).subject : 'All subjects';
      if (per.length) {
        var tt = C.tally(all, bs), tv = function (k) { return tt.map(function (x) { return x[k]; }); };
        if (per.length > 1) {
          // every subject: one plain bar a week (the card that follows the pointer splits it by subject)
          grid.appendChild(titled(C.card(C.barChart('Questions done', '', bs, [{ name: label, color: INK, vals: tv('n') }],
            { bare: true, parts: per.map(function (p) { return { name: p.name, vals: p.n }; }) }), label + ' questions'), 'Questions done'));
        } else {
          grid.appendChild(titled(C.card(C.barChart('Questions done', '', bs, per.map(function (p) { return { name: p.name, color: p.color, vals: p.n }; }), { bare: true }), label + ' questions'), 'Questions done'));
          grid.appendChild(titled(C.card(C.lineChart('Marks you got', '', bs, per.map(function (p) { return { name: p.name, color: INK, vals: p.pct, n: p.n, g: p.g, m: p.m }; }), null, null, { bare: true }), label + ' marks'), 'Marks you got'));
        }
        // where the marks went: each subject (or, for one subject, each topic), the ones you dropped most first
        var names = {};
        if (only) (subj(only).topics || []).forEach(function (t) { names[t[0]] = t[1]; });
        var D = C.drops(all, w.from, function (x) { if (!only) return x.s; var t = x.tp.filter(function (t) { return names[t]; })[0]; return t || null; });
        grid.appendChild(titled(C.card(C.dropChart('Where you dropped marks', Object.keys(D).map(function (k) {
          return only ? { name: String(names[k]).replace(/^\d[^\s]*\s+/, ''), got: D[k].got, max: D[k].max, n: D[k].n, color: INK, href: '/' + only + '/#/practise/' + encodeURIComponent(k) } :
            { name: subj(k).subject, got: D[k].got, max: D[k].max, n: D[k].n, color: INK, href: '/progress?s=' + k };
        }), { go: only ? 'Practise this' : 'See this subject', bare: true }), label + ' dropped marks'), 'Where you dropped marks'));
      }
      var inRange = mocks.filter(function (m) { return m.t >= w.from; });
      var mockSubj = keys.filter(function (k) { return inRange.some(function (m) { return m.s === k; }); });
      if (!inRange.length) {
        grid.appendChild(el('<div class="pc-card pc-empty"><b>Mock papers</b><p>None in this time. Each subject site has a Mock paper button: when you hand one in, its grade is worked out and logged here.</p></div>'));
      } else {
        // a row per subject, the grade in each circle
        grid.appendChild(titled(C.card(C.laneChart('Mock papers', w, inRange, mockSubj, { href: mockHref, name: function (k) { return subj(k).subject; } }), label + ' mocks'), 'Mock papers'));
      }
    }
    root.appendChild(el('<p class="pg-note">Only the questions you\'ve done and the mock papers you\'ve handed in are saved, to your account. Each question keeps its last 8 attempts.</p>'));
    // the subjects in a small column at the left: all of them together, or one
    var pick = [{ t: 'All subjects', href: '/progress', on: !only }].concat(keys.map(function (k) { return { t: subj(k).subject, href: '/progress?s=' + k, on: k === only }; }));
    if (only) root.insertBefore(el('<h2 class="big pg-name">' + esc(subj(only).subject) + '</h2>'), root.firstChild);
    var pg = window.JBR_PLAIN.frame({ app: app, key: 'progress:' + only, ownTitle: true, main: [root], up: only ? { t: 'Progress', href: '/progress' } : null,
      cols: [{ name: 'Subjects', rows: pick, crumb: only ? { t: 'Progress', href: '/progress' } : null }],
      site: '<a class="step" href="/apps/">Apps</a><a class="step" href="/progress" aria-current="page">Progress</a><a class="step" href="/settings">Settings</a>' });
    Array.prototype.forEach.call(pg.querySelectorAll('.sm .row, .pg-subj a'), function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        only = (/[?&]s=([\w-]+)/.exec(a.getAttribute('href')) || [])[1] || '';
        history.pushState(null, '', a.getAttribute('href'));
        render(); window.scrollTo(0, 0);
      });
    });
    window.scrollTo(0, y);
  }

  Promise.all([
    fetch('/study-meta.json', { credentials: 'same-origin' }).then(function (r) {
      if (r.status === 401) { location.replace('/login'); throw new Error('signed out'); }
      return r.json();
    }),
    new Promise(function (ok) { S.pull(ok); })
  ]).then(function (r) { META = r[0]; if (only && !META.subjects[only]) only = ''; render(); C.onResize(render); window.addEventListener('popstate', function () { only = (/[?&]s=([\w-]+)/.exec(location.search) || [])[1] || ''; if (!META.subjects[only]) only = ''; render(); }); }).catch(function (e) {
    if (e.message !== 'signed out') app.innerHTML = '<p class="ld">Could not load your progress.</p>';
  });
})();
