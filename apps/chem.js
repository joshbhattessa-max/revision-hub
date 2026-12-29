/* Reaction balancer (apps.js): a chemical equation balanced, or a nuclear one (alpha, beta, gamma, neutron) worked out */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  var SYM = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe ' +
    'Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr ' +
    'Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');
  var NAMES = ('hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminium silicon phosphorus sulfur chlorine argon potassium calcium ' +
    'scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton rubidium strontium yttrium zirconium ' +
    'niobium molybdenum technetium ruthenium rhodium palladium silver cadmium indium tin antimony tellurium iodine xenon caesium barium lanthanum cerium praseodymium neodymium ' +
    'promethium samarium europium gadolinium terbium dysprosium holmium erbium thulium ytterbium lutetium hafnium tantalum tungsten rhenium osmium iridium platinum gold mercury ' +
    'thallium lead bismuth polonium astatine radon francium radium actinium thorium protactinium uranium neptunium plutonium americium curium berkelium californium einsteinium ' +
    'fermium mendelevium nobelium lawrencium rutherfordium dubnium seaborgium bohrium hassium meitnerium darmstadtium roentgenium copernicium nihonium flerovium moscovium ' +
    'livermorium tennessine oganesson').split(' ');

  // ------------------------------------------------------------------ chemical: formulas, then the smallest whole numbers that balance
  function formula(s) {   // 'Ca(OH)2', 'CuSO4·5H2O' -> {Ca: 1, O: 2, H: 2}
    var p = 0;
    function count() { var m = /^\d+/.exec(s.slice(p)); if (!m) return 1; p += m[0].length; return +m[0]; }
    function group(end) {
      var out = {};
      while (p < s.length && s[p] !== end) {
        var c = s[p], part;
        if (c === '(' || c === '[') { p++; part = group(c === '(' ? ')' : ']'); if (s[p] !== (c === '(' ? ')' : ']')) throw new Error('A bracket isn’t closed in ' + s); p++; }
        else if (/[A-Z]/.test(c)) {
          var m = /^[A-Z][a-z]?/.exec(s.slice(p)); var e = m[0];
          if (SYM.indexOf(e) < 0 && e.length === 2 && SYM.indexOf(e[0]) >= 0) e = e[0];
          if (SYM.indexOf(e) < 0) throw new Error('There’s no element ' + e);
          p += e.length; part = {}; part[e] = 1;
        } else if (c === '·' || c === '.' || c === '*') { p++; var k = count(), rest = group(end); add(out, rest, k); continue; }
        else throw new Error('I can’t read “' + c + '” in ' + s);
        add(out, part, count());
      }
      return out;
    }
    function add(a, b, k) { for (var e in b) a[e] = (a[e] || 0) + b[e] * k; }
    var r = group(null);
    if (p < s.length) throw new Error('There’s an extra bracket in ' + s);
    return r;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function balance(left, right) {
    var all = left.concat(right), els = [];
    all.forEach(function (f) { for (var e in f.atoms) if (els.indexOf(e) < 0) els.push(e); });
    // rows: elements; columns: each formula, products counted as minus; solved in fractions [top, bottom]
    var M = els.map(function (e) { return all.map(function (f, j) { return [(f.atoms[e] || 0) * (j < left.length ? 1 : -1), 1]; }); });
    var n = all.length, piv = [], r = 0;
    function sub(a, b) { var t = a[0] * b[1] - b[0] * a[1], d = a[1] * b[1], g = gcd(t, d) || 1; return [t / g, d / g]; }
    function mul(a, b) { var t = a[0] * b[0], d = a[1] * b[1], g = gcd(t, d) || 1; return [t / g, d / g]; }
    function div(a, b) { return mul(a, [b[1] * Math.sign(b[0]), Math.abs(b[0])]); }
    for (var c = 0; c < n && r < M.length; c++) {
      var k = -1; for (var i = r; i < M.length; i++) if (M[i][c][0]) { k = i; break; }
      if (k < 0) continue;
      var t = M[r]; M[r] = M[k]; M[k] = t;
      var pv = M[r][c]; M[r] = M[r].map(function (x) { return div(x, pv); });
      for (i = 0; i < M.length; i++) if (i !== r && M[i][c][0]) { var f = M[i][c]; M[i] = M[i].map(function (x, j) { return sub(x, mul(f, M[r][j])); }); }
      piv.push(c); r++;
    }
    var free = []; for (c = 0; c < n; c++) if (piv.indexOf(c) < 0) free.push(c);
    if (free.length !== 1) return { many: free.length > 1 };
    var x = []; x[free[0]] = [1, 1];
    piv.forEach(function (pc, i) { x[pc] = [-M[i][free[0]][0], M[i][free[0]][1]]; });
    var l = x.reduce(function (a, v) { return a / gcd(a, v[1]) * v[1]; }, 1);
    var ints = x.map(function (v) { return v[0] * l / v[1]; }), g = ints.reduce(function (a, v) { return gcd(a, v); }, 0);
    ints = ints.map(function (v) { return v / g; });
    if (ints.every(function (v) { return v < 0; })) ints = ints.map(function (v) { return -v; });
    if (ints.some(function (v) { return v <= 0; })) return { none: true };
    return { k: ints, els: els };
  }
  function sub(s) { return esc(s).replace(/(\d+)/g, '<sub>$1</sub>'); }
  function show(f) {   // H2SO4(aq) with small numbers, the state as typed
    return '<span class="rb-f">' + sub(f.name).replace(/^<sub>(\d+)<\/sub>/, '$1') + (f.state ? '<span class="rb-st">(' + esc(f.state) + ')</span>' : '') + '</span>';
  }
  function side(s) {
    return s.split(/\s+\+\s+|\s*\+\s*(?=[A-Z(\[])/).map(function (x) {
      x = x.trim(); if (!x) throw new Error('Something’s missing on one side');
      var st = /\((s|l|g|aq)\)$/i.exec(x), name = x.replace(/\((s|l|g|aq)\)$/i, '').replace(/^\d+\s*/, '').trim();
      return { name: name, state: st ? st[1].toLowerCase() : '', atoms: formula(name) };
    });
  }

  // ------------------------------------------------------------------ nuclear: mass and atomic numbers kept the same on both sides
  var PART = {
    alpha: { a: 4, z: 2, s: 'He', say: 'alpha particle', sym: 'α' },
    beta: { a: 0, z: -1, s: 'e', say: 'beta particle (an electron)', sym: 'β' },
    gamma: { a: 0, z: 0, s: 'γ', say: 'gamma ray', sym: 'γ' },
    neutron: { a: 1, z: 0, s: 'n', say: 'neutron', sym: 'n' }
  };
  function nuclide(s) {   // 'U-238', 'uranium 238', '238U', 'C14' -> {z, a}
    s = s.trim().replace(/\s+/g, ' ');
    var m = /^([A-Za-z]+)[\s-]*(\d+)$/.exec(s) || /^(\d+)[\s-]*([A-Za-z]+)$/.exec(s), name, a;
    if (!m) return null;
    if (/^\d/.test(m[1])) { a = +m[1]; name = m[2]; } else { name = m[1]; a = +m[2]; }
    var z = SYM.indexOf(name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()) + 1 || NAMES.indexOf(name.toLowerCase()) + 1;
    return z ? { z: z, a: a } : null;
  }
  function nu(a, z, s, cls) {
    return '<span class="nu' + (cls ? ' ' + cls : '') + '"><span class="nu-n"><span>' + a + '</span><span>' + String(z).replace('-', '−') + '</span></span><span class="nu-s">' + esc(s) + '</span></span>';
  }

  // ------------------------------------------------------------------ the drill: fill in the big numbers, or the missing nucleus
  var BANK = ['H2 + O2 -> H2O', 'Mg + O2 -> MgO', 'Na + Cl2 -> NaCl', 'Fe + O2 -> Fe2O3', 'Al + O2 -> Al2O3', 'Li + O2 -> Li2O', 'CH4 + O2 -> CO2 + H2O', 'C2H6 + O2 -> CO2 + H2O',
    'C3H8 + O2 -> CO2 + H2O', 'C2H4 + O2 -> CO2 + H2O', 'Na + H2O -> NaOH + H2', 'K + H2O -> KOH + H2', 'Ca + H2O -> Ca(OH)2 + H2', 'Mg + HCl -> MgCl2 + H2', 'Al + HCl -> AlCl3 + H2',
    'Zn + HCl -> ZnCl2 + H2', 'CaCO3 + HCl -> CaCl2 + H2O + CO2', 'Na2CO3 + HCl -> NaCl + H2O + CO2', 'NaOH + H2SO4 -> Na2SO4 + H2O', 'Ca(OH)2 + HCl -> CaCl2 + H2O', 'KOH + H2SO4 -> K2SO4 + H2O',
    'N2 + H2 -> NH3', 'Fe2O3 + CO -> Fe + CO2', 'Fe2O3 + C -> Fe + CO2', 'PbO + C -> Pb + CO2', 'CuO + H2 -> Cu + H2O', 'Al + CuO -> Al2O3 + Cu', 'Cl2 + KBr -> KCl + Br2', 'Cl2 + NaI -> NaCl + I2',
    'NH3 + O2 -> NO + H2O', 'SO2 + O2 -> SO3', 'C6H12O6 + O2 -> CO2 + H2O', 'C6H12O6 -> C2H5OH + CO2', 'CaCO3 -> CaO + CO2', 'KClO3 -> KCl + O2', 'H2O2 -> H2O + O2',
    'Pb(NO3)2 + KI -> PbI2 + KNO3', 'AgNO3 + NaCl -> AgCl + NaNO3', 'Mg + CO2 -> MgO + C', 'Al2O3 -> Al + O2', 'NaCl + H2O -> NaOH + H2 + Cl2', 'Fe + Cl2 -> FeCl3'];
  var DECAYS = [['U', 238, 'alpha'], ['Th', 234, 'beta'], ['Ra', 226, 'alpha'], ['Rn', 222, 'alpha'], ['Po', 210, 'alpha'], ['Pu', 239, 'alpha'], ['Am', 241, 'alpha'], ['Bi', 212, 'alpha'],
    ['C', 14, 'beta'], ['Sr', 90, 'beta'], ['I', 131, 'beta'], ['Cs', 137, 'beta'], ['K', 40, 'beta'], ['H', 3, 'beta'], ['Co', 60, 'beta'], ['P', 32, 'beta'], ['Pb', 210, 'beta'], ['Tc', 99, 'gamma']];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chemQ(s) {
    var p = s.split(' -> '), L = side(p[0]), R = side(p[1]);
    return { k: 'chem', id: s, L: L, R: R, want: balance(L, R).k, src: s };
  }
  function nucQ(d) {
    var z = SYM.indexOf(d[0]) + 1, P = PART[d[2]];
    return { k: 'nuc', id: d.join(' '), sym: d[0], a: d[1], z: z, kind: d[2], ask: d[2] === 'gamma' || Math.random() < .7 ? 'daughter' : 'particle', d: { a: d[1] - P.a, z: z - P.z, s: SYM[z - P.z - 1] }, p: P };
  }
  function question(mode) {
    var m = mode === 'both' ? (Math.random() < .6 ? 'chem' : 'nuc') : mode;
    return m === 'chem' ? chemQ(pick(BANK)) : nucQ(pick(DECAYS));
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // n different ones, those missed before first in line, in a random order
  function deal(pool, n, miss, id) {
    var p = shuffle(pool), was = function (x) { return miss.indexOf(id(x)) >= 0; };
    return shuffle(p.filter(was).concat(p.filter(function (x) { return !was(x); })).slice(0, n));
  }
  // remembers a miss; a right answer at the first go forgets it
  function mark(st, key, id, ok) {
    var m = (st.miss || []).filter(function (x) { return x !== id; });
    if (!ok) m.push(id);
    st.miss = m.slice(-30); T.save(key, st);
  }
  function focusOn(e) { if (e && !matchMedia('(hover: none)').matches) e.focus({ preventScroll: true }); }
  function boxIn(label, cls) { return '<input class="rb-box' + (cls ? ' ' + cls : '') + '" inputmode="' + (cls ? 'text' : 'numeric') + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + esc(label) + '">'; }

  T.def('balancer', { open: function (box) {
    var st = T.load('balancer', {}); if (['chem', 'nuc', 'both'].indexOf(st.mode) < 0) st.mode = 'chem';
    box.innerHTML = '<div class="tl-row">' + T.seg('mode', [['chem', 'Chemical'], ['nuc', 'Nuclear'], ['both', 'Both']], st.mode) + '</div><div class="vb rb"></div>';
    var stage = $('.rb', box), qs = [], at = 0, right = 0, missed = false;
    function start() {
      var miss = st.miss || [], nuc = st.mode === 'nuc' ? 10 : st.mode === 'both' ? 4 : 0;
      var id = function (d) { return d.join(' '); };
      qs = shuffle(deal(BANK, 10 - nuc, miss, String).map(chemQ).concat(deal(DECAYS, nuc, miss, id).map(nucQ)));
      at = 0; right = 0; ask();
    }
    function eqHtml(q, fill) {   // fill: the numbers to show in place of boxes (after Show me)
      if (q.k === 'chem') {
        var all = q.L.concat(q.R), i = 0;
        var term = function (f) { var j = i++, k = fill ? fill[j] : null; return '<span class="rb-term">' + (fill ? '<span class="rb-k">' + (k > 1 ? k : '') + '</span>' : boxIn('Number in front of ' + f.name)) + show(f) + '</span>'; };
        return '<p class="rb-eq">' + q.L.map(term).join('<span class="rb-op">+</span>') + '<span class="rb-op rb-arr">→</span>' + q.R.map(term).join('<span class="rb-op">+</span>') + '</p>';
      }
      var parent = nu(q.a, q.z, q.sym), dShown = nu(q.d.a, q.d.z, q.d.s, fill ? 'rb-k' : ''), pShown = nu(q.p.a, q.p.z, q.p.s, fill ? 'rb-k' : '');
      var dBox = '<span class="nu rb-nbox"><span class="nu-n">' + boxIn('Mass number') + boxIn('Atomic number') + '</span>' + boxIn('Symbol', 'rb-sym') + '</span>';
      var pBox = '<span class="nu rb-nbox"><span class="nu-n">' + boxIn('Mass number of the particle') + boxIn('Atomic number of the particle', 'rb-neg') + '</span><span class="nu-s">' + esc(q.p.s) + '</span></span>';
      return '<p class="rb-eq rb-nq">' + parent + '<span class="rb-op rb-arr">→</span>' + (q.ask === 'daughter' && !fill ? dBox : dShown) + '<span class="rb-op">+</span>' + (q.ask === 'particle' && !fill ? pBox : pShown) + '</p>';
    }
    function ask() {
      if (at >= qs.length) {
        if (right > (st.best || 0)) st.best = right; T.save('balancer', st);
        stage.innerHTML = '<p class="vb-q">' + right + ' of 10</p>' + (st.miss && st.miss.length ? '<p class="soft">Ones you missed come back.</p>' : '') + '<div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button></div>';
        focusOn($('[data-a=again]', stage)); return;
      }
      var q = qs[at]; missed = false;
      var how = q.k === 'chem' ? 'Balance it: fill in the big numbers. Leave a box empty for 1.' :
        q.ask === 'daughter' ? 'Fill in the nucleus left after ' + (q.kind === 'gamma' ? 'gamma emission' : q.p.say.replace(/ \(.*\)/, '') + ' decay') + ': its mass number, atomic number and symbol.' : 'Fill in the mass and atomic numbers of the ' + q.p.say.replace(/ \(.*\)/, '') + '.';
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of 10</p><p class="rb-how">' + esc(how) + '</p><form class="rb-f">' + eqHtml(q) +
        '<div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-a="show">Show me</button></div><div class="vb-r" aria-live="polite"></div></form>';
      var first = $('.rb-box', stage); if (first && !matchMedia('(hover: none)').matches) first.focus();
    }
    function counts(q, k) {
      var c = function (list, off) { var o = {}; list.forEach(function (f, j) { for (var e in f.atoms) o[e] = (o[e] || 0) + f.atoms[e] * k[off + j]; }); return o; };
      var l = c(q.L, 0), r = c(q.R, q.L.length), els = Object.keys(l).concat(Object.keys(r)).filter(function (e, i, a) { return a.indexOf(e) === i; });
      return { els: els, l: l, r: r, ok: els.every(function (e) { return l[e] === r[e]; }) };
    }
    function table(c) {
      return '<table class="tl-table rb-count"><tbody><tr><td class="soft">Atoms</td>' + c.els.map(function (e) { return '<td>' + esc(e) + '</td>'; }).join('') + '</tr>' +
        '<tr><td class="soft">Left</td>' + c.els.map(function (e) { return '<td' + (c.l[e] !== c.r[e] ? ' class="rb-bad"' : '') + '>' + (c.l[e] || 0) + '</td>'; }).join('') + '</tr>' +
        '<tr><td class="soft">Right</td>' + c.els.map(function (e) { return '<td' + (c.l[e] !== c.r[e] ? ' class="rb-bad"' : '') + '>' + (c.r[e] || 0) + '</td>'; }).join('') + '</tr></tbody></table>';
    }
    function done(ok, html) {
      var res = $('.vb-r', stage); if (ok) right++;
      if (!ok || !missed) mark(st, 'balancer', qs[at].id, ok);
      res.innerHTML = html + '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">' + (at + 1 < qs.length ? 'Next' : 'See how you did') + '</button></div>';
      $$('.rb-f > .tl-acts button', stage).forEach(function (b) { b.disabled = true; });
      var n = $('[data-a=next]', stage); if (n && !matchMedia('(hover: none)').matches) n.focus();
    }
    function check() {
      var q = qs[at], res = $('.vb-r', stage), boxes = $$('.rb-box', stage), vals = boxes.map(function (b) { return b.value.trim(); });
      if (q.k === 'chem') {
        var k = vals.map(function (v) { return v === '' ? 1 : /^\d+$/.test(v) ? +v : NaN; });
        if (k.some(function (v) { return !(v >= 1); })) { res.innerHTML = '<p>Use whole numbers, 1 or more.</p>'; return; }
        var c = counts(q, k);
        if (!c.ok) { miss(); res.innerHTML = '<p>Not balanced yet: the red numbers don’t match.</p>' + table(c); return; }
        var g = k.reduce(function (a, v) { return gcd(a, v); }, 0);
        if (g > 1) { res.innerHTML = '<p>That balances, but every number divides by ' + g + ': use the smallest whole numbers.</p>'; return; }
        done(true, '<p>Right: it balances.</p>' + table(c)); boxes.forEach(function (b) { b.disabled = true; });
        return;
      }
      if (vals.some(function (v) { return v === ''; })) { res.innerHTML = '<p>Fill in every box.</p>'; return; }
      var want = q.ask === 'daughter' ? [q.d.a, q.d.z, q.d.s] : [q.p.a, q.p.z], bad = [];
      vals.forEach(function (v, i) {
        var w = want[i], ok = typeof w === 'number' ? +v.replace(/[−–]/g, '-') === w : v.toLowerCase() === w.toLowerCase() || v.toLowerCase() === NAMES[SYM.indexOf(w)];
        boxes[i].classList.toggle('rb-wrong', !ok); if (!ok) bad.push(i);
      });
      if (bad.length) {
        var why = bad.indexOf(0) >= 0 ? 'The mass numbers (top) must add up to the same on both sides.' : bad.indexOf(1) >= 0 ? 'The atomic numbers (bottom) must add up to the same on both sides.' : 'The atomic number tells you the element: look it up in the periodic table.';
        miss(); res.innerHTML = '<p>Not quite. ' + why + '</p>'; return;
      }
      boxes.forEach(function (b) { b.disabled = true; });
      done(true, '<p>Right: ' + q.a + ' = ' + (q.d.a) + ' + ' + q.p.a + ' on top, and ' + q.z + ' = ' + q.d.z + ' + ' + String(q.p.z).replace('-', '(−') + (q.p.z < 0 ? ')' : '') + ' underneath.</p>');
    }
    function miss() { if (!missed) { missed = true; mark(st, 'balancer', qs[at].id, false); } }
    function reveal() {
      var q = qs[at], f = $('.rb-f', stage), eq = $('.rb-eq', f), tmp = document.createElement('div');
      tmp.innerHTML = eqHtml(q, q.k === 'chem' ? q.want : true); f.replaceChild(tmp.firstChild, eq);
      $$('.rb-k', f).forEach(function (k, i) { k.style.animationDelay = (.1 + i * .12) + 's'; }); f.classList.add('rb-out', 'play');
      done(false, q.k === 'chem' ? table(counts(q, q.want)) : '<p class="soft">Mass numbers on top: ' + q.a + ' = ' + q.d.a + ' + ' + q.p.a + '. Atomic numbers underneath: ' + q.z + ' = ' + q.d.z + ' + ' + String(q.p.z).replace('-', '(−') + (q.p.z < 0 ? ')' : '') + '.</p>');
    }
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(); });
    stage.addEventListener('input', function (e) { if (e.target.classList.contains('rb-box')) e.target.classList.remove('rb-wrong'); });
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'show') reveal();
      if (b.dataset.a === 'next') { at++; ask(); }
      if (b.dataset.a === 'again') start();
    });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('balancer', st); start(); });
    start();
  } });

  // ------------------------------------------------------------------ molecule namer: displayed formulas of the GCSE homologous series
  var STEM = ['meth', 'eth', 'prop', 'but', 'pent', 'hex'];
  function C(u, d, b) { return { a: 'C', u: u, d: d, b: b || 1 }; }
  function A(a, b) { return { a: a, b: b || 1 }; }
  function rep(n, f) { var o = []; for (var i = 0; i < n; i++) o.push(f(i)); return o; }
  var MOLS = [];
  [1, 2, 3, 4, 5, 6].forEach(function (n) { MOLS.push({ s: 'alkane', n: n, name: STEM[n - 1] + 'ane', also: [], row: [A('H')].concat(rep(n, function () { return C('H', 'H'); }), [A('H')]), f: 'C' + (n > 1 ? n : '') + 'H' + (2 * n + 2) }); });
  [2, 3, 4, 5].forEach(function (n) {
    var row = [C('H', 'H'), C('H', n === 2 ? 'H' : '', 2)].concat(rep(n - 2, function () { return C('H', 'H'); }));
    if (n > 2) row.push(A('H'));
    MOLS.push({ s: 'alkene', n: n, name: STEM[n - 1] + 'ene', also: n > 3 ? [STEM[n - 1] + '-1-ene'] : [], row: row, f: 'C' + n + 'H' + 2 * n });
  });
  [1, 2, 3, 4].forEach(function (n) { MOLS.push({ s: 'alcohol', n: n, name: STEM[n - 1] + 'anol', also: n > 2 ? [STEM[n - 1] + 'an-1-ol'] : [], row: [A('H')].concat(rep(n, function () { return C('H', 'H'); }), [A('O'), A('H')]), f: 'C' + (n > 1 ? n : '') + 'H' + (2 * n + 1) + 'OH' }); });
  [1, 2, 3, 4].forEach(function (n) { MOLS.push({ s: 'carboxylic acid', n: n, name: STEM[n - 1] + 'anoic acid', also: [STEM[n - 1] + 'anoic'], row: [A('H')].concat(rep(n - 1, function () { return C('H', 'H'); }), [C('=O', ''), A('O'), A('H')]), f: (n > 1 ? 'C' + (n > 2 ? n - 1 : '') + 'H' + (2 * n - 1) : 'H') + 'COOH' }); });
  MOLS.push({ s: 'ester', n: 4, name: 'ethyl ethanoate', also: ['ethylethanoate'], row: [A('H'), C('H', 'H'), C('=O', ''), A('O'), C('H', 'H'), C('H', 'H'), A('H')], f: 'CH3COOC2H5' });
  function molSvg(m, small) {
    var g = 52, x = 0, out = [], bonds = [], P = [];
    m.row.forEach(function (at, i) { P.push(x); x += g; });
    function txt(t, X, Y) { out.push('<text x="' + X + '" y="' + (Y + 7) + '">' + t + '</text>'); }
    function line(x1, y1, x2, y2) { bonds.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'); }
    m.row.forEach(function (at, i) {
      var X = P[i]; txt(at.a, X, 0);
      if (i) { var b = at.b || 1, x1 = P[i - 1] + 11, x2 = X - 11; if (b === 2) { line(x1, -4, x2, -4); line(x1, 4, x2, 4); } else line(x1, 0, x2, 0); }
      if (at.u === 'H') { line(X, -12, X, -36); txt('H', X, -48); }
      if (at.u === '=O') { line(X - 4, -12, X - 4, -36); line(X + 4, -12, X + 4, -36); txt('O', X, -48); }
      if (at.d === 'H') { line(X, 12, X, 36); txt('H', X, 48); }
    });
    var w = x - g;
    return '<svg class="mn-svg' + (small ? ' mn-sm' : '') + '" viewBox="' + (-20) + ' -64 ' + (w + 40) + ' 128" role="img" aria-label="Displayed formula"><g class="mn-b">' + bonds.join('') + '</g><g class="mn-a">' + out.join('') + '</g></svg>';
  }
  var WHY = { alkane: 'only single bonds (-ane), so an alkane', alkene: 'a C=C double bond (-ene), so an alkene', alcohol: 'an -OH group (-ol), so an alcohol',
    'carboxylic acid': 'a -COOH group (-oic acid), so a carboxylic acid', ester: 'a -COO- link in the middle, so an ester' };
  function namerQ(m, mode) {
    var k = mode === 'mix' ? (Math.random() < .5 ? 'name' : 'find') : mode;
    var others = MOLS.filter(function (o) { return o !== m && (o.s === m.s || o.n === m.n); }).sort(function () { return Math.random() - .5; }).slice(0, 3);
    while (others.length < 3) { var o = MOLS[Math.floor(Math.random() * MOLS.length)]; if (o !== m && others.indexOf(o) < 0) others.push(o); }
    return { m: m, k: k, choices: others.concat([m]).sort(function () { return Math.random() - .5; }) };
  }
  T.def('namer', { open: function (box) {
    var st = T.load('namer', { mode: 'name' });
    box.innerHTML = '<div class="tl-row">' + T.seg('mode', [['name', 'Name it'], ['find', 'Find it'], ['mix', 'Both']], st.mode) + '</div><div class="vb mn"></div>';
    var stage = $('.mn', box), qs = [], at = 0, right = 0;
    function start() { qs = deal(MOLS, 10, st.miss || [], function (m) { return m.name; }).map(function (m) { return namerQ(m, st.mode); }); at = 0; right = 0; ask(); }
    function ask() {
      if (at >= qs.length) {
        stage.innerHTML = '<p class="vb-q">' + right + ' of 10</p>' + (st.miss && st.miss.length ? '<p class="soft">Ones you missed come back.</p>' : '') + '<div class="tl-acts"><button type="button" class="tl-go" data-a="again">Ten more</button></div>';
        focusOn($('[data-a=again]', stage)); return;
      }
      var q = qs[at];
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of 10</p>' + (q.k === 'name'
        ? '<p class="mn-how">What is this molecule called?</p><div class="mn-big">' + molSvg(q.m) + '</div><div class="mn-ch">' + q.choices.map(function (c, i) { return '<button type="button" class="tl-btn" data-c="' + i + '">' + T.pickKey(i) + esc(c.name) + '</button>'; }).join('') + '</div>'
        : '<p class="mn-how">Which one is <b>' + esc(q.m.name) + '</b>?</p><div class="mn-grid">' + q.choices.map(function (c, i) { return '<button type="button" class="mn-pick" data-c="' + i + '" aria-label="Choice ' + 'ABCD'.charAt(i) + '">' + T.pickKey(i) + molSvg(c, true) + '</button>'; }).join('') + '</div>') +
        T.pickForm(q.k === 'name' ? 'Or type the name or letter' : 'Or type the letter') + '<div class="vb-r" aria-live="polite"></div>';
      T.onPick(stage, q.choices.map(function (c) { return q.k === 'name' ? [c.name].concat(c.also) : []; }), { letters: true, near: false }, function (i) { answer($('[data-c="' + i + '"]', stage)); });
    }
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (b) { if (b.dataset.a === 'next') { at++; ask(); } if (b.dataset.a === 'again') start(); return; }
      var c = e.target.closest('[data-c]'); if (c) answer(c);
    });
    function answer(c) {
      if (!c || c.disabled) return;
      var q = qs[at], pick = q.choices[+c.dataset.c], ok = pick === q.m;
      if (ok) right++;
      $$('[data-c]', stage).forEach(function (x) { x.disabled = true; var me = q.choices[+x.dataset.c]; x.classList.toggle('on', me === q.m); x.classList.toggle('mn-no', x === c && !ok); });
      mark(st, 'namer', q.m.name, ok);
      $('.vb-r', stage).innerHTML = '<p>' + (ok ? 'Right: ' : 'It’s ') + '<b>' + esc(q.m.name) + '</b>, ' + sub(q.m.f) + '. ' + (q.m.n > 1 && q.m.s !== 'ester' ? q.m.n + ' carbons (' + STEM[q.m.n - 1] + '-) and ' : q.m.s !== 'ester' ? '1 carbon (meth-) and ' : 'It has ') + WHY[q.m.s] + '.</p>' +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">' + (at + 1 < qs.length ? 'Next' : 'See how you did') + '</button></div>';
      T.pickDone(stage);
    }
    T.onSeg(box, function (k, v) { st[k] = v; T.save('namer', st); start(); });
    start();
  } });

  // for checking in node
  T.chem = { formula: formula, balance: function (s) { var p = s.split(/\s*->\s*/); var L = side(p[0]), R = side(p[1]); return balance(L, R); }, nuclide: nuclide, BANK: BANK, question: question };
})(window.JBR_TOOLS);
