/* Apps (/apps): small study apps, reached by the Apps link next to Progress. /apps shows every app by name, filling
   the page like the home page; /apps/#/<app> opens one as a page of its own. Each app's code is in its group's file (time.js,
   maths.js, ref.js, study.js, words.js), loaded the first time one of its tools opens, and registers with T.def.
   Everything a tool keeps (exams, the timetable...) stays in this browser, per account. */
window.JBR_TOOLS = (function () {
  'use strict';
  var PL = window.JBR_PLAIN, app = document.getElementById('app');
  // [id, name, group (its file), what it does, its own page if it has one]
  var LIST = [
    ['exam-timer', 'Exam timer', 'time', 'A paper’s real time, with 25% extra if you get it'],
    ['pomodoro', 'Pomodoro timer', 'time', '25 minutes of work, then a 5 minute break'],
    ['calculator', 'Scientific calculator', 'maths', 'Desmos’s scientific calculator'],
    ['practice', 'Graph practice', 'practice', 'Draw the graphs exams ask for, then check against the answer'],
    ['paper', 'Paper templates', 'practice', 'Graph paper, squared, lined, dotted and more, ready to print'],
    ['graph', 'Graphs', 'maths', 'Draw lines, curves, points and shading; sliders, roots, turning points and crossings'],
    ['drill', 'Units and standard form', 'maths', 'Quick-fire questions on units and standard form'],
    ['namer', 'Molecule namer', 'chem', 'Name the displayed formula, or find the one with that name'],
    ['circuits', 'Circuit symbols', 'circuits', 'Name the symbol, or find the one with that name'],
    ['translate', 'Sentence translator', 'words', 'Short sentences to and from French and Spanish, or a drill of them'],
    ['balancer', 'Reaction balancer', 'chem', 'Fill in the numbers that balance chemical and nuclear equations'],
    ['map', 'Map skills', 'geo', 'Grid references, distance, direction and contours on a drawn map'],
    ['periodic-table', 'Periodic table', 'ref', 'Every element, tap one for more'],
    ['molecules', 'Molecules', null, 'Draw a molecule or type its name: formulas and a 3D model', '/apps/molecules/'],
    ['equations', 'Equations', 'eq', 'Every GCSE equation: fill in what you know and it works out the rest'],
    ['recall', 'Equation recall', 'recall', 'Type each equation from memory'],
    ['grade', 'Grade calculator', 'study', 'Marks to a grade, with the board’s boundaries'],
    ['glossary', 'Mark scheme glossary', 'glossary', 'What ORA, ECF, OWTTE, M1, A1 and B1 mean in a mark scheme'],
    ['words', 'Word counter', 'words', 'Words, characters and reading time'],
    ['conjugator', 'Verb conjugator', 'words', 'French and Spanish verbs in the main tenses, with a test'],
    ['listening', 'Listening practice', 'listening', 'A French or Spanish sentence is read out: type what it means in English'],
    ['vocab', 'Vocab tester', 'words', 'French and Spanish words, or your own list'],
    ['logic', 'Logic gates', 'cs', 'Fill in truth tables for gates and circuits, or type an expression to see it drawn'],
    ['trace', 'Trace tables', 'cs', 'Fill in the trace table for a short program'],
    ['tracer', 'Code tracer', 'cs', 'Step through a short program and watch the variables change'],
    ['focus', 'Focus mode', 'time', 'Background sound and a timer, nothing else']
  ];
  // the groups the apps page shows first; each opens its apps
  var CATS = [
    ['equations', 'Equations', ['equations', 'calculator']],
    ['graphs', 'Graphs and diagrams', ['graph', 'practice', 'paper']],
    ['science', 'Science', ['periodic-table', 'molecules', 'namer']],
    ['languages', 'Languages', ['conjugator', 'vocab', 'translate', 'listening']],
    ['drills', 'Drills', ['drill', 'balancer', 'map', 'circuits', 'recall']],
    ['timers', 'Timers', ['exam-timer', 'pomodoro', 'focus']],
    ['cs', 'Computer science', ['logic', 'trace', 'tracer']],
    ['tools', 'Tools', ['grade', 'words', 'glossary']]
  ];
  var defs = {}, loading = {}, stop = null;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

  // ------------------------------------------------------------------ keeping things in this browser, per account
  function who() { var m = /(?:^|;\s*)jbr_who=([0-9a-f]+)/.exec(document.cookie); return m ? m[1] : ''; }
  function key(k) { return 'jbr-tools:' + k + (who() ? ':' + who() : ''); }
  function load(k, dflt) { try { var v = localStorage.getItem(key(k)); return v == null ? dflt : JSON.parse(v); } catch (e) { return dflt; } }
  function save(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }

  // ------------------------------------------------------------------ a short sound (Web Audio, nothing downloaded)
  var ac = null;
  function audio() {
    if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function chime(n) {
    var a = audio(); if (!a) return;
    for (var i = 0; i < (n || 3); i++) {
      var t = a.currentTime + i * .32, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = i % 2 ? 660 : 880;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .6);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + .62);
    }
  }

  // ------------------------------------------------------------------ time
  function clock(ms, withHours) {
    var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return (h || withHours ? h + ':' + p(m) : m) + ':' + p(x);
  }
  // a timer that keeps true time even when the tab sleeps: {start, pause, reset, left, running}
  function countdown(ms, tick, done) {
    var total = ms, left = ms, at = 0, iv = 0;
    function now() { return at ? Math.max(0, left - (Date.now() - at)) : left; }
    function step() { var l = now(); tick(l); if (l <= 0) { stopIt(); left = 0; done && done(); } }
    function stopIt() { if (at) { left = now(); at = 0; } clearInterval(iv); iv = 0; }
    var t = {
      start: function () { if (at || left <= 0) return; at = Date.now(); iv = setInterval(step, 200); step(); },
      pause: function () { stopIt(); tick(left); },
      reset: function (n) { stopIt(); if (n != null) total = n; left = total; tick(left); },
      left: now, total: function () { return total; }, running: function () { return !!at; }, stop: stopIt
    };
    return t;
  }
  // keep the screen on while a timer runs, where the browser allows it
  var lock = null;
  function awake(on) {
    try {
      if (on && navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {});
      if (!on && lock) { lock.release(); lock = null; }
    } catch (e) { /* not allowed */ }
  }

  // ------------------------------------------------------------------ sums: a small, safe expression reader
  // + - × ÷ ^, brackets, 2x and 3(4) as times, !, %, √, |x|, sin cos tan (and inverse, hyperbolic), ln log, π e, Ans, x
  var FN = {
    sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, arcsin: 1, arccos: 1, arctan: 1, sinh: 1, cosh: 1, tanh: 1,
    sqrt: 1, cbrt: 1, ln: 1, log: 1, log2: 1, abs: 1, exp: 1, floor: 1, ceil: 1, round: 1, sec: 1, csc: 1, cot: 1
  };
  function tokens(s, extra) {
    s = String(s).replace(/\*\*/g, '^').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, ' pi ').replace(/²/g, '^2').replace(/³/g, '^3').replace(/√/g, ' √ ');
    var out = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)))) { out.push({ k: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = /^[a-z][a-z0-9]*/i.exec(s.slice(i)))) {
        var w = m[0].toLowerCase(); i += w.length;
        // "2xsin" style runs: split a word that isn't known into known parts (x, pi, e, ans, a function)
        while (w) {
          var d = /^\d+/.exec(w);
          if (d) { out.push({ k: 'n', v: +d[0] }); w = w.slice(d[0].length); continue; }
          var hit = null;
          Object.keys(FN).concat(['pi', 'ans', 'e', 'x'], extra || []).forEach(function (f) { if (w.indexOf(f) === 0 && (!hit || f.length > hit.length)) hit = f; });
          if (!hit) throw new Error('I don’t know “' + w + '”');
          out.push(FN[hit] ? { k: 'f', v: hit } : { k: 'v', v: hit }); w = w.slice(hit.length);
        }
        continue;
      }
      if ('+-*/^()!%|,√'.indexOf(c) >= 0) { out.push({ k: c }); i++; continue; }
      throw new Error('I can’t read “' + c + '”');
    }
    return out;
  }
  function fact(n) {
    if (n < 0 || n !== Math.floor(n)) return gamma(n + 1);
    if (n > 170) return Infinity;
    var r = 1; for (var i = 2; i <= n; i++) r *= i; return r;
  }
  function gamma(z) {
    if (z < .5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    z -= 1; var g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    var x = c[0]; for (var i = 1; i < g + 2; i++) x += c[i] / (z + i);
    var t = z + g + .5; return Math.sqrt(2 * Math.PI) * Math.pow(t, z + .5) * Math.exp(-t) * x;
  }
  // compile(text) -> function(scope {x, ans, deg}) -> number
  // each step of a sum gets its own two sides (a shared var in a loop made 12x3 call itself for ever)
  function bin(op, l, r) {
    return op === '+' ? function (s) { return l(s) + r(s); } : op === '-' ? function (s) { return l(s) - r(s); } :
      op === '*' ? function (s) { return l(s) * r(s); } : function (s) { return l(s) / r(s); };
  }
  function post1(k, l) { return k === '!' ? function (s) { return fact(l(s)); } : function (s) { return l(s) / 100; }; }
  // extra: more letters that may stand for numbers (the graph's sliders); the result's .vars lists the letters used
  function compile(src, extra) {
    var t = tokens(src, extra), p = 0, used = {};
    if (!t.length) throw new Error('Type a sum');
    function peek() { return t[p]; }
    function eat(k) { var x = t[p]; if (!x || x.k !== k) throw new Error(k === ')' ? 'A bracket isn’t closed' : 'Something’s missing'); p++; return x; }
    function startsValue(x) { return x && (x.k === 'n' || x.k === 'v' || x.k === 'f' || x.k === '(' || x.k === '√'); }
    function expr() {
      var a = term();
      while (peek() && (peek().k === '+' || peek().k === '-')) {
        var op = t[p++].k;
        a = bin(op, a, term());
      }
      return a;
    }
    function term() {
      var a = unary();
      for (;;) {
        var x = peek(), op;
        if (x && (x.k === '*' || x.k === '/')) { op = x.k; p++; }
        else if (startsValue(x)) op = '*';
        else break;
        a = bin(op, a, unary());
      }
      return a;
    }
    function unary() {
      var x = peek();
      if (x && x.k === '-') { p++; var a = unary(); return function (s) { return -a(s); }; }
      if (x && x.k === '+') { p++; return unary(); }
      return power();
    }
    function power() {
      var a = post();
      if (peek() && peek().k === '^') { p++; var b = unary(), l = a; return function (s) { return Math.pow(l(s), b(s)); }; }
      return a;
    }
    function post() {
      var a = prim();
      while (peek() && (peek().k === '!' || peek().k === '%')) {
        a = post1(t[p++].k, a);
      }
      return a;
    }
    function prim() {
      var x = t[p++];
      if (!x) throw new Error('Something’s missing at the end');
      if (x.k === 'n') return function () { return x.v; };
      if (x.k === 'v') {
        if (x.v === 'pi') return function () { return Math.PI; };
        if (x.v === 'e') return function () { return Math.E; };
        if (x.v === 'ans') return function (s) { return s.ans || 0; };
        var nm = x.v; used[nm] = 1;
        return nm === 'x' ? function (s) { return s.x; } : function (s) { return s[nm]; };
      }
      if (x.k === '(') { var a = expr(); eat(')'); return a; }
      if (x.k === '|') { var b = expr(); eat('|'); return function (s) { return Math.abs(b(s)); }; }
      if (x.k === '√') { var r = power(); return function (s) { return Math.sqrt(r(s)); }; }
      if (x.k === 'f') {
        var arg, base = null;
        if (peek() && peek().k === '(') {
          p++; arg = expr();
          if (x.v === 'log' && peek() && peek().k === ',') { p++; base = arg; arg = expr(); }
          eat(')');
          // sin(30)^2 and the like
          if (peek() && peek().k === '^') { p++; var pw = unary(), inner = apply(x.v, arg, base); return function (s) { return Math.pow(inner(s), pw(s)); }; }
        } else arg = power();
        return apply(x.v, arg, base);
      }
      throw new Error('Something’s missing');
    }
    function apply(f, a, base) {
      function rad(s, v) { return s.deg ? v * Math.PI / 180 : v; }
      function back(s, v) { return s.deg ? v * 180 / Math.PI : v; }
      function clean(v) { return Math.abs(v) < 1e-12 ? 0 : v; }
      switch (f) {
        case 'sin': return function (s) { return clean(Math.sin(rad(s, a(s)))); };
        case 'cos': return function (s) { return clean(Math.cos(rad(s, a(s)))); };
        case 'tan': return function (s) { var v = rad(s, a(s)); return Math.abs(Math.cos(v)) < 1e-12 ? NaN : clean(Math.tan(v)); };
        case 'sec': return function (s) { return 1 / Math.cos(rad(s, a(s))); };
        case 'csc': return function (s) { return 1 / Math.sin(rad(s, a(s))); };
        case 'cot': return function (s) { return 1 / Math.tan(rad(s, a(s))); };
        case 'asin': case 'arcsin': return function (s) { return back(s, Math.asin(a(s))); };
        case 'acos': case 'arccos': return function (s) { return back(s, Math.acos(a(s))); };
        case 'atan': case 'arctan': return function (s) { return back(s, Math.atan(a(s))); };
        case 'ln': return function (s) { return Math.log(a(s)); };
        case 'log': return base ? function (s) { return Math.log(a(s)) / Math.log(base(s)); } : function (s) { return Math.log10(a(s)); };
        case 'log2': return function (s) { return Math.log2(a(s)); };
        default: return function (s) { return Math[f](a(s)); };
      }
    }
    var fn = expr();
    if (p < t.length) throw new Error(t[p].k === ')' ? 'There’s an extra bracket' : 'I can’t follow that');
    var out = function (s) { return fn(s); }; out.vars = Object.keys(used); return out;
  }
  // a number as people write it: up to 10 significant figures, standard form when very big or small
  function num(v, sf) {
    if (typeof v !== 'number' || isNaN(v)) return 'Not a number';
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 1e10 || a < 1e-6) {
      var e = v.toExponential((sf || 10) - 1).split('e');
      return e[0].replace(/\.?0+$/, '') + ' × 10^' + (+e[1]);
    }
    return String(+v.toPrecision(sf || 10)).replace('-', '−');
  }

  // ------------------------------------------------------------------ small pieces of page
  // a set of a few choices: [['v', 'Label']], the chosen one black, the rest grey
  function seg(name, opts, on) {
    return '<div class="tl-seg" role="radiogroup" data-name="' + name + '">' + opts.map(function (o) {
      return '<button type="button" role="radio" aria-checked="' + (String(o[0]) === String(on)) + '" data-v="' + esc(o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function onSeg(root, fn) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('.tl-seg button'); if (!b || !root.contains(b)) return;
      var g = b.parentNode;
      $$('button', g).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      fn(g.getAttribute('data-name'), b.getAttribute('data-v'));
    });
  }
  // Multiple choice: the choices are always on show; click one, or type it (its letter or its words) and press Enter.
  function pickKey(i) { return '<i class="pk-l" aria-hidden="true">' + 'ABCDEFGH'.charAt(i) + '</i>'; }
  function pickForm(hint) {
    return '<form class="pk-f" autocomplete="off"><input class="pk-a" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Type your answer" placeholder="' + esc(hint) + '"><button type="submit" class="tl-btn">Check</button></form><p class="pk-m soft" aria-live="polite"></p>';
  }
  function pickNorm(s) { return String(s).toLowerCase().replace(/^\s*(the|an?)\s+(?=\S)/, '').replace(/[^a-z0-9]/g, ''); }
  function apart(a, b) { // letters to change to turn one word into the other
    var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
    return p[b.length];
  }
  // names: for each choice, the words that mean it. o.letters: A, B, C… pick too. o.near: forgive a small slip, or half a name.
  function pickRead(typed, names, o) {
    var s = pickNorm(typed), hit = -1; if (!s) return -1;
    names.forEach(function (n, i) { if (n.some(function (w) { return pickNorm(w) === s; })) hit = i; });
    if (hit >= 0) return hit;
    if (o.letters && /^[a-h1-8]$/.test(s)) { hit = /\d/.test(s) ? +s - 1 : s.charCodeAt(0) - 97; return hit < names.length ? hit : -1; }
    if (!o.near || s.length < 3) return -1;
    var by = function (f) { var g = []; names.forEach(function (n, i) { if (n.some(function (w) { return f(pickNorm(w)); })) g.push(i); }); return g.length === 1 ? g[0] : -1; };
    hit = by(function (w) { return w.indexOf(s) === 0; });
    return hit >= 0 ? hit : by(function (w) { return w.length > 3 && apart(w, s) <= (w.length > 7 ? 2 : 1); });
  }
  // wires the box up: fn(i) with the choice typed
  function onPick(root, names, o, fn) {
    var f = $('.pk-f', root), a = $('.pk-a', root), m = $('.pk-m', root); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!a.value.trim()) return;
      var i = pickRead(a.value, names, o);
      if (i < 0) { m.textContent = 'That isn’t one of the choices.'; a.select(); return; }
      fn(i);
    });
    a.addEventListener('input', function () { m.textContent = ''; });
    if (!matchMedia('(hover: none)').matches) a.focus({ preventScroll: true });
  }
  // once answered the box makes way for the result; Enter then goes on
  function pickDone(root) {
    $$('.pk-f, .pk-m', root).forEach(function (x) { x.remove(); });
    var n = $('[data-a=next]', root); if (n && !matchMedia('(hover: none)').matches) n.focus({ preventScroll: true });
  }
  function toast(msg) {
    var t = $('.tl-toast') || document.body.appendChild(el('<div class="tl-toast" role="status" aria-live="polite"></div>'));
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function copy(text) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast('Copied'); }, function () {
      var a = document.body.appendChild(el('<textarea class="sr"></textarea>')); a.value = text; a.select();
      try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Couldn’t copy'); } a.remove();
    });
  }
  // the subjects (the main site's list, hub.json)
  var subjects = null;
  function sites() {
    if (!subjects) subjects = fetch('/hub.json', { credentials: 'same-origin' }).then(function (r) { return r.json(); })
      .then(function (j) { return (j.sites || []).filter(function (s) { return s.origin; }); }).catch(function () { subjects = null; return []; });
    return subjects;
  }
  // a script from a subject site (its data), read once
  var scripts = {};
  function script(src) {
    if (!scripts[src]) scripts[src] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete scripts[src]; no(new Error('Couldn’t load it. Check your connection.')); };
      document.head.appendChild(s);
    });
    return scripts[src];
  }

  // ------------------------------------------------------------------ the page
  var GROUP = { time: 'time.js', maths: 'maths.js', ref: 'ref.js', eq: 'equations.js', study: 'study.js', words: 'words.js', chem: 'chem.js', geo: 'geo.js', practice: 'practice.js', circuits: 'circuits.js', glossary: 'glossary.js', cs: 'cs.js', recall: 'recall.js', listening: 'listening.js' };
  function def(id, d) { defs[id] = d; }
  function need(file) {
    if (!loading[file]) loading[file] = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = '/apps/' + file + '?v=21'; s.onload = ok;
      s.onerror = function () { delete loading[file]; no(new Error('Couldn’t load this tool. Check your connection and try again.')); };
      document.head.appendChild(s);
    });
    return loading[file];
  }
  var ALIAS = { sketch: 'graph' };   // apps that became part of another
  function current() { var h = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/')[0]; h = ALIAS[h] || h; return LIST.filter(function (x) { return x[0] === h; })[0]; }
  // a site of its own: nothing here leads back to the revision site, and no account is needed
  var SITE = ' ', FOOTS = ' ';
  var ROOT = { t: 'Apps', href: '/apps/' };
  function catOf(id) { return CATS.filter(function (c) { return c[2].indexOf(id) >= 0; })[0]; }
  function cat() { var m = /^#\/c\/([\w-]+)/.exec(location.hash); return m ? CATS.filter(function (c) { return c[0] === m[1]; })[0] : null; }
  function own() { var l = $('#logo', app); if (l) l.remove(); }
  function tiles(title, list) {   // [name, href, words under it]
    return [el('<h1 class="big"><span class="t">' + esc(title) + '</span></h1>'), el('<div class="ax-tiles">' + list.map(function (x) {
      return '<a class="ax-tile" href="' + x[1] + '"><span class="ax-n">' + esc(x[0]) + '</span><span class="ax-d">' + esc(x[2]) + '</span></a>';
    }).join('') + '</div>')];
  }
  function names(list) {
    return el('<div class="body">' + list.map(function (x, i) {
      return '<a class="row" href="' + x[1] + '"><span class="t" data-f="' + esc(x[0]) + '">' + esc(x[0]) + '</span>' + (i < list.length - 1 ? ',' : '') + '</a>';
    }).join(' ') + '</div>');
  }
  // as soon as an app is picked, the names go back to plain (as on the home page)
  app.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'), names = app.querySelector('.main.names');
    if (a && names && !e.button && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) names.classList.add('picked');
  });
  // Every app but Equations fits the window: no page scroll. Parts marked data-fill (the calculator, the graph, a
  // writing box) take the room there is, down to the height in data-fill; a big clock gets smaller; then, if it still
  // doesn't fit, the whole app is drawn smaller.
  function fitting(inner) {
    var root = document.scrollingElement || document.documentElement, raf = 0;
    function size(f, h) { if (f.tagName === 'CANVAS') { if (+f.dataset.fillH !== h) { f.dataset.fillH = h; f.dispatchEvent(new Event('fill')); } } else f.style.height = h + 'px'; }
    // room left: the page fills the window with the footer at the bottom, so it's the gap above the footer, or less
    // than nothing when the page is taller than the window
    function room() {
      var over = root.scrollHeight - window.innerHeight; if (over > 0) return -over;
      var foot = document.querySelector('.pl-foot');
      return foot ? Math.floor(foot.getBoundingClientRect().top - inner.getBoundingClientRect().bottom - 28) : 0;
    }
    function fit() {
      raf = 0;
      if (!inner.isConnected || document.fullscreenElement || document.webkitFullscreenElement) return;
      inner.style.zoom = '';
      var clk = $('.tl-clock', inner), fills = $$('[data-fill]', inner);
      if (clk) clk.style.fontSize = '';
      fills.forEach(function (f) { size(f, +f.dataset.fill); });
      var spare = room();
      if (fills.length && spare > 0) {
        var grow = Math.floor(spare / fills.length);
        fills.forEach(function (f) { size(f, +f.dataset.fill + grow); });
        spare = room();
        if (spare < 0) fills.forEach(function (f) { size(f, Math.max(+f.dataset.fill, +f.dataset.fill + grow + Math.floor(spare / fills.length) - 1)); });
      }
      spare = room();
      if (spare < 0 && clk) {
        var h = clk.offsetHeight, fs = parseFloat(getComputedStyle(clk).fontSize);
        clk.style.fontSize = Math.max(44, fs * (h + spare) / h) + 'px';
        spare = room();
      }
      for (var k = 0, z = 1; spare < 0 && k < 4 && z > .6; k++) {   // zoom changes more than the box's own height, so a few rounds
        var ih = inner.offsetHeight * z; z = Math.max(.6, z * (ih + spare - 2) / ih); inner.style.zoom = z;
        spare = room();
      }
    }
    function soon() { if (!raf) raf = requestAnimationFrame(fit); }
    var mo = new MutationObserver(function (list) { if (list.some(function (m) { return !(m.target.closest && m.target.closest('.tl-clock')); })) soon(); });
    mo.observe(inner, { childList: true, subtree: true });
    window.addEventListener('resize', soon);
    var t = setTimeout(soon, 400);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
    soon();
    return function () { mo.disconnect(); window.removeEventListener('resize', soon); clearTimeout(t); cancelAnimationFrame(raf); inner.style.zoom = ''; };
  }
  function render() {
    if (stop) { try { stop(); } catch (e) {} stop = null; }
    awake(false);
    var on = current();
    if (on && on[4]) { location.replace(on[4]); return; }   // an app with a page of its own
    document.title = on ? on[1] + ' · Apps' : 'Apps · JB Revision';
    if (!on && cat()) { location.replace('#/'); return; }   // the groups are gone: every app has a tile of its own
    if (!on) {
      var order = []; CATS.forEach(function (c) { c[2].forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); }); });
      LIST.forEach(function (x) { if (order.indexOf(x[0]) < 0) order.push(x[0]); });
      PL.frame({ app: app, home: true, key: 'apps', mainCls: 'W ax-page', site: SITE, foots: FOOTS, main: tiles('Apps', order.map(function (id) { var x = LIST.filter(function (y) { return y[0] === id; })[0]; return [x[1], x[4] || '#/' + x[0], x[3]]; })) });
      own();
      // the translator needs Cloudflare's AI switched on for the site: no tile until it is
      var tr = $('.ax-tile[href="#/translate"]', app);
      if (tr) { tr.hidden = true; fetch('/api/translate').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.on) tr.hidden = false; }).catch(function () {}); }
      return;
    }
    // one app, as a page of its own
    var box = el('<div class="tl"><h1 class="big"><span class="t" data-f="' + esc(on[1]) + '">' + esc(on[1]) + '</span></h1><div class="tl-in"><p class="soft">Loading…</p></div></div>');
    PL.frame({ app: app, key: 'apps:' + on[0], ownTitle: true, main: [box], root: ROOT, up: ROOT, site: SITE, foots: FOOTS, mainCls: 'W' });
    own();
    var inner = $('.tl-in', box);
    (on[0] === 'recall' ? need('equations.js').then(function () { return need(GROUP[on[2]]); }) : need(GROUP[on[2]])).then(function () {
      if (current() !== on) return;
      inner.innerHTML = '';
      var r = defs[on[0]].open(inner, on), unfit = on[0] === 'equations' ? null : fitting(inner);
      stop = function () { if (typeof r === 'function') r(); if (unfit) unfit(); };
    }, function (e) { inner.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
  }
  // the old addresses: /apps/#calculator, and the two equation tools that are one app now
  (function () {
    var h = location.hash.replace(/^#\/?/, ''), m = { formulas: 'equations', 'physics-equations': 'equations' };
    if (h && (m[h] || !/^\//.test(location.hash.slice(1)))) history.replaceState(null, '', '#/' + (m[h] || h));
  })();
  window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
  render();

  return { def: def, $: $, $$: $$, esc: esc, el: el, load: load, save: save, chime: chime, audio: audio, clock: clock, countdown: countdown, awake: awake,
    compile: compile, need: need, num: num, seg: seg, onSeg: onSeg, pickKey: pickKey, pickForm: pickForm, pickRead: pickRead, onPick: onPick, pickDone: pickDone, toast: toast, copy: copy, sites: sites, script: script, fact: fact };
})();
