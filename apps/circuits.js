/* Circuit symbols: the standard UK (IEC, as AQA GCSE draws them) symbols, drawn here. Name the symbol, or find the one with that name. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // every symbol is drawn in the same 120 by 80 box, centred on (60, 40), wires running left and right
  function path(d, c) { return '<path d="' + d + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
  function ring(x, r) { return '<circle cx="' + x + '" cy="40" r="' + r + '"/>'; }
  function wires(a, b) { return path('M6 40H' + a + 'M' + b + ' 40H114'); }
  function box(w, h) { return '<rect x="' + (60 - w / 2) + '" y="' + (40 - h / 2) + '" width="' + w + '" height="' + h + '"/>'; }
  function arrow(x1, y1, x2, y2) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    function barb(t) { return (x2 - 7 * Math.cos(a + t)).toFixed(1) + ' ' + (y2 - 7 * Math.sin(a + t)).toFixed(1); }
    return path('M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + 'M' + barb(.5) + 'L' + x2 + ' ' + y2 + 'L' + barb(-.5));
  }
  function plates(x) { return path('M' + x + ' 20V60') + path('M' + (x + 10) + ' 30V50', 'cs-thick'); }
  function meter(letter) { return wires(38, 82) + ring(60, 22) + '<text x="60" y="49">' + letter + '</text>'; }
  var resistor = wires(38, 82) + box(44, 18);
  var diode = path('M6 40H114') + ring(60, 22) + path('M49 27V53L71 40ZM71 27V53');

  // [name, drawing, fact, look-alike group]
  var SYMS = [
    ['open switch', wires(37, 83) + ring(40, 3) + ring(80, 3) + path('M42.5 38.5L76 22'), 'There is a gap in the circuit, so no current flows.', 'switch'],
    ['closed switch', wires(37, 83) + ring(40, 3) + ring(80, 3) + path('M43 40H77'), 'It completes the circuit, so current can flow.', 'switch'],
    ['cell', wires(55, 65) + plates(55), 'The long thin line is the positive terminal and the short thick line is the negative one.', 'cell'],
    ['battery', wires(35, 85) + plates(35) + plates(75) + path('M45 40H75', 'cs-dash'), 'It is two or more cells joined together.', 'cell'],
    ['lamp', wires(38, 82) + ring(60, 22) + path('M44.4 24.4L75.6 55.6M75.6 24.4L44.4 55.6'), 'It gives out light when current flows through it.', 'round'],
    ['fuse', path('M6 40H114') + box(44, 18), 'Its wire melts and breaks the circuit if the current is too big.', 'box'],
    ['resistor', resistor, 'It limits the current: more resistance means less current for the same potential difference.', 'box'],
    ['variable resistor', resistor + arrow(40, 60, 80, 20), 'You can change its resistance to change the current.', 'box'],
    ['thermistor', resistor + path('M33 58H43L77 22'), 'Its resistance goes down as it gets hotter.', 'box'],
    ['LDR', wires(45, 75) + ring(60, 22) + box(30, 12) + arrow(26, 10, 41, 25) + arrow(37, 3, 52, 18), 'A light-dependent resistor: its resistance goes down as the light gets brighter.', 'box'],
    ['diode', diode, 'It lets current flow one way only.', 'diode'],
    ['LED', diode + arrow(68, 18, 83, 3) + arrow(79, 25, 94, 10), 'A light-emitting diode: it gives out light when current flows through it the forward way.', 'diode'],
    ['ammeter', meter('A'), 'It measures current and is connected in series.', 'round'],
    ['voltmeter', meter('V'), 'It measures potential difference and is connected in parallel.', 'round'],
    ['motor', meter('M'), 'It transfers energy electrically to make something spin.', 'round']
  ].map(function (s) { return { name: s[0], d: s[1], fact: s[2], g: s[3] }; });

  function svg(s, cls, label) {
    return '<svg class="cs-svg ' + cls + '" viewBox="0 0 120 80" ' + (label ? 'role="img" aria-label="' + label + '"' : 'aria-hidden="true"') + '>' + s.d + '</svg>';
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // three wrong choices, look-alikes first
  function question(s, mode) {
    var rest = shuffle(SYMS.filter(function (o) { return o !== s; }));
    var others = rest.filter(function (o) { return o.g === s.g; }).concat(rest.filter(function (o) { return o.g !== s.g; })).slice(0, 3);
    return { s: s, k: mode === 'mix' ? (Math.random() < .5 ? 'name' : 'find') : mode, choices: shuffle(others.concat([s])) };
  }
  // other words for the same thing
  var ALSO = { 'open switch': ['switch open'], 'closed switch': ['switch closed'], lamp: ['bulb', 'light bulb', 'filament lamp'], LDR: ['light dependent resistor'], LED: ['light emitting diode'], 'variable resistor': ['rheostat'] };
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  T.def('circuits', { open: function (el) {
    var st = T.load('circuits', { mode: 'name' });
    el.innerHTML = '<div class="tl-row">' + T.seg('mode', [['name', 'Name it'], ['find', 'Find it'], ['mix', 'Both'], ['all', 'All symbols']], st.mode) + '</div><div class="vb cs"></div>';
    var stage = $('.cs', el), qs = [], at = 0, right = 0;
    function focusOn(e) { if (e && !matchMedia('(hover: none)').matches) e.focus({ preventScroll: true }); }
    function start() {
      stage.classList.toggle('cs-wide', st.mode === 'all');
      if (st.mode === 'all') return sheet();
      // ten different ones, those missed before first in line
      var miss = st.miss || [], was = function (s) { return miss.indexOf(s.name) >= 0; }, p = shuffle(SYMS);
      qs = shuffle(p.filter(was).concat(p.filter(function (s) { return !was(s); })).slice(0, 10)).map(function (s) { return question(s, st.mode); });
      at = 0; right = 0; ask();
    }
    function sheet() {
      stage.innerHTML = '<div class="cs-all">' + SYMS.map(function (s, i) { return '<button type="button" class="cs-one" data-s="' + i + '" aria-pressed="false">' + svg(s, 'cs-sm') + '<span>' + esc(cap(s.name)) + '</span></button>'; }).join('') + '</div><p class="cs-say soft" aria-live="polite">Tap one to see what it does.</p>';
    }
    function ask() {
      if (at >= qs.length) {
        stage.innerHTML = '<p class="vb-q">' + right + ' of 10</p>' + (st.miss && st.miss.length ? '<p class="soft">Ones you missed come back.</p>' : '') + '<div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button></div>';
        focusOn($('[data-a=again]', stage)); return;
      }
      var q = qs[at];
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of 10</p>' + (q.k === 'name'
        ? '<p class="cs-how">What is this symbol?</p>' + svg(q.s, 'cs-big', 'Circuit symbol') + '<div class="cs-ch">' + q.choices.map(function (c, i) { return '<button type="button" class="tl-btn" data-c="' + i + '">' + T.pickKey(i) + esc(cap(c.name)) + '</button>'; }).join('') + '</div>'
        : '<p class="cs-how">Which symbol is the <b>' + esc(q.s.name) + '</b>?</p><div class="cs-grid">' + q.choices.map(function (c, i) { return '<button type="button" class="cs-pick" data-c="' + i + '" aria-label="Choice ' + 'ABCD'.charAt(i) + '">' + T.pickKey(i) + svg(c, 'cs-sm') + '</button>'; }).join('') + '</div>') +
        T.pickForm(q.k === 'name' ? 'Or type the name or letter' : 'Or type the letter') + '<div class="vb-r" aria-live="polite"></div>';
      T.onPick(stage, q.choices.map(function (c) { return q.k === 'name' ? [c.name].concat((ALSO[c.name] || [])) : []; }), { letters: true, near: true }, function (i) { answer($('[data-c="' + i + '"]', stage)); });
    }
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (b) { if (b.dataset.a === 'next') { at++; ask(); } if (b.dataset.a === 'again') start(); return; }
      var one = e.target.closest('[data-s]');
      if (one) {
        var s = SYMS[+one.dataset.s], say = $('.cs-say', stage);
        $$('[data-s]', stage).forEach(function (x) { x.setAttribute('aria-pressed', String(x === one)); });
        say.classList.remove('soft'); say.innerHTML = '<b>' + esc(cap(s.name)) + '</b>. ' + esc(s.fact); return;
      }
      var c = e.target.closest('[data-c]'); if (c) answer(c);
    });
    function answer(c) {
      if (!c || c.disabled) return;
      var q = qs[at], pick = q.choices[+c.dataset.c], ok = pick === q.s;
      if (ok) right++;
      $$('[data-c]', stage).forEach(function (x) { x.disabled = true; x.classList.toggle('cs-yes', q.choices[+x.dataset.c] === q.s); x.classList.toggle('cs-no', x === c && !ok); });
      st.miss = (st.miss || []).filter(function (n) { return n !== q.s.name; }); if (!ok) st.miss.push(q.s.name); T.save('circuits', st);
      $('.vb-r', stage).innerHTML = '<p>' + (ok ? 'Right: ' : 'It’s the ') + '<b>' + esc(q.s.name) + '</b>. ' + esc(q.s.fact) + (!ok && q.k === 'find' ? ' You picked the ' + esc(pick.name) + '.' : '') + '</p>' +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">' + (at + 1 < qs.length ? 'Next' : 'See how you did') + '</button></div>';
      T.pickDone(stage);
    }
    T.onSeg(el, function (k, v) { st[k] = v; T.save('circuits', st); start(); });
    start();
  } });
})(window.JBR_TOOLS);
