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
  function nice(v) { if (Math.abs(v - Math.round(v)) < 1e-6) v = Math.round(v); if (Math.abs(v) < 1e-9) v = 0; return String(+v.toPrecision(3)).replace('-', '−'); }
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
      else if (smooth && py !== 0 && (y > 0) !== (py > 0)) { var r = bis(F, px, x); if (isFinite(r) && !seen(roots, r)) roots.push({ x: r, y: 0 }); }
      if (smooth && isFinite(d) && isFinite(pd) && (d > 0) !== (pd > 0) && Math.abs(d - pd) < 1e3) {
        var t = bis(D, px, x), ty = F(t);
        if (isFinite(ty) && !seen(turns, t)) {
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
  function parseRow(t) {
    var s = String(t || '').trim().replace(/≤/g, '<=').replace(/≥/g, '>=');
    if (!s) return { k: 'none' };
    var m = /^([a-df-wzA-DF-WZ])\s*=\s*(-?\d*\.?\d+)\s*$/.exec(s);
    if (m && m[1].toLowerCase() !== 'y') return { k: 'slider', name: m[1].toLowerCase(), v: +m[2] };
    if (/^\(/.test(s) && /,/.test(s)) {
      var pts = [], re = /\(\s*([^,()]+(?:\([^()]*\)[^,()]*)*)\s*,\s*([^()]+(?:\([^()]*\)[^()]*)*?)\s*\)/g, q, rest = s;
      while ((q = re.exec(s))) pts.push([T.compile(q[1], LETTERS), T.compile(q[2], LETTERS)]);
      rest = s.replace(re, '').replace(/[,\s]/g, '');
      if (!pts.length || rest) throw new Error('Write a point as (2, 3)');
      return { k: 'points', pts: pts, vars: uniq(pts.reduce(function (a, p) { return a.concat(p[0].vars, p[1].vars); }, [])) };
    }
    m = /^(.*?)(<=|>=|<|>|=)(.*)$/.exec(s);
    var lhs = m ? m[1].trim() : 'y', op = m ? m[2] : '=', rhs = m ? m[3].trim() : s;
    if (/^[a-z]\s*\(\s*x\s*\)$/i.test(lhs)) lhs = 'y';
    if (rhs === 'y' || rhs === 'x') { var tmp = lhs; lhs = rhs; rhs = tmp; op = { '<': '>', '>': '<', '<=': '>=', '>=': '<=', '=': '=' }[op]; }
    if (/[<>=]/.test(rhs)) throw new Error('Use one = or < or > at a time');
    if (lhs === 'y') {
      var f = T.compile(rhs, LETTERS);
      if (f.vars.indexOf('y') >= 0) throw new Error('Get y on its own: y = …');
      return { k: op === '=' ? 'fn' : 'shade', f: f, op: op, vars: f.vars };
    }
    if (lhs === 'x') {
      var g = T.compile(rhs, LETTERS);
      if (g.vars.indexOf('x') >= 0 || g.vars.indexOf('y') >= 0) throw new Error('x = needs a number, like x = 3');
      return { k: op === '=' ? 'vline' : 'vshade', f: g, op: op, vars: g.vars };
    }
    throw new Error('Start with y = or x =');
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  T.def('graph', { open: function (box) {
    var st = T.load('graphs', null);
    if (!st || !st.rows) {
      var old = T.load('graph', null), oldF = old && old.f ? old.f.filter(function (f) { return f && f.trim(); }) : [];
      st = { rows: (oldF.length ? oldF.map(function (f) { return /=|<|>/.test(f) ? f : 'y = ' + f; }) : ['y = x^2 - 4', 'y = a sin(x)', 'a = 2']).map(function (t, i) { return { t: t, c: i % GCOL.length, on: true }; }), view: null, sl: {} };
    }
    box.innerHTML = '<div class="gx"><div class="gx-side"><div class="gx-list" role="list"></div></div>' +
      '<div class="gx-main"><div class="gr-wrap gx-wrap"><canvas class="gr-c gx-c" data-fill="240" aria-label="Graph"></canvas></div>' +
      '<div class="gx-bar"><span class="gx-info soft" aria-live="polite"></span><span class="gx-acts"><button type="button" class="tl-btn" data-a="in" aria-label="Zoom in">+</button><button type="button" class="tl-btn" data-a="out" aria-label="Zoom out">−</button><button type="button" class="tl-btn" data-a="fit">Fit</button><button type="button" class="tl-btn" data-a="home">Reset</button></span></div></div></div>';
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
        '<button type="button" class="gx-x" data-a="del" aria-label="Remove">×</button><p class="gx-e soft"></p><div class="gx-sl"></div></div>';
    }
    function ensureBlank() { if (!st.rows.length || st.rows[st.rows.length - 1].t.trim()) st.rows.push({ t: '', c: nextColour(), on: true }); }
    function nextColour() { var used = st.rows.map(function (r) { return r.c; }); for (var c = 0; c < GCOL.length; c++) if (used.indexOf(c) < 0) return c; return st.rows.length % GCOL.length; }
    function buildList() { ensureBlank(); list.innerHTML = st.rows.map(rowHtml).join('') + '<p class="gx-try soft">Try <button type="button" class="tl-word" data-e="y = x^3 - 3x">y = x^3 − 3x</button><button type="button" class="tl-word" data-e="y = a(x - h)^2 + k">a(x − h)² + k</button><button type="button" class="tl-word" data-e="y < 2x + 1">y &lt; 2x + 1</button><button type="button" class="tl-word" data-e="(2, 3)">(2, 3)</button><button type="button" class="tl-word" data-e="x = 1">x = 1</button></p>'; }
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
      keys = []; clearTimeout(keyT); keyT = setTimeout(findKeys, 60);
      draw();
    }
    function scope() { var s = {}; rows.forEach(function (p) { if (p.k === 'slider') s[p.name] = p.v; }); return s; }

    // ---- maths on the curves: roots, turning points, the y-intercept and where two curves cross
    function findKeys() {
      var sc = scope(), x0 = v.cx - W / 2 / v.sx, x1 = v.cx + W / 2 / v.sx, out = [], fns = [];
      rows.forEach(function (p, i) { if (p.k === 'fn' && st.rows[i].on !== false) fns.push({ i: i, f: function (o) { sc.x = o.x; return p.f(sc); } }); });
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
      if (p.k !== 'fn') { info.textContent = ''; return; }
      var mine = keys.filter(function (q) { return q.i === sel || q.j === sel; }), by = function (t) { return mine.filter(function (q) { return q.t === t; }); };
      var bits = [];
      var r = by('root'); bits.push('Roots ' + (r.length ? r.map(function (q) { return 'x = ' + nice(q.x); }).join(', ') : 'none here'));
      var y = by('y-intercept'); if (y.length) bits.push('crosses the y-axis at (0, ' + nice(y[0].y) + ')');
      var tp = by('maximum').concat(by('minimum')).sort(function (a, b) { return a.x - b.x; });
      if (tp.length) bits.push('turning points ' + tp.map(function (q) { return q.t + ' (' + nice(q.x) + ', ' + nice(q.y) + ')'; }).join(', '));
      var cr = by('crossing'); if (cr.length) bits.push('crosses another line at ' + cr.map(function (q) { return '(' + nice(q.x) + ', ' + nice(q.y) + ')'; }).join(', '));
      info.textContent = bits.join('; ') + '.';
    }

    // ---- drawing
    function step(s) { var raw = 80 / s, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
    function sx(x) { return W / 2 + (x - v.cx) * v.sx; } function sy(y) { return H / 2 - (y - v.cy) * v.sy; }
    function ux(px) { return v.cx + (px - W / 2) / v.sx; } function uy(py) { return v.cy - (py - H / 2) / v.sy; }
    function draw() {
      var r = wrap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      W = r.width; H = +cv.dataset.fillH || 320;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var fg = colour(0), mid = getComputedStyle(box).getPropertyValue('--mid').trim() || '#777', sc = scope(), now = performance.now();
      var gx = step(v.sx), gy = step(v.sy), x0 = ux(0), x1 = ux(W), y0 = uy(H), y1 = uy(0), x, y;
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
        if (st.rows[i].on === false || !/fn|shade|vline|vshade|points/.test(p.k)) return;
        var col = colour(st.rows[i].c), prog = anim[i] ? Math.min(1, (now - anim[i]) / 900) : 1;
        if (prog >= 1) delete anim[i];
        prog = prog < .5 ? 2 * prog * prog : 1 - Math.pow(-2 * prog + 2, 2) / 2;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * prog, H); ctx.clip();
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = i === sel ? 3 : 2.4; ctx.lineJoin = 'round';
        if (p.k === 'fn' || p.k === 'shade') {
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
      var sc = scope(), xs = [], ys = [];
      rows.forEach(function (p, i) {
        if (st.rows[i].on === false) return;
        if (p.k === 'fn') {
          var k = keyPoints(function (o) { sc.x = o.x; return p.f(sc); }, -20, 20), all = k.roots.concat(k.turns, k.yint ? [k.yint] : []);
          var lim = k.roots.length > 6 ? 6.5 : 12;   // a wave: a couple of its cycles is enough
          all.forEach(function (q) { if (Math.abs(q.x) <= lim) { xs.push(q.x); ys.push(q.y); } });
        }
        if (p.k === 'points') p.pts.forEach(function (q) { xs.push(q[0](sc)); ys.push(q[1](sc)); });
        if (p.k === 'vline' || p.k === 'vshade') xs.push(p.f(sc));
      });
      xs = xs.filter(isFinite); if (!xs.length) xs = [-5, 5];
      var a = Math.min.apply(null, xs), b = Math.max.apply(null, xs); if (b - a < 2) { a -= 1; b += 1; }
      var pad = Math.max(1, (b - a) * .35); a -= pad; b += pad;
      rows.forEach(function (p, i) {
        if (p.k !== 'fn' || st.rows[i].on === false) return;
        var vals = []; for (var n = 0; n <= 300; n++) { sc.x = a + (b - a) * n / 300; var y = p.f(sc); if (isFinite(y)) vals.push(y); }
        vals.sort(function (m, n) { return m - n; }); if (vals.length) { ys.push(vals[Math.floor(vals.length * .25)]); ys.push(vals[Math.ceil(vals.length * .75) - 1]); }
      });
      ys = ys.filter(isFinite).concat([0]); var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys); if (hi - lo < 2) { lo -= 1; hi += 1; }
      var py = (hi - lo) * .2; lo -= py; hi += py;
      v = { cx: (a + b) / 2, cy: (lo + hi) / 2, sx: W / (b - a), sy: H / (hi - lo) };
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
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.offsetX, y: e.offsetY }; downAt = { x: e.offsetX, y: e.offsetY }; moved = 0; });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId], ids = Object.keys(ptrs);
      if (!p) { if (e.pointerType === 'mouse') { var h = near(e.offsetX, e.offsetY); if (h !== hover && !(h && hover && h.trace && hover.trace && h.i === hover.i && h.x === hover.x)) { hover = h; draw(); } cv.style.cursor = h ? 'pointer' : 'grab'; } return; }
      moved += Math.abs(e.offsetX - p.x) + Math.abs(e.offsetY - p.y);
      if (ids.length === 2) {
        var o = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]], d = Math.hypot(e.offsetX - o.x, e.offsetY - o.y);
        if (lastD) zoom(d / lastD, (e.offsetX + o.x) / 2, (e.offsetY + o.y) / 2); lastD = d;
      } else if (moved > 4) { hover = null; v.cx -= (e.offsetX - p.x) / v.sx; v.cy += (e.offsetY - p.y) / v.sy; draw(); later(); }
      ptrs[e.pointerId] = { x: e.offsetX, y: e.offsetY };
    });
    function up(e) {
      if (ptrs[e.pointerId] && downAt && moved <= 4 && Object.keys(ptrs).length === 1) {
        var h = near(e.offsetX, e.offsetY); pin = h && pin && h.x === pin.x && h.y === pin.y ? null : h;
        if (h) { sel = h.i; markSel(); say(); }
        draw();
      }
      delete ptrs[e.pointerId]; lastD = 0;
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { if (hover) { hover = null; draw(); } });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }, { passive: false });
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
      if (b.dataset.a === 'show') { st.rows[i].on = st.rows[i].on === false; b.setAttribute('aria-pressed', String(st.rows[i].on)); keys = []; draw(); later(); }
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
      if (a.dataset.a === 'home') { v = { cx: 0, cy: 0, sx: 40, sy: 40 }; keys = []; draw(); later(); }
    });
    var mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    function resize() { draw(); later(); }
    window.addEventListener('resize', resize); cv.addEventListener('fill', resize);
    buildList(); readAll(); if (!st.view) fit();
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
  function answer(raw) {   // what was typed: '3.45 x 10^4', '3.45×10^-4', '3.45e4', '34 500' -> {v, sf: written in standard form}
    var s = String(raw).replace(/[−–]/g, '-').replace(/,/g, '').replace(/\s+/g, ' ').trim();
    var m = /^(-?\d+(?:\.\d+)?)\s*(?:x|×|\*|X)\s*10\s*(?:\^|\*\*)\s*\(?\s*(-?\d+)\s*\)?$/.exec(s) || /^(-?\d+(?:\.\d+)?)e(-?\d+)$/i.exec(s);
    if (m) { var a = +m[1]; return { v: a * Math.pow(10, +m[2]), sf: Math.abs(a) >= 1 && Math.abs(a) < 10 }; }
    var n = s.replace(/ /g, '');
    return /^-?\d*\.?\d+$/.test(n) ? { v: +n, sf: false } : null;
  }
  var UNIT_Q = [['km', 'm', 1e3], ['m', 'cm', 100], ['cm', 'mm', 10], ['m', 'km', 1e-3], ['mm', 'm', 1e-3], ['g', 'kg', 1e-3], ['kg', 'g', 1e3], ['mg', 'g', 1e-3],
    ['l', 'ml', 1e3], ['ml', 'l', 1e-3], ['cm³', 'dm³', 1e-3], ['dm³', 'cm³', 1e3], ['m³', 'cm³', 1e6], ['m²', 'cm²', 1e4], ['cm²', 'm²', 1e-4], ['h', 'min', 60], ['min', 's', 60], ['h', 's', 3600],
    ['km/h', 'm/s', 1 / 3.6], ['m/s', 'km/h', 3.6], ['kJ', 'J', 1e3], ['J', 'kJ', 1e-3], ['kW', 'W', 1e3], ['MW', 'W', 1e6], ['g/cm³', 'kg/m³', 1e3], ['µm', 'm', 1e-6], ['nm', 'm', 1e-9], ['°C', 'K', 0]];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function question(kind) {
    var k = kind === 'both' ? pick(['sf', 'sf', 'units']) : kind;
    if (k === 'units') {
      var u = pick(UNIT_Q), v;
      if (u[0] === '°C') { v = pick([-40, -10, 0, 20, 37, 100, 250]); return { q: 'Change ' + plainNum(v) + ' °C into kelvin.', want: v + 273, unit: 'K' }; }
      if (u[2] === 1 / 3.6) v = pick([18, 36, 54, 72, 90, 108, 120]);
      else if (u[2] === 3.6) v = pick([5, 10, 15, 20, 25, 30]);
      else if (u[2] === 60 || u[2] === 3600) v = pick([.25, .5, 1.5, 2, 2.5, 3, 4, 0.75]);
      else v = +(pick([1, 2, 2.5, 3.2, 4.5, 6, 7.5, 12, 25, 40, 150, 350, 600, 750, 1200, 3400]) * pick([1, 1, 1, .1, 10])).toPrecision(3);
      return { q: 'Change ' + plainNum(v) + ' ' + u[0] + ' into ' + u[1] + '.', want: +(v * u[2]).toPrecision(10), unit: u[1] };
    }
    var t = pick(['to', 'to', 'from', 'times', 'divide']);
    var m = +(1 + Math.random() * 9).toFixed(pick([0, 1, 1, 2])), e = pick([-7, -6, -5, -4, -3, -2, 3, 4, 5, 6, 7, 8]);
    if (m >= 10) m = 9.9;
    var val = +(m * Math.pow(10, e)).toPrecision(4);
    if (t === 'to') return { q: 'Write ' + plainNum(val) + ' in standard form.', want: val, needSF: true };
    if (t === 'from') return { q: 'Write ' + sf(val, 4) + ' as an ordinary number.', want: val, plain: true };
    var a = pick([2, 3, 4, 1.5, 2.5, 6, 8]), b = pick([2, 3, 4, 5, 1.2]), ea = pick([2, 3, 4, 5, 6, -3, -2]), eb = pick([2, 3, 4, -2, -4, 5]);
    if (t === 'times') return { q: 'Work out (' + a + ' × 10<sup>' + String(ea).replace('-', '−') + '</sup>) × (' + b + ' × 10<sup>' + String(eb).replace('-', '−') + '</sup>). Give your answer in standard form.', want: +(a * b * Math.pow(10, ea + eb)).toPrecision(10), needSF: true };
    return { q: 'Work out (' + (a * b) + ' × 10<sup>' + String(ea).replace('-', '−') + '</sup>) ÷ (' + b + ' × 10<sup>' + String(eb).replace('-', '−') + '</sup>). Give your answer in standard form.', want: +(a * Math.pow(10, ea - eb)).toPrecision(10), needSF: true };
  }
  T.def('drill', { open: function (box) {
    var st = T.load('drill', { kind: 'both', best: {} });
    box.innerHTML = '<div class="tl-row">' + T.seg('kind', [['both', 'Both'], ['sf', 'Standard form'], ['units', 'Units']], st.kind) + '</div><div class="vb dr"></div>';
    var stage = $('.dr', box), qs = [], at = 0, right = 0, t0 = 0, tick = 0, wrong = [];
    function clock() { var s = Math.floor((Date.now() - t0) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function start() { qs = []; for (var i = 0; i < 10; i++) qs.push(question(st.kind)); at = 0; right = 0; wrong = []; t0 = Date.now(); clearInterval(tick); tick = setInterval(function () { var c = $('.dr-t', stage); if (c) c.textContent = clock(); }, 500); ask(); }
    function ask() {
      if (at >= qs.length) {
        clearInterval(tick);
        var secs = Math.round((Date.now() - t0) / 1000), best = st.best[st.kind], better = right === 10 && (!best || secs < best);
        if (better) { st.best[st.kind] = secs; T.save('drill', st); }
        stage.innerHTML = '<p class="vb-q">' + right + ' of 10 in ' + clock() + '</p>' + (better ? '<p class="soft">Your best time for all ten.</p>' : best ? '<p class="soft">Best time for all ten: ' + Math.floor(best / 60) + ':' + String(best % 60).padStart(2, '0') + '</p>' : '') +
          (wrong.length ? '<p class="soft dr-w">' + wrong.map(function (w) { return w.q.replace(/\.$/, '') + ': <b>' + w.a + '</b>'; }).join('<br>') + '</p>' : '') +
          '<div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button></div>';
        return;
      }
      var q = qs[at];
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of 10 · <span class="dr-t">' + clock() + '</span></p><p class="vb-q dr-q">' + q.q + '</p>' +
        '<form class="vb-f"><input class="vb-a" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" placeholder="' + (q.needSF ? 'e.g. 3.4 × 10^5' : q.unit ? 'in ' + q.unit : 'Your answer') + '"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn dr-ten" data-a="ten" title="Or press E">× 10^</button><button type="button" class="tl-btn" data-a="skip">Show me</button></div><p class="vb-r" aria-live="polite"></p></form>';
      var a = $('.vb-a', stage); if (!matchMedia('(hover: none)').matches) a.focus();
    }
    function shown(q) { return q.needSF ? sf(q.want, 4).replace(/<\/?sup>/g, function (t) { return t; }) : plainNum(q.want) + (q.unit ? ' ' + q.unit : ''); }
    function check(skip) {
      var q = qs[at], r = $('.vb-r', stage), got = skip ? null : answer($('.vb-a', stage).value.replace(new RegExp('\\s*' + (q.unit || '§').replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '\\s*$'), ''));
      if (!skip && !got) { r.textContent = 'Type a number' + (q.needSF ? ', like 3.4 x 10^5.' : '.'); return; }
      var ok = got && Math.abs(got.v - q.want) <= Math.abs(q.want) * 1e-6 + 1e-12;
      if (ok && q.needSF && !got.sf) { r.innerHTML = 'That’s the right number, but write it in standard form: a number from 1 to 10, times a power of 10.'; return; }
      if (ok) { right++; r.textContent = 'Right.'; }
      else { wrong.push({ q: q.q, a: shown(q) }); r.innerHTML = 'It’s <b>' + shown(q) + '</b>.'; }
      at++; $$('button, input', stage).forEach(function (b) { b.disabled = true; }); setTimeout(ask, ok ? 600 : 1800);
    }
    // E (or the × 10^ button) types " × 10^" where the cursor is
    function ten() {
      var a = $('.vb-a', stage); if (!a || a.disabled) return;
      var p = a.selectionStart == null ? a.value.length : a.selectionStart, q = a.selectionEnd == null ? p : a.selectionEnd, add = ' × 10^';
      if (/\s$/.test(a.value.slice(0, p))) add = add.trimStart();
      a.value = a.value.slice(0, p) + add + a.value.slice(q); a.focus(); a.setSelectionRange(p + add.length, p + add.length);
    }
    stage.addEventListener('keydown', function (e) { if (e.target.classList.contains('vb-a') && (e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); ten(); } });
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('[data-a=ten]')) e.preventDefault(); });   // keep the keyboard up on phones
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(false); });
    stage.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'ten') ten(); if (b.dataset.a === 'skip') check(true); if (b.dataset.a === 'again') start(); });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('drill', st); start(); });
    start();
    return function () { clearInterval(tick); };
  } });
  T.drill = { answer: answer, question: question, plainNum: plainNum, keyPoints: keyPoints };
})(window.JBR_TOOLS);
