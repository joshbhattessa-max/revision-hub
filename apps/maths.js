/* Apps for sums: scientific calculator and graph plotter (apps.js) */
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
})(window.JBR_TOOLS);
