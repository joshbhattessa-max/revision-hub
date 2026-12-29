/* Graph practice and paper templates (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ the tasks: the graphs and diagrams exams ask you to draw
  // ax: [min, max, step between numbered lines, small squares in each step, label]; ans: what the answer draws; pts: points to plot;
  // mark: true when it can be checked against the answer (it has real numbers), false for a sketch to compare by eye
  function sm(pts) { return { smooth: pts }; }
  var TASKS = [
    { s: 'Maths', n: 'Straight line', q: 'Draw the graph of y = 2x − 1 for values of x from −3 to 3.', ax: { x: [-3, 3, 1, 5, 'x'], y: [-7, 5, 1, 5, 'y'] }, ans: [{ f: function (x) { return 2 * x - 1; }, a: -3, b: 3 }], mark: true,
      notes: ['Work out at least three points first: x = 0 gives y = −1, x = 3 gives y = 5.', 'Use a ruler: one straight line through all the points.', 'Draw it across the whole range, from x = −3 to x = 3.'] },
    { s: 'Maths', n: 'Line from an equation', q: 'Draw the graph of 3x + 2y = 6 for values of x from −2 to 4.', ax: { x: [-2, 4, 1, 5, 'x'], y: [-3, 6, 1, 5, 'y'] }, ans: [{ f: function (x) { return 3 - 1.5 * x; }, a: -2, b: 4 }], mark: true,
      notes: ['Find where it crosses the axes: x = 0 gives y = 3, y = 0 gives x = 2.', 'Or rearrange to y = 3 − 1.5x.', 'One straight ruled line.'] },
    { s: 'Maths', n: 'Quadratic', q: 'Draw the graph of y = x² − 2x − 3 for values of x from −2 to 4.', table: { h: ['x', -2, -1, 0, 1, 2, 3, 4], r: ['y', 5, 0, -3, -4, -3, 0, 5] }, ax: { x: [-2, 4, 1, 5, 'x'], y: [-5, 6, 1, 5, 'y'] },
      ans: [{ f: function (x) { return x * x - 2 * x - 3; }, a: -2, b: 4 }], pts: [[-2, 5], [-1, 0], [0, -3], [1, -4], [2, -3], [3, 0], [4, 5]], mark: true,
      notes: ['Plot every point from the table, then join them with one smooth curve, freehand, not with a ruler.', 'The bottom is rounded at (1, −4), not a sharp point, and it’s symmetrical about x = 1.', 'The roots are where it crosses the x-axis: x = −1 and x = 3.'] },
    { s: 'Maths', n: 'Cubic', q: 'Draw the graph of y = x³ − 4x for values of x from −2.5 to 2.5.', table: { h: ['x', -2.5, -2, -1, 0, 1, 2, 2.5], r: ['y', -5.6, 0, 3, 0, -3, 0, 5.6] }, ax: { x: [-3, 3, 1, 5, 'x'], y: [-6, 6, 1, 5, 'y'] },
      ans: [{ f: function (x) { return x * x * x - 4 * x; }, a: -2.5, b: 2.5 }], pts: [[-2.5, -5.625], [-2, 0], [-1, 3], [0, 0], [1, -3], [2, 0], [2.5, 5.625]], mark: true,
      notes: ['A positive cubic rises, falls, then rises again.', 'It crosses the x-axis three times: x = −2, 0 and 2.', 'Turning points are smooth and rounded.'] },
    { s: 'Maths', n: 'Reciprocal', q: 'Draw the graph of y = 4/x for values of x from −4 to 4 (x ≠ 0).', ax: { x: [-4, 4, 1, 5, 'x'], y: [-8, 8, 2, 4, 'y'] },
      ans: [{ f: function (x) { return 4 / x; }, a: -4, b: -0.5 }, { f: function (x) { return 4 / x; }, a: 0.5, b: 4 }], mark: true,
      notes: ['Two separate curves, one in each opposite corner.', 'They get closer and closer to the axes but never touch them.', 'Don’t join the two parts across x = 0.'] },
    { s: 'Maths', n: 'Exponential', q: 'Draw the graph of y = 2ˣ for values of x from −2 to 4.', ax: { x: [-2, 4, 1, 5, 'x'], y: [0, 16, 2, 4, 'y'] }, ans: [{ f: function (x) { return Math.pow(2, x); }, a: -2, b: 4 }], mark: true,
      notes: ['It crosses the y-axis at (0, 1).', 'It never goes below the x-axis, however far left.', 'It gets steeper and steeper as x increases.'] },
    { s: 'Maths', n: 'Sine graph', q: 'Sketch the graph of y = sin x for 0° ≤ x ≤ 360°.', ax: { x: [0, 360, 90, 3, 'x (degrees)'], y: [-1.5, 1.5, .5, 5, 'y'] }, ans: [{ f: function (x) { return Math.sin(x * Math.PI / 180); }, a: 0, b: 360 }], mark: true,
      notes: ['It starts at (0, 0), peaks at (90, 1), crosses at 180, dips to (270, −1) and ends at (360, 0).', 'Smooth waves, rounded at the top and bottom.'] },
    { s: 'Maths', n: 'Distance–time', q: 'Sam cycles 6 km from home in 20 minutes, stops for 10 minutes, then cycles home in 30 minutes. Draw a distance–time graph.', ax: { x: [0, 60, 10, 5, 'Time (minutes)'], y: [0, 8, 1, 5, 'Distance from home (km)'] },
      ans: [{ line: [[0, 0], [20, 6], [30, 6], [60, 0]] }], mark: true,
      notes: ['Straight lines: steady speeds.', 'A flat line means stopped.', 'Coming home, the line goes back down to 0.'] },
    { s: 'Maths', n: 'Scatter graph', q: 'Plot the points, then draw a line of best fit.', table: { h: ['Hours revised', 1, 2, 3, 4, 5, 6, 7, 8], r: ['Score', 22, 30, 33, 41, 46, 50, 58, 63] }, ax: { x: [0, 10, 1, 5, 'Hours revised'], y: [0, 80, 10, 5, 'Score'] },
      pts: [[1, 22], [2, 30], [3, 33], [4, 41], [5, 46], [6, 50], [7, 58], [8, 63]], ans: [{ fit: true }], mark: true, plot: true,
      notes: ['Plot each point as a small cross.', 'The line of best fit is one ruled straight line, with about as many points above it as below.', 'It doesn’t have to go through (0, 0) or through any of the points.'] },
    { s: 'Maths', n: 'Cumulative frequency', q: 'Plot the cumulative frequencies and draw a cumulative frequency curve.', table: { h: ['Time (min) up to', 10, 20, 30, 40, 50, 60], r: ['Cumulative frequency', 4, 14, 32, 48, 56, 60] }, ax: { x: [0, 60, 10, 5, 'Time (minutes)'], y: [0, 60, 10, 5, 'Cumulative frequency'] },
      pts: [[0, 0], [10, 4], [20, 14], [30, 32], [40, 48], [50, 56], [60, 60]], ans: [sm([[0, 0], [10, 4], [20, 14], [30, 32], [40, 48], [50, 56], [60, 60]])], mark: true, plot: true,
      notes: ['Plot each point at the END of its class (upper class boundary).', 'Start from 0 at the bottom of the first class.', 'Join with a smooth S-shaped curve, or straight lines if the question says.'] },
    { s: 'Physics', n: 'Velocity–time', q: 'A car accelerates from rest to 12 m/s in 4 s, travels at a steady speed for 6 s, then slows down to rest in 2 s. Draw a velocity–time graph.', ax: { x: [0, 14, 2, 4, 'Time (s)'], y: [0, 14, 2, 4, 'Velocity (m/s)'] },
      ans: [{ line: [[0, 0], [4, 12], [10, 12], [12, 0]] }], mark: true,
      notes: ['The gradient is the acceleration: steeper means faster speeding up.', 'Flat means steady speed (not stopped: that’s a distance–time graph).', 'The area underneath is the distance travelled.'] },
    { s: 'Physics', n: 'Force–extension', q: 'Sketch the force–extension graph for a spring stretched past its limit of proportionality.', ax: { x: [0, 10, 2, 5, 'Extension'], y: [0, 10, 2, 5, 'Force'], bare: true },
      ans: [sm([[0, 0], [2, 2.4], [4, 4.8], [5.5, 6.6], [7, 7.6], [8.5, 8.2], [10, 8.6]])], mark: false,
      notes: ['A straight line through the origin first: extension is proportional to force (Hooke’s law).', 'Then it curves: past the limit of proportionality.', 'Force is often on the x-axis instead in exams: read the axes.'] },
    { s: 'Physics', n: 'I–V: resistor', q: 'Sketch the current–potential difference graph for a resistor at constant temperature.', ax: { x: [-5, 5, 1, 5, 'Potential difference (V)'], y: [-5, 5, 1, 5, 'Current (A)'], bare: true },
      ans: [{ f: function (x) { return .8 * x; }, a: -5, b: 5 }], mark: false,
      notes: ['A straight line through the origin.', 'It goes into the bottom-left too: reversing the p.d. reverses the current.', 'Steeper line = lower resistance.'] },
    { s: 'Physics', n: 'I–V: filament lamp', q: 'Sketch the current–potential difference graph for a filament lamp.', ax: { x: [-5, 5, 1, 5, 'Potential difference (V)'], y: [-5, 5, 1, 5, 'Current (A)'], bare: true },
      ans: [{ f: function (x) { return 3.6 * Math.tanh(x / 2.2); }, a: -5, b: 5 }], mark: false,
      notes: ['An S-shape through the origin.', 'It flattens out: the filament gets hotter and its resistance goes up.', 'Same shape upside down for negative p.d.'] },
    { s: 'Physics', n: 'I–V: diode', q: 'Sketch the current–potential difference graph for a diode.', ax: { x: [-5, 5, 1, 5, 'Potential difference (V)'], y: [-5, 5, 1, 5, 'Current (A)'], bare: true },
      ans: [{ f: function (x) { return x < .6 ? 0 : Math.min(5, Math.pow(x - .6, 2) * 3); }, a: -5, b: 1.9 }], mark: false,
      notes: ['Flat along the axis for negative p.d.: no current flows backwards (very high resistance).', 'Current rises steeply once the p.d. passes about 0.6 V.'] },
    { s: 'Physics', n: 'Radioactive decay', q: 'A sample has an activity of 800 Bq. Its half-life is 2 hours. Draw a graph of activity from 0 to 8 hours.', ax: { x: [0, 8, 1, 5, 'Time (hours)'], y: [0, 900, 100, 5, 'Activity (Bq)'] },
      pts: [[0, 800], [2, 400], [4, 200], [6, 100], [8, 50]], ans: [{ f: function (x) { return 800 * Math.pow(.5, x / 2); }, a: 0, b: 8 }], mark: true,
      notes: ['Halve it every half-life: 800, 400, 200, 100, 50.', 'A smooth curve that gets flatter, never reaching zero.'] },
    { s: 'Physics', n: 'Heating curve', q: 'Ice at −20 °C is heated steadily until it is steam at 120 °C. Sketch a graph of temperature against time.', ax: { x: [0, 10, 1, 5, 'Time'], y: [-40, 140, 20, 4, 'Temperature (°C)'], xbare: true },
      ans: [{ line: [[0, -20], [1, 0], [3, 0], [6, 100], [8.5, 100], [9.5, 120]] }], mark: false,
      notes: ['Two flat parts: melting at 0 °C and boiling at 100 °C.', 'While it’s flat, the energy breaks bonds instead of raising the temperature.', 'Boiling takes longer than melting.'] },
    { s: 'Chemistry', n: 'Rate of reaction', q: 'Magnesium reacts with acid. Sketch how the volume of gas collected changes with time, if 60 cm³ is made in total.', ax: { x: [0, 6, 1, 5, 'Time (minutes)'], y: [0, 70, 10, 5, 'Volume of gas (cm³)'] },
      ans: [{ f: function (x) { return 60 * (1 - Math.exp(-x / .9)); }, a: 0, b: 6 }], mark: false,
      notes: ['Starts at 0 and is steepest at the start: the reaction is fastest then.', 'It levels off at 60 cm³ when one reactant runs out.', 'A faster reaction (hotter, more concentrated) is steeper but levels at the same height.'] },
    { s: 'Chemistry', n: 'Energy profile: exothermic', q: 'Draw the reaction profile for an exothermic reaction. Show the activation energy.', ax: { x: [0, 10, 2, 5, 'Progress of reaction'], y: [0, 10, 2, 5, 'Energy'], bare: true },
      ans: [sm([[0, 6], [2, 6], [3.5, 7.6], [5, 8.6], [6.5, 7.2], [8, 2.6], [10, 2.5]])], mark: false,
      notes: ['Reactants start higher than products: energy is given out.', 'A hump in between: its height above the reactants is the activation energy.', 'Label reactants, products, the activation energy and the overall energy change.'] },
    { s: 'Chemistry', n: 'Energy profile: endothermic', q: 'Draw the reaction profile for an endothermic reaction.', ax: { x: [0, 10, 2, 5, 'Progress of reaction'], y: [0, 10, 2, 5, 'Energy'], bare: true },
      ans: [sm([[0, 2.5], [2, 2.5], [3.5, 5.5], [5, 8.6], [6.5, 7.8], [8, 6.1], [10, 6]])], mark: false,
      notes: ['Products end higher than reactants: energy is taken in.', 'The hump is still there: activation energy from the reactants to the top.'] },
    { s: 'Biology', n: 'Enzyme and temperature', q: 'Sketch how the rate of an enzyme-controlled reaction changes with temperature.', ax: { x: [0, 70, 10, 5, 'Temperature (°C)'], y: [0, 10, 2, 5, 'Rate of reaction'], ybare: true },
      ans: [sm([[0, .5], [10, 1.6], [20, 3.4], [30, 6], [37, 8.4], [42, 8.2], [48, 5], [55, 1], [60, 0], [70, 0]])], mark: false,
      notes: ['Rises steadily to a peak at the optimum (about 37 °C in humans).', 'Falls much more steeply after it: the enzyme is denatured.', 'Drops to zero: the active site has changed shape.'] },
    { s: 'Biology', n: 'Light and photosynthesis', q: 'Sketch how the rate of photosynthesis changes with light intensity.', ax: { x: [0, 10, 2, 5, 'Light intensity'], y: [0, 10, 2, 5, 'Rate of photosynthesis'], bare: true },
      ans: [{ f: function (x) { return 8 * (1 - Math.exp(-x / 2.2)); }, a: 0, b: 10 }], mark: false,
      notes: ['Rises at first: light is the limiting factor.', 'Then levels off: something else (CO₂ or temperature) is limiting now.'] },
    { s: 'Biology', n: 'Bacterial growth', q: 'Sketch a growth curve for bacteria in a closed flask, and name its stages.', ax: { x: [0, 10, 2, 5, 'Time'], y: [0, 10, 2, 5, 'Number of bacteria (log)'], bare: true },
      ans: [sm([[0, 1], [1.5, 1.2], [2.5, 2.6], [4, 6.6], [5, 8], [6.5, 8.2], [8, 7.6], [10, 5.5]])], mark: false,
      notes: ['Lag phase: flat at first while they adjust.', 'Log (exponential) phase: steep rise.', 'Stationary phase: flat when food runs short.', 'Death phase: falls.'] }
  ];
  // the line of best fit for a scatter task: least squares
  function fitLine(p) { var n = p.length, sx = 0, sy = 0, sxx = 0, sxy = 0; p.forEach(function (q) { sx += q[0]; sy += q[1]; sxx += q[0] * q[0]; sxy += q[0] * q[1]; }); var m = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { m: m, c: (sy - m * sx) / n }; }
  // every answer as a list of polylines in graph units
  function answerLines(t) {
    return t.ans.map(function (a) {
      var out = [], i;
      if (a.f) for (i = 0; i <= 300; i++) { var x = a.a + (a.b - a.a) * i / 300; out.push([x, a.f(x)]); }
      else if (a.line) out = a.line;
      else if (a.fit) { var L = fitLine(t.pts), x0 = t.pts[0][0] - .5, x1 = t.pts[t.pts.length - 1][0] + .5; out = [[x0, L.m * x0 + L.c], [x1, L.m * x1 + L.c]]; }
      else if (a.smooth) { var P = a.smooth; for (i = 0; i < P.length - 1; i++) for (var k = 0; k < 20; k++) { var u = k / 20, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
        var u2 = u * u, u3 = u2 * u; out.push([0, 1].map(function (d) { return .5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3); })); }
        out.push(P[P.length - 1]); }
      return out;
    });
  }

  T.def('practice', { open: function (box) {
    var st = T.load('practice', { s: 'Maths', i: 0, mode: 'draw' });
    var SUBJ = ['Maths', 'Physics', 'Chemistry', 'Biology'];
    box.innerHTML = '<div class="gp"><div class="gp-side"><div class="tl-row">' + T.seg('s', SUBJ.map(function (s) { return [s, s]; }), st.s) + '</div>' +
      '<div class="gp-pick tl-row"></div><p class="gp-q"></p><div class="gp-t"></div>' +
      '<div class="gp-tools"><span class="gp-mode">' + T.seg('mode', [['draw', 'Draw'], ['ruler', 'Ruler'], ['plot', 'Plot points']], st.mode) + '</span><button type="button" class="tl-btn" data-a="undo">Undo</button><button type="button" class="tl-btn" data-a="clear">Clear</button></div>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="check">Check</button><button type="button" class="tl-btn" data-a="next">Another</button></div><div class="gp-r" aria-live="polite"></div></div>' +
      '<div class="gp-main"><div class="gr-wrap gp-wrap"><canvas class="gp-c" data-fill="260" aria-label="Graph paper to draw on"></canvas></div></div></div>';
    var cv = $('.gp-c', box), wrap = $('.gp-wrap', box), ctx = cv.getContext('2d'), res = $('.gp-r', box);
    var task, strokes = [], dots = [], done = [], at = null, shown = 0, raf = 0, W = 0, H = 0, PAD = { l: 52, r: 14, t: 14, b: 44 };
    function list() { return TASKS.filter(function (t) { return t.s === st.s; }); }
    function choose(i) {
      var l = list(); st.i = ((i % l.length) + l.length) % l.length; task = l[st.i]; T.save('practice', st);
      strokes = []; dots = []; done = []; at = null; shown = 0; res.innerHTML = '';
      $('.gp-pick', box).innerHTML = '<label class="gp-sel"><span class="sr">Which graph</span><select>' + l.map(function (t, j) { return '<option value="' + j + '"' + (j === st.i ? ' selected' : '') + '>' + esc(t.n) + '</option>'; }).join('') + '</select></label>';
      $('.gp-q', box).textContent = task.q;
      $('.gp-t', box).innerHTML = task.table ? '<table class="tl-table gp-tab"><tbody>' + [task.table.h, task.table.r].map(function (r) { return '<tr>' + r.map(function (c, k) { return (k ? '<td>' : '<th>') + esc(typeof c === 'number' ? String(c).replace('-', '−') : c) + (k ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '';
      if (task.plot && st.mode !== 'plot') setMode('plot'); else if (!task.plot && !task.pts && st.mode === 'plot') setMode('draw');
      draw();
    }
    function setMode(m) { st.mode = m; $$('.gp-mode [data-v]', box).forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.v === m)); }); }
    // ---- the paper: small squares, bolder at each numbered line, then the axes
    function X(x) { var a = task.ax.x; return PAD.l + (x - a[0]) / (a[1] - a[0]) * (W - PAD.l - PAD.r); }
    function Y(y) { var a = task.ax.y; return H - PAD.b - (y - a[0]) / (a[1] - a[0]) * (H - PAD.t - PAD.b); }
    function UX(px) { var a = task.ax.x; return a[0] + (px - PAD.l) / (W - PAD.l - PAD.r) * (a[1] - a[0]); }
    function UY(py) { var a = task.ax.y; return a[0] + (H - PAD.b - py) / (H - PAD.t - PAD.b) * (a[1] - a[0]); }
    function sq() { var a = task.ax.x, b = task.ax.y; return { x: (X(a[2] / a[3]) - X(0)), y: (Y(0) - Y(b[2] / b[3])) }; }   // a small square in pixels
    function draw(prog) {
      var dpr = window.devicePixelRatio || 1; W = wrap.clientWidth; H = +cv.dataset.fillH || 360;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var ax = task.ax, fg = getComputedStyle(box).getPropertyValue('--fg').trim() || '#000', mid = getComputedStyle(box).getPropertyValue('--mid').trim() || '#777', green = '#8fbf9f';
      var x0 = ax.x[0], x1 = ax.x[1], y0 = ax.y[0], y1 = ax.y[1], v, n;
      [[ax.x[2] / ax.x[3], ax.y[2] / ax.y[3], .45, .5], [ax.x[2], ax.y[2], .9, 1.1]].forEach(function (g) {
        ctx.strokeStyle = green; ctx.globalAlpha = g[2]; ctx.lineWidth = g[3]; ctx.beginPath();
        for (n = 0, v = x0; v <= x1 + 1e-9; v = x0 + (++n) * g[0]) { ctx.moveTo(Math.round(X(v)) + .5, Y(y0)); ctx.lineTo(Math.round(X(v)) + .5, Y(y1)); }
        for (n = 0, v = y0; v <= y1 + 1e-9; v = y0 + (++n) * g[1]) { ctx.moveTo(X(x0), Math.round(Y(v)) + .5); ctx.lineTo(X(x1), Math.round(Y(v)) + .5); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1; ctx.strokeStyle = fg; ctx.lineWidth = 1.6; ctx.beginPath();
      var axX = X(x0 <= 0 && x1 >= 0 ? 0 : x0), axY = Y(y0 <= 0 && y1 >= 0 ? 0 : y0);
      ctx.moveTo(axX, Y(y0)); ctx.lineTo(axX, Y(y1) - 6); ctx.moveTo(X(x0), axY); ctx.lineTo(X(x1) + 6, axY); ctx.stroke();
      ctx.fillStyle = mid; ctx.font = '500 11px "Inter Tight", sans-serif';
      if (!ax.bare && !ax.xbare) { ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (n = 0, v = x0; v <= x1 + 1e-9; v = x0 + (++n) * ax.x[2]) if (Math.abs(v) > 1e-9 || axX !== X(0)) ctx.fillText(String(+v.toFixed(2)).replace('-', '−'), X(v) + (Math.abs(v) < 1e-9 ? -7 : 0), axY + 4); }
      if (!ax.bare && !ax.ybare) { ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (n = 0, v = y0; v <= y1 + 1e-9; v = y0 + (++n) * ax.y[2]) if (Math.abs(v) > 1e-9 || axY !== Y(0)) ctx.fillText(String(+v.toFixed(2)).replace('-', '−'), axX - 5, Y(v)); }
      ctx.fillStyle = fg; ctx.font = '500 12px "Inter Tight", sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(ax.x[4], X(x1), H - 6);
      ctx.save(); ctx.translate(13, Y(y1)); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(ax.y[4], 0, 0); ctx.restore();
      // yours, in pencil
      ctx.strokeStyle = fg; ctx.lineWidth = 2.2; ctx.lineJoin = ctx.lineCap = 'round';
      strokes.forEach(function (s) { ctx.beginPath(); s.forEach(function (p, i) { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); }); if (s.length === 1) ctx.lineTo(X(s[0][0]) + .1, Y(s[0][1])); ctx.stroke(); });
      ctx.lineWidth = 1.8; dots.forEach(function (p) { var a = X(p[0]), b = Y(p[1]); ctx.beginPath(); ctx.moveTo(a - 5, b - 5); ctx.lineTo(a + 5, b + 5); ctx.moveTo(a + 5, b - 5); ctx.lineTo(a - 5, b + 5); ctx.stroke(); });
      if (at) {   // the cross being placed, and where it is, so a finger doesn't hide it
        var ax2 = X(at[0]), ay2 = Y(at[1]), say = '(' + +at[0].toFixed(3) + ', ' + +at[1].toFixed(3) + ')';
        if (task.ax.bare || task.ax.xbare || task.ax.ybare) say = '';
        ctx.lineWidth = 1; ctx.globalAlpha = .4; ctx.beginPath(); ctx.moveTo(ax2, PAD.t); ctx.lineTo(ax2, H - PAD.b); ctx.moveTo(PAD.l, ay2); ctx.lineTo(W - PAD.r, ay2); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.font = '500 13px "Inter Tight", sans-serif'; ctx.textAlign = ax2 > W / 2 ? 'right' : 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = fg;
        if (say) ctx.fillText(say.replace(/-/g, '−'), ax2 + (ax2 > W / 2 ? -12 : 12), ay2 > 60 ? ay2 - 26 : ay2 + 40);
      }
      // the answer, drawn in red over the top
      if (shown) {
        var p = prog == null ? 1 : prog, red = '#d6336c';
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, PAD.l + (W - PAD.l) * p, H); ctx.clip();
        ctx.strokeStyle = red; ctx.lineWidth = 2.6; ctx.globalAlpha = .85;
        answerLines(task).forEach(function (l) { ctx.beginPath(); l.forEach(function (q, i) { var a = X(q[0]), b = Math.max(-50, Math.min(H + 50, Y(q[1]))); if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b); }); ctx.stroke(); });
        ctx.lineWidth = 1.6; (task.pts || []).forEach(function (q) { var a = X(q[0]), b = Y(q[1]); ctx.beginPath(); ctx.moveTo(a - 4, b - 4); ctx.lineTo(a + 4, b + 4); ctx.moveTo(a + 4, b - 4); ctx.lineTo(a - 4, b + 4); ctx.stroke(); });
        ctx.restore();
      }
    }
    // ---- marking: how far your line is from the answer, in small squares, and how much of it you drew
    function check() {
      shown = 1;
      var s = sq(), lines = answerLines(task), samples = [];
      lines.forEach(function (l) { for (var i = 0; i < l.length - 1; i++) for (var k = 0; k < 10; k++) { var u = k / 10; samples.push([l[i][0] + (l[i + 1][0] - l[i][0]) * u, l[i][1] + (l[i + 1][1] - l[i][1]) * u]); } });
      samples = samples.filter(function (q) { return q[1] >= task.ax.y[0] && q[1] <= task.ax.y[1]; });
      function d(a, b) { return Math.hypot((X(a[0]) - X(b[0])) / s.x, (Y(a[1]) - Y(b[1])) / s.y); }
      // every stroke filled in every quarter square, so a fast or ruled line counts all the way along
      var mine = []; strokes.forEach(function (st2) {
        st2.forEach(function (p, i) {
          if (i) { var q = st2[i - 1], n = Math.ceil(d(q, p) * 4); for (var k = 1; k < n; k++) mine.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]); }
          mine.push(p);
        });
      });
      var html = '';
      if (task.pts && (task.plot || dots.length)) {
        // half a small square, or a little more where the squares are tiny on screen
        var near = Math.max(.8, 8 / Math.min(s.x, s.y));
        var ok = task.pts.filter(function (q) { return dots.some(function (p) { return d(p, q) < near; }); }).length;
        var extra = dots.filter(function (p) { return !task.pts.some(function (q) { return d(p, q) < near; }); }).length;
        html += '<p><b>' + ok + ' of ' + task.pts.length + '</b> points plotted right' + (ok < task.pts.length ? ': the red crosses show where they go' : '') + (extra ? '. ' + extra + (extra === 1 ? ' cross is' : ' crosses are') + ' in the wrong place' : '') + '.</p>';
      }
      if (mine.length) {
        var avg = mine.reduce(function (a, p) { var best = 1e9; samples.forEach(function (q) { var e = d(p, q); if (e < best) best = e; }); return a + best; }, 0) / mine.length;
        var cover = samples.filter(function (q) { return mine.some(function (p) { return d(p, q) < 1.6; }); }).length / (samples.length || 1);
        var slack = Math.max(1, 9 / Math.min(s.x, s.y));   // a finger on a small screen gets a little more room
        if (task.mark) html += '<p>' + (avg >= 1.6 * slack ? '<b>Some way off</b>: compare it with the answer in red.' : cover < .7 ? (task.plot ? 'Draw the line all the way through your points.' : 'Draw it across the whole range the question asks for.') : avg < .6 * slack ? '<b>Spot on</b>.' : avg < 1.3 * slack ? '<b>Close</b>: about ' + avg.toFixed(1) + ' small squares out on average.' : '<b>Some way off</b>: compare it with the answer in red.') + '</p>';
        else html += '<p>' + (cover > .6 && avg < 2.5 ? '<b>Good shape.</b> ' : '') + 'Compare yours with the red sketch: the shape matters, not the exact numbers.</p>';
      } else if (task.plot) html += '<p>Now pick Ruler or Draw and add the ' + (task.ans[0].fit ? 'line of best fit' : 'curve') + '.</p>';
      else if (!dots.length) html += '<p>Draw on the paper first, then check. Here’s the answer anyway.</p>';
      else html += '<p>Now join them up: the answer is in red.</p>';
      res.innerHTML = html + '<ul class="gp-notes">' + task.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
      cancelAnimationFrame(raf);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(); return; }
      var t0 = performance.now();
      (function tick(now) { var p = Math.min(1, (now - t0) / 1100); draw(p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2); if (p < 1) raf = requestAnimationFrame(tick); })(t0);
    }
    // ---- pencil, ruler and crosses
    var cur = null, held = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }   // right even when the app is drawn smaller
    function unit(px) { return [UX(px[0]), UY(px[1])]; }
    // crosses and ruler ends go to the nearest half small square, as exact as an exam asks
    function snap(px) {
      var a = task.ax.x, b = task.ax.y, hx = a[2] / a[3] / 2, hy = b[2] / b[3] / 2, p = unit(px);
      return [Math.min(a[1], Math.max(a[0], a[0] + Math.round((p[0] - a[0]) / hx) * hx)), Math.min(b[1], Math.max(b[0], b[0] + Math.round((p[1] - b[0]) / hy) * hy))];
    }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || !e.isPrimary) return; cv.setPointerCapture(e.pointerId);
      var px = pos(e);
      if (st.mode === 'plot') {   // press on a cross to move it
        var hit = -1, best = e.pointerType === 'mouse' ? 8 : 18;
        dots.forEach(function (p, i) { var m = Math.hypot(X(p[0]) - px[0], Y(p[1]) - px[1]); if (m < best) { best = m; hit = i; } });
        held = { i: hit, was: hit < 0 ? null : dots[hit], from: px, moved: false };
        if (hit >= 0) dots.splice(hit, 1);
        at = hit >= 0 ? held.was : snap(px); draw(); return;
      }
      cur = [st.mode === 'ruler' ? snap(px) : unit(px)]; strokes.push(cur); done.push('s'); draw();
    });
    cv.addEventListener('pointermove', function (e) {
      if (held) { var px = pos(e); if (Math.hypot(px[0] - held.from[0], px[1] - held.from[1]) > 3) held.moved = true; if (held.moved) at = snap(px); draw(); return; }
      if (!cur) return;
      if (st.mode === 'ruler') { at = snap(pos(e)); cur[1] = at; }
      else (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (c) { cur.push(unit(pos(c))); });
      draw();
    });
    function end(e) {
      if (held) {
        if (e.type === 'pointercancel') { if (held.was) dots.splice(held.i, 0, held.was); }
        else { dots.push(at); done.push(held.was ? { from: held.was, to: at } : 'd'); }
      } else if (cur && st.mode === 'ruler' && (cur.length < 2 || e.type === 'pointercancel')) { strokes.pop(); done.pop(); }
      cur = held = at = null; draw();
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function undo() {
      var last = done.pop(); if (!last) return;
      if (last === 's') strokes.pop(); else if (last === 'd') dots.pop(); else { dots.splice(dots.indexOf(last.to), 1); dots.push(last.from); }
      draw();
    }
    function keys(e) { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); } }
    document.addEventListener('keydown', keys);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'undo') undo();
      if (b.dataset.a === 'clear') { strokes = []; dots = []; done = []; shown = 0; res.innerHTML = ''; draw(); }
      if (b.dataset.a === 'check') check();
      if (b.dataset.a === 'next') choose(st.i + 1);
    });
    box.addEventListener('change', function (e) { if (e.target.closest('.gp-sel')) choose(+e.target.value); });
    T.onSeg(box, function (k, v) { if (k === 's') { st.s = v; choose(0); } else { st.mode = v; T.save('practice', st); } });
    function again() { draw(); }
    window.addEventListener('resize', again); cv.addEventListener('fill', again);
    choose(st.i || 0);
    var mo = new MutationObserver(again); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return function () { mo.disconnect(); document.removeEventListener('keydown', keys); window.removeEventListener('resize', again); cancelAnimationFrame(raf); };
  } });

  // ------------------------------------------------------------------ paper templates: printable A4, drawn as lines in a PDF
  var MM = 72 / 25.4;
  var PAPERS = [
    ['graph', 'Graph paper', '1 mm squares, bolder every 5 mm and 1 cm'],
    ['squared5', 'Squared, 5 mm', 'Maths squares'],
    ['squared10', 'Squared, 1 cm', 'Big squares'],
    ['lined', 'Lined', '8 mm lines with a margin'],
    ['wide', 'Wide lined', '10 mm lines with a margin'],
    ['dots', 'Dotted', 'A dot every 5 mm'],
    ['iso', 'Isometric', 'Triangle dots for 3D drawings'],
    ['axes', 'Axes', 'Graph paper with x and y axes in the middle'],
    ['cornell', 'Cornell notes', 'Cue column, notes and a summary box'],
    ['blank', 'Blank with a border', 'For mind maps and diagrams'],
    ['ptable', 'Periodic table', 'GCSE style, with atomic numbers and masses'],
    ['formulas', 'Equation sheets', 'Every equation in the sets you pick']
  ];
  // the periodic table as boxes (in mm on A4 landscape), as on exam data sheets
  function tableCells(E) {
    var cells = [], cw = 15, chh = 18, ox = (297 - 18 * cw) / 2, oy = 24;
    E.forEach(function (e) {
      var col, row;
      if (e.g) { col = e.g - 1; row = e.p - 1; }
      else { row = e.p === 6 ? 7 : 8; col = e.z - (e.p === 6 ? 58 : 90) + 3; }
      cells.push({ e: e, x: ox + col * cw, y: oy + row * chh + (row >= 7 ? 4 : 0), w: cw, h: chh });
    });
    return cells;
  }
  function tableSvg() {
    if (!T.elements) return '<p class="soft">Loading…</p>';
    var cells = tableCells(T.elements);
    return '<svg class="pp-svg" viewBox="0 0 297 210" role="img" aria-label="A preview of the periodic table"><rect width="297" height="210" fill="#fff"/><text x="148.5" y="15" font-size="7" text-anchor="middle" font-family="Inter Tight, sans-serif">The periodic table</text>' +
      cells.map(function (c) { return '<rect x="' + c.x + '" y="' + c.y + '" width="' + c.w + '" height="' + c.h + '" fill="none" stroke="#999" stroke-width=".25"/><text x="' + (c.x + c.w / 2) + '" y="' + (c.y + 11) + '" font-size="5.5" text-anchor="middle" font-family="Inter Tight, sans-serif">' + c.e.s + '</text><text x="' + (c.x + 1.2) + '" y="' + (c.y + 3.6) + '" font-size="2.6" font-family="Inter Tight, sans-serif">' + c.e.z + '</text><text x="' + (c.x + c.w / 2) + '" y="' + (c.y + c.h - 2) + '" font-size="2.6" text-anchor="middle" fill="#555" font-family="Inter Tight, sans-serif">' + c.e.m + '</text>'; }).join('') + '</svg>';
  }
  function tablePdf() {
    return Promise.all([
      loadJs('/vendor/pdf-lib-1.17.1.min.js', function () { return !!window.PDFLib; }),
      loadJs('/vendor/fontkit-1.1.1.min.js', function () { return !!window.fontkit; }),
      fetch('/fonts/inter-tight-500.ttf').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
    ]).then(function (got) {
      var Lib = window.PDFLib;
      return Lib.PDFDocument.create().then(function (doc) {
        doc.registerFontkit(window.fontkit); doc.setTitle('The periodic table');
        return doc.embedFont(got[2], { subset: true }).then(function (font) {
          var H = 210, page = doc.addPage([297 * MM, H * MM]), ink = Lib.rgb(0, 0, 0), grey = Lib.rgb(.4, .4, .4), line = Lib.rgb(.6, .6, .6);
          function text(t, x, y, size, col, mid) { var w = font.widthOfTextAtSize(String(t), size); page.drawText(String(t), { x: x * MM - (mid ? w / 2 : 0), y: (H - y) * MM, size: size, font: font, color: col || ink }); }
          text('The periodic table', 148.5, 15, 16, ink, true);
          tableCells(T.elements).forEach(function (c) {
            page.drawRectangle({ x: c.x * MM, y: (H - c.y - c.h) * MM, width: c.w * MM, height: c.h * MM, borderColor: line, borderWidth: .6 });
            text(c.e.z, c.x + 1.2, c.y + 3.8, 6.5, grey);
            text(c.e.s, c.x + c.w / 2, c.y + 10.5, 15, ink, true);
            var n = c.e.n, sz = 5; while (sz > 3.2 && font.widthOfTextAtSize(n, sz) > (c.w - 1.5) * MM) sz -= .2;
            text(n, c.x + c.w / 2, c.y + 14, sz, grey, true);
            text(c.e.m, c.x + c.w / 2, c.y + c.h - 1.6, 6.5, ink, true);
          });
          text('Each box: atomic (proton) number at the top, relative atomic mass at the bottom.', 148.5, 200, 8, grey, true);
          return doc.save();
        });
      }).then(function (bytes) { return new Blob([bytes], { type: 'application/pdf' }); });
    });
  }
  // the page as a list of lines and dots, in millimetres from the top left
  function layout(kind, w, h) {
    var L = [], D = [], m = 10, i, x, y;
    function grid(step, wt, col) {   // whole squares only, in the middle of the page
      var gw = Math.floor((w - 2 * m) / step) * step, gh = Math.floor((h - 2 * m) / step) * step, l = (w - gw) / 2, t = (h - gh) / 2;
      for (x = l; x <= l + gw + .01; x += step) L.push([x, t, x, t + gh, wt, col]); for (y = t; y <= t + gh + .01; y += step) L.push([l, y, l + gw, y, wt, col]);
    }
    var G = [.55, .72, .62], GL = [.75, .75, .75];
    var cw = Math.floor((w - 2 * m) / 10) * 10, ch = Math.floor((h - 2 * m) / 10) * 10, ox = (w - cw) / 2, oy = (h - ch) / 2;
    function graphPaper() {
      for (i = 0; i <= cw; i++) L.push([ox + i, oy, ox + i, oy + ch, i % 10 === 0 ? .7 : i % 5 === 0 ? .4 : .18, G]);
      for (i = 0; i <= ch; i++) L.push([ox, oy + i, ox + cw, oy + i, i % 10 === 0 ? .7 : i % 5 === 0 ? .4 : .18, G]);
    }
    switch (kind) {
      case 'graph': graphPaper(); break;
      case 'axes':   // an even number of centimetres each way, so the axes are truly in the middle
        cw = Math.floor(cw / 20) * 20; ch = Math.floor(ch / 20) * 20; ox = (w - cw) / 2; oy = (h - ch) / 2; graphPaper(); var cx = w / 2, cy = h / 2; L.push([cx, oy, cx, oy + ch, 1.2, [0, 0, 0]]); L.push([ox, cy, ox + cw, cy, 1.2, [0, 0, 0]]); break;
      case 'squared5': grid(5, .4, GL); break;
      case 'squared10': grid(10, .5, GL); break;
      case 'lined': case 'wide': case 'cornell':
        var gap = kind === 'wide' ? 10 : 8, top = 28;
        if (kind === 'cornell') { L.push([m, h - 55, w - m, h - 55, .8, [.4, .4, .4]]); L.push([m + 55, top - 6, m + 55, h - 55, .8, [.4, .4, .4]]); for (y = top; y < h - 58; y += gap) L.push([m + 55, y, w - m, y, .35, GL]); for (y = h - 55 + gap; y < h - m; y += gap) L.push([m, y, w - m, y, .35, GL]); }
        else { for (y = top; y <= h - m; y += gap) L.push([m, y, w - m, y, .35, [.55, .7, .85]]); L.push([m + 25, m, m + 25, h - m, .6, [.85, .4, .45]]); }
        break;
      case 'dots': for (x = m; x <= w - m + .01; x += 5) for (y = m; y <= h - m + .01; y += 5) D.push([x, y, .35]); break;
      case 'iso': var s = 6, r = s * Math.sqrt(3) / 2, row = 0; for (y = m; y <= h - m; y += r, row++) for (x = m + (row % 2 ? s / 2 : 0); x <= w - m; x += s) D.push([x, y, .45]); break;
      case 'blank': L.push([m, m, w - m, m, .6, [.5, .5, .5]], [w - m, m, w - m, h - m, .6, [.5, .5, .5]], [w - m, h - m, m, h - m, .6, [.5, .5, .5]], [m, h - m, m, m, .6, [.5, .5, .5]]); break;
    }
    return { L: L, D: D };
  }
  function paperSvg(kind, land) {
    var w = land ? 297 : 210, h = land ? 210 : 297, P = layout(kind, w, h);
    function rgb(c) { return 'rgb(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ')'; }
    return '<svg class="pp-svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="A preview of the page"><rect width="' + w + '" height="' + h + '" fill="#fff"/>' +
      P.L.map(function (l) { return '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '" stroke="' + rgb(l[5]) + '" stroke-width="' + (l[4] * .35 + .05).toFixed(2) + '"/>'; }).join('') +
      (P.D.length ? '<g fill="#8a8a8a">' + P.D.map(function (d) { return '<circle cx="' + d[0].toFixed(2) + '" cy="' + d[1].toFixed(2) + '" r="' + d[2] + '"/>'; }).join('') + '</g>' : '') + '</svg>';
  }
  function loadJs(src, ready) { if (ready()) return Promise.resolve(); return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function paperPdf(kind, land, pages, name) {
    return loadJs('/vendor/pdf-lib-1.17.1.min.js', function () { return !!window.PDFLib; }).then(function () {
      var Lib = window.PDFLib;
      return Lib.PDFDocument.create().then(function (doc) {
        doc.setTitle(name);
        var w = land ? 297 : 210, h = land ? 210 : 297, P = layout(kind, w, h);
        for (var n = 0; n < pages; n++) {
          var page = doc.addPage([w * MM, h * MM]);
          P.L.forEach(function (l) { page.drawLine({ start: { x: l[0] * MM, y: (h - l[1]) * MM }, end: { x: l[2] * MM, y: (h - l[3]) * MM }, thickness: l[4] * .5, color: Lib.rgb(l[5][0], l[5][1], l[5][2]) }); });
          P.D.forEach(function (d) { page.drawCircle({ x: d[0] * MM, y: (h - d[1]) * MM, size: d[2] * MM, color: Lib.rgb(.54, .54, .54) }); });
        }
        return doc.save();
      }).then(function (bytes) { return new Blob([bytes], { type: 'application/pdf' }); });
    });
  }
  T.def('paper', { open: function (box) {
    var st = T.load('paper', { kind: 'graph', land: false, pages: 2 });
    box.innerHTML = '<div class="pp"><div class="pp-side"><div class="pp-kinds" role="list">' + PAPERS.map(function (p) { return '<button type="button" class="pp-k" data-k="' + p[0] + '"><span>' + esc(p[1]) + '</span><span class="soft">' + esc(p[2]) + '</span></button>'; }).join('') + '</div>' +
      '<div class="tl-row">' + T.seg('land', [['p', 'Portrait'], ['l', 'Landscape']], st.land ? 'l' : 'p') + '<label class="tl-mini">Pages<input class="pp-n" inputmode="numeric" value="' + st.pages + '"></label></div>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="pdf">Open the PDF</button></div><p class="soft pp-m" aria-live="polite"></p><p class="soft pp-h">Print at actual size (100%), not “fit to page”, so the measurements are true.</p></div><div class="pp-prev" data-fill="300"></div></div>';
    var prev = $('.pp-prev', box), msg = $('.pp-m', box);
    function show() {
      $$('.pp-k', box).forEach(function (b) { var on = b.dataset.k === st.kind; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      var plain = st.kind !== 'ptable' && st.kind !== 'formulas';
      $('.pp-side > .tl-row', box).hidden = !plain; $('.pp-h', box).hidden = !plain; msg.textContent = '';
      if (st.kind === 'ptable') { prev.innerHTML = tableSvg(); if (!T.elements) T.need('ref.js').then(function () { if (st.kind === 'ptable') prev.innerHTML = tableSvg(); }); }
      else if (st.kind === 'formulas') {
        prev.innerHTML = '<p class="soft">Loading…</p>';
        T.need('equations.js').then(function () {
          if (st.kind !== 'formulas') return;
          prev.innerHTML = '<div class="pp-sets"><p class="soft">Which sets?</p>' + T.eqSets().map(function (k) { return '<label class="eq-pick"><input type="checkbox" name="s" value="' + esc(k) + '"' + ((st.sets || ['Physics']).indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(k) + '</label>'; }).join('') + '<p class="soft">Every equation in them, laid out in two columns on A4.</p></div>';
        });
      }
      else prev.innerHTML = paperSvg(st.kind, st.land);
      T.save('paper', st);
    }
    box.addEventListener('click', function (e) {
      var k = e.target.closest('[data-k]'); if (k) { st.kind = k.dataset.k; show(); return; }
      if (!e.target.closest('[data-a=pdf]')) return;
      var pages = Math.max(1, Math.min(50, parseInt($('.pp-n', box).value, 10) || 1)), name = PAPERS.filter(function (p) { return p[0] === st.kind; })[0][1];
      st.pages = pages; T.save('paper', st);
      var sets = $$('.pp-sets input:checked', box).map(function (i) { return i.value; });
      if (st.kind === 'formulas') { if (!sets.length) { msg.textContent = 'Tick at least one set.'; return; } st.sets = sets; T.save('paper', st); }
      var phone = matchMedia('(hover: none)').matches, tab = null;
      if (!phone) try { tab = window.open('', '_blank'); if (tab) { tab.document.write('<!doctype html><meta charset="utf-8"><title>Making the PDF…</title><body style="margin:0;height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#333"><p>Making the PDF…</p></body>'); tab.document.close(); } } catch (err) { tab = null; }
      msg.textContent = 'Making the PDF…';
      var make = st.kind === 'ptable' ? T.need('ref.js').then(tablePdf) : st.kind === 'formulas' ? T.need('equations.js').then(function () { return T.eqPdf(sets); }) : paperPdf(st.kind, st.land, pages, name);
      make.then(function (blob) {
        return fetch('/api/print', { method: 'POST', credentials: 'same-origin', body: blob, headers: { 'content-type': 'application/pdf', 'x-name': st.kind + '-paper.pdf' } })
          .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; }).then(function (j) {
            var url = j && j.url ? j.url : URL.createObjectURL(blob);
            if (tab) tab.location.href = url; else location.href = url; msg.textContent = '';
          });
      }).catch(function () { if (tab) tab.close(); msg.textContent = 'The PDF couldn’t be made. Try again.'; });
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList.contains('pp-n')) $('[data-a=pdf]', box).click(); });
    box.addEventListener('change', function (e) {
      if (e.target.classList.contains('pp-n')) { st.pages = e.target.value = Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1)); T.save('paper', st); }
      if (e.target.name === 's') { st.sets = $$('.pp-sets input:checked', box).map(function (i) { return i.value; }); T.save('paper', st); }
    });
    T.onSeg(box, function (k, v) { if (k === 'land') { st.land = v === 'l'; show(); } });
    show();
  } });
  T.practice = { TASKS: TASKS, answerLines: answerLines, layout: layout };
})(window.JBR_TOOLS);
