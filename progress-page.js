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
  // With every subject together, a chart can light up one subject: the names under its title pick it, the rest stay faint
  // grey behind it. What's picked is kept while you change the time range. key: which chart; names: [[key, name]];
  // make(picked) gives the chart's svg. Picking redraws only that chart.
  var lit = { q: '', m: '', k: '' };
  function picker(key, title, names, make, file) {
    var box = el('<div class="pc-slot"></div>');
    function draw(anim) {
      var fig = C.card(make(lit[key]), file);
      if (!anim) fig.classList.remove('pc-anim');
      var head = el('<div><h3 class="pc-h">' + esc(title) + '</h3><div class="pc-ranges pc-chips" role="group" aria-label="Subject"></div></div>'), chips = head.lastChild;
      names.forEach(function (n) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = n[1];
        if (n[0] === lit[key]) b.className = 'on';
        b.setAttribute('aria-pressed', n[0] === lit[key] ? 'true' : 'false');
        b.addEventListener('click', function () { lit[key] = n[0]; draw(false); });
        chips.appendChild(b);
      });
      fig.insertBefore(head, fig.firstChild);
      box.innerHTML = ''; box.appendChild(fig);
    }
    draw(true);
    return box;
  }
  // a chart card whose title is drawn by the page (like the ones with subjects to pick), so all titles match
  function titled(fig, title) { fig.insertBefore(el('<div><h3 class="pc-h">' + esc(title) + '</h3></div>'), fig.firstChild); return fig; }
  function fmt(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }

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
          // every subject: one plain bar a week, or the subject picked in black over all of them in grey
          var who = [['', 'All']].concat(shown.map(function (k) { return [k, subj(k).subject]; })), at = function (k) { return per[shown.indexOf(k)]; };
          if (lit.q && shown.indexOf(lit.q) < 0) lit.q = '';
          if (lit.m && shown.indexOf(lit.m) < 0) lit.m = '';
          grid.appendChild(picker('q', 'Questions done', who, function (k) {
            return k ? C.barChart('Questions done', '', bs, [{ name: at(k).name, color: INK, vals: at(k).n }], { bare: true, back: tv('n') }) :
              C.barChart('Questions done', '', bs, [{ name: label, color: INK, vals: tv('n') }], { bare: true, parts: per.map(function (p) { return { name: p.name, vals: p.n }; }) });
          }, label + ' questions'));
          grid.appendChild(picker('m', 'Marks you got', who, function (k) {
            var p = k ? at(k) : { name: label, pct: tv('pct'), n: tv('n'), g: tv('g'), m: tv('m') };
            return C.lineChart('Marks you got', '', bs, [{ name: p.name, color: INK, vals: p.pct, n: p.n, g: p.g, m: p.m }], null,
              k ? null : per.map(function (q) { return { name: q.name, vals: q.pct, g: q.g, m: q.m }; }),
              { bare: true, ghosts: k ? per.filter(function (q) { return q !== p; }).map(function (q) { return { vals: q.pct }; }) : [] });
          }, label + ' marks'));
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
      var mockOpts = function (k) { return { href: mockHref, name: only ? null : function (m) { return subj(m.s).subject; }, hl: k }; };
      if (!inRange.length) {
        grid.appendChild(el('<div class="pc-card pc-empty"><b>Mock papers</b><p>None in this time. Each subject site has a Mock paper button: when you hand one in, its grade is worked out and logged here.</p></div>'));
      } else if (mockSubj.length > 1) {
        // the subject of your latest mock is lit first
        if (mockSubj.indexOf(lit.k) < 0) lit.k = inRange[inRange.length - 1].s;
        grid.appendChild(picker('k', 'Mock papers', mockSubj.map(function (k) { return [k, subj(k).subject]; }), function (k) {
          var o = mockOpts(k); o.bare = true;
          return C.mockChart('Mock papers', '', w, inRange, function () { return INK; }, null, o);
        }, label + ' mocks'));
      } else {
        var mo = mockOpts(mockSubj[0]); mo.bare = true;
        grid.appendChild(titled(C.card(C.mockChart('Mock papers', '', w, inRange, function () { return INK; }, null, mo), label + ' mocks'), 'Mock papers'));
      }
    }
    if (mocks.length) {
      root.appendChild(el('<section class="pg-log"><h2>Mock papers handed in</h2><table><thead><tr><th>Date</th><th>Subject</th><th>Marks</th><th>%</th><th>Grade</th><th></th></tr></thead><tbody>' +
        mocks.slice().reverse().map(function (m) {
          var h = mockHref(m);
          return '<tr><td>' + fmt(m.t) + '</td><td>' + esc(subj(m.s).subject) + '</td><td>' + m.got + ' / ' + m.max +
            '</td><td>' + Math.round(m.pct * 100) + '%</td><td>' + esc(m.grade || '–') + '</td><td>' + (h ? '<a class="pg-open" href="' + esc(h) + '">Open</a>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></section>'));
    }
    var dl = el('<div class="pg-stats"><button type="button" class="pc-save pg-dl">Download stats</button><span class="pg-dl-msg" role="status"></span></div>');
    dl.querySelector('button').addEventListener('click', function () { downloadStats(this, dl.querySelector('.pg-dl-msg')); });
    root.appendChild(dl);
    root.appendChild(el('<p class="pg-note">Only the questions you\'ve done and the mock papers you\'ve handed in are saved, to your account. Each question keeps its last 8 attempts.</p>'));
    // the subjects in a small column at the left: all of them together, or one
    var pick = [{ t: 'All subjects', href: '/progress', on: !only }].concat(keys.map(function (k) { return { t: subj(k).subject, href: '/progress?s=' + k, on: k === only }; }));
    if (only) root.insertBefore(el('<h2 class="big pg-name">' + esc(subj(only).subject) + '</h2>'), root.firstChild);
    var pg = window.JBR_PLAIN.frame({ app: app, key: 'progress:' + only, ownTitle: true, main: [root], up: only ? { t: 'Progress', href: '/progress' } : null,
      cols: [{ name: 'Subjects', rows: pick, crumb: only ? { t: 'Progress', href: '/progress' } : null }],
      site: '<a class="step" href="/progress" aria-current="page">Progress</a><a class="step" href="/settings">Settings</a>' });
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

  // ---------------------------------------------------------------- Download stats
  // every number your saved progress can give, all time, as a table: one row per stat, a column for all subjects
  // together and one for each subject you've used. Opens in Excel, Numbers or Google Sheets.
  var DAY = 864e5;
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function pct(g, m) { return m ? Math.round(1000 * g / m) / 10 + '%' : ''; }
  function mins(n) { if (!n) return '0 min'; var h = Math.floor(n / 60); return (h ? h + ' h ' : '') + (n % 60) + ' min'; }
  function streaks(days) {
    var ks = Object.keys(days).sort(), best = 0, run = 0, prev = null;
    ks.forEach(function (k) { var t = new Date(k + 'T12:00:00').getTime(); run = prev != null && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
    var cur = 0, d = new Date();
    if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);   // today not done yet: the streak still counts up to yesterday
    while (days[dayKey(d)]) { cur++; d.setDate(d.getDate() - 1); }
    return { best: best, cur: cur };
  }
  function topicName(s, t) {
    var x = (subj(s).topics || []).filter(function (r) { return r[0] === t; })[0];
    return x ? x[1] : t;
  }
  // T: your time on the site from /api/activity ({ setup, since, total, sites }), or null if it couldn't be read
  function stats(P, T) {
    var all = C.attempts(P, null), mocksAll = P.mocks || [], now = Date.now();
    var keys = Object.keys(META.subjects).filter(function (k) { return all.some(function (x) { return x.s === k; }) || mocksAll.some(function (m) { return m.s === k; }); });
    var cols = [null].concat(keys), rows = [];
    function row(name, fn) { rows.push([name].concat(cols.map(function (k) { var v = fn(k); return v == null ? '' : v; }))); }
    function head(name) { rows.push([]); rows.push([name]); }
    var D = cols.map(function (k) {
      var at = all.filter(function (x) { return !k || x.s === k; });
      var items = Object.keys(P.items || {}).filter(function (id) { return !S.mine || S.mine(id); }).map(function (id) { return P.items[id]; }).filter(function (v) { return v && (!k || v.s === k); });
      var ms = mocksAll.filter(function (m) { return !k || m.s === k; }), mk = ms.filter(function (m) { return m.kind !== 'pp'; }), pp = ms.filter(function (m) { return m.kind === 'pp'; });
      var g = 0, m = 0, full = 0, zero = 0, days = {}, per = {}, tp = {};
      at.forEach(function (x) {
        g += Math.min(x.g, x.m); m += x.m; if (x.m && x.g >= x.m) full++; if (!x.g) zero++;
        var d = dayKey(x.t); days[d] = 1; per[d] = (per[d] || 0) + 1;
        var t = x.tp[0];
        if (t) { var y = tp[x.s + '|' + t] = tp[x.s + '|' + t] || { s: x.s, t: t, g: 0, m: 0 }; y.g += Math.min(x.g, x.m); y.m += x.m; }
      });
      ms.forEach(function (x) { days[dayKey(x.t)] = 1; });
      var lg = 0, lm = 0;
      items.forEach(function (v) { lg += Math.min(v.g, v.m); lm += v.m; });
      var nTopics = Object.keys(tp).length, tps = Object.keys(tp).map(function (k2) { return tp[k2]; }).filter(function (y) { return y.m >= 5; }).sort(function (a, b) { return b.g / b.m - a.g / a.m; });
      var busy = Object.keys(per).sort(function (a, b) { return per[b] - per[a]; })[0];
      var used = mk.reduce(function (a, x) { return a + (x.used || 0); }, 0), allowed = mk.reduce(function (a, x) { return a + (x.used ? x.minutes || 0 : 0); }, 0);
      var mg = ms.reduce(function (a, x) { return a + x.got; }, 0), mm = ms.reduce(function (a, x) { return a + x.max; }, 0);
      var best = ms.reduce(function (a, x) { return !a || x.pct > a.pct ? x : a; }, null), last = ms[ms.length - 1];
      var times = at.map(function (x) { return x.t; }).concat(ms.map(function (x) { return x.t; }));
      return { nTopics: nTopics, at: at, items: items, g: g, m: m, full: full, zero: zero, days: days, busy: busy, per: per, tps: tps, lg: lg, lm: lm, ms: ms, mk: mk, pp: pp,
        used: used, allowed: allowed, mg: mg, mm: mm, best: best, last: last, st: streaks(days),
        first: times.length ? Math.min.apply(null, times) : null, lastT: times.length ? Math.max.apply(null, times) : null,
        recent: function (n) { return at.filter(function (x) { return x.t >= now - n * DAY; }).length; } };
    });
    function f(fn) { return function (k) { return fn(D[cols.indexOf(k)], k); }; }
    rows.push(['Stat'].concat(cols.map(function (k) { return k ? subj(k).subject : 'All subjects'; })));
    head('Questions');
    row('Question parts marked', f(function (d) { return d.items.length; }));
    row('Attempts marked (counting repeats)', f(function (d) { return d.at.length; }));
    row('Question parts done more than once', f(function (d) { return d.items.filter(function (v) { return v.h && v.h.length > 1; }).length; }));
    row('Marks got (all attempts)', f(function (d) { return d.g; }));
    row('Marks available (all attempts)', f(function (d) { return d.m; }));
    row('Marks dropped (all attempts)', f(function (d) { return d.m - d.g; }));
    row('Share of marks got (all attempts)', f(function (d) { return pct(d.g, d.m); }));
    row('Share of marks got (latest attempt at each part)', f(function (d) { return pct(d.lg, d.lm); }));
    row('Full-mark attempts', f(function (d) { return d.full; }));
    row('Zero-mark attempts', f(function (d) { return d.zero; }));
    row('Attempts in the last 7 days', f(function (d) { return d.recent(7); }));
    row('Attempts in the last 30 days', f(function (d) { return d.recent(30); }));
    row('Topics practised', f(function (d) { return d.nTopics; }));
    row('Strongest topic (5+ marks)', f(function (d) { var y = d.tps[0]; return y ? topicName(y.s, y.t) + ' (' + pct(y.g, y.m) + ')' : ''; }));
    row('Weakest topic (5+ marks)', f(function (d) { var y = d.tps[d.tps.length - 1]; return y && d.tps.length > 1 ? topicName(y.s, y.t) + ' (' + pct(y.g, y.m) + ')' : ''; }));
    head('Mock papers and past papers');
    row('Mock papers handed in', f(function (d) { return d.mk.length; }));
    row('Past paper marks recorded', f(function (d) { return d.pp.length; }));
    row('Marks got (all papers)', f(function (d) { return d.mg; }));
    row('Marks available (all papers)', f(function (d) { return d.mm; }));
    row('Share of marks got (all papers)', f(function (d) { return pct(d.mg, d.mm); }));
    row('Average score per paper', f(function (d) { return d.ms.length ? pct(d.ms.reduce(function (a, x) { return a + x.pct; }, 0), d.ms.length) : ''; }));
    row('Best score', f(function (d) { return d.best ? pct(d.best.got, d.best.max) + (d.best.grade ? ', grade ' + d.best.grade : '') + ' (' + dayKey(d.best.t) + ')' : ''; }));
    row('Latest score', f(function (d) { return d.last ? pct(d.last.got, d.last.max) + (d.last.grade ? ', grade ' + d.last.grade : '') + ' (' + dayKey(d.last.t) + ')' : ''; }));
    row('Papers shared with a code', f(function (d) { return d.ms.filter(function (x) { return x.share; }).length; }));
    // time: minutes on the site (counted from when that started), plus each mock paper's full length. A mock sat on
    // screen after counting started is already in the site time, so only printed ones (and older ones) are added.
    var since = T && T.setup && T.since ? new Date(T.since + 'T00:00:00Z').getTime() : Infinity;
    function site(k) { return T && T.setup ? (k ? T.sites[k] || 0 : T.total || 0) : null; }
    function mockMins(d) { return d.mk.reduce(function (a, x) { return a + (x.minutes || 0); }, 0); }
    function extra(d) { return d.mk.reduce(function (a, x) { return a + (!x.used || x.t < since ? x.minutes || 0 : 0); }, 0); }
    head('Time');
    row('Total time spent', f(function (d, k) { return mins((site(k) || 0) + extra(d)); }));
    row('Time on the site', f(function (d, k) { return site(k) == null ? 'Not recorded' : mins(site(k)); }));
    row('Time on mock papers (each paper\'s full length)', f(function (d) { return mins(mockMins(d)); }));
    row('Time used on mocks sat on screen', f(function (d) { return mins(d.used); }));
    row('Mock papers printed or sat on paper', f(function (d) { return d.mk.filter(function (x) { return !x.used; }).length; }));
    row('Days you studied', f(function (d) { return Object.keys(d.days).length; }));
    row('Current streak (days in a row)', f(function (d) { return d.st.cur; }));
    row('Longest streak (days in a row)', f(function (d) { return d.st.best; }));
    row('Busiest day', f(function (d) { return d.busy ? d.busy + ' (' + d.per[d.busy] + ' attempts)' : ''; }));
    row('First thing saved', f(function (d) { return d.first ? dayKey(d.first) : ''; }));
    row('Last thing saved', f(function (d) { return d.lastT ? dayKey(d.lastT) : ''; }));
    rows.push([]);
    rows.push(['Made ' + dayKey(now) + ' from the progress saved to your account, all time. Each question keeps its last 8 attempts. ' +
      (T && T.setup && T.since ? 'Time on the site is counted from ' + T.since + ' (a minute for each minute a page is open and on screen). ' : 'Time on the site isn\'t being recorded yet. ') +
      'Total time spent is the time on the site plus the full length of every mock paper you printed or did before that.']);
    return rows;
  }
  // the stats as a PDF (made here in the browser with pdf-lib), in the site's Plain look: black on white, one
  // typeface at one weight, huge names, and figures in quiet columns. Subjects together first, then side by side,
  // then a page for each.
  function loadScript(src, name) {
    if (window[name]) return Promise.resolve(window[name]);
    return new Promise(function (ok, no) {
      var sc = document.createElement('script');
      sc.src = src;
      sc.onload = function () { window[name] ? ok(window[name]) : no(new Error(name + ' missing')); };
      sc.onerror = function () { no(new Error(name + ' failed to load')); };
      document.head.appendChild(sc);
    });
  }
  function loadPdfKit() {
    return Promise.all([
      loadScript('/vendor/pdf-lib-1.17.1.min.js', 'PDFLib'),
      loadScript('/vendor/fontkit-1.1.1.min.js', 'fontkit'),
      fetch('/fonts/inter-tight-500.ttf').then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }),
      logoPng()
    ]).then(function (r) { return { L: r[0], fontkit: r[1], font: r[2], logo: r[3] }; });
  }
  // the header's logo as a black picture (it is drawn with a mask, which PDF drawing has no equal for)
  function logoPng() {
    var svg = document.querySelector('#logo svg');
    if (!svg) return Promise.resolve(null);
    var copy = svg.cloneNode(true);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', '384'); copy.setAttribute('height', '384');
    var ink = copy.querySelector('.jbr-ink'), ring = copy.querySelector('.jbr-ring');
    if (ink) ink.setAttribute('fill', '#000');
    if (ring) ring.setAttribute('stroke', '#000');
    return new Promise(function (ok) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = c.height = 384;
        c.getContext('2d').drawImage(img, 0, 0, 384, 384);
        ok(c.toDataURL('image/png'));
      };
      img.onerror = function () { ok(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    });
  }
  function downloadStats(btn, msg) {
    btn.disabled = true; msg.textContent = ' Making your PDF…';
    var time = fetch('/api/activity', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    Promise.all([time, loadPdfKit()]).then(function (r) {
      return statsPdf(stats(S.get(), r[0]), r[1]);
    }).then(function (bytes) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      a.download = 'jb-revision-stats-' + dayKey(Date.now()) + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      msg.textContent = '';
    }).catch(function () {
      msg.textContent = ' Couldn\'t make the PDF. Check your connection and try again.';
    }).then(function () { btn.disabled = false; });
  }
  function statsPdf(rows, kit) {
    // rows (from stats()): a header row, then a one-cell row naming each section, stat rows, and a note at the end
    var L = kit.L, cols = rows[0].slice(1), keys = [null].concat(cols.slice(1).map(function (name) {
      return Object.keys(META.subjects).filter(function (k) { return subj(k).subject === name; })[0];
    }));
    var secs = [], note = '';
    rows.slice(1).forEach(function (r) {
      if (!r.length) return;
      if (r.length === 1) { if (/^Made /.test(r[0])) note = r[0]; else secs.push({ name: r[0], rows: [] }); return; }
      secs[secs.length - 1].rows.push(r);
    });
    function val(label, c) {
      for (var i = 0; i < secs.length; i++) for (var j = 0; j < secs[i].rows.length; j++) if (secs[i].rows[j][0] === label) return secs[i].rows[j][c + 1];
      return '';
    }

    return L.PDFDocument.create().then(function (doc) {
      doc.registerFontkit(kit.fontkit);
      return Promise.all([doc.embedFont(kit.font, { features: { calt: false, liga: false, kern: false } }), kit.logo ? doc.embedPng(kit.logo) : null]).then(function (got) {
        var F = got[0], logo = got[1], W = 595.28, H = 841.89, M = 40, COL = 130, X = M + COL;
        var INK = L.rgb(0, 0, 0), MID = L.rgb(0.42, 0.42, 0.42);
        var has = {}; F.getCharacterSet().forEach(function (c) { has[c] = 1; });
        var page = null, y = 0, n = 0, where = '';
        // the font only has Latin letters: anything else becomes a plain stand-in
        function clean(t) { return Array.from(String(t == null ? '' : t).replace(/→/g, '->')).map(function (c) { return has[c.codePointAt(0)] ? c : '?'; }).join(''); }
        // big type is set tight, as on the site
        function track(size) { return size >= 60 ? -0.055 * size : size >= 24 ? -0.045 * size : size >= 14 ? -0.025 * size : -0.006 * size; }
        function width(t, size) { return F.widthOfTextAtSize(t, size) + track(size) * t.length; }
        function fit(t, size, w) {
          t = clean(t);
          if (width(t, size) <= w) return t;
          while (t.length > 1 && width(t + '…', size) > w) t = t.slice(0, -1);
          return t + '…';
        }
        function wrap(t, size, w) {
          var out = [], line = '';
          clean(t).split(' ').forEach(function (word) {
            if (line && width(line + ' ' + word, size) > w) { out.push(line); line = word; }
            else line = line ? line + ' ' + word : word;
          });
          if (line) out.push(line);
          return out;
        }
        function text(t, x, yy, o) {
          o = o || {};
          var size = o.size || 11, s = o.w ? fit(t, size, o.w) : clean(t);
          if (o.right) x -= width(s, size);
          page.pushOperators(L.setCharacterSpacing(track(size)));
          page.drawText(s, { x: x, y: yy, size: size, font: F, color: o.color || INK });
          page.pushOperators(L.setCharacterSpacing(0));
        }
        // the site's header: the logo, then where you are in grey
        function newPage() {
          page = doc.addPage([W, H]); n++;
          if (logo) page.drawImage(logo, { x: M - 3, y: H - 62, width: 34, height: 34 });
          text('Your stats', X, H - 49, { size: 11, color: n > 1 ? MID : INK });
          if (where) text(where, X + width('Your stats', 11) + 20, H - 49, { size: 11, w: 200 });
          text(fmt(Date.now()), W - M, H - 49, { size: 11, color: MID, right: true });
          text(String(n), W - M, 30, { size: 9, color: MID, right: true });
          y = H - 92;
        }
        function room(h) { if (y - h < 40) { newPage(); return true; } return false; }
        // each section: its name in the small column at the left, its figures beside it
        function list(c) {
          secs.forEach(function (sec) {
            var rs = sec.rows.filter(function (r) { return r[c + 1] !== '' && r[c + 1] != null; });
            if (!rs.length) return;
            // a section stays on one page, its name wrapped in the small column
            var named = wrap(sec.name, 10.5, COL - 16), lines = rs.map(function (r) {
              var lw = Math.min(230, width(clean(r[0]), 10.5));
              return wrap(r[c + 1], 10.5, W - M - X - lw - 20);
            });
            y -= 18; room(lines.reduce(function (a, v) { return a + 16 + (v.length - 1) * 13; }, 0) - 16);
            named.forEach(function (t, i) { text(t, M, y - i * 13, { size: 10.5, color: MID }); });
            rs.forEach(function (r, j) {
              var v = lines[j];
              room((v.length - 1) * 13);
              text(r[0], X, y, { size: 10.5, w: 230 });
              v.forEach(function (line, i) { text(line, W - M, y - i * 13, { size: 10.5, color: MID, right: true }); });
              y -= 16 + (v.length - 1) * 13;
            });
          });
        }
        // a huge heading, as large as fits on one line
        function title(t, max) {
          var size = max;
          while (size > 30 && width(clean(t), size) > W - 2 * M) size -= 2;
          y -= size * 0.74;
          text(t, M - size * 0.05, y, { size: size, w: W - 2 * M + size * 0.05 });
          y -= size * 0.34;
        }

        // page 1: your subjects as the home page writes them, then everything together
        newPage();
        title('All time', 88);
        var names = keys.slice(1).map(function (k) { return subj(k).subject; });
        if (names.length) {
          var size = names.length > 8 ? 26 : 34;
          y -= 4;
          wrap(names.join(', '), size, W - 2 * M).forEach(function (line) { y -= size * 0.82; text(line, M - size * 0.04, y, { size: size }); y -= size * 0.26; });
          y -= 8;
        }
        list(0);

        // how it's worked out, under everything together
        if (note) {
          var lines = wrap(note, 9, W - M - X);
          y -= 22; room(lines.length * 12);
          lines.forEach(function (line) { text(line, X, y, { size: 9, color: MID }); y -= 12; });
        }

        // your subjects side by side
        if (cols.length > 2) {
          var head = ['Parts', 'Marks got', 'Papers', 'Best paper', 'Time'], right = [X + 82, X + 148, X + 196, X + 290, W - M];
          var heads = function () { head.forEach(function (h, i) { text(h, right[i], y, { size: 9, color: MID, right: true }); }); y -= 22; };
          where = 'By subject'; newPage(); where = '';
          title('By subject', 64); y -= 14; heads();
          keys.slice(1).forEach(function (k, i) {
            if (room(22)) heads();
            var vals = [val('Question parts marked', i + 1), val('Share of marks got (all attempts)', i + 1) || '–',
              val('Mock papers handed in', i + 1) + (+val('Past paper marks recorded', i + 1) ? ' + ' + val('Past paper marks recorded', i + 1) : ''),
              (val('Best score', i + 1) || '–').replace(/ \(.*\)$/, ''), val('Total time spent', i + 1)];
            text(subj(k).subject, M, y, { size: 14, w: right[0] - M - 34 });
            var widths = [34, 56, 44, 88, 92];
            vals.forEach(function (v, c) { text(v, right[c], y, { size: 11, color: MID, right: true, w: widths[c] }); });
            y -= 26;
          });
        }

        // then each subject on its own (with only one subject, that's the same as all subjects)
        if (keys.length > 2) keys.slice(1).forEach(function (k, i) {
          where = subj(k).subject; newPage();
          title(subj(k).subject, 64);
          list(i + 1);
        });
        where = '';

        doc.setTitle('JB Revision: your stats');
        return doc.save();
      });
    });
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
