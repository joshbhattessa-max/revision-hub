/* Admin Stats (/stats): the hidden mock and question timers (functions/api/activity.js), from GET /api/admin/stats.
   Built for a wide touch screen in full screen (Corsair Xeneon Edge, 2560 x 720) and any other screen. Charts are
   plain SVG drawn at the panel's own size, so text stays sharp; they redraw on resize and every minute. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var NS = 'http://www.w3.org/2000/svg';
  var state = { days: 30, kind: 'all' }, data = null, tip = $('.tip');
  try { var saved = JSON.parse(localStorage.getItem('jbr-stats') || '{}'); if (saved.days != null) state.days = saved.days; if (saved.kind) state.kind = saved.kind; if (saved.theme) document.documentElement.dataset.theme = saved.theme; } catch (e) { /* blocked */ }
  function keep() { try { localStorage.setItem('jbr-stats', JSON.stringify({ days: state.days, kind: state.kind, theme: document.documentElement.dataset.theme })); } catch (e) { /* blocked */ } }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dur(ms) {
    if (ms == null) return '–';
    var s = Math.round(ms / 1000);
    if (s < 60) return s + 's';
    var m = Math.round(s / 60);
    if (m < 60) return m + 'm' + (m < 10 && s % 60 ? ' ' + (s % 60) + 's' : '');
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '');
    return Math.floor(h / 24) + 'd' + (h % 24 ? ' ' + (h % 24) + 'h' : '');
  }
  function median(xs) { if (!xs.length) return null; var a = xs.slice().sort(function (x, y) { return x - y; }), i = a.length >> 1; return a.length % 2 ? a[i] : (a[i - 1] + a[i]) / 2; }
  function pctOf(rows) { var g = 0, m = 0; rows.forEach(function (r) { if (r.max) { g += r.got || 0; m += r.max; } }); return m ? g / m : null; }
  function pc(p) { return p == null ? '–' : Math.round(p * 100) + '%'; }
  function day(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function short(t) { var d = new Date(t); return d.getDate() + ' ' + MON[d.getMonth()]; }
  function when(t) { var d = new Date(t); return short(t) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function siteName(k) { return (data && data.sites && data.sites[k]) || k; }

  // svg helpers
  function svg(box) {
    var w = Math.max(120, box.clientWidth), h = Math.max(100, box.clientHeight), s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.setAttribute('width', w); s.setAttribute('height', h);
    box.innerHTML = ''; box.appendChild(s);
    return { s: s, w: w, h: h };
  }
  function add(s, tag, at, text) {
    var e = document.createElementNS(NS, tag);
    Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); });
    if (text != null) e.textContent = text;
    s.appendChild(e); return e;
  }
  function empty(box, text) { box.innerHTML = '<div class="empty">' + esc(text) + '</div>'; }
  // nice upper bound and 3-4 gridlines for a time axis (ms)
  var STEPS = [30e3, 60e3, 120e3, 300e3, 600e3, 900e3, 1800e3, 3600e3, 7200e3, 3 * 3600e3, 6 * 3600e3, 12 * 3600e3, 864e5, 2 * 864e5];
  function axis(max) { var st = STEPS[STEPS.length - 1]; for (var i = 0; i < STEPS.length; i++) if (max / STEPS[i] <= 4) { st = STEPS[i]; break; } return { step: st, top: Math.max(st, Math.ceil(max / st) * st) }; }

  function rowsIn(kind) {
    return (data ? data.rows : []).filter(function (r) { return r.kind === kind; });
  }
  var counted = function (r) { return r.status === 'ok'; };

  // KPI tiles
  function kpis() {
    var q = rowsIn('q'), mk = rowsIn('mock'), qo = q.filter(counted), mo = mk.filter(counted);
    var all = state.kind === 'mock' ? mk : state.kind === 'q' ? q : q.concat(mk);
    var done = all.filter(function (r) { return r.status !== 'open'; }), ok = done.filter(counted);
    var scored = state.kind === 'mock' ? mo : state.kind === 'q' ? qo : qo.concat(mo);
    var tiles = [];
    if (state.kind !== 'mock') tiles.push(['Question time', dur(median(qo.map(function (r) { return r.ms; }))), qo.length + ' timed · median']);
    if (state.kind !== 'q') tiles.push(['Mock time', dur(median(mo.map(function (r) { return r.ms; }))), mo.length + ' handed in · median']);
    tiles.push(['Score', pc(pctOf(scored)), 'of marks, timed work']);
    tiles.push(['Counted', done.length ? pc(ok.length / done.length) : '–', (done.length - ok.length) + ' discarded · ' + all.filter(function (r) { return r.status === 'open'; }).length + ' running']);
    $('.kpis').innerHTML = tiles.map(function (t) { return '<div class="kpi"><div class="l">' + esc(t[0]) + '</div><div class="v">' + esc(t[1]) + '</div><div class="s">' + esc(t[2]) + '</div></div>'; }).join('');
  }

  // Questions by date: a bar per day (median time), the day's score as a line
  function qByDay() {
    var box = $('.p-qday .plot');
    var rows = rowsIn('q').filter(counted);
    if (!rows.length) return empty(box, 'No questions timed yet. Each one is timed from opening its page to marking it.');
    var by = {};
    rows.forEach(function (r) { (by[day(r.end || r.start)] = by[day(r.end || r.start)] || []).push(r); });
    var last = Date.now(), first = state.days ? last - (state.days - 1) * 864e5 : Math.min.apply(null, rows.map(function (r) { return r.start; }));
    var days = [];
    for (var t = new Date(day(first) + 'T12:00').getTime(); day(t) <= day(last); t += 864e5) days.push(day(t));
    if (days.length > 120) days = days.slice(-120);
    var pts = days.map(function (d) { var xs = by[d] || []; return { d: d, n: xs.length, med: median(xs.map(function (r) { return r.ms; })), p: pctOf(xs) }; });
    var g = svg(box), L = 44, R = 40, T = 12, B = 24, W = g.w - L - R, H = g.h - T - B;
    var ax = axis(Math.max.apply(null, pts.map(function (p) { return p.med || 0; })) || 60e3);
    for (var v = 0; v <= ax.top; v += ax.step) {
      var y = T + H - v / ax.top * H;
      add(g.s, 'line', { x1: L, x2: L + W, y1: y, y2: y, class: 'ax' });
      add(g.s, 'text', { x: L - 8, y: y + 4, 'text-anchor': 'end' }, dur(v));
    }
    [0, .5, 1].forEach(function (p) { add(g.s, 'text', { x: L + W + 8, y: T + H - p * H + 4 }, Math.round(p * 100) + '%'); });
    var bw = W / pts.length, every = Math.ceil(pts.length / Math.max(2, Math.floor(W / 64))), line = [];
    pts.forEach(function (p, i) {
      var x = L + i * bw;
      if (p.med) {
        var bh = Math.max(2, p.med / ax.top * H);
        add(g.s, 'rect', { x: x + bw * .18, y: T + H - bh, width: Math.max(2, bw * .64), height: bh, rx: Math.min(4, bw * .2), class: 'bar',
          'data-tip': '<b>' + short(p.d + 'T12:00') + '</b><br>' + p.n + ' question' + (p.n === 1 ? '' : 's') + ' · median ' + dur(p.med) + '<br>score ' + pc(p.p) });
      }
      if (p.p != null) line.push([x + bw / 2, T + H - p.p * H]);
      if (i % every === 0) add(g.s, 'text', { x: x + bw / 2, y: g.h - 6, 'text-anchor': 'middle' }, short(p.d + 'T12:00'));
    });
    if (line.length > 1) add(g.s, 'polyline', { points: line.map(function (q) { return q.join(','); }).join(' '), class: 'line' });
    line.forEach(function (q) { add(g.s, 'circle', { cx: q[0], cy: q[1], r: 3, class: 'dot' }); });
  }

  // Mocks by date: a bar per handed-in mock (download to marked), its score as a dot
  function mocks() {
    var box = $('.p-mock .plot');
    var rows = rowsIn('mock').filter(function (r) { return r.status !== 'open'; }).sort(function (a, b) { return (a.end || a.start) - (b.end || b.start); }).slice(-60);
    if (!rows.length) return empty(box, 'No mocks timed yet. A mock is timed from making its PDF to handing it in marked.');
    var ok = rows.filter(counted);
    var g = svg(box), L = 44, R = 40, T = 12, B = 24, W = g.w - L - R, H = g.h - T - B;
    var ax = axis(Math.max.apply(null, ok.map(function (r) { return r.ms; }).concat([3600e3])));
    for (var v = 0; v <= ax.top; v += ax.step) {
      var y = T + H - v / ax.top * H;
      add(g.s, 'line', { x1: L, x2: L + W, y1: y, y2: y, class: 'ax' });
      add(g.s, 'text', { x: L - 8, y: y + 4, 'text-anchor': 'end' }, dur(v));
    }
    [0, .5, 1].forEach(function (p) { add(g.s, 'text', { x: L + W + 8, y: T + H - p * H + 4 }, Math.round(p * 100) + '%'); });
    var bw = Math.min(64, W / rows.length), x0 = L + (W - bw * rows.length) / 2, every = Math.ceil(rows.length / Math.max(2, Math.floor(W / 64)));
    rows.forEach(function (r, i) {
      var x = x0 + i * bw, long = r.status !== 'ok', bh = long ? H : Math.max(2, r.ms / ax.top * H), p = r.max ? r.got / r.max : null;
      var t = '<b>' + esc(siteName(r.site)) + ' mock</b> · ' + esc(r.user) + '<br>' + when(r.start) + ' → ' + (r.end ? when(r.end) : '…') + '<br>' + (long ? 'discarded (over ' + dur(data.limits.mock) + ')' : dur(r.ms)) + (r.minutes ? ' · ' + r.minutes + ' min paper' : '') + '<br>score ' + (r.max ? r.got + '/' + r.max + ' · ' + pc(p) : '–');
      add(g.s, 'rect', { x: x + bw * .18, y: T + H - bh, width: Math.max(2, bw * .64), height: bh, rx: Math.min(4, bw * .2), class: 'bar acc' + (long ? ' dim' : ''), 'data-tip': t });
      if (p != null) add(g.s, 'circle', { cx: x + bw / 2, cy: T + H - p * H, r: 4.5, class: 'dot ink', 'data-tip': t });
      if (i % every === 0) add(g.s, 'text', { x: x + bw / 2, y: g.h - 6, 'text-anchor': 'middle' }, short(r.end || r.start));
    });
  }

  // By subject: median time (relative to the slowest subject) and score
  function subjects() {
    var box = $('.p-subj .plot');
    var rows = (data ? data.rows : []).filter(function (r) { return counted(r) && (state.kind === 'all' || r.kind === state.kind); });
    if (!rows.length) return empty(box, 'Nothing timed in this range.');
    var by = {};
    rows.forEach(function (r) { (by[r.site] = by[r.site] || []).push(r); });
    var list = Object.keys(by).map(function (k) {
      var q = by[k].filter(function (r) { return r.kind === 'q'; }), m = by[k].filter(function (r) { return r.kind === 'mock'; });
      return { k: k, n: by[k].length, q: median(q.map(function (r) { return r.ms; })), m: median(m.map(function (r) { return r.ms; })), nq: q.length, nm: m.length, p: pctOf(by[k]) };
    }).sort(function (a, b) { return b.n - a.n; });
    var key = state.kind === 'mock' ? 'm' : 'q', top = Math.max.apply(null, list.map(function (s) { return s[key] || 0; })) || 1;
    box.innerHTML = list.map(function (s) {
      var t = s[key];
      return '<div class="srow" data-tip="' + esc('<b>' + esc(siteName(s.k)) + '</b><br>' + (s.nq ? s.nq + ' questions · median ' + dur(s.q) + '<br>' : '') + (s.nm ? s.nm + ' mocks · median ' + dur(s.m) + '<br>' : '') + 'score ' + pc(s.p)) + '">' +
        '<div><div class="n">' + esc(siteName(s.k)) + '</div><div class="sm">' + (t != null ? dur(t) : '–') + ' · ' + s.n + ' timed</div></div>' +
        '<div><div class="tr"><i style="width:' + (t ? t / top * 100 : 0).toFixed(1) + '%"></i></div><div class="tr tr2"><b style="width:' + ((s.p || 0) * 100).toFixed(1) + '%"></b></div></div>' +
        '<div class="pc">' + pc(s.p) + '</div></div>';
    }).join('');
  }

  // Latest: every timing, newest first, discarded and running ones greyed
  function latest() {
    var box = $('.p-list .plot');
    var rows = (data ? data.rows : []).filter(function (r) { return state.kind === 'all' || r.kind === state.kind; }).slice(0, 150);
    $('.p-list .leg').textContent = rows.length ? rows.length + (rows.length === 150 ? '+' : '') + ' · newest first' : '';
    if (!rows.length) return empty(box, 'Nothing timed in this range.');
    box.innerHTML = rows.map(function (r) {
      var what = r.kind === 'mock' ? siteName(r.site) + ' mock' + (r.minutes ? ' (' + r.minutes + ' min)' : '') : (r.title.replace(/^[^:]{1,20}:\s*/, '') || r.ref);
      var tag = r.status === 'open' ? '<span class="tag">running</span>' : r.status === 'long' ? '<span class="tag">discarded</span>' : '';
      var p = r.max ? r.got / r.max : null;
      return '<div class="row ' + r.status + '"><div class="d">' + esc(when(r.start)) + '</div>' +
        '<div class="w">' + esc(what) + '<div class="u">' + esc(r.user) + ' · ' + esc(siteName(r.site)) + (r.kind === 'q' ? ' · question' : '') + '</div></div>' +
        '<div class="t">' + (r.status === 'ok' ? esc(dur(r.ms)) : tag) + '</div><div class="pc">' + pc(p) + '</div></div>';
    }).join('');
  }

  function draw() {
    if (!data) return;
    if (!data.setup) {
      $('.kpis').innerHTML = '';
      Array.prototype.forEach.call(document.querySelectorAll('.card .plot'), function (b) { empty(b, 'Timings need the activity database: bind a D1 database as ACTIVITY_DB in Cloudflare Pages.'); });
      return;
    }
    kpis(); qByDay(); mocks(); subjects(); latest();
  }

  function load() {
    $('.upd').textContent = 'updating…';
    fetch('/api/admin/stats?days=' + state.days, { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { if (r.status === 401 || r.status === 403) { location.href = '/login?next=/stats'; throw new Error('signed out'); } return r.json(); })
      .then(function (j) { data = j; draw(); var d = new Date(); $('.upd').textContent = 'updated ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); })
      .catch(function () { $('.upd').textContent = 'offline · retrying'; });
  }

  // controls
  function segs() {
    Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (seg) {
      var name = seg.dataset.name;
      Array.prototype.forEach.call(seg.children, function (b) {
        b.classList.toggle('on', String(state[name]) === b.dataset.v);
        b.setAttribute('aria-pressed', String(state[name]) === b.dataset.v);
      });
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.seg'), function (seg) {
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var name = seg.dataset.name;
      state[name] = name === 'days' ? Number(b.dataset.v) : b.dataset.v;
      segs(); keep();
      if (name === 'days') load(); else draw();
    });
  });
  var ICON = {
    theme: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    full: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'
  };
  $('.ic.theme').innerHTML = ICON.theme; $('.ic.full').innerHTML = ICON.full; $('.ic.back').innerHTML = ICON.back;
  function theme() { var h = document.documentElement; h.dataset.theme = h.dataset.theme === 'light' ? 'dark' : 'light'; keep(); }
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); }
  $('.ic.theme').addEventListener('click', theme);
  $('.ic.full').addEventListener('click', full);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'f' || e.key === 'F') full();
    else if (e.key === 't' || e.key === 'T') theme();
    else if (e.key === 'r' || e.key === 'R') load();
  });

  // tooltips: hover with a mouse, tap on a touch screen (tap elsewhere hides it)
  function showTip(el, x, y) { tip.innerHTML = el.getAttribute('data-tip'); tip.hidden = false; tip.style.left = Math.min(innerWidth - 140, Math.max(140, x)) + 'px'; tip.style.top = Math.max(60, y) + 'px'; }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
  });
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (el) showTip(el, e.clientX, e.clientY); else tip.hidden = true;
  });

  function clock() { var d = new Date(); $('.clock').textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  var rt = null;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(draw, 120); });
  segs(); clock(); load();
  setInterval(clock, 10000);
  setInterval(function () { if (document.visibilityState === 'visible') load(); }, 60000);
})();
