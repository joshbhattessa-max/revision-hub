/* Apps for sums: scientific calculator, graph plotter, graph sketcher, units and standard form drill (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ scientific calculator: Desmos's, in a frame (as on the subject sites); no account or key needed
  T.def('calculator', { open: function (box) {
    box.innerHTML = '<div class="dz"><iframe class="dz-f" data-fill="300" src="https://www.desmos.com/scientific?lang=en-GB" title="Desmos scientific calculator" allow="clipboard-write" referrerpolicy="no-referrer"></iframe></div>' +
      '<p class="soft tl-note">The calculator is Desmos’s. It needs an internet connection.</p>';
  } });

  // ------------------------------------------------------------------ graph plotter
  T.def('graph', { open: function (box) {
    var st = T.load('graph', { f: ['x^2 - 2', 'sin(x)', '', ''], view: null });
    var COL = ['var(--fg)', 'var(--red)', '#2a6fdb', '#1d9a55'];
    box.innerHTML = '<div class="gr">' +
      '<div class="gr-fs">' + st.f.map(function (f, i) { return '<label class="gr-f"><i style="background:' + COL[i] + '"></i>y =<input data-i="' + i + '" value="' + esc(f) + '" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="' + ['x^2 - 2', 'sin(x)', '2x + 1', '1/x'][i] + '" aria-label="Function ' + (i + 1) + '"><span class="gr-e"></span></label>'; }).join('') + '</div>' +
      '<div class="gr-wrap"><canvas class="gr-c" data-fill="220" aria-label="Graph"></canvas><div class="gr-pt" aria-live="polite"></div></div>' +
      '<div class="tl-acts"><button type="button" class="tl-btn" data-a="in">Zoom in</button><button type="button" class="tl-btn" data-a="out">Zoom out</button><button type="button" class="tl-btn" data-a="home">Back to the middle</button><span class="soft">Drag to move, scroll or pinch to zoom. Angles are in radians.</span></div></div>';
    var cv = $('.gr-c', box), wrap = $('.gr-wrap', box), pt = $('.gr-pt', box), ctx = cv.getContext('2d'), fns = [], W = 0, H = 0, dpr = 1;
    var v = st.view || { cx: 0, cy: 0, s: 40 };   // the middle, and pixels for each unit
    function compileAll() {
      fns = st.f.map(function (s, i) {
        var e = $$('.gr-e', box)[i];
        if (!s.trim()) { e.textContent = ''; return null; }
        try { var f = T.compile(s.replace(/^\s*y\s*=/, '')); f({ x: 1 }); e.textContent = ''; return f; } catch (er) { e.textContent = er.message; return null; }
      });
    }
    function colour(c) { return c.indexOf('var(') === 0 ? getComputedStyle(box).getPropertyValue(c.slice(4, -1)).trim() || '#000' : c; }
    function step() { var raw = 70 / v.s, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
    function sx(x) { return W / 2 + (x - v.cx) * v.s; } function sy(y) { return H / 2 - (y - v.cy) * v.s; }
    function draw() {
      var r = wrap.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width; H = +cv.dataset.fillH || Math.max(260, Math.min(560, window.innerHeight * .6));
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var fg = colour('var(--fg)'), mid = colour('var(--mid)');
      ctx.clearRect(0, 0, W, H);
      var g = step(), x0 = v.cx - W / 2 / v.s, x1 = v.cx + W / 2 / v.s, y0 = v.cy - H / 2 / v.s, y1 = v.cy + H / 2 / v.s;
      ctx.lineWidth = 1; ctx.strokeStyle = mid; ctx.globalAlpha = .25; ctx.beginPath();
      for (var gx = Math.ceil(x0 / g) * g; gx <= x1; gx += g) { ctx.moveTo(Math.round(sx(gx)) + .5, 0); ctx.lineTo(Math.round(sx(gx)) + .5, H); }
      for (var gy = Math.ceil(y0 / g) * g; gy <= y1; gy += g) { ctx.moveTo(0, Math.round(sy(gy)) + .5); ctx.lineTo(W, Math.round(sy(gy)) + .5); }
      ctx.stroke(); ctx.globalAlpha = 1;
      // axes and their numbers
      ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.beginPath();
      var ax = Math.min(Math.max(sx(0), 0), W), ay = Math.min(Math.max(sy(0), 0), H);
      ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.stroke();
      ctx.fillStyle = mid; ctx.font = '500 11px "Inter Tight", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      function lab(n) { return T.num(+n.toPrecision(6)).replace(' × 10^', 'e'); }
      for (gx = Math.ceil(x0 / g) * g; gx <= x1; gx += g) if (Math.abs(gx) > g / 2) ctx.fillText(lab(gx), sx(gx), Math.min(ay + 4, H - 14));
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (gy = Math.ceil(y0 / g) * g; gy <= y1; gy += g) if (Math.abs(gy) > g / 2) ctx.fillText(lab(gy), Math.max(ax - 4, 28), sy(gy));
      // the curves: one point a pixel, broken where they jump off the page or aren't defined
      fns.forEach(function (f, i) {
        if (!f) return;
        ctx.strokeStyle = colour(COL[i]); ctx.lineWidth = 2.2; ctx.beginPath();
        var pen = false, py = null;
        for (var px = 0; px <= W; px += .5) {
          var x = v.cx + (px - W / 2) / v.s, y;
          try { y = f({ x: x }); } catch (e) { y = NaN; }
          var Y = sy(y);
          if (!isFinite(Y) || (py != null && Math.abs(Y - py) > H * 2)) { pen = false; py = isFinite(Y) ? Y : null; continue; }
          Y = Math.max(-H, Math.min(2 * H, Y));
          if (pen) ctx.lineTo(px, Y); else { ctx.moveTo(px, Y); pen = true; }
          py = Y;
        }
        ctx.stroke();
      });
      st.view = v; T.save('graph', st);
    }
    function zoom(k, px, py) {
      px = px == null ? W / 2 : px; py = py == null ? H / 2 : py;
      var x = v.cx + (px - W / 2) / v.s, y = v.cy - (py - H / 2) / v.s;
      v.s = Math.max(.5, Math.min(5e5, v.s * k)); v.cx = x - (px - W / 2) / v.s; v.cy = y + (py - H / 2) / v.s; draw();
    }
    // dragging (and pinching with two fingers)
    var ptrs = {}, lastD = 0;
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.offsetX, y: e.offsetY }; });
    cv.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId], ids = Object.keys(ptrs);
      if (!p) {
        var x = v.cx + (e.offsetX - W / 2) / v.s, list = fns.map(function (f, i) { if (!f) return ''; try { var y = f({ x: x }); return isFinite(y) ? '<span style="color:' + COL[i] + '">y = ' + esc(T.num(y, 5)) + '</span>' : ''; } catch (er) { return ''; } }).join(' ');
        pt.innerHTML = 'x = ' + esc(T.num(x, 5)) + ' ' + list; return;
      }
      if (ids.length === 2) {
        var o = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]], d = Math.hypot(e.offsetX - o.x, e.offsetY - o.y);
        if (lastD) zoom(d / lastD, (e.offsetX + o.x) / 2, (e.offsetY + o.y) / 2); lastD = d;
      } else { v.cx -= (e.offsetX - p.x) / v.s; v.cy += (e.offsetY - p.y) / v.s; draw(); }
      ptrs[e.pointerId] = { x: e.offsetX, y: e.offsetY };
    });
    function up(e) { delete ptrs[e.pointerId]; lastD = 0; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0015), e.offsetX, e.offsetY); }, { passive: false });
    box.addEventListener('input', function (e) { var i = e.target.dataset.i; if (i == null) return; st.f[+i] = e.target.value; compileAll(); draw(); });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'in') zoom(1.5); if (a.dataset.a === 'out') zoom(1 / 1.5);
      if (a.dataset.a === 'home') { v = { cx: 0, cy: 0, s: 40 }; draw(); }
    });
    compileAll(); draw();
    var mo = new MutationObserver(draw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', draw); cv.addEventListener('fill', draw);
    return function () { mo.disconnect(); window.removeEventListener('resize', draw); };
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
  T.def('sketch', { open: function (box) {
    var st = T.load('sketch', { f: 'x^3 - 3x' });
    box.innerHTML = '<div class="sk"><label class="gr-f sk-f">y =<input class="sk-in" value="' + esc(st.f) + '" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="y equals"></label>' +
      '<p class="cj-common soft sk-ex"></p><span class="gr-e soft"></span>' +
      '<div class="gr-wrap"><canvas class="gr-c sk-c" data-fill="220" aria-label="The curve"></canvas></div><div class="sk-pts" aria-live="polite"></div></div>';
    var EX = ['x^2 - 4', 'x^2 - 6x + 5', 'x^3 - 3x', '(x - 1)^2', '2x + 1', '1/x', 'sin(x)', 'x^4 - 4x^2'];
    $('.sk-ex', box).innerHTML = EX.map(function (e) { return '<button type="button" class="tl-word" data-e="' + esc(e) + '">' + esc(e) + '</button>'; }).join(' ');
    var cv = $('.sk-c', box), wrap = $('.gr-wrap', box), ctx = cv.getContext('2d'), list = $('.sk-pts', box), err = $('.gr-e', box);
    var f = null, K = null, view = null, raf = 0, W = 0, H = 0, CALM = matchMedia('(prefers-reduced-motion: reduce)');
    function colour(c) { return getComputedStyle(box).getPropertyValue(c).trim() || '#000'; }
    function step(range, px) { var raw = range / px * 70, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; }
    function plan() {
      K = keyPoints(f, -20, 20);
      var pts = K.roots.concat(K.turns, K.yint ? [K.yint] : []).filter(function (p) { return Math.abs(p.x) <= 12; });
      // just wide enough to show every key point with room either side
      var xs = pts.map(function (p) { return p.x; }), x0 = xs.length ? Math.min.apply(null, xs) : -5, x1 = xs.length ? Math.max.apply(null, xs) : 5;
      if (x1 - x0 < 2) { var mx = (x0 + x1) / 2; x0 = mx - 1; x1 = mx + 1; }
      var pad = Math.max(1, (x1 - x0) * .35); x0 -= pad; x1 += pad;
      var ys = [];
      for (var i = 0; i <= 400; i++) { var y = K.F(x0 + (x1 - x0) * i / 400); if (isFinite(y)) ys.push(y); }
      ys.sort(function (a, b) { return a - b; });
      var lo = ys.length ? ys[Math.floor(ys.length * .12)] : -5, hi = ys.length ? ys[Math.ceil(ys.length * .88) - 1] : 5;
      pts.forEach(function (p) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); });
      lo = Math.min(lo, 0); hi = Math.max(hi, 0);
      if (hi - lo < 1) { hi += .5; lo -= .5; }
      var py = (hi - lo) * .2; view = { x0: x0, x1: x1, y0: lo - py, y1: hi + py };
      K.shown = { roots: K.roots.filter(inView), turns: K.turns.filter(inView), yint: K.yint && inView(K.yint) ? K.yint : null };
      function inView(p) { return p.x >= view.x0 && p.x <= view.x1 && p.y >= view.y0 && p.y <= view.y1; }
    }
    function sx(x) { return (x - view.x0) / (view.x1 - view.x0) * W; } function sy(y) { return H - (y - view.y0) / (view.y1 - view.y0) * H; }
    function frame(p, dots) {   // p: how much of the curve, 0 to 1; dots: how far the points have come in
      var r = wrap.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; W = r.width; H = +cv.dataset.fillH || 300;
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var fg = colour('--fg'), mid = colour('--mid'), red = colour('--red') || '#d33';
      ctx.clearRect(0, 0, W, H);
      if (!f || !view) return;
      var gx = step(view.x1 - view.x0, W), gy = step(view.y1 - view.y0, H), x, y;
      ctx.strokeStyle = mid; ctx.globalAlpha = .22; ctx.lineWidth = 1; ctx.beginPath();
      for (x = Math.ceil(view.x0 / gx) * gx; x <= view.x1; x += gx) { ctx.moveTo(Math.round(sx(x)) + .5, 0); ctx.lineTo(Math.round(sx(x)) + .5, H); }
      for (y = Math.ceil(view.y0 / gy) * gy; y <= view.y1; y += gy) { ctx.moveTo(0, Math.round(sy(y)) + .5); ctx.lineTo(W, Math.round(sy(y)) + .5); }
      ctx.stroke(); ctx.globalAlpha = 1;
      var ax = sx(0), ay = sy(0);
      ctx.strokeStyle = fg; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, H); ctx.moveTo(0, ay); ctx.lineTo(W, ay); ctx.stroke();
      ctx.fillStyle = mid; ctx.font = '500 11px "Inter Tight", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (x = Math.ceil(view.x0 / gx) * gx; x <= view.x1; x += gx) if (Math.abs(x) > gx / 2) ctx.fillText(nice(x), sx(x), Math.min(Math.max(ay + 4, 2), H - 14));
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (y = Math.ceil(view.y0 / gy) * gy; y <= view.y1; y += gy) if (Math.abs(y) > gy / 2) ctx.fillText(nice(y), Math.min(Math.max(ax - 5, 26), W - 4), sy(y));
      // the curve, as far as it has got
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * p, H); ctx.clip();
      ctx.strokeStyle = fg; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
      var pen = false, prev = null;
      for (var X = 0; X <= W; X += .5) {
        y = K.F(view.x0 + X / W * (view.x1 - view.x0)); var Y = sy(y);
        if (!isFinite(Y) || (prev != null && Math.abs(Y - prev) > H * 1.5)) { pen = false; prev = isFinite(Y) ? Y : null; continue; }
        Y = Math.max(-H, Math.min(2 * H, Y));
        if (pen) ctx.lineTo(X, Y); else { ctx.moveTo(X, Y); pen = true; } prev = Y;
      }
      ctx.stroke(); ctx.restore();
      // then the key points, one after another, each growing from nothing with its coordinates
      var all = pts();
      all.forEach(function (q, i) {
        var t = Math.max(0, Math.min(1, dots * all.length - i)); if (!t) return;
        var e = 1 - Math.pow(1 - t, 3), X = sx(q.x), Y = sy(q.y);
        ctx.globalAlpha = e; ctx.fillStyle = q.c === 't' ? red : fg;
        ctx.beginPath(); ctx.arc(X, Y, 4.5 * e, 0, 7); ctx.fill();
        ctx.font = '500 12px "Inter Tight", sans-serif'; ctx.textAlign = X > W - 90 ? 'right' : 'left'; ctx.textBaseline = q.c === 't' && !q.max ? 'top' : 'bottom';
        ctx.fillText('(' + nice(q.x) + ', ' + nice(q.y) + ')', X + (X > W - 90 ? -8 : 8), Y + (q.c === 't' && !q.max ? 6 : -6));
        ctx.globalAlpha = 1;
      });
    }
    function pts() {
      if (!K || !K.shown) return [];
      return K.shown.roots.map(function (p) { return { x: p.x, y: 0, c: 'r' }; })
        .concat(K.shown.yint && !K.shown.roots.some(function (p) { return Math.abs(p.x) < 1e-6; }) ? [{ x: 0, y: K.shown.yint.y, c: 'y' }] : [])
        .concat(K.shown.turns.filter(function (p) { return !(Math.abs(p.x) < 1e-6 && K.shown.yint); }).map(function (p) { return { x: p.x, y: p.y, c: 't', max: p.max }; }))
        .sort(function (a, b) { return a.x - b.x; });
    }
    function words() {
      if (!K) { list.innerHTML = ''; return; }
      var s = K.shown, row = function (name, v) { return '<p><span class="soft">' + name + '</span> ' + v + '</p>'; };
      list.innerHTML = row('Roots (crosses the x-axis)', s.roots.length ? s.roots.map(function (p) { return 'x = ' + nice(p.x); }).join(', ') : 'none here') +
        row('Crosses the y-axis', s.yint ? '(0, ' + nice(s.yint.y) + ')' : 'doesn’t') +
        row('Turning points', s.turns.length ? s.turns.map(function (p) { return (p.max ? 'maximum' : 'minimum') + ' (' + nice(p.x) + ', ' + nice(p.y) + ')'; }).join(', ') : 'none');
    }
    function play() {
      cancelAnimationFrame(raf);
      if (!f) { frame(0, 0); words(); return; }
      plan(); words();
      if (CALM.matches) { frame(1, 1); return; }
      var t0 = performance.now(), n = pts().length;
      (function tick(now) {
        var t = (now - t0) / 1000, p = Math.min(1, t / 1.6), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        var d = n ? Math.max(0, Math.min(1, (t - 1.7) / (.35 * n))) : 1;
        frame(e, d);
        if (p < 1 || d < 1) raf = requestAnimationFrame(tick);
      })(t0);
    }
    function read() {
      var s = $('.sk-in', box).value.trim();
      if (!s) { f = null; err.textContent = ''; play(); return; }
      try { var g = T.compile(s.replace(/^\s*y\s*=/, '')); g({ x: 1.234 }); f = g; err.textContent = ''; } catch (e) { err.textContent = e.message; return; }
      play();
    }
    var tm = 0;
    $('.sk-in', box).addEventListener('input', function (e) { st.f = e.target.value; T.save('sketch', st); clearTimeout(tm); tm = setTimeout(read, 700); });
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-e]'); if (!b) return; $('.sk-in', box).value = st.f = b.dataset.e; T.save('sketch', st); read(); });
    function again() { if (!raf) frame(1, 1); }
    cv.addEventListener('fill', function () { cancelAnimationFrame(raf); raf = 0; frame(1, 1); });
    window.addEventListener('resize', again);
    read();
    return function () { cancelAnimationFrame(raf); window.removeEventListener('resize', again); };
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
        '<form class="vb-f"><input class="vb-a" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" placeholder="' + (q.needSF ? 'e.g. 3.4 x 10^5' : q.unit ? 'in ' + q.unit : 'Your answer') + '"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-a="skip">Show me</button></div><p class="vb-r" aria-live="polite"></p></form>';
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
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(false); });
    stage.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'skip') check(true); if (b.dataset.a === 'again') start(); });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('drill', st); start(); });
    start();
    return function () { clearInterval(tick); };
  } });
  T.drill = { answer: answer, question: question, plainNum: plainNum, keyPoints: keyPoints };
})(window.JBR_TOOLS);
