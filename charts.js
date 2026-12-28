/* Progress charts: your marks and the questions you've done over time, where you dropped marks, and your mock papers
   with the grade logged for each, drawn as SVG from your saved progress, for the main site's Progress page.
   Every chart can be saved as a picture.
   Hover (or tap) anything for the numbers behind it; a mock paper's dot and a topic's bar open what they show. */
(function () {
  'use strict';
  var DAY = 864e5, WEEK = 7 * DAY, NS = 'http://www.w3.org/2000/svg';
  var FONT = "'Inter Tight', system-ui, -apple-system, 'Segoe UI', sans-serif";
  var RANGES = [['4w', '4 weeks', 28], ['3m', '3 months', 91], ['1y', '12 months', 365], ['all', 'All time', 0]];
  var uid = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function fmt(t, how) {
    return new Date(t).toLocaleDateString('en-GB', how === 'm' ? { month: 'short', year: '2-digit' } : how === 'y' ? { day: 'numeric', month: 'short', year: 'numeric' } :
      how === 'M' ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short' });
  }
  function pl(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function pc(v) { return Math.round(v * 100) + '%'; }

  // every attempt you've marked (each question keeps its last 8): { t, g, m, s, tp }
  function attempts(P, subj) {
    var out = [];
    Object.keys(P.items || {}).forEach(function (k) {
      var v = P.items[k];
      if (!v || (subj && v.s !== subj)) return;
      if (window.JBR_PROGRESS && window.JBR_PROGRESS.mine && !window.JBR_PROGRESS.mine(k)) return;   // another programming language
      (v.h || [[v.t, v.g]]).forEach(function (x) { out.push({ t: x[0], g: x[1], m: v.m, s: v.s, tp: v.tp || [] }); });
    });
    return out.sort(function (a, b) { return a.t - b.t; });
  }

  // the time window for a range: from its start (or your first attempt, for all time) to now
  function window_(range, first) {
    var now = Date.now(), r = RANGES.filter(function (x) { return x[0] === range; })[0] || RANGES[1];
    var from = r[2] ? now - r[2] * DAY : Math.min(first || now, now - 28 * DAY);
    return { from: from, to: now };
  }
  // weeks (starting Monday) for up to 26 weeks, months beyond that
  function buckets(w) {
    var out = [], d;
    if (w.to - w.from <= 26 * WEEK) {
      d = new Date(w.from); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      while (d.getTime() <= w.to) { var a = d.getTime(); d.setDate(d.getDate() + 7); out.push({ a: a, b: d.getTime(), label: fmt(a), unit: 'week' }); }
    } else {
      d = new Date(w.from); d.setHours(0, 0, 0, 0); d.setDate(1);
      while (d.getTime() <= w.to) { var a2 = d.getTime(); d.setMonth(d.getMonth() + 1); out.push({ a: a2, b: d.getTime(), label: fmt(a2, 'm'), unit: 'month' }); }
    }
    return out;
  }
  // per bucket: questions done, and the share of the marks you got
  function tally(list, bs) {
    return bs.map(function (b) {
      var n = 0, g = 0, m = 0;
      list.forEach(function (x) { if (x.t >= b.a && x.t < b.b) { n++; g += x.g; m += x.m; } });
      return { n: n, pct: m ? g / m : null, g: g, m: m };
    });
  }
  // marks got and dropped per group (a topic, or a subject), from the attempts in a window: { key: { got, max, n } }
  function drops(list, from, keyOf) {
    var out = {};
    list.forEach(function (x) {
      if (x.t < from) return;
      var k = keyOf(x);
      if (k == null) return;
      var y = out[k] = out[k] || { got: 0, max: 0, n: 0 };
      y.got += Math.min(x.g, x.m); y.max += x.m; y.n++;
    });
    return out;
  }
  function bucketName(b) { return b.unit === 'week' ? 'Week of ' + fmt(b.a, 'y') : fmt(b.a, 'M'); }

  // ---------------------------------------------------------------- drawing
  // charts are drawn for the space they get: narrower and a little taller on a phone, so the text stays readable
  var W = 640, H = 250, L = 50, R = 16, T = 40, B = 38;
  function narrow() { return (window.innerWidth || 1000) < 600; }
  function size() { if (narrow()) { W = 360; H = 270; L = 44; R = 12; } else { W = 640; H = 250; L = 50; R = 16; } }
  // redraw when a phone turns sideways (or a window is resized) across the phone/desktop size
  var redraw = null, wasNarrow = null;
  function onResize(fn) {
    redraw = fn; wasNarrow = narrow();
    if (onResize.on) return;
    onResize.on = true;
    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { if (redraw && narrow() !== wasNarrow) { wasNarrow = narrow(); redraw(); } }, 200);
    });
  }
  // just the title: the line of text that used to sit under it is gone
  // bare: the page draws the title itself (with the subjects to pick under it), so the chart starts at the top
  function frame(title, bare) {
    if (bare) { T = 12; return '<title>' + esc(title) + '</title>'; }
    T = 38;
    return '<text x="0" y="18" font-size="16" font-weight="500" fill="currentColor">' + esc(title) + '</text>';
  }
  function xLabels(bs, X) {
    var step = Math.max(1, Math.ceil(bs.length / (W < 500 ? 4 : 8))), s = '', pick = [];
    bs.forEach(function (b, i) { if (!(i % step) || i === bs.length - 1) pick.push(i); });
    // the last label always shows; the one before it goes if they'd overlap
    if (pick.length > 1 && X(pick[pick.length - 1]) - X(pick[pick.length - 2]) < 46) pick.splice(pick.length - 2, 1);
    bs.forEach(function (b, i) {
      if (pick.indexOf(i) < 0) return;
      // labels at either end line up with the edge instead of hanging over it
      var x = X(i), anchor = x > W - 26 ? 'end' : x < L + 18 ? 'start' : 'middle';
      s += '<text x="' + (anchor === 'end' ? W - 2 : anchor === 'start' ? Math.max(2, x - 6) : x).toFixed(1) + '" y="' + (H - B + 19) + '" font-size="11.5" text-anchor="' + anchor + '" fill="currentColor" fill-opacity=".45">' + esc(b.label) + '</text>';
    });
    return s;
  }
  function yGrid(ticks, Y, label) {
    return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '" stroke="currentColor" stroke-opacity=".7"/>' + ticks.map(function (v, k) {
      return (k ? '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="currentColor" stroke-opacity=".08"/>' : '') +
        '<text x="' + (L - 8) + '" y="' + (Y(v) + 4.2).toFixed(1) + '" font-size="11.5" text-anchor="end" fill="currentColor" fill-opacity=".45">' + esc(label(v)) + '</text>';
    }).join('');
  }
  function refLines(refs, Y) {
    return (refs || []).map(function (r) {
      return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(r.v).toFixed(1) + '" y2="' + Y(r.v).toFixed(1) + '" stroke="currentColor" stroke-opacity=".5" stroke-dasharray="4 4"/>' +
        '<text x="' + (L + 4) + '" y="' + (Y(r.v) - 4).toFixed(1) + '" font-size="11.5" text-anchor="start" fill="currentColor" fill-opacity=".8">' + esc(r.label) + '</text>';
    }).join('');
  }
  function svg(body) {
    var t = /<(?:title|text)[^>]*>([^<]*)</.exec(body);   // the chart's title (already escaped) names it for screen readers
    return '<svg xmlns="' + NS + '" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="' + (t && t[1] ? t[1] : 'Chart') + '" style="font-family:' + FONT + ';display:block">' + body + '</svg>';
  }
  // gaps (weeks with nothing marked) are filled with a straight run between the points either side, so a line never
  // breaks between your first week and your latest; before the first and after the latest there's nothing to draw
  function fill(vals) {
    var out = vals.slice(), idx = [];
    vals.forEach(function (v, i) { if (v != null) idx.push(i); });
    if (!idx.length) return out;
    for (var i = 0; i < out.length; i++) {
      if (out[i] != null) continue;
      var a = null, b = null;
      idx.forEach(function (j) { if (j < i) a = j; if (j > i && b == null) b = j; });
      if (a != null && b != null) out[i] = vals[a] + (vals[b] - vals[a]) * (i - a) / (b - a);
    }
    return out;
  }
  // a smooth line through points [[x, y]] that never overshoots them (monotone cubic)
  function pathOf(vals, X, Y) {
    var p = [];
    fill(vals).forEach(function (v, i) { if (v != null) p.push([X(i), Y(v)]); });
    return smooth(p);
  }
  function smooth(p) {
    if (p.length < 3) return 'M' + p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L');
    var n = p.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0] || 1));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    var s = 'M' + p[0][0].toFixed(1) + ',' + p[0][1].toFixed(1);
    for (i = 0; i < n - 1; i++) {
      var h = (p[i + 1][0] - p[i][0]) / 3;
      s += 'C' + (p[i][0] + h).toFixed(1) + ',' + (p[i][1] + m[i] * h).toFixed(1) + ' ' + (p[i + 1][0] - h).toFixed(1) + ',' + (p[i + 1][1] - m[i + 1] * h).toFixed(1) + ' ' + p[i + 1][0].toFixed(1) + ',' + p[i + 1][1].toFixed(1);
    }
    return s;
  }
  function niceMax(v) { var steps = [4, 8, 12, 20, 40, 60, 80, 100, 160, 200, 300, 400, 600, 800, 1000]; for (var i = 0; i < steps.length; i++) if (v <= steps[i]) return steps[i]; return Math.ceil(v / 500) * 500; }

  // the little card that follows the pointer: a heading, rows (with a colour swatch), and a line at the foot.
  // It's kept, escaped, on the thing you hover (data-tip), with where it points (data-x, data-y, in chart units).
  function tipHtml(head, rows, foot) {
    return '<b class="pc-th">' + esc(head) + '</b>' + rows.map(function (r) {
      return '<span class="pc-tr">' + (r.color ? '<i style="background:' + esc(r.color) + '"></i>' : '') + '<span>' + r.html + '</span></span>';
    }).join('') + (foot ? '<span class="pc-tf">' + esc(foot) + '</span>' : '');
  }
  function hitAttrs(i, tip, x, y, href, label) {
    return ' data-i="' + i + '" data-tip="' + esc(tip) + '" data-x="' + x.toFixed(1) + '" data-y="' + y.toFixed(1) + '"' +
      (href ? ' data-href="' + esc(href) + '" tabindex="0" role="link" aria-label="' + esc(label || '') + '"' : '');
  }
  function marksLine(g, m) {
    return g + ' of ' + pl(m, 'mark') + (m > g ? ', <b>' + (m - g) + ' dropped</b>' : ', none dropped');
  }

  // parts: when one line stands for several subjects, each one's own figures for the card that follows the pointer
  // lines: series = [{ name, color, vals: [0..1 or null per bucket], n: [count per bucket], g, m: [marks got / out of, per bucket] }]
  // opts.ghosts: [{ vals }] drawn first as thin grey lines (every other subject), opts.bare: no title in the chart
  function lineChart(title, sub, bs, series, refs, parts, opts) {
    size();
    opts = opts || {};
    var X = function (i) { return L + (W - L - R) * (bs.length === 1 ? 0.5 : i / (bs.length - 1)); };
    var Y = function (v) { return T + (H - T - B) * (1 - v); };
    var s = frame(title, opts.bare) + yGrid([0, 0.5, 1], Y, function (v) { return Math.round(v * 100) + '%'; }) + refLines(refs, Y);
    var ghosts = opts.ghosts || [];
    var half = (W - L - R) / Math.max(1, bs.length - 1) / 2;
    // a faint column behind each week, lit when you hover it
    bs.forEach(function (b, i) {
      s += '<rect class="pc-band" data-i="' + i + '" x="' + Math.max(L, X(i) - half).toFixed(1) + '" y="' + T + '" width="' + (Math.min(W - R, X(i) + half) - Math.max(L, X(i) - half)).toFixed(1) + '" height="' + (H - T - B) + '" fill="currentColor" fill-opacity="0"/>';
    });
    // the other subjects: thin grey lines behind, so the one picked reads against them without crossing labels
    ghosts.forEach(function (g) {
      if (!g.vals.some(function (v) { return v != null; })) return;
      s += '<path class="pc-ghost" d="' + pathOf(g.vals, X, Y) + '" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="1.25"/>';
    });
    series.forEach(function (sr, k) {
      if (!sr.vals.some(function (v) { return v != null; })) return;
      var last = -1;
      sr.vals.forEach(function (v, i) { if (v != null) last = i; });
      s += '<path class="pc-draw" pathLength="1" style="--d:' + k + '" d="' + pathOf(sr.vals, X, Y) + '" fill="none" stroke="' + sr.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      // dots only show when you point at a week; the latest one stays
      sr.vals.forEach(function (v, i) {
        if (v == null) return;
        s += '<circle class="pc-dot' + (i === last ? ' pc-last' : '') + '" data-i="' + i + '" cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3.5" fill="' + sr.color + '"/>';
      });
    });
    // what you hover: the whole column, so you needn't land on a dot
    bs.forEach(function (b, i) {
      var rows = [], top = H - B;
      series.forEach(function (sr) {
        var v = sr.vals[i];
        if (v == null) return;
        top = Math.min(top, Y(v));
        rows.push({ color: series.length > 1 ? sr.color : null, html: (series.length > 1 ? esc(sr.name) + ': ' : '') + '<b>' + pc(v) + '</b>' +
          (sr.m && !parts ? ' <em>' + marksLine(sr.g[i], sr.m[i]) + '</em>' : '') + (sr.n ? ' <em>' + pl(sr.n[i], 'question part') + '</em>' : '') });
      });
      (parts || []).forEach(function (sr) { if (sr.vals[i] != null) rows.push({ html: esc(sr.name) + ': <b>' + pc(sr.vals[i]) + '</b> <em>' + marksLine(sr.g[i], sr.m[i]) + '</em>' }); });
      if (!rows.length) rows.push({ html: '<em>Nothing marked this ' + b.unit + '</em>' });
      s += '<rect class="pc-hit"' + hitAttrs(i, tipHtml(bucketName(b), rows), X(i), top) + ' x="' + Math.max(L, X(i) - half).toFixed(1) + '" y="' + T + '" width="' + (Math.min(W - R, X(i) + half) - Math.max(L, X(i) - half)).toFixed(1) + '" height="' + (H - T - B) + '" fill="transparent"/>';
    });
    return svg(s + xLabels(bs, X));
  }
  // stacked bars: series = [{ name, color, vals: [count per bucket] }]
  // opts.back: [count per bucket] drawn faint behind (all subjects, when one is picked); opts.parts: [{ name, vals }] for the
  // card that follows the pointer; opts.bare: no title in the chart
  function barChart(title, sub, bs, series, opts) {
    size();
    opts = opts || {};
    var tot = bs.map(function (b, i) { return series.reduce(function (a, sr) { return a + sr.vals[i]; }, 0); });
    var max = niceMax(Math.max.apply(null, tot.concat(opts.back || []).concat([4])));
    var slot = (W - L - R) / bs.length, bw = Math.min(16, slot * 0.5);
    var X = function (i) { return L + slot * (i + 0.5); };
    var Y = function (v) { return T + (H - T - B) * (1 - v / max); };
    var s = frame(title, opts.bare) + yGrid([0, max / 2, max], Y, function (v) { return Math.round(v); });
    bs.forEach(function (b, i) {
      var y0 = 0, rows = [];
      s += '<rect class="pc-band" data-i="' + i + '" x="' + (L + slot * i).toFixed(1) + '" y="' + T + '" width="' + slot.toFixed(1) + '" height="' + (H - T - B) + '" fill="currentColor" fill-opacity="0"/>';
      if (opts.back && opts.back[i]) s += '<rect class="pc-bar pc-back" data-i="' + i + '" style="--d:' + i + '" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + Y(opts.back[i]).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (Y(0) - Y(opts.back[i])).toFixed(1) + '" fill="currentColor" fill-opacity=".12"/>';
      series.forEach(function (sr) {
        var v = sr.vals[i];
        if (!v) return;
        s += '<rect class="pc-bar" data-i="' + i + '" style="--d:' + i + '" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + Y(y0 + v).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (Y(y0) - Y(y0 + v)).toFixed(1) + '" stroke="var(--bg,#fff)" stroke-width="' + (series.length > 1 ? 1.5 : 0) + '" fill="' + sr.color + '"/>';
        rows.unshift({ color: series.length > 1 ? sr.color : null, html: (series.length > 1 ? esc(sr.name) + ': ' : '') + '<b>' + v + '</b> ' + (v === 1 ? 'part' : 'parts') });
        y0 += v;
      });
      if (series.length > 1 && rows.length > 1) rows.push({ html: 'Total: <b>' + tot[i] + '</b>' });
      (opts.parts || []).forEach(function (p) { if (p.vals[i]) rows.push({ html: esc(p.name) + ': <b>' + p.vals[i] + '</b> ' + (p.vals[i] === 1 ? 'part' : 'parts') }); });
      if (opts.back && opts.back[i]) rows.push({ html: '<em>All subjects: ' + opts.back[i] + '</em>' });
      if (!rows.length) rows.push({ html: '<em>Nothing marked this ' + b.unit + '</em>' });
      s += '<rect class="pc-hit"' + hitAttrs(i, tipHtml(bucketName(b), rows, tot[i] ? 'Question parts you marked' : ''), X(i), Y(Math.max(tot[i], opts.back ? opts.back[i] || 0 : 0)) - (series.length > 1 && tot[i] ? 16 : 0)) +
        ' x="' + (L + slot * i).toFixed(1) + '" y="' + T + '" width="' + slot.toFixed(1) + '" height="' + (H - T - B) + '" fill="transparent"/>';
    });
    return svg(s + xLabels(bs, X));
  }
  // mock papers, placed by date: the % you got, with the grade logged when you saved it written inside each one's dot.
  // opts.hl: the subject shown in full (black, grades, hover); every other subject is a thin grey line behind it, so no
  // lines or grades sit on top of each other. opts.href(m): where its dot takes you (the mock itself); opts.more(m): extra
  // tooltip rows (html), e.g. what was dropped; opts.bare: no title in the chart
  function mockChart(title, sub, w, mocks, colorOf, refs, opts) {
    size();
    opts = opts || {};
    var X = function (t) { return L + (W - L - R) * Math.max(0, Math.min(1, (t - w.from) / ((w.to - w.from) || 1))); };
    var Y = function (v) { return T + (H - T - B) * (1 - v); };
    var s = frame(title, opts.bare) + yGrid([0, 0.5, 1], Y, function (v) { return Math.round(v * 100) + '%'; }) + refLines(refs, Y);
    var by = {}, hits = '', n = 0, keys;
    mocks.forEach(function (m) { (by[m.s] = by[m.s] || []).push(m); });
    keys = Object.keys(by);
    var hl = opts.hl && by[opts.hl] ? opts.hl : keys[keys.length - 1];
    // the others first, faint, so the one picked is drawn over them
    keys.filter(function (k) { return k !== hl; }).forEach(function (k) {
      var xs = by[k];
      if (xs.length > 1) s += '<polyline class="pc-ghost" points="' + xs.map(function (m) { return X(m.t).toFixed(1) + ',' + Y(m.pct).toFixed(1); }).join(' ') + '" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.25" stroke-linejoin="round"/>';
      xs.forEach(function (m) { s += '<circle class="pc-ghost" cx="' + X(m.t).toFixed(1) + '" cy="' + Y(m.pct).toFixed(1) + '" r="2.5" fill="currentColor" fill-opacity=".3"/>'; });
    });
    var xs = by[hl] || [], c = colorOf(hl);
    if (xs.length > 1) s += '<polyline class="pc-draw" pathLength="1" points="' + xs.map(function (m) { return X(m.t).toFixed(1) + ',' + Y(m.pct).toFixed(1); }).join(' ') + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    xs.forEach(function (m) {
      var i = 'm' + (n++), x = X(m.t), y = Y(m.pct), href = opts.href ? opts.href(m) : null, r = m.grade ? 11 : 6;
      // hovering a mock drops a line to its date
      s += '<line class="pc-guide" data-i="' + i + '" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (y + r + 2).toFixed(1) + '" y2="' + (H - B) + '" stroke="' + c + '" stroke-width="1.5" stroke-dasharray="3 3" stroke-opacity="0"/>';
      s += '<g class="pc-dot pc-mdot" data-i="' + i + '" style="--d:' + n + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="' + c + '"/>' +
        (m.grade ? '<text x="' + x.toFixed(1) + '" y="' + (y + 4.4).toFixed(1) + '" font-size="12.5" font-weight="500" text-anchor="middle" style="fill:var(--bg,#fff)">' + esc(String(m.grade).slice(0, 3)) + '</text>' : '') + '</g>';
      var rows = [{ color: c, html: (opts.name ? esc(opts.name(m)) + ': ' : '') + '<b>' + m.got + ' / ' + m.max + '</b> · ' + pc(m.pct) + (m.grade ? ' · grade <b>' + esc(m.grade) + '</b>' : '') }];
      if (m.max > m.got) rows.push({ html: '<em><b>' + (m.max - m.got) + ' marks dropped</b></em>' });
      (opts.more ? opts.more(m) || [] : []).forEach(function (h) { rows.push({ html: h }); });
      var head = (m.kind === 'pp' && m.name ? m.name + ', ' : 'Mock paper, ') + fmt(m.t, 'y');
      hits += '<circle class="pc-hit"' + hitAttrs(i, tipHtml(head, rows, href ? (m.kind === 'pp' ? 'Open the papers' : 'Open this mock') : ''), x, y - r, href, head + ': ' + m.got + ' out of ' + m.max) +
        ' cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="15" fill="transparent"/>';
    });
    var ticks = buckets(w), step = Math.max(1, Math.ceil(ticks.length / (W < 500 ? 4 : 7)));
    ticks.forEach(function (b, i) {
      if (i % step || b.a < w.from) return;
      var tx = X(b.a), ta = tx > W - 26 ? 'end' : 'middle';
      s += '<text x="' + (ta === 'end' ? W - 2 : tx).toFixed(1) + '" y="' + (H - B + 19) + '" font-size="11.5" text-anchor="' + ta + '" fill="currentColor" fill-opacity=".45">' + esc(b.label) + '</text>';
    });
    return svg(s + hits);
  }
  // marks you got, as a grid: one row per subject (the first can be every subject together), one square a week, darker
  // for a bigger share of the marks. Rows never cross, however many subjects. A week with nothing marked between two
  // that have marks is filled with the share between them, drawn as a smaller square so you can tell it apart.
  // rows = [{ name, vals: [0..1 or null], g, m, n: [per bucket], lead }]
  function heatChart(title, bs, rows, opts) {
    size();
    opts = opts || {};
    var small = W < 500, cw = 7, top = 4, RH = small ? 26 : 28, gap = 3;
    var nameW = Math.min(small ? 112 : 170, 14 + Math.max.apply(null, rows.map(function (r) { return r.name.length; })) * cw);
    var room = Math.floor((nameW - 12) / cw), cell = (W - nameW) / bs.length, sq = Math.min(RH - gap, cell - gap);
    H = top + rows.length * RH + 30;
    var s = frame(title, true), hits = '';
    var X = function (i) { return nameW + cell * i + (cell - sq) / 2; };
    rows.forEach(function (r, k) {
      var y = top + k * RH, f = fill(r.vals);
      var name = r.name.length > room ? r.name.slice(0, room - 1) + '…' : r.name;
      s += '<text x="0" y="' + (y + sq / 2 + 4.5).toFixed(1) + '" font-size="13" fill="currentColor"' + (r.lead ? '' : ' fill-opacity=".75"') + '>' + esc(name) + '</text>';
      bs.forEach(function (b, i) {
        var v = r.vals[i], fv = f[i], x = X(i);
        if (fv == null) {
          s += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + sq.toFixed(1) + '" height="' + sq.toFixed(1) + '" fill="currentColor" fill-opacity=".04"/>';
          return;
        }
        var op = (0.1 + 0.9 * fv).toFixed(2), inset = v == null ? sq * 0.3 : 0;
        s += '<rect class="pc-bar" data-i="' + k + '-' + i + '" style="--d:' + i + '" x="' + (x + inset).toFixed(1) + '" y="' + (y + inset).toFixed(1) + '" width="' + (sq - 2 * inset).toFixed(1) + '" height="' + (sq - 2 * inset).toFixed(1) + '" fill="currentColor" fill-opacity="' + op + '"/>';
        var rowsT = v == null ? [{ html: '<em>Nothing marked. Filled in between the weeks either side: about <b>' + pc(fv) + '</b></em>' }] :
          [{ html: '<b>' + pc(v) + '</b> of the marks' + (r.m ? ' <em>' + marksLine(r.g[i], r.m[i]) + '</em>' : '') + (r.n ? ' <em>' + pl(r.n[i], 'question part') + '</em>' : '') }];
        hits += '<rect class="pc-hit"' + hitAttrs(k + '-' + i, tipHtml(r.name + ', ' + bucketName(b).replace(/^Week of /, 'week of '), rowsT), x + sq / 2, y) +
          ' x="' + x.toFixed(1) + '" y="' + y + '" width="' + sq.toFixed(1) + '" height="' + sq.toFixed(1) + '" fill="transparent"/>';
      });
    });
    // dates under the grid, and a key: light = few of the marks, dark = most
    var step = Math.max(1, Math.ceil(bs.length / (small ? 3 : 6))), ly = top + rows.length * RH + 14;
    bs.forEach(function (b, i) {
      if (i % step) return;
      s += '<text x="' + (X(i) + sq / 2).toFixed(1) + '" y="' + ly + '" font-size="11.5" text-anchor="' + (i ? 'middle' : 'start') + '" fill="currentColor" fill-opacity=".45">' + esc(b.label) + '</text>';
    });
    s += '<text x="0" y="' + ly + '" font-size="11.5" fill="currentColor" fill-opacity=".45">0%</text>' +
      [0.1, 0.4, 0.7, 1].map(function (o, j) { return '<rect x="' + (22 + j * 11) + '" y="' + (ly - 9) + '" width="9" height="9" fill="currentColor" fill-opacity="' + o + '"/>'; }).join('') +
      '<text x="70" y="' + ly + '" font-size="11.5" fill="currentColor" fill-opacity=".45">100%</text>';
    return svg(s + hits);
  }

  // mock papers as lanes: one row per subject along the same dates, the grade written in each circle (your latest one
  // filled). Mocks too close together to sit side by side go on a second line within their row, so none overlap.
  // keys: the subjects in order; opts.name(key), opts.href(m), opts.more(m)
  function laneChart(title, w, mocks, keys, opts) {
    size();
    opts = opts || {};
    var small = W < 500, cw = 7, r = 11, RH = 2 * r + 10, top = 4, R = r + 2;
    var names = keys.map(function (k) { return opts.name ? opts.name(k) : k; });
    var nameW = keys.length > 1 ? Math.min(small ? 104 : 150, 16 + Math.max.apply(null, names.map(function (n) { return n.length; })) * cw) : r + 2;
    var X = function (t) { return nameW + r + (W - nameW - r - R) * Math.max(0, Math.min(1, (t - w.from) / ((w.to - w.from) || 1))); };
    var s = frame(title, true), hits = '', y = top, n = 0;
    keys.forEach(function (k, ki) {
      var xs = mocks.filter(function (m) { return m.s === k; }).map(function (m) { return { m: m }; }), lines = [];
      // greedy: each mock takes the first line where it clears the one before it
      xs.forEach(function (p) {
        var x = X(p.m.t), li = 0;
        while (lines[li] != null && x - lines[li] < 2 * r + 4) li++;
        lines[li] = x; p.li = li; p.x = x;
      });
      var nl = Math.max(1, lines.length), h = nl * (2 * r + 4) + 6, mid = y + h / 2;
      if (keys.length > 1) s += '<text x="0" y="' + (y + r + 3 + 4.5).toFixed(1) + '" font-size="13" fill="currentColor">' + esc(names[ki]) + '</text>';
      s += '<line x1="' + nameW + '" x2="' + W + '" y1="' + (y + h).toFixed(1) + '" y2="' + (y + h).toFixed(1) + '" stroke="currentColor" stroke-opacity=".08"/>';
      if (xs.length > 1) s += '<line x1="' + xs[0].x.toFixed(1) + '" x2="' + xs[xs.length - 1].x.toFixed(1) + '" y1="' + (y + r + 3) + '" y2="' + (y + r + 3) + '" stroke="currentColor" stroke-opacity=".2" stroke-width="1.5"/>';
      xs.forEach(function (p, j) {
        var m = p.m, i = 'm' + (n++), cx = p.x, cy = y + r + 3 + p.li * (2 * r + 4), last = j === xs.length - 1, href = opts.href ? opts.href(m) : null;
        var g = m.grade ? String(m.grade).slice(0, 3) : Math.round(m.pct * 100);
        s += '<g class="pc-dot pc-mdot" data-i="' + i + '" style="--d:' + n + '"><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + r + '" ' +
          (last ? 'fill="currentColor"' : 'style="fill:var(--bg,#fff)" stroke="currentColor" stroke-width="1.5"') + '/>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (cy + 4.3).toFixed(1) + '" font-size="' + (String(g).length > 2 ? 10 : 12.5) + '" font-weight="500" text-anchor="middle"' + (last ? ' style="fill:var(--bg,#fff)"' : ' fill="currentColor"') + '>' + esc(g) + '</text></g>';
        var rows = [{ html: (keys.length > 1 ? esc(names[ki]) + ': ' : '') + '<b>' + m.got + ' / ' + m.max + '</b> · ' + pc(m.pct) + (m.grade ? ' · grade <b>' + esc(m.grade) + '</b>' : '') }];
        if (m.max > m.got) rows.push({ html: '<em><b>' + (m.max - m.got) + ' marks dropped</b></em>' });
        (opts.more ? opts.more(m) || [] : []).forEach(function (h2) { rows.push({ html: h2 }); });
        var head = (m.kind === 'pp' && m.name ? m.name + ', ' : 'Mock paper, ') + fmt(m.t, 'y');
        hits += '<circle class="pc-hit"' + hitAttrs(i, tipHtml(head, rows, href ? (m.kind === 'pp' ? 'Open the papers' : 'Open this mock') : ''), cx, cy - r, href, head + ': ' + m.got + ' out of ' + m.max) +
          ' cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + (r + 2) + '" fill="transparent"/>';
      });
      y += h;
    });
    // dates along the bottom
    var ticks = buckets(w), step = Math.max(1, Math.ceil(ticks.length / (small ? 3 : 6))), ly = y + 18;
    ticks.forEach(function (b, i) {
      if (i % step || b.a < w.from) return;
      var tx = X(b.a), ta = tx > W - 26 ? 'end' : 'middle';
      s += '<text x="' + (ta === 'end' ? W : tx).toFixed(1) + '" y="' + ly + '" font-size="11.5" text-anchor="' + ta + '" fill="currentColor" fill-opacity=".45">' + esc(b.label) + '</text>';
    });
    H = ly + 6;
    return svg(s + hits);
  }

  // where you dropped marks: one row per topic (or subject): its name, a thin bar filled for the share of its marks you
  // dropped, and the marks dropped, the topics you dropped most first. rows = [{ name, got, max, color, href, n }]
  function dropChart(title, rows, opts) {
    size();
    opts = opts || {};
    var max = opts.max || 7;
    var list = rows.filter(function (r) { return r.max > r.got; }).sort(function (a, b) { return (b.max - b.got) - (a.max - a.got) || b.max - a.max; }).slice(0, max);
    var RH = 34, top = opts.bare ? 4 : 38, cw = 7, small = W < 500;
    H = top + Math.max(1, list.length) * RH;
    var s = frame(title, opts.bare);
    if (!list.length) {
      s += '<text x="0" y="' + (top + 22) + '" font-size="14" fill="currentColor" fill-opacity=".75">Nothing dropped in this time. Full marks on everything you marked.</text>';
      return svg(s);
    }
    // the name column fits the longest name (within reason); the figures sit at the right
    var nameW = Math.min(small ? 132 : 200, 12 + Math.max.apply(null, list.map(function (r) { return r.name.length; })) * cw);
    var numW = 12 + Math.max.apply(null, list.map(function (r) { return ((r.max - r.got) + ' of ' + r.max).length; })) * cw;
    var x0 = nameW, x1 = W - numW, room = Math.floor((nameW - 10) / cw);
    var hits = '';
    list.forEach(function (r, k) {
      var y = top + k * RH, mid = y + RH / 2, lost = r.max - r.got, bw = x1 - x0, lw = bw * lost / r.max;
      var name = r.name.length > room ? r.name.slice(0, room - 1) + '…' : r.name;
      s += '<g class="pc-row" data-i="r' + k + '">' +
        '<text x="0" y="' + (mid + 4.5) + '" font-size="13" fill="currentColor">' + esc(name) + '</text>' +
        '<rect x="' + x0 + '" y="' + (mid - 3) + '" width="' + bw.toFixed(1) + '" height="6" fill="currentColor" fill-opacity=".12"/>' +
        '<rect class="pc-fill" style="--d:' + k + '" x="' + x0 + '" y="' + (mid - 3) + '" width="' + Math.max(2, lw).toFixed(1) + '" height="6" fill="' + r.color + '"/>' +
        '<text x="' + W + '" y="' + (mid + 4.5) + '" font-size="13" text-anchor="end" fill="currentColor" fill-opacity=".6"><tspan fill-opacity="1" style="fill-opacity:1">' + lost + '</tspan> of ' + r.max + '</text></g>';
      var tip = tipHtml(r.name, [{ color: r.color, html: 'Got <b>' + r.got + ' of ' + r.max + '</b> marks · ' + pc(r.got / r.max) },
        { html: '<em><b>' + pl(lost, 'mark') + ' dropped</b>' + (r.n ? ' on ' + pl(r.n, 'question part') : '') + '</em>' }], r.href ? opts.go || 'Practise this' : '');
      hits += '<rect class="pc-hit"' + hitAttrs('r' + k, tip, x0 + Math.min(bw, lw + 30), mid - 4, r.href, r.name + ': ' + lost + ' of ' + r.max + ' marks dropped') +
        ' x="0" y="' + y + '" width="' + W + '" height="' + RH + '" fill="transparent"/>';
    });
    return svg(s + hits);
  }

  // ---------------------------------------------------------------- hovering, tapping and keys
  function css() {
    if (document.getElementById('pc-css')) return;
    var st = document.createElement('style');
    st.id = 'pc-css';
    st.textContent = [
      '.pc-card{position:relative}',
      '.pc-card svg [data-href]{cursor:pointer}.pc-card svg [data-tip]{outline:none;-webkit-tap-highlight-color:transparent}',
      '.pc-tip{position:absolute;left:0;top:0;z-index:5;pointer-events:none;box-sizing:border-box;min-width:180px;max-width:min(300px,calc(100% - 8px));padding:9px 12px 10px;border-radius:10px;',
      'background:var(--surface,var(--card,#fff));color:var(--text,var(--ink,#111));border:1px solid var(--hl,var(--line,rgba(0,0,0,.14)));box-shadow:0 10px 30px rgba(0,0,0,.14),0 2px 6px rgba(0,0,0,.06);',
      'font-size:13px;line-height:1.4;opacity:0;visibility:hidden;transform:translate(-50%,calc(-100% - 4px)) scale(.96);transform-origin:50% 100%;',
      'transition:opacity .16s ease,transform .2s cubic-bezier(.2,.9,.3,1.2),left .14s ease-out,top .14s ease-out,visibility 0s .16s}',
      '.pc-tip.show{opacity:1;visibility:visible;transform:translate(-50%,calc(-100% - 12px)) scale(1);transition-delay:0s}',
      '.pc-tip.below{transform:translate(-50%,4px) scale(.96);transform-origin:50% 0}.pc-tip.below.show{transform:translate(-50%,14px) scale(1)}',
      '.pc-tip.jump{transition:opacity .16s ease,transform .2s cubic-bezier(.2,.9,.3,1.2),visibility 0s .16s}',
      '.pc-th{display:block;font-weight:700;font-size:13px;margin:0 0 4px}',
      '.pc-tr{display:flex;gap:7px;align-items:baseline;margin-top:2px}.pc-tr i{flex:none;width:9px;height:9px;border-radius:3px;transform:translateY(1px)}',
      '.pc-tr em{display:block;font-style:normal;color:var(--muted,#666);font-size:12.5px}.pc-tr em b{color:var(--text,var(--ink,#111));font-weight:600}',
      '.pc-tf{display:block;margin-top:7px;padding-top:6px;border-top:1px solid var(--hl,var(--line,rgba(0,0,0,.1)));font-size:12px;font-weight:600;color:var(--c,var(--text,var(--ink,#111)))}',
      '.pc-tf::after{content:" \\2192"}',
      '.pc-band{transition:fill-opacity .18s}.pc-band.on{fill-opacity:.06}',
      '.pc-dot{transform-box:fill-box;transform-origin:center;transition:transform .22s cubic-bezier(.3,1.7,.5,1),opacity .18s,stroke-width .18s}',
      '.pc-dot:not(.pc-mdot):not(.pc-last){opacity:0}.pc-dot.on:not(.pc-mdot){opacity:1!important;transform:scale(1.3)}.pc-band.on{fill-opacity:.035!important}',
      '.pc-dot.on{stroke-width:2}.pc-mdot.on{transform:scale(1.2)}',
      'svg.pc-hot .pc-mdot:not(.on),svg.pc-hot .pc-bar:not(.on),svg.pc-hot .pc-row:not(.on),svg.pc-hot .pc-grade:not(.on){opacity:.4}',
      '.pc-bar,.pc-row,.pc-grade{transition:opacity .18s}',
      '.pc-guide{transition:stroke-opacity .18s}.pc-guide.on{stroke-opacity:.6}',
      '@keyframes pc-draw{to{stroke-dashoffset:0}}@keyframes pc-up{from{transform:scaleY(0)}}@keyframes pc-right{from{transform:scaleX(0)}}',
      '@keyframes pc-pop{from{transform:scale(0)}}@keyframes pc-fade{from{opacity:0}}',
      '.pc-anim .pc-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:pc-draw 1s cubic-bezier(.35,.6,.2,1) calc(.1s + var(--d,0)*.12s) forwards}',
      '.pc-anim .pc-area{animation:pc-fade .9s ease .35s backwards}',
      '.pc-anim .pc-dot{animation:pc-pop .4s cubic-bezier(.3,1.6,.5,1) calc(.3s + var(--d,0)*25ms) backwards}',
      '.pc-anim .pc-bar{transform-box:fill-box;transform-origin:50% 100%;animation:pc-up .6s cubic-bezier(.2,.8,.2,1) calc(var(--d,0)*22ms) backwards}',
      '.pc-anim .pc-fill{transform-box:fill-box;transform-origin:0 50%;animation:pc-right .8s cubic-bezier(.2,.8,.2,1) calc(.1s + var(--d,0)*60ms) backwards}',
      '.pc-anim .pc-grade{animation:pc-fade .4s ease .6s backwards}',
      '@media (prefers-reduced-motion:reduce){.pc-card *,.pc-tip{animation:none!important;transition:none!important}.pc-anim .pc-draw{stroke-dasharray:none;stroke-dashoffset:0}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function wire(fig) {
    var el = fig.querySelector('svg');
    if (!el || !el.querySelector('[data-tip]')) return;
    var tip = document.createElement('div'), cur = null, kind = 'mouse', armed = null;
    tip.className = 'pc-tip'; tip.setAttribute('aria-hidden', 'true');
    fig.appendChild(tip);
    function hitOf(e) { var t = e.target; return t && t.closest ? t.closest('[data-tip]') : null; }
    function lit(h) {
      Array.prototype.forEach.call(el.querySelectorAll('.on'), function (n) { n.classList.remove('on'); });
      if (h) Array.prototype.forEach.call(el.querySelectorAll('[data-i="' + h.getAttribute('data-i') + '"]'), function (n) { n.classList.add('on'); });
      el.classList.toggle('pc-hot', !!h);
    }
    function place(h) {
      var vb = el.viewBox.baseVal, r = el.getBoundingClientRect(), f = fig.getBoundingClientRect(), k = r.width / vb.width;
      var x = r.left - f.left + (+h.getAttribute('data-x')) * k, y = r.top - f.top + (+h.getAttribute('data-y')) * k;
      var tw = tip.offsetWidth, th = tip.offsetHeight, pad = 4;
      x = Math.max(tw / 2 + pad, Math.min(f.width - tw / 2 - pad, x));
      // above the point if it fits on screen (it may hang over the card's top edge), under it if not
      var below = f.top + y - th - 16 < 8;
      tip.classList.toggle('below', below);
      tip.style.left = x.toFixed(1) + 'px'; tip.style.top = y.toFixed(1) + 'px';
    }
    function show(h) {
      if (cur !== h) {
        var was = cur;
        cur = h; tip.innerHTML = h.getAttribute('data-tip');
        tip.classList.toggle('jump', !was);   // first show: appear in place, then glide between points
        lit(h);
      }
      place(h);
      tip.classList.add('show');
    }
    function hide() { cur = null; armed = null; tip.classList.remove('show'); lit(null); }
    function go(h) { var u = h && h.getAttribute('data-href'); if (u) location.href = u; }
    el.addEventListener('pointerdown', function (e) { kind = e.pointerType || 'mouse'; armed = kind === 'mouse' ? null : cur; });
    el.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; var h = hitOf(e); if (h) show(h); else hide(); });
    el.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hide(); });
    // a tap shows the numbers; tapping the same mock (or topic) again opens it
    el.addEventListener('click', function (e) {
      var h = hitOf(e);
      if (!h) { hide(); return; }
      if (kind !== 'mouse' && armed !== h) { show(h); armed = h; return; }
      go(h);
    });
    el.addEventListener('focusin', function (e) { var h = hitOf(e); if (h) show(h); });
    el.addEventListener('focusout', hide);
    el.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && hitOf(e)) { e.preventDefault(); go(hitOf(e)); } });
    document.addEventListener('pointerdown', function (e) { if (cur && !fig.contains(e.target)) hide(); }, true);
  }

  // ---------------------------------------------------------------- a chart card with "Save as picture"
  function card(svgHtml, name, legend) {
    css();
    var d = document.createElement('figure');
    d.className = 'pc-card pc-anim';
    d.innerHTML = svgHtml + (legend && legend.length > 1 ? '<figcaption class="pc-legend">' + legend.map(function (l) {
      return '<span><i style="background:' + l.color + '"></i>' + esc(l.name) + '</span>';
    }).join('') + '</figcaption>' : '') + '<button type="button" class="pc-save">Save as picture</button>';
    d.querySelector('.pc-save').addEventListener('click', function () { savePng(d.querySelector('svg'), name, legend); });
    wire(d);
    return d;
  }
  function bgOf(el) {
    for (var n = el; n && n.nodeType === 1; n = n.parentNode) {
      var c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c)) return c;
    }
    return '#ffffff';
  }
  function savePng(el, name, legend) {
    var vb = el.viewBox.baseVal, extra = legend && legend.length > 1 ? 28 : 0, pad = 16, scale = 2;
    var clone = el.cloneNode(true), bg = bgOf(el);
    clone.setAttribute('width', vb.width); clone.setAttribute('height', vb.height);
    // the picture is the chart at rest: nothing lit, no hover targets, dot outlines in the card's colour
    Array.prototype.forEach.call(clone.querySelectorAll('.pc-hit'), function (n) { n.remove(); });
    Array.prototype.forEach.call(clone.querySelectorAll('[style^="stroke:var("]'), function (n) { n.setAttribute('style', 'stroke:' + bg); });
    var color = getComputedStyle(el).color;
    var leg = '', x = pad;
    (extra ? legend : []).forEach(function (l) {
      leg += '<rect x="' + x + '" y="' + (pad + vb.height + 8) + '" width="10" height="10" rx="2" fill="' + l.color + '"/><text x="' + (x + 14) + '" y="' + (pad + vb.height + 17) + '" font-size="13" fill="' + color + '">' + esc(l.name) + '</text>';
      x += 28 + l.name.length * 7.2;
    });
    var outer = '<svg xmlns="' + NS + '" width="' + (vb.width + 2 * pad) + '" height="' + (vb.height + 2 * pad + extra) + '" style="font-family:' + FONT + '">' +
      '<rect width="100%" height="100%" fill="' + bg + '"/><g transform="translate(' + pad + ',' + pad + ')" style="color:' + color + '">' +
      new XMLSerializer().serializeToString(clone) + '</g>' + leg + '</svg>';
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = (vb.width + 2 * pad) * scale; c.height = (vb.height + 2 * pad + extra) * scale;
      var g = c.getContext('2d'); g.scale(scale, scale); g.drawImage(img, 0, 0);
      c.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name.replace(/[^\w-]+/g, '-').toLowerCase() + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(outer);
  }

  // range buttons: 4 weeks / 3 months / 12 months / all time
  function rangeButtons(cur, onPick) {
    var d = document.createElement('div');
    d.className = 'pc-ranges'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Time range');
    RANGES.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = r[1];
      if (r[0] === cur) b.className = 'on';
      b.setAttribute('aria-pressed', r[0] === cur ? 'true' : 'false');
      b.addEventListener('click', function () { onPick(r[0]); });
      d.appendChild(b);
    });
    return d;
  }

  window.JBR_CHARTS = { RANGES: RANGES, attempts: attempts, window: window_, buckets: buckets, tally: tally, drops: drops,
    lineChart: lineChart, barChart: barChart, heatChart: heatChart, laneChart: laneChart, mockChart: mockChart, dropChart: dropChart, card: card, rangeButtons: rangeButtons, savePng: savePng, onResize: onResize };
})();
