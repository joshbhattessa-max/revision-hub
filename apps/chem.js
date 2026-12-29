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

  T.def('balancer', { open: function (box) {
    var st = T.load('balancer', { mode: 'chem', eq: 'CH4 + O2 -> CO2 + H2O', nuc: 'U-238', kind: 'alpha' });
    box.innerHTML = '<div class="tl-row">' + T.seg('mode', [['chem', 'Chemical'], ['nuc', 'Nuclear']], st.mode) + '</div>' +
      '<div class="rb-chem"><input class="tl-search rb-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Equation" placeholder="e.g. Fe + O2 -> Fe2O3"><p class="cj-common soft rb-ex"></p></div>' +
      '<div class="rb-nuc"><div class="tl-row"><input class="tl-search rb-nin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Nucleus" placeholder="e.g. U-238 or carbon-14"></div><div class="tl-row">' +
      T.seg('kind', [['alpha', 'Alpha decay'], ['beta', 'Beta decay'], ['gamma', 'Gamma emission'], ['neutron', 'Neutron emission']], st.kind) + '</div></div>' +
      '<div class="rb-out" aria-live="polite"></div>';
    var out = $('.rb-out', box), inp = $('.rb-in', box), nin = $('.rb-nin', box);
    var EX = ['CH4 + O2 -> CO2 + H2O', 'Fe + O2 -> Fe2O3', 'Na + H2O -> NaOH + H2', 'C3H8 + O2 -> CO2 + H2O', 'Al + HCl -> AlCl3 + H2', 'Ca(OH)2 + HCl -> CaCl2 + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', 'C6H12O6 + O2 -> CO2 + H2O'];
    $('.rb-ex', box).innerHTML = EX.map(function (e) { return '<button type="button" class="tl-word" data-e="' + esc(e) + '">' + esc(e.replace(/->/, '→')) + '</button>'; }).join(' ');
    function slide() { $$('.rb-k', out).forEach(function (k, i) { k.style.animationDelay = (.15 + i * .12) + 's'; }); out.classList.remove('play'); out.offsetWidth; out.classList.add('play'); }
    function chem() {
      var s = inp.value.trim();
      if (!s) { out.innerHTML = '<p class="soft">Type an equation with an arrow, like Fe + O2 -> Fe2O3. Leave out the big numbers: they’re worked out.</p>'; return; }
      var parts = s.split(/\s*(?:->|→|=+>?|⟶)\s*/);
      if (parts.length !== 2 || !parts[0] || !parts[1]) { out.innerHTML = '<p class="soft">Put an arrow (->) between the reactants and the products.</p>'; return; }
      var L, R;
      try { L = side(parts[0]); R = side(parts[1]); } catch (e) { out.innerHTML = '<p class="soft">' + esc(e.message) + '.</p>'; return; }
      var b = balance(L, R);
      if (!b.k) { out.innerHTML = '<p class="soft">' + (b.many ? 'That can be balanced more than one way: it’s really two reactions. Try them one at a time.' : 'That can’t be balanced: check the formulas, and that every element is on both sides.') + '</p>'; return; }
      var all = L.concat(R), i = 0;
      function term(f) { var k = b.k[i++]; return '<span class="rb-term"><span class="rb-k">' + (k > 1 ? k : '') + '</span>' + show(f) + '</span>'; }
      var html = '<p class="rb-eq">' + L.map(term).join('<span class="rb-op">+</span>') + '<span class="rb-op rb-arr">→</span>' + R.map(term).join('<span class="rb-op">+</span>') + '</p>';
      var count = function (list, off) { var c = {}; list.forEach(function (f, j) { for (var e in f.atoms) c[e] = (c[e] || 0) + f.atoms[e] * b.k[off + j]; }); return c; };
      var cl = count(L, 0), cr = count(R, L.length);
      html += '<table class="tl-table rb-count"><tbody><tr><td class="soft">Atoms</td>' + b.els.map(function (e) { return '<td>' + esc(e) + '</td>'; }).join('') + '</tr>' +
        '<tr><td class="soft">Left</td>' + b.els.map(function (e) { return '<td>' + cl[e] + '</td>'; }).join('') + '</tr><tr><td class="soft">Right</td>' + b.els.map(function (e) { return '<td>' + cr[e] + '</td>'; }).join('') + '</tr></tbody></table>';
      var key = all.map(function (f) { return f.name; }).join('|');
      out.innerHTML = html;
      if (key !== chem.last) slide(); else out.classList.remove('play');
      chem.last = key;
    }
    function nuc() {
      var n = nuclide(nin.value);
      if (!nin.value.trim()) { out.innerHTML = '<p class="soft">Type a nucleus with its mass number, like U-238 or carbon-14, then pick how it decays.</p>'; return; }
      if (!n) { out.innerHTML = '<p class="soft">Type the element and its mass number, like U-238, Ra-226 or carbon-14.</p>'; return; }
      if (n.a < n.z) { out.innerHTML = '<p class="soft">The mass number can’t be less than the atomic number (' + n.z + ').</p>'; return; }
      var p = PART[st.kind], z2 = n.z - p.z, a2 = n.a - p.a;
      if (z2 < 1 || z2 > SYM.length || a2 < z2) { out.innerHTML = '<p class="soft">That nucleus can’t decay that way.</p>'; return; }
      var parent = nu(n.a, n.z, SYM[n.z - 1]), daughter = nu(a2, z2, SYM[z2 - 1], 'rb-k'), part = nu(p.a, p.z, p.s, 'rb-k');
      out.innerHTML = '<p class="rb-eq rb-nq">' + parent + '<span class="rb-op rb-arr">→</span>' + daughter + '<span class="rb-op">+</span>' + part + '</p>' +
        '<table class="tl-table rb-count"><tbody><tr><td class="soft"></td><td>Left</td><td>Right</td></tr>' +
        '<tr><td class="soft">Mass number (top)</td><td>' + n.a + '</td><td>' + a2 + ' + ' + p.a + ' = ' + (a2 + p.a) + '</td></tr>' +
        '<tr><td class="soft">Atomic number (bottom)</td><td>' + n.z + '</td><td>' + z2 + ' + ' + String(p.z).replace('-', '(−') + (p.z < 0 ? ')' : '') + ' = ' + (z2 + p.z) + '</td></tr></tbody></table>' +
        '<p class="soft rb-say">' + esc(NAMES[n.z - 1].charAt(0).toUpperCase() + NAMES[n.z - 1].slice(1)) + '-' + n.a + ' gives out ' + (st.kind === 'alpha' ? 'an ' : 'a ') + p.say +
        (st.kind === 'gamma' ? ' and stays ' + NAMES[z2 - 1] + '-' + a2 + ': only its energy changes.' : st.kind === 'neutron' ? ' and becomes ' + NAMES[z2 - 1] + '-' + a2 + ', a lighter isotope.' : ' and becomes ' + NAMES[z2 - 1] + '-' + a2 + '.') +
        (st.kind === 'gamma' ? '' : ' <button type="button" class="tl-word" data-next="' + esc(SYM[z2 - 1] + '-' + a2) + '">Then ' + esc(SYM[z2 - 1] + '-' + a2) + '</button>') + '</p>';
      var key = n.a + ':' + n.z + ':' + st.kind;
      if (key !== nuc.last) slide(); else out.classList.remove('play');
      nuc.last = key;
    }
    function draw() {
      $('.rb-chem', box).hidden = st.mode !== 'chem'; $('.rb-nuc', box).hidden = st.mode !== 'nuc';
      if (st.mode === 'chem') chem(); else nuc();
    }
    var t = 0;
    inp.addEventListener('input', function () { st.eq = inp.value; T.save('balancer', st); clearTimeout(t); t = setTimeout(chem, 350); });
    nin.addEventListener('input', function () { st.nuc = nin.value; T.save('balancer', st); clearTimeout(t); t = setTimeout(nuc, 300); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-e],[data-next]'); if (!b) return;
      if (b.dataset.e) { inp.value = st.eq = b.dataset.e; T.save('balancer', st); chem(); }
      else { nin.value = st.nuc = b.dataset.next; T.save('balancer', st); nuc(); }
    });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('balancer', st); draw(); });
    inp.value = st.eq; nin.value = st.nuc; draw();
  } });

  // for checking in node
  T.chem = { formula: formula, balance: function (s) { var p = s.split(/\s*->\s*/); var L = side(p[0]), R = side(p[1]); return balance(L, R); }, nuclide: nuclide };
})(window.JBR_TOOLS);
