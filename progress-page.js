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
  function fmt(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }

  function render() {
    var P = S.get(), keys = Object.keys(META.subjects), y = window.scrollY;
    var all = C.attempts(P, only || null), mocks = (P.mocks || []).filter(function (m) { return !only || m.s === only; });
    var root = el('<div class="wrap pl pg"><header class="top"><div class="brand"><div><a class="pl-back" href="/">← All subjects</a><h1>Your progress</h1>' +
      '<p class="subtitle">How you\'re doing over time, from the questions you mark and the mock papers you hand in.</p></div></div></header>' +
      '<div class="pc-tools"></div><div class="pc-grid"></div></div>');
    var tools = root.querySelector('.pc-tools'), grid = root.querySelector('.pc-grid');
    tools.appendChild(C.rangeButtons(range, function (r) { range = r; render(); }));
    var sel = el('<select class="pc-pick" aria-label="Which subjects"><option value="">All subjects</option>' + keys.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === only ? ' selected' : '') + '>' + esc(subj(k).subject) + '</option>';
    }).join('') + '</select>');
    sel.addEventListener('change', function () { only = sel.value; render(); });
    tools.appendChild(sel);

    if (!all.length && !mocks.length) {
      grid.appendChild(el('<p class="pl-empty">Nothing yet. Mark yourself on a few questions on any subject site, or hand in a mock paper, and your charts appear here.</p>'));
    } else {
      var first = Math.min(all.length ? all[0].t : Date.now(), mocks.length ? mocks[0].t : Date.now());
      var w = C.window(range, first), bs = C.buckets(w), unit = bs[0].unit;
      var shown = (only ? [only] : keys).filter(function (k) { return all.some(function (x) { return x.s === k; }); });
      var per = shown.map(function (k) {
        var t = C.tally(all.filter(function (x) { return x.s === k; }), bs);
        return { name: subj(k).subject, color: subj(k).color, n: t.map(function (x) { return x.n; }), pct: t.map(function (x) { return x.pct; }),
          g: t.map(function (x) { return x.g; }), m: t.map(function (x) { return x.m; }) };
      });
      var legend = per.map(function (p) { return { name: p.name, color: p.color }; });
      var label = only ? subj(only).subject : 'All subjects';
      if (per.length) {
        grid.appendChild(C.card(C.barChart('Questions done', label + ' · question parts you marked, each ' + unit, bs,
          per.map(function (p) { return { name: p.name, color: p.color, vals: p.n }; })), label + ' questions', legend));
        grid.appendChild(C.card(C.lineChart('Marks you got', label + ' · your share of the marks, each ' + unit, bs,
          per.map(function (p) { return { name: p.name, color: p.color, vals: p.pct, n: p.n, g: p.g, m: p.m }; })), label + ' marks', legend));
        // where the marks went: each subject (or, for one subject, each topic), the ones you dropped most first
        var names = {};
        if (only) (subj(only).topics || []).forEach(function (t) { names[t[0]] = t[1]; });
        var D = C.drops(all, w.from, function (x) { if (!only) return x.s; var t = x.tp.filter(function (t) { return names[t]; })[0]; return t || null; });
        grid.appendChild(C.card(C.dropChart('Where you dropped marks', Object.keys(D).map(function (k) {
          return only ? { name: names[k], got: D[k].got, max: D[k].max, n: D[k].n, color: subj(only).color, href: '/' + only + '/#/practise/' + encodeURIComponent(k) } :
            { name: subj(k).subject, got: D[k].got, max: D[k].max, n: D[k].n, color: subj(k).color, href: '/progress?s=' + k };
        }), { go: only ? 'Practise this' : 'See this subject' }), label + ' dropped marks'));
      }
      var inRange = mocks.filter(function (m) { return m.t >= w.from; });
      var mockLegend = [];
      inRange.forEach(function (m) { if (!mockLegend.some(function (l) { return l.name === subj(m.s).subject; })) mockLegend.push({ name: subj(m.s).subject, color: subj(m.s).color }); });
      grid.appendChild(inRange.length ? C.card(C.mockChart('Mock papers', label + ' · your score on each, with the grade logged when you handed it in', w, inRange,
        function (k) { return subj(k).color; }, null, { href: mockHref, name: only ? null : function (m) { return subj(m.s).subject; } }), label + ' mocks', mockLegend) :
        el('<div class="pc-card pc-empty"><b>Mock papers</b><p>None in this time. Each subject site has a Mock paper button: when you hand one in, its grade is worked out and logged here.</p></div>'));
    }
    if (mocks.length) {
      root.appendChild(el('<section class="pg-log"><h2>Mock papers handed in</h2><table><thead><tr><th>Date</th><th>Subject</th><th>Marks</th><th>%</th><th>Grade</th><th></th></tr></thead><tbody>' +
        mocks.slice().reverse().map(function (m) {
          var h = mockHref(m);
          return '<tr><td>' + fmt(m.t) + '</td><td><span class="pg-dot" style="background:' + esc(subj(m.s).color) + '"></span>' + esc(subj(m.s).subject) + '</td><td>' + m.got + ' / ' + m.max +
            '</td><td>' + Math.round(m.pct * 100) + '%</td><td>' + esc(m.grade || '–') + '</td><td>' + (h ? '<a class="pg-open" href="' + esc(h) + '">Open</a>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></section>'));
    }
    var dl = el('<div class="pg-stats"><button type="button" class="pc-save pg-dl">Download stats</button></div>');
    dl.querySelector('button').addEventListener('click', function () { download(stats(P)); });
    root.appendChild(dl);
    root.appendChild(el('<footer><p>Only the questions you\'ve done and the mock papers you\'ve handed in are saved, to your account. Each question keeps its last 8 attempts.</p><nav class="site-foot" aria-label="About this site"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms and Conditions</a><a href="#" data-cookie-settings>Cookie settings</a><span class="foot-email">contact@jbrevision.co.uk</span></nav></footer>'));
    app.innerHTML = '';
    app.appendChild(root);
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
  function stats(P) {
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
    head('Time');
    row('Time spent on timed mock papers', f(function (d) { return mins(d.used); }));
    row('Time allowed on those papers', f(function (d) { return mins(d.allowed); }));
    row('Timed mock papers', f(function (d) { return d.mk.filter(function (x) { return x.used; }).length; }));
    row('Days you studied', f(function (d) { return Object.keys(d.days).length; }));
    row('Current streak (days in a row)', f(function (d) { return d.st.cur; }));
    row('Longest streak (days in a row)', f(function (d) { return d.st.best; }));
    row('Busiest day', f(function (d) { return d.busy ? d.busy + ' (' + d.per[d.busy] + ' attempts)' : ''; }));
    row('First thing saved', f(function (d) { return d.first ? dayKey(d.first) : ''; }));
    row('Last thing saved', f(function (d) { return d.lastT ? dayKey(d.lastT) : ''; }));
    rows.push([]);
    rows.push(['Made ' + dayKey(now) + ' from the progress saved to your account, all time. Each question keeps its last 8 attempts, and time is only recorded for mock papers you sit timed.']);
    return rows;
  }
  function download(rows) {
    var csv = rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'jb-revision-stats-' + dayKey(Date.now()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  Promise.all([
    fetch('/study-meta.json', { credentials: 'same-origin' }).then(function (r) {
      if (r.status === 401) { location.replace('/login'); throw new Error('signed out'); }
      return r.json();
    }),
    new Promise(function (ok) { S.pull(ok); })
  ]).then(function (r) { META = r[0]; if (only && !META.subjects[only]) only = ''; render(); C.onResize(render); }).catch(function (e) {
    if (e.message !== 'signed out') app.innerHTML = '<p class="loading">Could not load your progress.</p>';
  });
})();
