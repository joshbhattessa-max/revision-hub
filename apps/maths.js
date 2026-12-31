/* Apps for sums: scientific calculator, graphs, units and standard form drill (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ scientific calculator: Desmos's, in a frame (as on the subject sites); no account or key needed
  T.def('calculator', { open: function (box) {
    box.innerHTML = '<div class="dz"><iframe class="dz-f" data-fill="300" src="https://www.desmos.com/scientific?lang=en-GB" title="Desmos scientific calculator" allow="clipboard-write" referrerpolicy="no-referrer"></iframe></div>' +
      '<p class="soft tl-note">The calculator is Desmos’s. It needs an internet connection.</p>';
  } });

  // ------------------------------------------------------------------ graph sketcher: one curve drawn as if by hand, then its key points
  function nice(v) { if (Math.abs(v - Math.round(v)) < 1e-6) v = Math.round(v); if (Math.abs(v) < 1e-9) v = 0; return String(+v.toPrecision(Math.abs(v) < 100 ? 3 : 6)).replace('-', '−'); }
  function keyPoints(f, lo, hi) {
    function F(x) { var y; try { y = f({ x: x }); } catch (e) { y = NaN; } return y; }
    function D(x) { var e = 1e-5; return (F(x + e) - F(x - e)) / (2 * e); }
    function bis(g, a, b) { var ga = g(a); for (var i = 0; i < 60; i++) { var m = (a + b) / 2, gm = g(m); if (!isFinite(gm)) return NaN; if ((gm > 0) === (ga > 0)) { a = m; ga = gm; } else b = m; } return (a + b) / 2; }
    var roots = [], turns = [], h = (hi - lo) / 4000, px = lo, py = F(lo), pd = D(lo);
    function seen(list, x) { return list.some(function (p) { return Math.abs(p.x - x) < h * 3; }); }
    for (var i = 1; i <= 4000; i++) {
      var x = lo + i * h, y = F(x), d = D(x);
      var smooth = isFinite(y) && isFinite(py) && Math.abs(y - py) < 1 + 50 * h * (Math.abs(pd) + Math.abs(d) + 1);
      if (smooth && y === 0 && !seen(roots, x)) roots.push({ x: x, y: 0 });
      else if (smooth && py !== 0 && (y > 0) !== (py > 0)) { var r = bis(F, px, x); if (isFinite(r) && Math.abs(F(r)) <= Math.min(Math.abs(py), Math.abs(y)) && !seen(roots, r)) roots.push({ x: r, y: 0 }); }
      if (smooth && isFinite(d) && isFinite(pd) && (d > 0) !== (pd > 0) && Math.abs(d - pd) < 1e3) {
        var t = bis(D, px, x), ty = F(t);
        if (isFinite(ty) && Math.abs(ty - py) <= Math.abs(y - py) + h * (Math.abs(pd) + Math.abs(d)) + 1e-9 && !seen(turns, t)) {
          turns.push({ x: t, y: ty, max: pd > 0 });
          if (Math.abs(ty) < 1e-7 && !seen(roots, t)) roots.push({ x: t, y: 0 });
        }
      }
      px = x; py = y; pd = d;
    }
    var y0 = F(0);
    return { roots: roots, turns: turns, yint: isFinite(y0) && lo <= 0 && hi >= 0 ? { x: 0, y: y0 } : null, F: F };
  }
  // ------------------------------------------------------------------ graphs: a list of things to draw beside a live graph
  // y = …, x = …, points (2, 3), shading (y < 2x + 1), letters as sliders (a = 2); roots, turning points and crossings marked
  var LETTERS = 'abcdfghijklmnopqrstuvwyz'.split('');   // every letter but e (the number) and x
  var GCOL = ['var(--fg)', '#d6336c', '#2a6fdb', '#1d9a55', '#e67700', '#7048e8'];
  var FLIP = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' };
  // is g (= left side − right side) a straight-line rule in one letter? then its slope there, and whether it's the same everywhere
  function linear(g, vars, way) {
    var slope = null, same = true, any = false;
    for (var n = 0; n < 2; n++) {
      var sc = { deg: true }; vars.forEach(function (k, i) { sc[k] = n ? 2.9 + i * .37 : 1.3 + i * .71; });
      var xs = [-3.7, -1.1, .6, 2.3, 5.2];
      for (var j = 0; j < xs.length; j++) {
        var at = function (t) { sc.x = way === 'y' ? xs[j] : t; sc.y = way === 'y' ? t : xs[j]; return g(sc); };
        var g0 = at(0), m = at(1) - g0, tol = 1e-7 * (1 + Math.abs(g0) + Math.abs(m));
        if (!isFinite(g0) || !isFinite(m) || !(Math.abs(at(3) - g0 - 3 * m) < 4 * tol) || !(Math.abs(at(-2) - g0 + 2 * m) < 3 * tol)) return null;
        if (Math.abs(m) > 1e-9) any = true;
        if (slope === null) slope = m; else if (Math.abs(m - slope) > tol) same = false;
      }
    }
    return any ? { m: slope, same: same } : null;
  }
  // any other equation or inequality: 3x + 2y = 6, x + y < 5, x^2 + y^2 = 25, 1 < x <= 4
  function relation(parts) {
    var conds = [], vars = [], i;
    for (i = 0; i + 2 < parts.length; i += 2) {
      if (!parts[i].trim() || !parts[i + 2].trim()) throw new Error('Something’s missing on one side of ' + parts[i + 1]);
      var a = T.compile(parts[i], LETTERS), b = T.compile(parts[i + 2], LETTERS);
      vars = vars.concat(a.vars, b.vars);
      conds.push({ op: parts[i + 1], g: (function (a, b) { return function (s) { return a(s) - b(s); }; })(a, b) });
    }
    vars = uniq(vars);
    var letters = vars.filter(function (n) { return n !== 'x' && n !== 'y'; }), hasX = vars.indexOf('x') >= 0, hasY = vars.indexOf('y') >= 0;
    if (!hasX && !hasY) throw new Error('Use x or y, like y = 2x + 1');
    if (conds.length === 1) {   // turn it into y = … or x = … where that's possible, to get roots and crossings
      var g = conds[0].g, op = conds[0].op, way = hasY ? 'y' : 'x', L = linear(g, letters, way);
      if (L && (op === '=' ? way === 'y' || L.same : L.same)) {
        var f = function (s) { var o = {}, k; for (k in s) o[k] = s[k]; o[way] = 0; var g0 = g(o); o[way] = 1; return -g0 / (g(o) - g0); };
        var to = L.m < 0 ? FLIP[op] : op;
        return { k: way === 'y' ? (op === '=' ? 'fn' : 'shade') : (op === '=' ? 'vline' : 'vshade'), f: f, op: to, vars: vars };
      }
    }
    return { k: 'imp', conds: conds, vars: vars };
  }
  function parseRow(t) {
    var s = String(t || '').trim().replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/−/g, '-').replace(/°/g, '').replace(/\bX\b/g, 'x').replace(/\bY\b/g, 'y');
    if (!s) return { k: 'none' };
    var m = /^([a-df-wzA-DF-WZ])\s*=\s*([^=<>]+)$/.exec(s);
    if (m && m[1].toLowerCase() !== 'y') { var c = null; try { c = T.compile(m[2]); } catch (e) { /* not a number */ } if (c && !c.vars.length && isFinite(c({ deg: true }))) return { k: 'slider', name: m[1].toLowerCase(), v: +c({ deg: true }).toFixed(6) }; }
    if (/^-?\d*\.?\d+\s*,\s*-?\d*\.?\d+$/.test(s)) s = '(' + s + ')';
    if (/^\(/.test(s) && /,/.test(s) && !/[=<>]/.test(s)) {
      var pts = [], re = /\(\s*([^,()]+(?:\([^()]*\)[^,()]*)*)\s*,\s*([^()]+(?:\([^()]*\)[^()]*)*?)\s*\)/g, q, rest = s;
      while ((q = re.exec(s))) pts.push([T.compile(q[1], LETTERS), T.compile(q[2], LETTERS)]);
      rest = s.replace(re, '').replace(/[,\s]/g, '');
      if (!pts.length || rest) throw new Error('Write a point as (2, 3)');
      return { k: 'points', pts: pts, vars: uniq(pts.reduce(function (a, p) { return a.concat(p[0].vars, p[1].vars); }, [])) };
    }
    var parts = s.split(/\s*(<=|>=|<|>|=)\s*/);
    if (parts.length > 5 || (parts.length === 5 && (parts[1] === '=' || parts[3] === '='))) throw new Error('Use one = sign, or two like 1 < x < 4');
    if (parts.length === 5) return relation(parts);
    var lhs = parts.length > 1 ? parts[0].trim() : 'y', op = parts.length > 1 ? parts[1] : '=', rhs = parts.length > 1 ? parts[2].trim() : s;
    if (/^[a-z]\s*\(\s*x\s*\)$/i.test(lhs)) lhs = 'y';
    if (rhs === 'y' || rhs === 'x') { var tmp = lhs; lhs = rhs; rhs = tmp; op = FLIP[op]; }
    if (lhs === 'y' && rhs) {
      var f = T.compile(rhs, LETTERS);
      if (f.vars.indexOf('y') < 0) return { k: op === '=' ? 'fn' : 'shade', f: f, op: op, vars: f.vars };
    }
    return relation([lhs, op, rhs]);
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  T.def('graph', { open: function (box) {
    var st = T.load('graphs', null);
    if (!st || !st.rows) {
      var old = T.load('graph', null), oldF = old && old.f ? old.f.filter(function (f) { return f && f.trim(); }) : [];
      st = { rows: (oldF.length ? oldF.map(function (f) { return /=|<|>/.test(f) ? f : 'y = ' + f; }) : ['y = x^2 - 4', 'y = a x + 1', 'a = 2']).map(function (t, i) { return { t: t, c: i % GCOL.length, on: true }; }), view: null, sl: {} };
    }
    box.innerHTML = '<div class="gx"><div class="gx-side"><div class="gx-list" role="list"></div></div>' +
      '<div class="gx-main"><div class="gr-wrap gx-wrap"><canvas class="gr-c gx-c" data-fill="240" aria-label="Graph"></canvas></div>' +
      '<div class="gx-bar"><span class="gx-info soft" aria-live="polite"></span><span class="gx-acts"><button type="button" class="tl-btn" data-a="in" aria-label="Zoom in">' + T.icon.plus + '</button><button type="button" class="tl-btn" data-a="out" aria-label="Zoom out">' + T.icon.minus + '</button><button type="button" class="tl-btn" data-a="fit">Fit</button><button type="button" class="tl-btn" data-a="home">Reset</button><button type="button" class="tl-btn gx-deg" data-a="deg" hidden></button></span></div></div></div>';
    var list = $('.gx-list', box), cv = $('.gx-c', box), wrap = $('.gx-wrap', box), ctx = cv.getContext('2d'), info = $('.gx-info', box);
    var v = st.view && st.view.sx ? st.view : { cx: 0, cy: 0, sx: 40, sy: 40 }, W = 0, H = 0, rows = [], sel = 0, anim = {}, raf = 0, keys = [], keyT = 0, hover = null, pin = null, playing = {};
    var CALM = matchMedia('(prefers-reduced-motion: reduce)');
    function colour(i) { var c = GCOL[i % GCOL.length]; return c.indexOf('var(') === 0 ? getComputedStyle(box).getPropertyValue(c.slice(4, -1)).trim() || '#000' : c; }
    function save() { st.view = v; T.save('graphs', st); }

    // ---- the list
    function rowHtml(r, i) {
      return '<div class="gx-row' + (i === sel ? ' on' : '') + '" role="listitem" data-i="' + i + '">' +
        '<button type="button" class="gx-dot" data-a="show" aria-pressed="' + (r.on !== false) + '" aria-label="Show or hide" style="--c:' + GCOL[r.c % GCOL.length] + '"></button>' +
        '<input class="gx-in" value="' + esc(r.t) + '" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Expression ' + (i + 1) + '" placeholder="' + (i ? 'Add: y = …, (2, 3), y < x, a = 1' : 'y = x^2') + '">' +
        '<button type="button" class="gx-x" data-a="del" aria-label="Remove">' + T.icon.x + '</button><p class="gx-e soft"></p><div class="gx-sl"></div></div>';
    }
    function ensureBlank() { if (!st.rows.length || st.rows[st.rows.length - 1].t.trim()) st.rows.push({ t: '', c: nextColour(), on: true }); }
    function nextColour() { var used = st.rows.map(function (r) { return r.c; }); for (var c = 0; c < GCOL.length; c++) if (used.indexOf(c) < 0) return c; return st.rows.length % GCOL.length; }
    function buildList() { ensureBlank(); list.innerHTML = st.rows.map(rowHtml).join('') + '<p class="gx-try soft">Try <button type="button" class="tl-word" data-e="y = x^3 - 3x">y = x^3 − 3x</button><button type="button" class="tl-word" data-e="y = a(x - h)^2 + k">a(x − h)² + k</button><button type="button" class="tl-word" data-e="x^2 + y^2 = 25">x² + y² = 25</button><button type="button" class="tl-word" data-e="y < 2x + 1">y &lt; 2x + 1</button><button type="button" class="tl-word" data-e="(2, 3)">(2, 3)</button><button type="button" class="tl-word" data-e="x = 1">x = 1</button></p>'; }
    // read every row; letters that nothing defines get a slider of their own
    function readAll(changed) {
      var defined = {}, need = [];
      rows = st.rows.map(function (r) { var p; try { p = parseRow(r.t); p.err = ''; } catch (e) { p = { k: 'err', err: e.message }; } if (p.k === 'slider') defined[p.name] = p; return p; });
      rows.forEach(function (p) { (p.vars || []).forEach(function (n) { if (n !== 'x' && n !== 'y' && !defined[n] && need.indexOf(n) < 0) need.push(n); }); });
      if (need.length) {
        var at = st.rows.length && !st.rows[st.rows.length - 1].t.trim() ? st.rows.length - 1 : st.rows.length;
        need.forEach(function (n) { st.rows.splice(at++, 0, { t: n + ' = 1', c: nextColour(), on: true }); });
        buildList(); return readAll(changed);
      }
      $$('.gx-row', list).forEach(function (el, i) {
        var p = rows[i]; if (!p) return;
        $('.gx-e', el).textContent = p.err || '';
        el.classList.toggle('slider', p.k === 'slider');
        var sl = $('.gx-sl', el);
        if (p.k === 'slider') {
          var lim = st.sl[p.name] || (st.sl[p.name] = { lo: Math.min(-10, p.v), hi: Math.max(10, p.v) });
          if (p.v < lim.lo) lim.lo = p.v; if (p.v > lim.hi) lim.hi = p.v;
          if (!sl.firstChild || sl.dataset.n !== p.name) {
            sl.dataset.n = p.name;
            sl.innerHTML = '<button type="button" class="gx-play" data-a="play" aria-label="Play ' + p.name + '"></button><input class="gx-lo" value="' + lim.lo + '" aria-label="Lowest ' + p.name + '" inputmode="decimal"><input type="range" class="gx-r" min="' + lim.lo + '" max="' + lim.hi + '" step="any" value="' + p.v + '" aria-label="' + p.name + '"><input class="gx-hi" value="' + lim.hi + '" aria-label="Highest ' + p.name + '" inputmode="decimal">';
          } else if (document.activeElement !== $('.gx-r', sl)) { var rg = $('.gx-r', sl); rg.min = lim.lo; rg.max = lim.hi; rg.value = p.v; }
          $('.gx-play', sl).classList.toggle('on', !!playing[p.name]);
        } else if (sl.firstChild) { sl.innerHTML = ''; sl.dataset.n = ''; }
      });
      if (changed != null && rows[changed] && /fn|shade/.test(rows[changed].k) && !CALM.matches) { anim[changed] = performance.now(); loop(); }
      degButton();
      keys = []; clearTimeout(keyT); keyT = setTimeout(findKeys, 60);
      if (changed != null && st.rows[changed] && TRIG.test(st.rows[changed].t) && st.deg !== false && W && W / 2 / v.sx < 60) { fit(); return; }
      draw();
    }
    // sin, cos and tan are in degrees, as at GCSE, unless switched
    var TRIG = /(sin|cos|tan)/i;
    function scope() { var s = { deg: st.deg !== false }; rows.forEach(function (p) { if (p.k === 'slider') s[p.name] = p.v; }); return s; }
    function trig() { return st.rows.some(function (r) { return r.on !== false && TRIG.test(r.t); }); }
    function degButton() { var b = $('.gx-deg', box); b.hidden = !trig(); b.textContent = st.deg !== false ? 'Degrees' : 'Radians'; b.title = 'Angles are in ' + b.textContent.toLowerCase() + '. Press to switch.'; }

    // ---- maths on the curves: roots, turning points, the y-intercept and where two curves cross
    function findKeys() {
      var sc = scope(), x0 = v.cx - W / 2 / v.sx, x1 = v.cx + W / 2 / v.sx, out = [], fns = [];
      rows.forEach(function (p, i) { if (p.k === 'fn' && st.rows[i].on !== false) fns.push({ i: i, f: function (o) { sc.x = o.x; return p.f(sc); } }); });
      var imps = [], ups = [];
      rows.forEach(function (p, i) {
        if (st.rows[i].on === false) return;
        if (p.k === 'imp') p.conds.forEach(function (c) { imps.push({ i: i, g: function (x, y) { sc.x = x; sc.y = y; return c.g(sc); } }); });
        if (p.k === 'vline') ups.push({ i: i, x: p.f(sc) });
      });
      var y0 = v.cy - H / 2 / v.sy, y1 = v.cy + H / 2 / v.sy;
      imps.forEach(function (M) {
        keyPoints(function (o) { return M.g(o.x, 0); }, x0, x1).roots.forEach(function (q) { out.push({ x: q.x, y: 0, i: M.i, t: 'root' }); });
        keyPoints(function (o) { return M.g(0, o.x); }, y0, y1).roots.forEach(function (q) { out.push({ x: 0, y: q.x, i: M.i, t: 'y-intercept' }); });
        fns.forEach(function (F) { keyPoints(function (o) { return M.g(o.x, F.f(o)); }, x0, x1).roots.forEach(function (q) { var y = F.f({ x: q.x }); if (isFinite(y)) out.push({ x: q.x, y: y, i: F.i, j: M.i, t: 'crossing' }); }); });
      });
      ups.forEach(function (U) {
        if (!isFinite(U.x)) return;
        fns.forEach(function (F) { var y = F.f({ x: U.x }); if (isFinite(y)) out.push({ x: U.x, y: y, i: F.i, j: U.i, t: 'crossing' }); });
        imps.forEach(function (M) { keyPoints(function (o) { return M.g(U.x, o.x); }, y0, y1).roots.forEach(function (q) { out.push({ x: U.x, y: q.x, i: M.i, j: U.i, t: 'crossing' }); }); });
      });
      fns.forEach(function (F) {
        var k = keyPoints(F.f, x0, x1);
        k.roots.forEach(function (q) { out.push({ x: q.x, y: 0, i: F.i, t: 'root' }); });
        k.turns.forEach(function (q) { out.push({ x: q.x, y: q.y, i: F.i, t: q.max ? 'maximum' : 'minimum' }); });
        if (k.yint) out.push({ x: 0, y: k.yint.y, i: F.i, t: 'y-intercept' });
      });
      for (var a = 0; a < fns.length; a++) for (var b = a + 1; b < fns.length; b++) (function (A, B) {
        var d = keyPoints(function (o) { return A.f(o) - B.f(o); }, x0, x1);
        d.roots.forEach(function (q) { var y = A.f({ x: q.x }); if (isFinite(y)) out.push({ x: q.x, y: y, i: A.i, j: B.i, t: 'crossing' }); });
      })(fns[a], fns[b]);
      keys = out.filter(function (q, n) { return !out.some(function (o, m) { return m < n && Math.abs(o.x - q.x) < 1e-6 && Math.abs(o.y - q.y) < 1e-6; }); });
      if (pin) pin = keys.filter(function (q) { return Math.abs(q.x - pin.x) < 1e-6 && Math.abs(q.y - pin.y) < 1e-6; })[0] || (pin.trace ? pin : null);
      draw(); say();
    }
    function say() {   // the chosen row's key points, in words, under the graph
      var p = rows[sel];
      if (!p || p.k === 'none' || p.k === 'err') { info.textContent = 'Drag to move. Scroll or pinch to zoom. Tap a dot for its coordinates.'; return; }
      if (p.k === 'slider') { info.textContent = p.name + ' = ' + nice(p.v) + '. Drag its slider or press play.'; return; }
      if (p.k === 'imp') {
        var own = keys.filter(function (q) { return q.i === sel || q.j === sel; }), list2 = function (t) { return own.filter(function (q) { return q.t === t; }).map(function (q) { return '(' + nice(q.x) + ', ' + nice(q.y) + ')'; }).join(', '); };
        var out = [], c = p.conds.length === 1 && circle(p.conds[0].g);
        if (c) out.push('Circle with centre (' + nice(c.x) + ', ' + nice(c.y) + '), radius ' + nice(c.r));
        if (list2('root')) out.push('crosses the x-axis at ' + list2('root'));
        if (list2('y-intercept')) out.push('crosses the y-axis at ' + list2('y-intercept'));
        if (list2('crossing')) out.push('crosses another line at ' + list2('crossing'));
        var t = out.join('; '); info.textContent = t ? t.charAt(0).toUpperCase() + t.slice(1) + '.' : ''; return;
      }
      if (p.k !== 'fn') { info.textContent = ''; return; }
      var mine = keys.filter(function (q) { return q.i === sel || q.j === sel; }), by = function (t) { return mine.filter(function (q) { return q.t === t; }); };
      // a wave has dozens: name the few nearest the middle
      var few = function (a) { return a.length <= 6 ? a : a.slice().sort(function (m, n) { return Math.abs(m.x - v.cx) - Math.abs(n.x - v.cx); }).slice(0, 4).sort(function (m, n) { return m.x - n.x; }); };
      var more = function (a) { return a.length > 6 ? ' and more' : ''; };
      var bits = [];
      var r = by('root'); bits.push('Roots ' + (r.length ? few(r).map(function (q) { return 'x = ' + nice(q.x); }).join(', ') + more(r) : 'none here'));
      var y = by('y-intercept'); if (y.length) bits.push('crosses the y-axis at (0, ' + nice(y[0].y) + ')');
      var tp = by('maximum').concat(by('minimum')).sort(function (a, b) { return a.x - b.x; });
      if (tp.length) bits.push('turning points ' + few(tp).map(function (q) { return q.t + ' (' + nice(q.x) + ', ' + nice(q.y) + ')'; }).join(', ') + more(tp));
      var cr = by('crossing'); if (cr.length) bits.push('crosses another line at ' + few(cr).map(function (q) { return '(' + nice(q.x) + ', ' + nice(q.y) + ')'; }).join(', ') + more(cr));
      info.textContent = bits.join('; ') + '.';
    }

    // is it a(x² + y²) + bx + cy + d = 0? then it's a circle
    function circle(g) {
      var sc = scope(); function at(x, y) { sc.x = x; sc.y = y; return g(sc); }
      var d = at(0, 0), a = (at(1, 0) + at(-1, 0)) / 2 - d, b = (at(1, 0) - at(-1, 0)) / 2, c = (at(0, 1) - at(0, -1)) / 2;
      var same = [[2, 3], [-4, 1.5], [5, -2], [.5, .5], [7, 7]].every(function (q) { var want = a * (q[0] * q[0] + q[1] * q[1]) + b * q[0] + c * q[1] + d; return Math.abs(at(q[0], q[1]) - want) < 1e-7 * (1 + Math.abs(want)); });
      if (!same || Math.abs(a) < 1e-9) return null;
      var x = -b / (2 * a), y = -c / (2 * a), r2 = x * x + y * y - d / a;
      return r2 > 0 ? { x: x, y: y, r: Math.sqrt(r2) } : null;
    }
    // equations that can't be written as y = …: look at a fine net of points and join where the two sides are equal
    function drawImplicit(p, sc) {
      var S = 4, nx = Math.ceil(W / S), ny = Math.ceil(H / S), i, j, c;
      var vals = p.conds.map(function (cd) {
        var out = [];
        for (j = 0; j <= ny; j++) { sc.y = uy(j * S); for (i = 0; i <= nx; i++) { sc.x = ux(i * S + .013); out.push(cd.g(sc)); } }
        return out;
      });
      var at = function (k, i, j) { return vals[k][j * (nx + 1) + i]; };
      if (p.conds[0].op !== '=') {
        ctx.globalAlpha = .16;
        for (j = 0; j < ny; j++) { sc.y = uy(j * S + S / 2); for (i = 0; i < nx; i++) { sc.x = ux(i * S + S / 2); if (p.conds.every(function (cd) { var d = cd.g(sc); return cd.op.charAt(0) === '<' ? d <= 0 : d >= 0; })) ctx.fillRect(i * S, j * S, S, S); } }
        ctx.globalAlpha = 1;
      }
      for (c = 0; c < p.conds.length; c++) {
        if (p.conds[c].op.length === 1 && p.conds[c].op !== '=') ctx.setLineDash([7, 6]); else ctx.setLineDash([]);
        var segs = [];
        for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
          var q = [at(c, i, j), at(c, i + 1, j), at(c, i + 1, j + 1), at(c, i, j + 1)], P = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], cut = [];
          if (!q.every(isFinite)) continue;
          for (var k = 0; k < 4; k++) { var n = (k + 1) % 4; if ((q[k] > 0) !== (q[n] > 0)) { var u = q[k] / (q[k] - q[n]); cut.push([(P[k][0] + (P[n][0] - P[k][0]) * u) * S, (P[k][1] + (P[n][1] - P[k][1]) * u) * S]); } }
          for (k = 0; k + 1 < cut.length; k += 2) segs.push([cut[k], cut[k + 1]]);
        }
        // join the little pieces end to end, so dashes run along the curve
        var ends = {}, key = function (pt) { return Math.round(pt[0] * 50) + ',' + Math.round(pt[1] * 50); };
        segs.forEach(function (sg, n) { [0, 1].forEach(function (e) { (ends[key(sg[e])] = ends[key(sg[e])] || []).push(n); }); });
        var used = [], grow = function (line) {
          for (;;) {
            var tail = line[line.length - 1], next = (ends[key(tail)] || []).filter(function (n) { return !used[n]; })[0];
            if (next === undefined) return line;
            used[next] = 1; line.push(key(segs[next][0]) === key(tail) ? segs[next][1] : segs[next][0]);
          }
        };
        ctx.beginPath();
        segs.forEach(function (sg, n) {
          if (used[n]) return; used[n] = 1;
          var line = grow(grow([sg[0], sg[1]]).reverse());
          line.forEach(function (pt, m) { if (m) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); });
        });
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // ---- drawing
    function step(s) { var raw = 80 / s, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
    function sx(x) { return W / 2 + (x - v.cx) * v.sx; } function sy(y) { return H / 2 - (y - v.cy) * v.sy; }
    function ux(px) { return v.cx + (px - W / 2) / v.sx; } function uy(py) { return v.cy - (py - H / 2) / v.sy; }
    function draw() {
      var dpr = window.devicePixelRatio || 1;
      W = wrap.clientWidth; H = +cv.dataset.fillH || 320;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var fg = colour(0), mid = getComputedStyle(box).getPropertyValue('--mid').trim() || '#777', sc = scope(), now = performance.now();
      var gx = step(v.sx), gy = step(v.sy);
      if (sc.deg && trig()) [30, 45, 90, 180, 360].some(function (d) { if (d >= 80 / v.sx && 80 / v.sx > 15) { gx = d; return true; } return false; });
      var x0 = ux(0), x1 = ux(W), y0 = uy(H), y1 = uy(0), x, y;
      // fine grid, main grid, axes and their numbers
      ctx.lineWidth = 1; ctx.strokeStyle = mid;
      [[gx / 5, gy / 5, .08], [gx, gy, .25]].forEach(function (g) {
        ctx.globalAlpha = g[2]; ctx.beginPath();
        for (x = Math.ceil(x0 / g[0]) * g[0]; x <= x1; x += g[0]) { ctx.moveTo(Math.round(sx(x)) + .5, 0); ctx.lineTo(Math.round(sx(x)) + .5, H); }
        for (y = Math.ceil(y0 / g[1]) * g[1]; y <= y1; y += g[1]) { ctx.moveTo(0, Math.round(sy(y)) + .5); ctx.lineTo(W, Math.round(sy(y)) + .5); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.beginPath();
      var ax = Math.min(Math.max(sx(0), 0), W), ay = Math.min(Math.max(sy(0), 0), H);
      ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.stroke();
      ctx.fillStyle = mid; ctx.font = '500 11px "Inter Tight", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (x = Math.ceil(x0 / gx) * gx; x <= x1; x += gx) if (Math.abs(x) > gx / 2) ctx.fillText(nice(x), sx(x), Math.min(Math.max(ay + 4, 2), H - 14));
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (y = Math.ceil(y0 / gy) * gy; y <= y1; y += gy) if (Math.abs(y) > gy / 2) ctx.fillText(nice(y), Math.min(Math.max(ax - 5, 28), W - 4), sy(y));
      // what each row draws
      rows.forEach(function (p, i) {
        if (st.rows[i].on === false || !/fn|shade|vline|vshade|points|imp/.test(p.k)) return;
        var col = colour(st.rows[i].c), prog = anim[i] ? Math.min(1, (now - anim[i]) / 900) : 1;
        if (prog >= 1) delete anim[i];
        prog = prog < .5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * prog, H); ctx.clip();
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = i === sel ? 3 : 2.4; ctx.lineJoin = 'round';
        if (p.k === 'imp') drawImplicit(p, sc);
        else if (p.k === 'fn' || p.k === 'shade') {
          var pts = [];
          for (var px = 0; px <= W; px += .5) { sc.x = ux(px); var yy; try { yy = p.f(sc); } catch (e) { yy = NaN; } pts.push([px, sy(yy)]); }
          if (p.k === 'shade') {
            ctx.globalAlpha = .16; var up = p.op[0] === '>';
            for (var k = 0; k < pts.length; k += 2) { var Y = pts[k][1]; if (!isFinite(Y)) continue; Y = Math.max(0, Math.min(H, Y)); ctx.fillRect(pts[k][0], up ? 0 : Y, 1.01, up ? Y : H - Y); }
            ctx.globalAlpha = 1; if (p.op.length === 1) ctx.setLineDash([7, 6]);
          }
          ctx.beginPath(); var pen = false, prev = null;
          pts.forEach(function (q) {
            var Y = q[1];
            if (!isFinite(Y) || (prev != null && Math.abs(Y - prev) > H * 1.5)) { pen = false; prev = isFinite(Y) ? Y : null; return; }
            Y = Math.max(-H, Math.min(2 * H, Y)); if (pen) ctx.lineTo(q[0], Y); else { ctx.moveTo(q[0], Y); pen = true; } prev = Y;
          });
          ctx.stroke(); ctx.setLineDash([]);
        } else if (p.k === 'vline' || p.k === 'vshade') {
          var X = sx(p.f(sc));
          if (isFinite(X)) {
            if (p.k === 'vshade') { ctx.globalAlpha = .16; var right = p.op[0] === '>'; ctx.fillRect(right ? X : 0, 0, right ? W - X : X, H); ctx.globalAlpha = 1; if (p.op.length === 1) ctx.setLineDash([7, 6]); }
            ctx.beginPath(); ctx.moveTo(X, 0); ctx.lineTo(X, H); ctx.stroke(); ctx.setLineDash([]);
          }
        } else if (p.k === 'points') {
          p.pts.forEach(function (q) {
            var a = q[0](sc), b = q[1](sc), X2 = sx(a), Y2 = sy(b); if (!isFinite(X2) || !isFinite(Y2)) return;
            ctx.beginPath(); ctx.arc(X2, Y2, 5, 0, 7); ctx.fill();
            label(X2, Y2, '(' + nice(a) + ', ' + nice(b) + ')', col);
          });
        }
        ctx.restore();
      });
      // key points: small grey rings; the one pointed at or tapped is filled and named
      if (!Object.keys(anim).length) keys.forEach(function (q) {
        var X = sx(q.x), Y = sy(q.y); if (X < -5 || X > W + 5 || Y < -5 || Y > H + 5) return;
        var on = q === hover || q === pin;
        ctx.beginPath(); ctx.arc(X, Y, on ? 5.5 : 3.8, 0, 7);
        if (on) { ctx.fillStyle = colour(st.rows[q.i].c); ctx.fill(); } else { ctx.fillStyle = getComputedStyle(box).getPropertyValue('--bg').trim() || '#fff'; ctx.fill(); ctx.strokeStyle = mid; ctx.lineWidth = 1.5; ctx.stroke(); }
      });
      [pin, hover].forEach(function (q, n) {
        if (!q || (n === 1 && q === pin)) return;
        var X = sx(q.x), Y = sy(q.y);
        if (q.trace) { ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fillStyle = colour(st.rows[q.i].c); ctx.fill(); }
        label(X, Y, (q.t && q.t !== 'trace' ? q.t + ' ' : '') + '(' + nice(q.x) + ', ' + nice(q.y) + ')', fg);
      });
      save();
    }
    function label(X, Y, t, col) {
      ctx.font = '500 12.5px "Inter Tight", sans-serif'; var w = ctx.measureText(t).width, right = X + 10 + w < W - 4;
      var lx = right ? X + 9 : X - 9 - w, ly = Y - 10 < 14 ? Y + 18 : Y - 10;
      ctx.lineWidth = 4; ctx.strokeStyle = getComputedStyle(box).getPropertyValue('--bg').trim() || '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.strokeText(t, lx, ly); ctx.fillStyle = col; ctx.fillText(t, lx, ly);
    }
    function loop() {
      if (raf) return;
      (function tick() {
        var t = performance.now(), more = false;
        Object.keys(playing).forEach(function (n) {
          var pl = playing[n], lim = st.sl[n], r = st.rows[pl.row]; if (!lim || !r) { delete playing[n]; return; }
          var span = lim.hi - lim.lo, ph = ((t - pl.t0) / 4000 + pl.off) % 2, val = lim.lo + span * (ph < 1 ? ph : 2 - ph);
          r.t = n + ' = ' + (+val.toFixed(2)); more = true;
          var inp = $('.gx-row[data-i="' + pl.row + '"] .gx-in', list); if (inp && document.activeElement !== inp) inp.value = r.t;
        });
        if (Object.keys(playing).length) { rows = rows.map(function (p, i) { return p.k === 'slider' && playing[p.name] ? parseRow(st.rows[i].t) : p; }); readSliders(); keys = []; clearTimeout(keyT); keyT = setTimeout(findKeys, 150); }
        draw();
        if (more || Object.keys(anim).length) raf = requestAnimationFrame(tick); else { raf = 0; if (!keys.length) findKeys(); }
      })();
    }
    function readSliders() { rows.forEach(function (p, i) { if (p.k !== 'slider') return; var rg = $('.gx-row[data-i="' + i + '"] .gx-r', list); if (rg && document.activeElement !== rg) rg.value = p.v; }); }

    // ---- views
    function zoom(k, px, py) {
      px = px == null ? W / 2 : px; py = py == null ? H / 2 : py;
      var x = ux(px), y = uy(py);
      v.sx = Math.max(.01, Math.min(1e6, v.sx * k)); v.sy = Math.max(.01, Math.min(1e6, v.sy * k));
      v.cx = x - (px - W / 2) / v.sx; v.cy = y + (py - H / 2) / v.sy; draw(); later();
    }
    function later() { clearTimeout(keyT); keyT = setTimeout(findKeys, 180); }
    function fit() {   // just wide enough for every key point and point, as a sketch would be drawn
      var sc = scope(), xs = [], ys = [], wide = sc.deg && trig() ? 360 : 20, round = false;
      rows.forEach(function (p, i) {
        if (st.rows[i].on === false) return;
        if (p.k === 'imp') p.conds.forEach(function (c) {
          round = true;
          var hx = [], hy = [];
          [0, 1].forEach(function (turn) {
            for (var a = 0; a <= 160; a++) for (var b = 0, was = null; b <= 160; b++) { sc.x = -20 + (turn ? b : a) / 4 + .013; sc.y = -20 + (turn ? a : b) / 4 + .017; var over = c.g(sc) > 0; if (was !== null && over !== was) { hx.push(sc.x); hy.push(sc.y); } was = over; }
          });
          // a line that runs off the edges, like x = 2 or y = x^2, says nothing about how far to look that way
          function runsOff(list) { return Math.min.apply(null, list) < -19 && Math.max.apply(null, list) > 19; }
          if (hx.length && !runsOff(hx)) xs = xs.concat(hx);
          if (hy.length && !runsOff(hy)) ys = ys.concat(hy);
        });
        if (p.k === 'fn') {
          var far = TRIG.test(st.rows[i].t) ? wide : 20, k = keyPoints(function (o) { sc.x = o.x; return p.f(sc); }, -far, far), all = k.roots.concat(k.turns, k.yint ? [k.yint] : []);
          var lim = wide > 20 && TRIG.test(st.rows[i].t) ? wide : k.roots.length > 6 ? 6.5 : 12;   // a wave: a couple of its cycles is enough
          all.forEach(function (q) { if (Math.abs(q.x) <= lim) { xs.push(q.x); ys.push(q.y); } });
        }
        if (p.k === 'points') p.pts.forEach(function (q) { xs.push(q[0](sc)); ys.push(q[1](sc)); });
        if (p.k === 'vline' || p.k === 'vshade') xs.push(p.f(sc));
      });
      xs = xs.filter(isFinite); if (!xs.length) xs = [-5, 5];
      var a = Math.min.apply(null, xs), b = Math.max.apply(null, xs); if (b - a < 2) { a -= 1; b += 1; }
      var pad = wide > 20 && b - a > 300 ? 20 : Math.max(1, (b - a) * .35); a -= pad; b += pad;
      rows.forEach(function (p, i) {
        if (p.k !== 'fn' || st.rows[i].on === false) return;
        var vals = []; for (var n = 0; n <= 300; n++) { sc.x = a + (b - a) * n / 300; var y = p.f(sc); if (isFinite(y)) vals.push(y); }
        vals.sort(function (m, n) { return m - n; }); if (vals.length) { ys.push(vals[Math.floor(vals.length * .25)]); ys.push(vals[Math.ceil(vals.length * .75) - 1]); }
      });
      ys = ys.filter(isFinite).concat([0]); var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys); if (hi - lo < 2) { lo -= 1; hi += 1; }
      var py = (hi - lo) * .2; lo -= py; hi += py;
      v = { cx: (a + b) / 2, cy: (lo + hi) / 2, sx: W / (b - a), sy: H / (hi - lo) };
      if (round && !(wide > 20)) v.sx = v.sy = Math.min(v.sx, v.sy);   // circles stay round (not beside a wave in degrees, which needs its own scales)
      keys = []; draw(); later();
    }

    // ---- pointer: drag to move, pinch or scroll to zoom, point at a curve to trace it, tap a dot to name it
    var ptrs = {}, lastD = 0, downAt = null, moved = 0;
    function near(px, py) {
      var best = null, bd = 13;
      keys.forEach(function (q) { var d = Math.hypot(sx(q.x) - px, sy(q.y) - py); if (d < bd) { bd = d; best = q; } });
      if (best) return best;
      var sc = scope(), x = ux(px); bd = 14;
      rows.forEach(function (p, i) {
        if (p.k !== 'fn' || st.rows[i].on === false) return; sc.x = x; var y = p.f(sc), d = Math.abs(sy(y) - py);
        if (isFinite(y) && d < bd) { bd = d; best = { x: x, y: y, i: i, t: 'trace', trace: true }; }
      });
      return best;
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }   // right even when the app is drawn smaller
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); downAt = pos(e); ptrs[e.pointerId] = pos(e); moved = 0; });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId], ids = Object.keys(ptrs), at = pos(e);
      if (!p) { if (e.pointerType === 'mouse') { var h = near(at.x, at.y); if (h !== hover && !(h && hover && h.trace && hover.trace && h.i === hover.i && h.x === hover.x)) { hover = h; draw(); } cv.style.cursor = h ? 'pointer' : 'grab'; } return; }
      moved += Math.abs(at.x - p.x) + Math.abs(at.y - p.y);
      if (ids.length === 2) {
        var o = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]], d = Math.hypot(at.x - o.x, at.y - o.y);
        v.cx -= (at.x - p.x) / 2 / v.sx; v.cy += (at.y - p.y) / 2 / v.sy;
        if (lastD) zoom(d / lastD, (at.x + o.x) / 2, (at.y + o.y) / 2); lastD = d;
      } else if (moved > 4) { hover = null; v.cx -= (at.x - p.x) / v.sx; v.cy += (at.y - p.y) / v.sy; draw(); later(); }
      ptrs[e.pointerId] = at;
    });
    function up(e) {
      if (ptrs[e.pointerId] && downAt && moved <= (e.pointerType === 'mouse' ? 4 : 12) && Object.keys(ptrs).length === 1) {
        var at = pos(e), h = near(at.x, at.y); pin = h && pin && h.x === pin.x && h.y === pin.y ? null : h;
        if (h) { sel = h.i; markSel(); say(); }
        draw();
      }
      delete ptrs[e.pointerId]; lastD = 0;
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { if (hover) { hover = null; draw(); } });
    cv.addEventListener('wheel', function (e) {   // a trackpad pinch arrives as ctrl + wheel in small steps; Firefox counts in lines
      e.preventDefault(); var at = pos(e), d = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      zoom(Math.exp(-Math.max(-300, Math.min(300, d)) * (e.ctrlKey ? .01 : .0015)), at.x, at.y);
    }, { passive: false });
    function markSel() { $$('.gx-row', list).forEach(function (el, i) { el.classList.toggle('on', i === sel); }); }

    // ---- typing and buttons
    var typeT = 0;
    list.addEventListener('input', function (e) {
      var row = e.target.closest('.gx-row'); if (!row) return; var i = +row.dataset.i, r = st.rows[i];
      if (e.target.classList.contains('gx-in')) {
        r.t = e.target.value;
        if (i === st.rows.length - 1 && r.t.trim()) { st.rows.push({ t: '', c: nextColour(), on: true }); list.insertAdjacentHTML('beforeend', ''); var tmp = document.createElement('div'); tmp.innerHTML = rowHtml(st.rows[i + 1], i + 1); list.insertBefore(tmp.firstChild, $('.gx-try', list)); }
        clearTimeout(typeT); typeT = setTimeout(function () { readAll(i); say(); }, 350);
      } else if (e.target.classList.contains('gx-r')) {
        var n = rows[i].name; r.t = n + ' = ' + (+(+e.target.value).toFixed(2)); $('.gx-in', row).value = r.t; rows[i] = parseRow(r.t);
        keys = []; draw(); later(); say();
      } else if (e.target.classList.contains('gx-lo') || e.target.classList.contains('gx-hi')) {
        var lim = st.sl[rows[i].name], val = parseFloat(e.target.value); if (!lim || !isFinite(val)) return;
        lim[e.target.classList.contains('gx-lo') ? 'lo' : 'hi'] = val; var rg = $('.gx-r', row); rg.min = lim.lo; rg.max = lim.hi; save();
      }
    });
    list.addEventListener('focusin', function (e) { var row = e.target.closest('.gx-row'); if (!row) return; sel = +row.dataset.i; markSel(); say(); draw(); });
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.classList.contains('gx-in')) return;
      var nx = $('.gx-row[data-i="' + (+e.target.closest('.gx-row').dataset.i + 1) + '"] .gx-in', list); if (nx) nx.focus();
    });
    list.addEventListener('click', function (e) {
      var ex = e.target.closest('[data-e]');
      if (ex) { var last = st.rows[st.rows.length - 1]; if (last && !last.t.trim()) last.t = ex.dataset.e; else st.rows.push({ t: ex.dataset.e, c: nextColour(), on: true }); sel = st.rows.length - 1; buildList(); readAll(sel); return; }
      var b = e.target.closest('[data-a]'); if (!b) return; var row = b.closest('.gx-row'), i = +row.dataset.i;
      if (b.dataset.a === 'show') { st.rows[i].on = st.rows[i].on === false; b.setAttribute('aria-pressed', String(st.rows[i].on)); keys = []; degButton(); draw(); later(); }
      if (b.dataset.a === 'del') { st.rows.splice(i, 1); if (sel >= st.rows.length) sel = Math.max(0, st.rows.length - 1); pin = null; buildList(); readAll(); }
      if (b.dataset.a === 'play') {
        var n = rows[i].name;
        if (playing[n]) delete playing[n];
        else { var lim = st.sl[n], span = lim.hi - lim.lo || 1; playing[n] = { row: i, t0: performance.now(), off: Math.max(0, Math.min(1, (rows[i].v - lim.lo) / span)) }; loop(); }
        b.classList.toggle('on', !!playing[n]);
      }
    });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('.gx-acts [data-a]'); if (!a) return;
      if (a.dataset.a === 'in') zoom(1.5); if (a.dataset.a === 'out') zoom(1 / 1.5);
      if (a.dataset.a === 'fit') fit();
      if (a.dataset.a === 'deg') { st.deg = st.deg === false; pin = null; degButton(); fit(); }
      if (a.dataset.a === 'home') { v = { cx: 0, cy: 0, sx: 40, sy: 40 }; keys = []; draw(); later(); }
    });
    var mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    function resize() { draw(); later(); }
    window.addEventListener('resize', resize); cv.addEventListener('fill', resize);
    buildList(); readAll(); if (!st.view || (st.deg === undefined && trig())) fit();
    st.rows.forEach(function (r, i) { if (rows[i] && /fn|shade/.test(rows[i].k) && !CALM.matches) anim[i] = performance.now(); }); loop();
    return function () { mo.disconnect(); window.removeEventListener('resize', resize); cancelAnimationFrame(raf); playing = {}; };
  } });

  // ------------------------------------------------------------------ units and standard form: ten quick questions
  function sf(v, sig) {   // 34500 -> '3.45 × 10<sup>4</sup>'
    var e = Math.floor(Math.log10(Math.abs(v))), m = +(v / Math.pow(10, e)).toPrecision(sig || 3);
    if (Math.abs(m) >= 10) { m /= 10; e++; }
    return String(m) + ' × 10<sup>' + String(e).replace('-', '−') + '</sup>';
  }
  function plainNum(v) {   // 0.00072, 34 500: never 7.2e-4
    v = +v.toPrecision(12);
    var s = Math.abs(v) < 1e-6 ? v.toFixed(12).replace(/0+$/, '') : Math.abs(v) >= 1e21 ? v.toLocaleString('en-GB', { useGrouping: false }) : String(v);
    if (/e/.test(s)) { var p = s.split('e'), d = Math.max(0, -(+p[1]) + (p[0].split('.')[1] || '').length); s = v.toFixed(Math.min(20, d)); }
    var parts = s.split('.'); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join('.').replace('-', '−');
  }
  var SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function answer(raw) {   // what was typed: '3.45 x 10^4', '3.45×10⁻⁴', '3.45e4', '34 500' -> {v, sf: written in standard form}
    var s = String(raw).replace(/10\s*([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (all, p) { return '10^' + p.replace(/⁻/, '-').replace(/⁺/, '').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return SUPS.indexOf(c); }); })
      .replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, ' ').trim().replace(/^=\s*/, '');
    var N = '([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))';
    var m = new RegExp('^' + N + '\\s*(?:x|×|\\*|X|\\.|·)\\s*10\\s*(?:\\^|\\*\\*)\\s*\\(?\\s*([+-]?\\d+)\\s*\\)?$').exec(s) || new RegExp('^' + N + '\\s*e\\s*([+-]?\\d+)$', 'i').exec(s);
    if (!m) { var t = /^10\s*\^\s*\(?\s*([+-]?\d+)\s*\)?$/.exec(s); if (t) m = [s, '1', t[1]]; }
    if (m) { var a = +m[1]; return { v: a * Math.pow(10, +m[2]), sf: Math.abs(a) >= 1 && Math.abs(a) < 10 }; }
    var n = s.replace(/ /g, '');
    return /^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(n) ? { v: +n, sf: false } : null;
  }
  // units as people type them: m3, m^3, litres, seconds …
  var UNITS = {
    m: 'm metre metres', cm: 'cm centimetre centimetres', mm: 'mm millimetre millimetres', km: 'km kilometre kilometres', g: 'g gram grams', kg: 'kg kilogram kilograms', mg: 'mg milligram milligrams',
    l: 'l litre litres', ml: 'ml millilitre millilitres', 'cm³': 'cm3 cubiccm', 'dm³': 'dm3 cubicdm', 'm³': 'm3 cubicm cubicmetres', 'm²': 'm2 sqm squaremetres', 'cm²': 'cm2 sqcm squarecm',
    h: 'h hr hrs hour hours', min: 'min mins minute minutes', s: 's sec secs second seconds', 'km/h': 'km/h km/hr kmh kph kmh-1', 'm/s': 'm/s ms-1 mps', kJ: 'kj kilojoule kilojoules', J: 'j joule joules',
    kW: 'kw kilowatt kilowatts', W: 'w watt watts', MW: 'mw megawatt megawatts', 'g/cm³': 'g/cm3 gcm-3', 'kg/m³': 'kg/m3 kgm-3', 'µm': 'um micrometre micrometres', nm: 'nm nanometre nanometres', K: 'k kelvin kelvins'
  };
  var UNIT_OF = {};
  Object.keys(UNITS).forEach(function (u) { UNITS[u].split(' ').forEach(function (a) { UNIT_OF[a] = u; }); });
  // take a unit off the end: {n: the number part, unit: which unit, or ''}
  function splitUnit(raw) {
    var s = String(raw).trim();
    for (var i = 1; i < s.length; i++) {
      var head = s.slice(0, i).trim(), tail = s.slice(i).trim().toLowerCase().replace(/\s+/g, '').replace(/³/g, '3').replace(/²/g, '2').replace(/⁻¹/g, '-1').replace(/⁻³/g, '-3').replace(/\^/g, '').replace(/[µμ]/g, 'u').replace(/\.$/, '');
      if (/[\d.)⁰¹²³⁴⁵⁶⁷⁸⁹]$/.test(head) && UNIT_OF.hasOwnProperty(tail)) return { n: head, unit: UNIT_OF[tail] };
    }
    return { n: s, unit: '' };
  }
  var UNIT_Q = [['km', 'm', 1e3], ['m', 'cm', 100], ['cm', 'mm', 10], ['m', 'km', 1e-3], ['mm', 'm', 1e-3], ['g', 'kg', 1e-3], ['kg', 'g', 1e3], ['mg', 'g', 1e-3],
    ['l', 'ml', 1e3], ['ml', 'l', 1e-3], ['cm³', 'dm³', 1e-3], ['dm³', 'cm³', 1e3], ['m³', 'cm³', 1e6], ['m²', 'cm²', 1e4], ['cm²', 'm²', 1e-4], ['h', 'min', 60], ['min', 's', 60], ['h', 's', 3600],
    ['km/h', 'm/s', 1 / 3.6], ['m/s', 'km/h', 3.6], ['kJ', 'J', 1e3], ['J', 'kJ', 1e-3], ['kW', 'W', 1e3], ['MW', 'W', 1e6], ['g/cm³', 'kg/m³', 1e3], ['µm', 'm', 1e-6], ['nm', 'm', 1e-9], ['°C', 'K', 0]];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pow(e) { return '10<sup>' + String(e).replace('-', '−') + '</sup>'; }
  function places(e) { return Math.abs(e) + (Math.abs(e) === 1 ? ' place' : ' places'); }
  function how(from, to, f) {   // the step that was needed for a unit question
    if (from === '°C') return 'Add 273.';
    if (from === 'km/h') return '1 m/s = 3.6 km/h, so divide by 3.6.';
    if (from === 'm/s') return '1 m/s = 3.6 km/h, so multiply by 3.6.';
    return f >= 1 ? '1 ' + from + ' = ' + plainNum(f) + ' ' + to + ', so multiply by ' + plainNum(f) + '.' : '1 ' + to + ' = ' + plainNum(1 / f) + ' ' + from + ', so divide by ' + plainNum(1 / f) + '.';
  }
  function join(n, e, val) {   // the last line of a times or divide: tidy the number into 1 to 10
    var fix = Math.floor(Math.log10(n));
    return fix ? ' That gives ' + n + ' × ' + pow(e) + ', and the first number must be from 1 to 10: ' + sf(val, 4) + '.' : '';
  }
  function question(kind) {
    var k = kind === 'both' ? pick(['sf', 'sf', 'units']) : kind;
    if (k === 'units') {
      var u = pick(UNIT_Q), v;
      if (u[0] === '°C') { v = pick([-40, -10, 0, 20, 37, 100, 250]); return { q: 'Change ' + plainNum(v) + ' °C into kelvin.', want: v + 273, unit: 'K', why: how('°C') }; }
      if (u[2] === 1 / 3.6) v = pick([18, 36, 54, 72, 90, 108, 120]);
      else if (u[2] === 3.6) v = pick([5, 10, 15, 20, 25, 30]);
      else if (u[2] === 60 || u[2] === 3600) v = pick([.25, .5, 1.5, 2, 2.5, 3, 4, 0.75]);
      else v = +(pick([1, 2, 2.5, 3.2, 4.5, 6, 7.5, 12, 25, 40, 150, 350, 600, 750, 1200, 3400]) * pick([1, 1, 1, .1, 10])).toPrecision(3);
      if (u[0] === 'g/cm³') v = pick([.8, 1, 1.2, 2.5, 2.7, 7.9, 8.9, 11.3, 19.3]);   // real densities
      return { q: 'Change ' + plainNum(v) + ' ' + u[0] + ' into ' + u[1] + '.', want: +(v * u[2]).toPrecision(10), unit: u[1], why: how(u[0], u[1], u[2]) };
    }
    var t = pick(['to', 'to', 'from', 'times', 'divide']);
    var m = +(1 + Math.random() * 9).toFixed(pick([0, 1, 1, 2])), e = pick([-7, -6, -5, -4, -3, -2, 3, 4, 5, 6, 7, 8]);
    if (m >= 10) m = 9.9;
    var val = +(m * Math.pow(10, e)).toPrecision(4);
    if (t === 'to') return { q: 'Write ' + plainNum(val) + ' in standard form.', want: val, needSF: true, why: 'Put the point after the first digit that isn’t 0. It moved ' + places(e) + ' to the ' + (e > 0 ? 'left, so the power is ' + e : 'right, so the power is −' + -e) + '.' };
    if (t === 'from') return { q: 'Write ' + sf(val, 4) + ' as an ordinary number.', want: val, plain: true, why: 'Move the point ' + places(e) + ' to the ' + (e > 0 ? 'right' : 'left') + ', filling gaps with zeros.' };
    var a = pick([2, 3, 4, 1.5, 2.5, 6, 8]), b = pick([2, 3, 4, 5, 1.2]), ea = pick([2, 3, 4, 5, 6, -3, -2]), eb = pick([2, 3, 4, -2, -4, 5]), ab = +(a * b).toPrecision(10), ans;
    if (t === 'times') {
      ans = +(ab * Math.pow(10, ea + eb)).toPrecision(10);
      return { q: 'Work out (' + a + ' × ' + pow(ea) + ') × (' + b + ' × ' + pow(eb) + '). Give your answer in standard form.', want: ans, needSF: true, why: 'Multiply the numbers (' + a + ' × ' + b + ' = ' + ab + ') and add the powers (' + String(ea).replace('-', '−') + ' + ' + (eb < 0 ? '(−' + -eb + ')' : eb) + ' = ' + String(ea + eb).replace('-', '−') + ').' + join(ab, ea + eb, ans) };
    }
    ans = +(a * Math.pow(10, ea - eb)).toPrecision(10);
    return { q: 'Work out (' + ab + ' × ' + pow(ea) + ') ÷ (' + b + ' × ' + pow(eb) + '). Give your answer in standard form.', want: ans, needSF: true, why: 'Divide the numbers (' + ab + ' ÷ ' + b + ' = ' + a + ') and subtract the powers (' + String(ea).replace('-', '−') + ' − ' + (eb < 0 ? '(−' + -eb + ')' : eb) + ' = ' + String(ea - eb).replace('-', '−') + ').' };
  }
  // is this typed answer right? {ok} or {say: why it can't be marked yet}
  function mark(q, raw) {
    var u = splitUnit(raw), got = answer(u.n);
    if (!got) return { say: 'Type a number' + (q.needSF ? ', like 3.4 × 10^5.' : '.') };
    if (u.unit && u.unit !== q.unit) return { say: q.unit ? 'Give your answer in ' + q.unit + '.' : 'Just the number, no unit.' };
    var ok = Math.abs(got.v - q.want) <= Math.abs(q.want) * 1e-6;
    if (ok && q.needSF && !got.sf) return { say: 'That’s the right number, but write it in standard form: a number from 1 to 10, times a power of 10.' };
    if (ok && q.plain && /[x×*^e]/i.test(u.n)) return { say: 'Write it as an ordinary number, without a power of 10.' };
    return { ok: ok };
  }
  T.def('drill', { open: function (box) {
    var st = T.load('drill', { kind: 'both', best: {} });
    box.innerHTML = '<div class="tl-row">' + T.seg('kind', [['both', 'Both'], ['sf', 'Standard form'], ['units', 'Units']], st.kind) + '</div><div class="vb dr"></div>';
    var stage = $('.dr', box), qs = [], at = 0, right = 0, t0 = 0, tick = 0, next = 0, wrong = [], done = false, again = false;
    function mouse() { return !matchMedia('(hover: none)').matches; }
    function time(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function clock() { return time(Math.floor((Date.now() - t0) / 1000)); }
    // a set of ten, or just the ones missed last time
    function start(list) {
      again = !!list; qs = list || []; if (!list) for (var i = 0; i < 10; i++) qs.push(question(st.kind));
      at = 0; right = 0; wrong = []; t0 = Date.now(); clearTimeout(next); clearInterval(tick);
      tick = setInterval(function () { var c = $('.dr-t', stage); if (c) c.textContent = clock(); }, 500);
      stage.innerHTML = '<p class="soft vb-n"></p><p class="vb-q dr-q"></p>' +
        '<form class="vb-f" novalidate><input class="vb-a" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Your answer"><div class="tl-acts"><button type="submit" class="tl-go"></button><button type="button" class="tl-btn dr-ten" data-a="ten" title="Or press E">× 10^</button><button type="button" class="tl-btn" data-a="skip">Show me</button></div><p class="vb-r" aria-live="polite"></p></form>';
      ask();
    }
    // the box stays put from question to question, so a phone keeps its keyboard up
    function ask() {
      clearTimeout(next);
      if (at >= qs.length) return end();
      var q = qs[at], a = $('.vb-a', stage); done = false;
      $('.vb-n', stage).innerHTML = (at + 1) + ' of ' + qs.length + ' · <span class="dr-t">' + clock() + '</span>';
      $('.dr-q', stage).innerHTML = q.q;
      a.value = ''; a.readOnly = false;
      a.inputMode = q.needSF || Math.abs(q.want) < .001 ? 'text' : 'decimal';
      a.placeholder = q.needSF ? 'e.g. 3.4 × 10^5' : q.unit ? 'in ' + q.unit : 'Your answer';
      $('.tl-go', stage).textContent = 'Check'; $('.dr-ten', stage).hidden = !!q.plain; $('[data-a=skip]', stage).hidden = false; $('.vb-r', stage).innerHTML = '';
      if (mouse()) a.focus();
    }
    function end() {
      clearInterval(tick);
      var secs = Math.round((Date.now() - t0) / 1000), best = st.best[st.kind], better = !again && right === 10 && (!best || secs < best);
      if (better) { st.best[st.kind] = secs; T.save('drill', st); }
      stage.innerHTML = '<p class="vb-q">Done</p><p class="soft">' + right + ' of ' + qs.length + ' right in ' + time(secs) + '.' + (better ? ' Your best time for all ten.' : best && !again ? ' Best time for all ten: ' + time(best) + '.' : '') + '</p>' +
        (wrong.length ? '<p class="soft dr-w">' + wrong.map(function (w) { return w.q.replace(/\.$/, '') + ': <b>' + shown(w) + '</b>'; }).join('<br>') + '</p>' : '') +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button>' + (wrong.length ? '<button type="button" class="tl-btn" data-a="missed">Try the missed ones</button>' : '') + '</div>';
      if (mouse()) $('[data-a=again]', stage).focus();
    }
    function shown(q) { return q.needSF ? sf(q.want, 4) : plainNum(q.want) + (q.unit ? ' ' + q.unit : ''); }
    function check(skip) {
      if (done) { at++; ask(); return; }
      var q = qs[at], r = $('.vb-r', stage), a = $('.vb-a', stage), got = skip ? { ok: false } : mark(q, a.value);
      if (got.say) { r.textContent = got.say; return; }
      done = true; a.readOnly = true;
      $('[data-a=skip]', stage).hidden = true; $('.dr-ten', stage).hidden = true; $('.tl-go', stage).textContent = 'Next';
      if (got.ok) { right++; r.textContent = 'Right.'; next = setTimeout(function () { at++; ask(); }, 700); }
      else { wrong.push(q); r.innerHTML = 'It’s <b>' + shown(q) + '</b>. <span class="soft">' + q.why + '</span>'; if (mouse()) a.focus(); }
    }
    // E (or the × 10^ button) types " × 10^" where the cursor is
    function ten() {
      var a = $('.vb-a', stage); if (!a || a.readOnly) return;
      var p = a.selectionStart == null ? a.value.length : a.selectionStart, q = a.selectionEnd == null ? p : a.selectionEnd, add = ' × 10^';
      if (/\s$/.test(a.value.slice(0, p))) add = add.trimStart();
      a.value = a.value.slice(0, p) + add + a.value.slice(q); a.inputMode = 'text'; a.focus(); a.setSelectionRange(p + add.length, p + add.length);
    }
    // only after a digit, so "metres" can still be typed
    stage.addEventListener('keydown', function (e) { var a = e.target; if (a.classList.contains('vb-a') && (e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey && /(^|\d\.?)\s*$/.test(a.value.slice(0, a.selectionStart))) { e.preventDefault(); ten(); } });
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('.tl-acts button') && !done) e.preventDefault(); });   // keep the keyboard up on phones
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(false); });
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'ten') ten(); if (b.dataset.a === 'skip') check(true); if (b.dataset.a === 'again') start();
      if (b.dataset.a === 'missed') start(wrong.slice());
    });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('drill', st); start(); });
    start();
    return function () { clearInterval(tick); clearTimeout(next); };
  } });
  T.drill = { answer: answer, question: question, plainNum: plainNum, keyPoints: keyPoints, mark: mark };
  T.graph = { parseRow: parseRow };
})(window.JBR_TOOLS);
