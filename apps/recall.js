/* Equation recall: a quantity or equation is named, with the letters it uses, and the equation is typed from memory.
   The equations are the Equations app's own (equations.js). What is typed is checked as maths, not as text: values
   that make the real equation true must make the typed one true, and changing any one letter must make it false. So
   any order, either side first and any correct rearrangement are all accepted, in letters or in words
   (force = mass x acceleration). Ones missed come back first next time. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;
  var GREEK = { theta: 'θ', lambda: 'λ', rho: 'ρ' }, AVOGADRO = 6.02e23, ROUND = 10, FEWEST = 5;
  var FRAC = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 };
  var SUP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
  // probability is written P(A or B), so these letters are typed that way
  var PROB = {
    P_A: ['P(A)', 'P\\s*\\(\\s*A\\s*\\)'], P_B: ['P(B)', 'P\\s*\\(\\s*B\\s*\\)'],
    P_or: ['P(A or B)', 'P\\s*\\(\\s*A\\s*(?:or|∪|u)\\s*B\\s*\\)'], P_u: ['P(A or B)', 'P\\s*\\(\\s*A\\s*(?:or|∪|u)\\s*B\\s*\\)'],
    P_and: ['P(A and B)', 'P\\s*\\(\\s*A\\s*(?:and|∩|n|&)\\s*B\\s*\\)'], P_n: ['P(A and B)', 'P\\s*\\(\\s*A\\s*(?:and|∩|n|&)\\s*B\\s*\\)'],
    P_c: ['P(A|B)', 'P\\s*\\(\\s*A\\s*(?:\\||given)\\s*B\\s*\\)'], P_not: ['P(not A)', 'P\\s*\\(\\s*(?:not\\s*A|A\\s*[\'’])\\s*\\)']
  };
  var FUNCS = ['squareroot', 'arcsin', 'arccos', 'arctan', 'sqrt', 'asin', 'acos', 'atan', 'sin', 'cos', 'tan'];

  // ------------------------------------------------------------------ the equations that can be asked
  // the simple way to type a letter: E_k is Ek, theta is theta (its button types θ)
  function typed(id) { return PROB[id] ? PROB[id][0] : id.replace('_', ''); }
  function button(id) {
    if (PROB[id]) return PROB[id][0];
    var s = typed(id).replace(/theta|lambda|rho/, function (g) { return GREEK[g]; });
    return /^d[^0-9]/.test(s) ? 'Δ' + s.slice(1) : s;
  }
  function names(ids) {
    var list = [], base = {};
    ids.forEach(function (id) { var b = id.split('_')[0]; base[b] = (base[b] || 0) + 1; });
    ids.forEach(function (id) {
      var a = [id, id.replace('_', '')];
      if (id.indexOf('_') > 0 && base[id.split('_')[0]] === 1 && ids.indexOf(id.split('_')[0]) < 0) a.push(id.split('_')[0]);   // E for E_k
      a.slice().forEach(function (s) {
        var g = s.replace(/theta|lambda|rho/, function (w) { return GREEK[w]; });
        if (g !== s) a.push(g);
        if (/^d[A-Zthl]/.test(s)) [s, g].forEach(function (x) { a.push('Δ' + x.slice(1), 'delta' + x.slice(1)); });
      });
      a.forEach(function (s) { if (!list.some(function (n) { return n.s === s; })) list.push({ s: s, id: id }); });
    });
    return list.sort(function (x, y) { return y.s.length - x.s.length; });
  }
  // words for a letter: what it means, and other usual names. A word that could mean two of the letters isn't taken.
  var SAY = {
    'gravitational field strength': ['gravity', 'field strength'], 'distance moved along the force': ['distance', 'distance moved'],
    'perpendicular distance to the pivot': ['distance', 'perpendicular distance'], 'speed': ['velocity'], 'velocity': ['speed'],
    'final speed': ['final velocity'], 'starting speed': ['initial speed', 'initial velocity', 'starting velocity'],
    'final velocity': ['final speed'], 'starting velocity': ['initial speed', 'initial velocity', 'starting speed'],
    'work done': ['work', 'energy', 'energy transferred'], 'energy transferred': ['energy'], 'potential difference': ['voltage', 'pd', 'p.d.'],
    'kinetic energy': ['energy', 'ke'], 'gravitational potential energy': ['potential energy', 'gpe', 'energy'], 'elastic potential energy': ['potential energy', 'epe', 'energy'],
    'temperature change': ['change in temperature'], 'specific heat capacity': ['shc'], 'magnetic flux density': ['flux density', 'magnetic field strength'],
    'relative formula mass': ['formula mass', 'molar mass'], 'amount': ['moles', 'number of moles'], 'area of the cross-section': ['cross-sectional area', 'area'],
    'curved surface area': ['area'], 'perpendicular height': ['height'], 'slant height': ['length'], 'opposite side': ['opposite'], 'adjacent side': ['adjacent'],
    'the angle': ['angle'], 'the angle at the centre': ['angle'], 'the angle between them': ['angle'], 'the gradient': ['gradient'], 'the distance': ['distance'],
    'the radius': ['radius'], 'mass': ['mass'], 'number of particles': ['particles'], 'spring constant': ['constant'], 'pressure': ['pressure'],
    'wave speed': ['speed', 'velocity'], 'orbital speed': ['speed', 'velocity'], 'radius of the orbit': ['radius'], 'time for one orbit': ['time', 'period', 'time period'], 'depth': ['height']
  };
  function noThe(s) { return String(s).toLowerCase().replace(/\bthe\b/g, ' ').replace(/\s+/g, ' ').trim(); }
  function phrases(e, ids) {
    var of = {};
    ids.forEach(function (id) {
      var what = e.V[id].what;
      [what].concat(SAY[what] || []).forEach(function (w) {
        w = noThe(w);
        if (w.length < 2) return;
        if (!(w in of)) of[w] = id; else if (of[w] !== id) of[w] = null;
      });
    });
    return Object.keys(of).filter(function (w) { return of[w]; }).sort(function (a, b) { return b.length - a.length; }).map(function (w) {
      return { id: of[w], re: new RegExp('^' + w.replace(/[.*+?^$()[\]{}|\\]/g, '\\$&').replace(/[ -]/g, '[\\s-]*') + '(?![a-z])', 'i') };
    });
  }
  function has(t, n) { return !!t && (t.o === 'v' && t.n === n || has(t.a, n) || has(t.b, n)); }
  var LIST = T.eqAll.filter(function (e) {
    // no word equations ("percentage change = ...") and nothing that is only there to be read
    return e.L && !e.V._order.some(function (id) { return /^\\(text|%)/.test(e.V[id].tex); });
  }).map(function (e) {
    var ids = e.V._order.filter(function (id) { return has(e.L, id) || has(e.R, id); });
    return { e: e, id: e.id, name: e.name, sub: e.sub, sec: e.sec, ids: ids, names: names(ids), words: phrases(e, ids), deg: !!e.more.deg,
      pi: has(e.L, 'pi') || has(e.R, 'pi'), pm: !!e.more.alt };
  });

  // ------------------------------------------------------------------ reading what is typed
  function Unread(m) { this.kind = m; }
  function tidy(s) {
    return String(s).replace(/[×·⋅∙✕]/g, '*').replace(/÷|∕/g, '/').replace(/[−–—]/g, '-').replace(/\*\*/g, '^').replace(/∆/g, 'Δ')
      .replace(/\+\s*\/?\s*-|∓/g, '±').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, function (m) { return '^(' + m.replace(/./g, function (c) { return SUP[c]; }) + ')'; })
      .replace(/[₀-₉]/g, function (c) { return '_' + (c.charCodeAt(0) - 8320); })
      .replace(/_\s*[({]\s*(\w+)\s*[)}]/g, '_$1').replace(/[[{]/g, '(').replace(/[\]}]/g, ')')
      .replace(/\bthe\b/gi, ' ').replace(/\b(multiplied|times)(\s+by)?\b/gi, '*').replace(/\b(divided\s+by|over)\b/gi, '/').replace(/\bequals\b/gi, '=')
      .replace(/\bplus\b/gi, '+').replace(/\bminus\b/gi, '-').replace(/\bsquared\b/gi, '^2').replace(/\bcubed\b/gi, '^3').replace(/\b(a\s+|one\s+)?half(\s+of)?\b/gi, ' (1/2) ')
      .replace(/\bsine\b/gi, 'sin').replace(/\bcosine\b/gi, 'cos').replace(/\btangent\b/gi, 'tan')
      .replace(/delta\s+/gi, 'delta').replace(/Δ\s+/g, 'Δ').replace(/square\s*root(\s*of)?/gi, 'sqrt');
  }
  function lex(s, q, inverse) {
    var out = [], i = 0, m;
    function at(re) { return (m = re.exec(s.slice(i))); }
    function push(k, v, len) { out.push({ k: k, v: v }); i += len; }
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      // v2 is v squared (p1 and V2 are letters' own names, taken before this)
      if ((c === '2' || c === '3') && i && /[A-Za-zΔθλρ]/.test(s[i - 1]) && out.length && out[out.length - 1].k === 'v' && !/^\d/.test(s.slice(i + 1))) { push('^', '^', 0); push('n', +c, 1); continue; }
      if (at(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i)) { push('n', parseFloat(m[0]), m[0].length); continue; }
      if (FRAC[c]) { push('n', FRAC[c], 1); continue; }
      if ('+-*/^()=±√'.indexOf(c) >= 0) { push(c, c, 1); continue; }
      var prob = null;
      q.ids.forEach(function (id) { if (PROB[id] && !prob && at(new RegExp('^' + PROB[id][1], 'i'))) prob = { id: id, len: m[0].length }; });
      if (prob) { push('v', prob.id, prob.len); continue; }
      var word = null;
      for (var w = 0; w < q.words.length && !word; w++) if (at(q.words[w].re)) word = { id: q.words[w].id, len: m[0].length };
      if (word) { push('v', word.id, word.len); continue; }
      // sin^-1 is the inverse
      if (at(/^(sin|cos|tan)\s*\^\s*\(?\s*-\s*1\s*\)?/i)) { push('f', 'a' + m[1].toLowerCase(), m[0].length); continue; }
      var rest = s.slice(i), low = rest.toLowerCase(), f = null;
      for (var k = 0; k < FUNCS.length && !f; k++) if (low.indexOf(FUNCS[k]) === 0 && (inverse || !/^a(sin|cos|tan)/.test(FUNCS[k]))) f = FUNCS[k];
      if (f) { push('f', f.replace('arc', 'a').replace('squareroot', 'sqrt'), f.length); continue; }
      // a letter: the longest that matches, the same case first, another case only when that can mean one thing
      var exact = null, loose = [];
      q.names.forEach(function (n) {
        if (!exact && rest.indexOf(n.s) === 0) exact = n;
        if (low.indexOf(n.s.toLowerCase()) === 0 && (!loose.length || n.s.length === loose[0].s.length) && !loose.some(function (o) { return o.id === n.id; })) loose.push(n);
      });
      if (q.pi && (c === 'π' || low.indexOf('pi') === 0) && !(exact && exact.s.length > 2)) { push('n', Math.PI, c === 'π' ? 1 : 2); continue; }
      var hit = loose.length === 1 && (!exact || loose[0].s.length > exact.s.length) ? loose[0] : exact;
      if (hit) { push('v', hit.id, hit.s.length); continue; }
      if (c === 'π') { push('n', Math.PI, 1); continue; }
      if (c === 'x' || c === 'X') { push('*', '*', 1); continue; }   // x for times, when x isn't one of the letters
      if (/[A-Za-zͰ-Ͽ]/.test(c)) throw new Unread('“' + c + '” isn’t one of the letters here.');
      throw new Unread('I can’t read “' + c + '”.');
    }
    // the constants, however they are rounded
    out.forEach(function (t) {
      if (t.k !== 'n') return;
      if (q.pi && t.v >= 3.14 && t.v <= 3.1416) t.v = Math.PI;
      if (Math.abs(t.v / AVOGADRO - 1) < .001) t.v = AVOGADRO;
      if (Math.abs(t.v - 6.02) < .0025 && q.e.name === 'Number of particles') t.v = 6.02;
    });
    return out;
  }
  // tight: in m/2as everything after the / is underneath; otherwise only the next thing is
  function parse(t, tight) {
    var p = 0;
    function peek() { return t[p] && t[p].k; }
    function starts() { return /^(n|v|f|\(|√)$/.test(peek() || ''); }
    function expr() {
      var a = term();
      while (peek() === '+' || peek() === '-' || peek() === '±') { var op = t[p++].k; a = { o: op, a: a, b: term() }; }
      return a;
    }
    function term() {
      var a = unary();
      for (;;) {
        if (peek() === '*') { p++; a = { o: '*', a: a, b: unary() }; }
        else if (peek() === '/') {
          p++; var d = unary();
          if (tight) while (starts()) d = { o: '*', a: d, b: power() };
          a = { o: '/', a: a, b: d };
        }
        else if (starts()) a = { o: '*', a: a, b: power() };
        else return a;
      }
    }
    function unary() {
      if (peek() === '-') { p++; return { o: 'neg', a: unary() }; }
      if (peek() === '+') { p++; return unary(); }
      if (peek() === '±') { p++; return { o: '±', a: { o: 'n', v: 0 }, b: unary() }; }
      return power();
    }
    function power() { var a = atom(); if (peek() === '^') { p++; return { o: '^', a: a, b: unary() }; } return a; }
    function close() { if (peek() !== ')') throw new Unread('A bracket isn’t closed.'); p++; }
    function atom() {
      var x = t[p++];
      if (!x) throw new Unread('Something’s missing at the end.');
      if (x.k === 'n') return { o: 'n', v: x.v };
      if (x.k === 'v') return { o: 'v', n: x.v };
      if (x.k === '(') { var a = expr(); close(); return a; }
      if (x.k === '√') return { o: 'f', n: 'sqrt', a: power() };
      if (x.k === 'f') return { o: 'f', n: x.v, a: power() };
      throw new Unread(x.k === ')' ? 'There’s an extra bracket.' : 'I can’t follow that. Check the signs.');
    }
    var e = expr();
    if (p < t.length) throw new Unread(t[p].k === ')' ? 'There’s an extra bracket.' : 'I can’t follow that.');
    return e;
  }
  function read(src, q, tight, inverse) {
    var t = lex(tidy(src), q, inverse), eq = [];
    if (!t.length) throw new Unread('Type the equation first.');
    t.forEach(function (x, i) { if (x.k === '=') eq.push(i); });
    if (eq.length > 1) throw new Unread('Use one = sign.');
    var L, R;
    if (eq.length) {
      if (!eq[0] || eq[0] === t.length - 1) throw new Unread('Put something on both sides of the =.');
      L = parse(t.slice(0, eq[0]), tight); R = parse(t.slice(eq[0] + 1), tight);
    } else {
      // only a right-hand side: it goes with the thing asked for, when that is on its own on the left
      if (q.e.L.o !== 'v') throw new Unread('Type the whole equation, with an = sign.');
      L = { o: 'v', n: q.e.L.n }; R = parse(t, tight);
    }
    return { L: L, R: R, pm: t.some(function (x) { return x.k === '±'; }) };
  }

  // ------------------------------------------------------------------ checking it as maths
  // [value, size of what made it]: the size says how close two sides must be to count as equal
  function val(t, v, deg, sg) {
    var k = deg ? Math.PI / 180 : 1, a, b, r;
    if (t.o === 'n') return [t.v, Math.abs(t.v)];
    if (t.o === 'v') return t.n === 'pi' && v.pi === undefined ? [Math.PI, Math.PI] : [v[t.n], Math.abs(v[t.n])];
    a = val(t.a, v, deg, sg); if (t.b) b = val(t.b, v, deg, sg);
    switch (t.o) {
      case '+': return [a[0] + b[0], a[1] + b[1]];
      case '-': return [a[0] - b[0], a[1] + b[1]];
      case '±': return [a[0] + sg * b[0], a[1] + b[1]];
      case 'neg': return [-a[0], a[1]];
      case '*': return [a[0] * b[0], a[1] * b[1]];
      case '/': return [a[0] / b[0], a[1] / Math.abs(b[0])];
      case '^': r = Math.pow(a[0], b[0]); break;
      default: r = { sin: Math.sin(a[0] * k), cos: Math.cos(a[0] * k), tan: Math.tan(a[0] * k), asin: Math.asin(a[0]) / k, acos: Math.acos(a[0]) / k,
        atan: Math.atan(a[0]) / k, sqrt: Math.sqrt(a[0]) }[t.n];
    }
    return [r, Math.abs(r)];
  }
  function holds(x, v, deg) {
    return (x.pm ? [1, -1] : [1]).some(function (sg) {
      var a = val(x.L, v, deg, sg), b = val(x.R, v, deg, sg);
      return isFinite(a[0]) && isFinite(b[0]) && Math.abs(a[0] - b[0]) <= 1e-8 * (a[1] + b[1]);
    });
  }
  // sets of values that make the real equation true: all but one letter picked at random, that one worked out
  function points(q) {
    if (q.pts) return q.pts;
    var e = q.e, out = [];
    function rnd(a, b) { return a + Math.random() * (b - a); }
    var order = [e.L.o === 'v' ? e.L.n : null, 'r', 'c'].concat(q.ids.slice().reverse()).filter(function (id) { return id && q.ids.indexOf(id) >= 0; });
    var dep, steps;
    for (var i = 0; i < order.length && !steps; i++) {
      dep = order[i];
      if (e.L.o === 'v' && e.L.n === dep) steps = [{ R: e.R }];
      else steps = T.eqShow.solve(e, dep);
    }
    var from = T.eqStrip(steps[steps.length - 1].R);
    for (var n = 0; out.length < 8 && n < 400; n++) {
      var v = {};
      q.ids.forEach(function (id) {
        if (q.pm) v[id] = id === 'b' ? rnd(8, 12) * (n % 4 < 2 ? 1 : -1) : rnd(1, 3);
        else if (q.deg && /^(theta|A|B|C)$/.test(id) && e.V[id].unit === '°') v[id] = rnd(20, 70);
        else if ((id === 'x' || id === 'y') && q.ids.indexOf('a') >= 0 && q.ids.indexOf('r') >= 0) v[id] = rnd(6, 9);
        else v[id] = rnd(1.5, 4.5);
      });
      v[dep] = T.eqValue(from, v, q.deg);
      if (q.pm && n % 2) v[dep] = T.eqValue(T.eqStrip({ o: e.R2.o, a: e.R2.a, b: e.R2.b }), v, q.deg);
      if (isFinite(v[dep]) && holds({ L: e.L, R: q.pm && n % 2 ? e.R2 : e.R }, v, q.deg)) out.push(v);
    }
    return (q.pts = out);
  }
  function judge(x, q) {
    var pts = points(q);
    if (q.ids.some(function (id) { return !has(x.L, id) && !has(x.R, id); })) return 'missing';
    if (q.pm && !x.pm) return 'onesign';
    if (!pts.every(function (v) { return holds(x, v, q.deg); })) return 'wrong';
    // still true with a letter changed: it says nothing about that letter (m = m, 0 = 0)
    var real = q.ids.every(function (id) {
      return pts.some(function (v) { var w = {}; for (var k in v) w[k] = v[k]; w[id] = v[id] * 1.37 + .11; return !holds(x, w, q.deg); });
    });
    return real ? 'right' : 'wrong';
  }
  // {ok} | {why: 'wrong'|'missing'|'onesign'} | {unread: message}
  function check(src, q) {
    var first = null, unread = null;
    for (var k = 0; k < 4; k++) {   // where a way of reading it is in doubt (m/2as, asin), either will do
      try {
        var x = read(src, q, !!(k & 1), !(k & 2));
        if (x.pm && !q.pm) return { unread: 'This one doesn’t need ±.' };
        var r = judge(x, q);
        if (r === 'right') return { ok: true };
        first = first || r;
      } catch (err) { if (!(err instanceof Unread)) throw err; unread = unread || err.kind; }
    }
    return first ? { ok: false, why: first } : { ok: false, unread: unread };
  }
  T.recall = { list: LIST, check: check, points: points, typed: typed, button: button };

  // ------------------------------------------------------------------ the page
  if (!T.def) return;
  T.def('recall', { open: function (box) {
    var show = T.eqShow, gone = false;
    var subs = T.eqSets().filter(function (s) { return LIST.filter(function (q) { return q.sub === s; }).length >= FEWEST; });
    var st = T.load('recall', { sub: 'Physics' });
    if (subs.indexOf(st.sub) < 0) st.sub = subs[0];
    if (!Array.isArray(st.missed)) st.missed = [];
    box.innerHTML = '<p class="soft">Loading…</p>';
    var stage, qs = [], at = 0, right = 0, missed = [], done = false, slipped = false;
    function shuffled(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
    function typeset(q) { return show.tex(q.e.more.tex || show.eq(q.e, q.e.L, q.e.R), true); }
    function legend(q) {
      return '<dl class="rc-key' + (q.ids.length > 4 ? ' rc-many' : '') + '">' + q.ids.map(function (id) {
        var v = q.e.V[id], how = typed(id), plain = how === id && !GREEK[id] && !/^d[A-Zthl]/.test(id);
        return '<dt>' + show.tex(v.tex) + '</dt><dd>' + esc(v.what) + (plain || PROB[id] ? '' : ' <span class="soft">type ' + esc(how) + '</span>') + '</dd>';
      }).join('') + '</dl>';
    }
    // an equation wider than its space is drawn smaller
    function fit() {
      $$('.rc-eq', stage).forEach(function (d) {
        var k = $('.katex', d), h = $('.katex-html', d);
        if (!k || !h || !d.clientWidth) return;
        k.style.fontSize = '';
        var b = $$('.katex-base', h); if (!b.length) return;
        var w = b[b.length - 1].getBoundingClientRect().right - b[0].getBoundingClientRect().left, room = d.getBoundingClientRect().width;
        if (w > room) k.style.fontSize = (parseFloat(getComputedStyle(k).fontSize) * room / w * .95) + 'px';
      });
    }
    // up to half a round is ones missed before
    function start() {
      var all = shuffled(LIST.filter(function (q) { return q.sub === st.sub; }));
      var back = all.filter(function (q) { return st.missed.indexOf(q.id) >= 0; }).slice(0, ROUND / 2);
      qs = shuffled(back.concat(all.filter(function (q) { return back.indexOf(q) < 0; })).slice(0, ROUND)); at = 0; right = 0; missed = []; ask(); }
    function ask() {
      if (at >= qs.length) return end();
      var q = qs[at]; done = false; slipped = false;
      var keys = q.ids.map(button).concat(['=', '/', '²', '^', '√'], q.pi ? ['π'] : [], q.pm ? ['±'] : []);
      stage.innerHTML = '<div class="rc-ask"><p class="soft vb-n">' + (at + 1) + ' of ' + qs.length + ' · ' + esc(q.sec) + '</p><p class="vb-q rc-q">' + esc(q.name) + '</p>' + legend(q) + '</div>' +
        '<div class="rc-do"><form class="vb-f" autocomplete="off"><input class="vb-a rc-a" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type the equation" placeholder="Letters or words">' +
        '<div class="rc-keys">' + keys.map(function (k, i) { return '<button type="button" class="rc-k' + (i === q.ids.length ? ' rc-op' : '') + '" data-k="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
        '<div class="tl-acts rc-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn soft" data-a="show">Show me</button></div></form>' +
        '<div class="vb-r rc-r" aria-live="polite"></div></div>';
      if (!matchMedia('(hover: none)').matches) $('.rc-a', stage).focus({ preventScroll: true });
    }
    function reveal(ok) {
      var q = qs[at], input = $('.rc-a', stage);
      done = true;
      if (ok && !slipped) right++; else missed.push(q);
      var i = st.missed.indexOf(q.id);
      if (i >= 0) st.missed.splice(i, 1);
      if (!ok || slipped) st.missed.push(q.id);
      T.save('recall', st);
      input.readOnly = true;
      $('.rc-keys', stage).hidden = true; $('.rc-acts', stage).hidden = true;
      $('.rc-r', stage).innerHTML = '<p>' + (ok ? 'Right.' : 'Here it is.') + '</p><div class="rc-eq">' + typeset(q) + '</div>' +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">' + (at + 1 < qs.length ? 'Next' : 'See how you did') + '</button></div>';
      fit();
      // after the Enter that checked it has finished, so it doesn't also press Next
      setTimeout(function () { var n = $('[data-a=next]', stage); if (n && !matchMedia('(hover: none)').matches) n.focus({ preventScroll: true }); }, 60);
    }
    function mark() {
      if (done) return;
      var q = qs[at], r = $('.rc-r', stage), got = check($('.rc-a', stage).value, q);
      if (got.ok) return reveal(true);
      if (got.unread) { r.innerHTML = '<p>' + esc(got.unread) + '</p>'; return; }
      slipped = true;
      r.innerHTML = '<p class="rc-no">' + (got.why === 'missing' ? 'Not quite. It uses every letter listed.' : got.why === 'onesign' ? 'Not quite. There are two answers, so it needs ±.' : 'Not quite.') + ' Try again.</p>';
    }
    function end() {
      stage.innerHTML = '<div class="rc-end"><p class="vb-q">' + right + ' of ' + qs.length + '</p><div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button></div>' +
        (missed.length ? '<p class="soft rc-h">To learn</p><ul class="rc-missed">' + missed.map(function (q) { return '<li><span class="soft">' + esc(q.name) + '</span><div class="rc-eq">' + typeset(q) + '</div></li>'; }).join('') + '</ul>' : '<p class="soft rc-h">All of them, first time.</p>') + '</div>';
      fit();
    }
    show.load().then(function () {
      if (gone) return;
      box.innerHTML = '<div class="tl-row">' + T.seg('sub', subs.map(function (s) { return [s, s]; }), st.sub) + '</div><div class="rc"></div>';
      stage = $('.rc', box);
      stage.addEventListener('submit', function (e) { e.preventDefault(); mark(); });
      stage.addEventListener('pointerdown', function (e) { if (e.target.closest('[data-k]')) e.preventDefault(); });   // keep the keyboard up on phones
      stage.addEventListener('click', function (e) {
        var k = e.target.closest('[data-k]'), a = e.target.closest('[data-a]');
        if (k) {
          var i = $('.rc-a', stage), s = i.selectionStart == null ? i.value.length : i.selectionStart, z = i.selectionEnd == null ? s : i.selectionEnd, add = k.getAttribute('data-k');
          if (add === '√') add = '√(';
          i.value = i.value.slice(0, s) + add + i.value.slice(z); i.focus({ preventScroll: true }); i.setSelectionRange(s + add.length, s + add.length);
          return;
        }
        if (!a) return;
        if (a.dataset.a === 'show' && !done) reveal(false);
        if (a.dataset.a === 'next') { at++; ask(); }
        if (a.dataset.a === 'again') start();
      });
      T.onSeg(box, function (k, v) { st.sub = v; T.save('recall', st); start(); });
      start();
    }, function (err) { box.innerHTML = '<p class="tl-err">' + esc(err.message) + '</p>'; });
    return function () { gone = true; };
  } });
})(window.JBR_TOOLS);
