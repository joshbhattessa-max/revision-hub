/* Tools for sums: scientific calculator, graph plotter, unit and SI prefix converter (tools.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // a decimal as a fraction, when it is close to a simple one
  function frac(v) {
    if (!isFinite(v) || v === Math.round(v)) return null;
    var s = v < 0 ? -1 : 1, x = Math.abs(v), h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (var i = 0; i < 20; i++) {
      var a = Math.floor(b), h2 = a * h1 + h0, k2 = a * k1 + k0;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      if (Math.abs(x - h1 / k1) < 1e-10 * x) break;
      b = 1 / (b - a);
    }
    if (k1 > 10000 || Math.abs(x - h1 / k1) > 1e-9 * Math.max(1, x)) return null;
    return (s < 0 ? '−' : '') + h1 + '/' + k1;
  }

  // ------------------------------------------------------------------ calculator
  T.def('calculator', { open: function (box) {
    var st = T.load('calc', { deg: true, hist: [] }), ans = st.hist.length ? st.hist[0].v : 0, showFrac = false;
    var KEYS = [
      ['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'], ['^', 'xʸ'], ['²', 'x²'], ['√(', '√'],
      ['asin(', 'sin⁻¹'], ['acos(', 'cos⁻¹'], ['atan(', 'tan⁻¹'], ['ln(', 'ln'], ['log(', 'log'], ['!', 'x!'],
      ['(', '('], [')', ')'], ['π', 'π'], ['e', 'e'], ['×10^', '×10ˣ'], ['Ans', 'Ans'],
      ['7', '7'], ['8', '8'], ['9', '9'], ['DEL', 'Del'], ['AC', 'AC'], ['%', '%'],
      ['4', '4'], ['5', '5'], ['6', '6'], ['×', '×'], ['÷', '÷'], ['S⇔D', 'S⇔D'],
      ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['−', '−'], ['abs(', '|x|'],
      ['0', '0'], ['.', '.'], ['=', '=']
    ];
    box.innerHTML = '<div class="calc">' +
      '<div class="tl-row">' + T.seg('ang', [['deg', 'Degrees'], ['rad', 'Radians']], st.deg ? 'deg' : 'rad') + '</div>' +
      '<input class="calc-in" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="Type a sum, e.g. 3sin(30)+2^5" aria-label="Sum">' +
      '<div class="calc-out" aria-live="polite"></div>' +
      '<div class="calc-keys">' + KEYS.map(function (k) { return '<button type="button" data-k="' + esc(k[0]) + '"' + (k[0] === '=' ? ' class="eq"' : '') + '>' + esc(k[1]) + '</button>'; }).join('') + '</div>' +
      '<h2 class="g">Earlier</h2><div class="calc-hist"></div></div>';
    var inp = $('.calc-in', box), out = $('.calc-out', box), hist = $('.calc-hist', box), last = null;
    function scope() { return { ans: ans, deg: st.deg }; }
    function preview() {
      showFrac = false;
      var s = inp.value.trim(); if (!s) { out.textContent = ''; out.classList.remove('bad'); return; }
      try { var v = T.compile(s.replace(/Ans/g, 'ans'))(scope()); last = v; out.textContent = '= ' + T.num(v); out.classList.remove('bad'); }
      catch (e) { last = null; out.textContent = ''; }
    }
    function equals() {
      var s = inp.value.trim(); if (!s) return;
      try {
        var v = T.compile(s.replace(/Ans/g, 'ans'))(scope());
        ans = v; st.hist.unshift({ s: s, v: v }); st.hist = st.hist.slice(0, 30); T.save('calc', st);
        out.textContent = '= ' + T.num(v); out.classList.remove('bad'); drawHist(); inp.value = ''; inp.placeholder = T.num(v);
      } catch (e) { out.textContent = e.message; out.classList.add('bad'); }
    }
    function drawHist() {
      hist.innerHTML = st.hist.length ? st.hist.map(function (h, i) { return '<button type="button" class="calc-h" data-h="' + i + '"><span>' + esc(h.s) + '</span><b>= ' + esc(T.num(h.v)) + '</b></button>'; }).join('')
        : '<p class="soft">Your sums show here.</p>';
    }
    function put(k) {
      var a = inp.selectionStart == null ? inp.value.length : inp.selectionStart, b = inp.selectionEnd == null ? a : inp.selectionEnd;
      inp.value = inp.value.slice(0, a) + k + inp.value.slice(b); var c = a + k.length; inp.setSelectionRange(c, c);
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'), h = e.target.closest('[data-h]');
      if (h) { inp.value = st.hist[+h.dataset.h].s; preview(); inp.focus(); return; }
      if (!b) return;
      var k = b.dataset.k;
      if (k === '=') equals();
      else if (k === 'AC') { inp.value = ''; out.textContent = ''; }
      else if (k === 'DEL') { var a = inp.selectionStart || inp.value.length; if (inp.selectionEnd > a) put(''); else { inp.value = inp.value.slice(0, a - 1) + inp.value.slice(a); inp.setSelectionRange(a - 1, a - 1); } preview(); }
      else if (k === 'S⇔D') {
        var v = inp.value.trim() ? last : ans; if (v == null) return;
        showFrac = !showFrac; var f = frac(v);
        out.textContent = '= ' + (showFrac && f ? f : T.num(v)); if (!f) showFrac = false;
      }
      else { if (!inp.value && /^[×÷+^²!%]/.test(k)) put('Ans'); put(k); preview(); }
      if (!matchMedia('(hover: none)').matches) inp.focus();
    });
    inp.addEventListener('input', preview);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); equals(); }
      if (e.key === 'Escape') { inp.value = ''; preview(); }
      if (e.key === 'ArrowUp' && st.hist.length) { e.preventDefault(); inp.value = st.hist[0].s; preview(); }
    });
    T.onSeg(box, function (k, v) { st.deg = v === 'deg'; T.save('calc', st); preview(); });
    drawHist();
    if (!matchMedia('(hover: none)').matches) inp.focus();
  } });

  // ------------------------------------------------------------------ graph plotter
  T.def('graph', { open: function (box) {
    var st = T.load('graph', { f: ['x^2 - 2', 'sin(x)', '', ''], view: null });
    var COL = ['var(--fg)', 'var(--red)', '#2a6fdb', '#1d9a55'];
    box.innerHTML = '<div class="gr">' +
      '<div class="gr-fs">' + st.f.map(function (f, i) { return '<label class="gr-f"><i style="background:' + COL[i] + '"></i>y =<input data-i="' + i + '" value="' + esc(f) + '" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="' + ['x^2 - 2', 'sin(x)', '2x + 1', '1/x'][i] + '" aria-label="Function ' + (i + 1) + '"><span class="gr-e"></span></label>'; }).join('') + '</div>' +
      '<div class="gr-wrap"><canvas class="gr-c" aria-label="Graph"></canvas><div class="gr-pt" aria-live="polite"></div></div>' +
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
      var r = wrap.getBoundingClientRect(); dpr = window.devicePixelRatio || 1; W = r.width; H = Math.max(260, Math.min(560, window.innerHeight * .6));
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
    window.addEventListener('resize', draw);
    return function () { mo.disconnect(); window.removeEventListener('resize', draw); };
  } });

  // ------------------------------------------------------------------ units
  // each unit: [name, symbol, how many of the base unit]
  var UNITS = {
    Length: [['metre', 'm', 1], ['kilometre', 'km', 1e3], ['centimetre', 'cm', 1e-2], ['millimetre', 'mm', 1e-3], ['micrometre', 'µm', 1e-6], ['nanometre', 'nm', 1e-9], ['mile', 'mi', 1609.344], ['yard', 'yd', .9144], ['foot', 'ft', .3048], ['inch', 'in', .0254], ['light year', 'ly', 9.4607e15]],
    Mass: [['kilogram', 'kg', 1], ['gram', 'g', 1e-3], ['milligram', 'mg', 1e-6], ['tonne', 't', 1e3], ['pound', 'lb', .45359237], ['ounce', 'oz', .028349523], ['stone', 'st', 6.35029318]],
    Time: [['second', 's', 1], ['millisecond', 'ms', 1e-3], ['minute', 'min', 60], ['hour', 'h', 3600], ['day', 'day', 86400], ['week', 'week', 604800], ['year', 'yr', 31557600]],
    Area: [['square metre', 'm²', 1], ['square kilometre', 'km²', 1e6], ['square centimetre', 'cm²', 1e-4], ['square millimetre', 'mm²', 1e-6], ['hectare', 'ha', 1e4], ['acre', 'acre', 4046.8564224]],
    Volume: [['cubic metre', 'm³', 1], ['cubic decimetre (litre)', 'dm³', 1e-3], ['cubic centimetre (millilitre)', 'cm³', 1e-6], ['litre', 'l', 1e-3], ['millilitre', 'ml', 1e-6], ['pint', 'pt', 5.6826125e-4], ['gallon', 'gal', 4.54609e-3]],
    Speed: [['metres per second', 'm/s', 1], ['kilometres per hour', 'km/h', 1 / 3.6], ['miles per hour', 'mph', .44704], ['knot', 'kn', .514444]],
    Energy: [['joule', 'J', 1], ['kilojoule', 'kJ', 1e3], ['megajoule', 'MJ', 1e6], ['kilowatt hour', 'kWh', 3.6e6], ['calorie', 'cal', 4.184], ['kilocalorie', 'kcal', 4184], ['electronvolt', 'eV', 1.602176634e-19]],
    Power: [['watt', 'W', 1], ['kilowatt', 'kW', 1e3], ['megawatt', 'MW', 1e6], ['horsepower', 'hp', 745.7]],
    Pressure: [['pascal', 'Pa', 1], ['kilopascal', 'kPa', 1e3], ['bar', 'bar', 1e5], ['atmosphere', 'atm', 101325], ['millimetre of mercury', 'mmHg', 133.322], ['newton per square metre', 'N/m²', 1], ['newton per square centimetre', 'N/cm²', 1e4]],
    'Amount of data': [['byte', 'B', 1], ['bit', 'bit', .125], ['kilobyte', 'KB', 1e3], ['megabyte', 'MB', 1e6], ['gigabyte', 'GB', 1e9], ['terabyte', 'TB', 1e12], ['kibibyte', 'KiB', 1024], ['mebibyte', 'MiB', 1048576], ['gibibyte', 'GiB', 1073741824]],
    Temperature: [['degree Celsius', '°C'], ['kelvin', 'K'], ['degree Fahrenheit', '°F']],
    Concentration: [['grams per cubic decimetre', 'g/dm³', 1], ['grams per cubic centimetre', 'g/cm³', 1e3], ['kilograms per cubic metre', 'kg/m³', 1]]
  };
  var PREFIX = [['tera', 'T', 12], ['giga', 'G', 9], ['mega', 'M', 6], ['kilo', 'k', 3], ['hecto', 'h', 2], ['deca', 'da', 1], ['(none)', '', 0], ['deci', 'd', -1], ['centi', 'c', -2], ['milli', 'm', -3], ['micro', 'µ', -6], ['nano', 'n', -9], ['pico', 'p', -12]];
  function toK(v, u) { return u === '°C' ? v + 273.15 : u === '°F' ? (v - 32) * 5 / 9 + 273.15 : v; }
  function fromK(v, u) { return u === '°C' ? v - 273.15 : u === '°F' ? (v - 273.15) * 9 / 5 + 32 : v; }
  T.def('units', { open: function (box) {
    var st = T.load('units', { kind: 'Length', v: '1', from: 0 }), kinds = Object.keys(UNITS).concat(['SI prefixes']);
    box.innerHTML = '<div class="tl-row tl-wrap">' + T.seg('kind', kinds.map(function (k) { return [k, k]; }), st.kind) + '</div><div class="un"></div>';
    var area = $('.un', box);
    function draw() {
      var pre = st.kind === 'SI prefixes', list = pre ? PREFIX.map(function (p) { return [p[0], p[1] || '–', p[2]]; }) : UNITS[st.kind];
      if (st.from >= list.length) st.from = pre ? 6 : 0;
      area.innerHTML = '<div class="un-in"><input inputmode="decimal" class="un-v" value="' + esc(st.v) + '" aria-label="Amount">' +
        '<select class="un-from" aria-label="From">' + list.map(function (u, i) { return '<option value="' + i + '"' + (i === st.from ? ' selected' : '') + '>' + esc(u[0] + ' (' + u[1] + ')') + '</option>'; }).join('') + '</select></div>' +
        '<table class="tl-table un-out"><tbody></tbody></table>' +
        (pre ? '<p class="soft tl-note">So 1 kilo- unit is 10³ of the unit, and 1 milli- unit is 10⁻³ of it.</p>' : st.kind === 'Volume' ? '<p class="soft tl-note">1 dm³ is 1 litre and 1 cm³ is 1 ml.</p>' : '');
      calc();
    }
    function calc() {
      var pre = st.kind === 'SI prefixes', raw = String(st.v).replace(/,/g, '').trim(), v;
      try { v = raw ? T.compile(raw)({}) : NaN; } catch (e) { v = NaN; }
      var tb = $('.un-out tbody', area);
      if (pre) {
        tb.innerHTML = PREFIX.map(function (p, i) {
          var x = v * Math.pow(10, PREFIX[st.from][2] - p[2]);
          return '<tr' + (i === st.from ? ' class="on"' : '') + '><td class="tl-num">' + (isNaN(v) ? '' : esc(T.num(x))) + '</td><td>' + esc(p[1] || '(unit)') + '</td><td class="soft">' + esc(p[0]) + ' · 10' + sup(p[2]) + '</td></tr>';
        }).join('');
        return;
      }
      var list = UNITS[st.kind], f = list[st.from], base = st.kind === 'Temperature' ? toK(v, f[1]) : v * f[2];
      tb.innerHTML = list.map(function (u, i) {
        var x = st.kind === 'Temperature' ? fromK(base, u[1]) : base / u[2];
        return '<tr' + (i === st.from ? ' class="on"' : '') + '><td class="tl-num">' + (isNaN(v) ? '' : esc(T.num(x))) + '</td><td>' + esc(u[1]) + '</td><td class="soft">' + esc(u[0]) + '</td></tr>';
      }).join('');
    }
    function sup(n) { return String(n).split('').map(function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] || (c === '-' ? '⁻' : c); }).join(''); }
    T.onSeg(box, function (k, v) { st.kind = v; st.from = v === 'SI prefixes' ? 6 : 0; T.save('units', st); draw(); });
    area.addEventListener('input', function (e) { if (e.target.classList.contains('un-v')) { st.v = e.target.value; T.save('units', st); calc(); } });
    area.addEventListener('change', function (e) { if (e.target.classList.contains('un-from')) { st.from = +e.target.value; T.save('units', st); calc(); } });
    draw();
  } });
})(window.JBR_TOOLS);
