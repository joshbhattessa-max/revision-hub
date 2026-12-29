/* Molecules app, the chemistry: a molecule is {atoms: [{el, x, y, q, fixH}], bonds: [{a, b, o}]}.
   Hydrogens are usually left out and worked out from each atom's usual number of bonds (its valency).
   Reads names (IUPAC, GCSE level and a bit beyond), common names, condensed structural formulas (CH3CH2OH),
   molecular formulas (C2H6O, CuSO4) and SMILES; works out every kind of formula, lays molecules out flat for
   displayed and skeletal formulas, and builds a 3D model. No libraries. */
window.JBR_CHEM = (function () {
  'use strict';

  // ------------------------------------------------------------------ elements
  // symbol, Ar (GCSE values), usual bonds, outer electrons
  var MASS = {
    H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40,
    K: 39, Ca: 40, Sc: 45, Ti: 48, V: 51, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59, Cu: 63.5, Zn: 65, Ga: 70, Ge: 73, As: 75, Se: 79, Br: 80, Kr: 84,
    Rb: 85, Sr: 88, Y: 89, Zr: 91, Nb: 93, Mo: 96, Ag: 108, Cd: 112, In: 115, Sn: 119, Sb: 122, Te: 128, I: 127, Xe: 131,
    Cs: 133, Ba: 137, La: 139, W: 184, Pt: 195, Au: 197, Hg: 201, Pb: 207, Bi: 209, U: 238
  };
  var NAMES = {
    Rb: 'rubidium', Cs: 'caesium', Be: 'beryllium', Ba: 'barium', Ti: 'titanium', Cr: 'chromium', Mn: 'manganese', Co: 'cobalt', Ni: 'nickel', Ag: 'silver', W: 'tungsten', Pt: 'platinum', Au: 'gold', Sn: 'tin', Pb: 'lead',
    H: 'hydrogen', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', Cl: 'chlorine', Br: 'bromine', I: 'iodine', S: 'sulfur', P: 'phosphorus',
    B: 'boron', Si: 'silicon', Na: 'sodium', K: 'potassium', Li: 'lithium', Mg: 'magnesium', Ca: 'calcium', Al: 'aluminium', Fe: 'iron', Cu: 'copper', Zn: 'zinc'
  };
  var VALENCE = { H: [1], B: [3], C: [4], N: [3, 5], O: [2], F: [1], Si: [4], P: [3, 5], S: [2, 4, 6], Cl: [1, 3, 5, 7], Br: [1, 3, 5], I: [1, 3, 5, 7], Se: [2, 4, 6], As: [3, 5] };
  var OUTER = { H: 1, B: 3, C: 4, N: 5, O: 6, F: 7, Si: 4, P: 5, S: 6, Cl: 7, Br: 7, I: 7, Se: 6, As: 5 };
  var COVR = { H: .31, B: .84, C: .76, N: .71, O: .66, F: .57, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Br: 1.2, I: 1.39 };
  function isNonmetal(e) { return !!VALENCE[e]; }

  // ------------------------------------------------------------------ the molecule
  function mol() { return { atoms: [], bonds: [] }; }
  function add(m, el, o) { o = o || {}; m.atoms.push({ el: el, x: o.x || 0, y: o.y || 0, q: o.q || 0, fixH: o.fixH == null ? null : o.fixH }); return m.atoms.length - 1; }
  function bond(m, a, b, o) {
    if (a === b) return;
    for (var i = 0; i < m.bonds.length; i++) { var x = m.bonds[i]; if ((x.a === a && x.b === b) || (x.a === b && x.b === a)) { x.o = o || 1; return; } }
    m.bonds.push({ a: a, b: b, o: o || 1 });
  }
  function clone(m) { return { atoms: m.atoms.map(function (a) { return Object.assign({}, a); }), bonds: m.bonds.map(function (b) { return Object.assign({}, b); }) }; }
  function nbrs(m) {
    var n = m.atoms.map(function () { return []; });
    m.bonds.forEach(function (b, i) { n[b.a].push({ to: b.b, o: b.o, i: i }); n[b.b].push({ to: b.a, o: b.o, i: i }); });
    return n;
  }
  function bondSum(m, i) { var s = 0; m.bonds.forEach(function (b) { if (b.a === i || b.b === i) s += b.o; }); return s; }
  // how many hydrogens an atom carries without them being drawn
  function hOf(m, i) {
    var a = m.atoms[i];
    if (a.fixH != null) return a.fixH;
    var v = VALENCE[a.el]; if (!v) return 0;
    var s = bondSum(m, i) - (a.el === 'N' || a.el === 'P' ? a.q : -Math.abs(a.q)) * (a.el === 'C' ? 0 : 1);
    if (a.el === 'C' && a.q) s += 1;
    for (var k = 0; k < v.length; k++) if (v[k] >= s) return v[k] - s;
    return 0;
  }
  // atoms that have more bonds than they can make
  function overfull(m) {
    var bad = [];
    m.atoms.forEach(function (a, i) {
      if (a.fixH != null || a.q) return;
      var v = VALENCE[a.el]; if (!v) return;
      if (bondSum(m, i) > v[v.length - 1]) bad.push(i);
    });
    return bad;
  }
  // a hydrogen drawn as its own atom becomes part of the atom it hangs on
  function tidy(m) {
    var r = clone(m), n = nbrs(r), drop = {};
    r.atoms.forEach(function (a, i) {
      if (a.el !== 'H' || n[i].length !== 1) return;
      var j = n[i][0].to, b = r.atoms[j];
      if (b.el === 'H' || n[i][0].o !== 1) return;
      drop[i] = 1;
      if (b.fixH != null) b.fixH++;
    });
    // an atom with no bonds but its hydrogens keeps them as a fixed count only if it had them drawn
    var map = [], out = mol();
    r.atoms.forEach(function (a, i) { if (!drop[i]) { map[i] = out.atoms.length; out.atoms.push(a); } });
    r.bonds.forEach(function (b) { if (!drop[b.a] && !drop[b.b]) out.bonds.push({ a: map[b.a], b: map[b.b], o: b.o }); });
    return out;
  }
  // the parts of a drawing that aren't joined to each other
  function parts(m) {
    var n = nbrs(m), seen = [], out = [];
    m.atoms.forEach(function (a, i) {
      if (seen[i]) return;
      var st = [i], c = []; seen[i] = 1;
      while (st.length) { var x = st.pop(); c.push(x); n[x].forEach(function (y) { if (!seen[y.to]) { seen[y.to] = 1; st.push(y.to); } }); }
      out.push(c);
    });
    return out;
  }

  // ------------------------------------------------------------------ formulas from a molecule
  function counts(m) {
    var c = {};
    m.atoms.forEach(function (a, i) { c[a.el] = (c[a.el] || 0) + 1; var h = hOf(m, i); if (h) c.H = (c.H || 0) + h; });
    return c;
  }
  // Hill order: C first, then H, then the rest A to Z (no carbon: all A to Z)
  var EN = ['B', 'Si', 'C', 'Sb', 'As', 'P', 'N', 'H', 'Te', 'Se', 'S', 'I', 'Br', 'Cl', 'O', 'F'];
  function order(c, m) {
    var k = Object.keys(c).filter(function (e) { return c[e] > 0; });
    if (!c.C) {
      // inorganic: metals first, then the usual order of non-metals (NH3, H2O, HCl, SO2); acids with H on O put H first (H2SO4)
      var hOnO = m && c.H && c.O && m.atoms.every(function (a, i) { return !hOf(m, i) || a.el === 'O'; }) && !m.atoms.some(function (a) { return a.el === 'H'; });
      return k.sort(function (a, b) {
        if (hOnO) { if (a === 'H') return -1; if (b === 'H') return 1; }
        var x = EN.indexOf(a), y = EN.indexOf(b);
        return (x < 0 ? -1 : x) - (y < 0 ? -1 : y) || (a < b ? -1 : 1);
      });
    }
    if (c.C) return ['C'].concat(c.H ? ['H'] : [], k.filter(function (e) { return e !== 'C' && e !== 'H'; }).sort());
    return k.sort();
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function empirical(c) {
    var g = 0; Object.keys(c).forEach(function (e) { g = gcd(c[e], g); });
    var r = {}; Object.keys(c).forEach(function (e) { r[e] = c[e] / (g || 1); });
    return r;
  }
  function text(c, ord) { return (Array.isArray(ord) ? ord : order(c, ord)).map(function (e) { return e + (c[e] > 1 ? c[e] : ''); }).join(''); }
  function mr(c) {
    var s = 0, miss = [];
    Object.keys(c).forEach(function (e) { if (MASS[e] == null) miss.push(e); else s += MASS[e] * c[e]; });
    return miss.length ? null : Math.round(s * 10) / 10;
  }
  function share(c) {
    var t = mr(c); if (!t) return [];
    return order(c).map(function (e) { return { el: e, pc: MASS[e] * c[e] / t * 100 }; });
  }

  // ------------------------------------------------------------------ reading a molecular formula: C2H6O, Ca(OH)2, CuSO4·5H2O
  function readFormula(s) {
    s = s.replace(/\s+/g, '').replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 8320); });
    if (!/^[A-Z(\[]/.test(s) || /[^A-Za-z0-9()\[\]·.*]/.test(s)) return null;
    var pieces = s.split(/[·.*]/), total = {};
    for (var p = 0; p < pieces.length; p++) {
      var str = pieces[p], i = 0, mult = 1, mm = /^(\d+)/.exec(str);
      if (mm) { mult = +mm[1]; i = mm[1].length; }
      var stack = [{}];
      while (i < str.length) {
        var ch = str[i];
        if (ch === '(' || ch === '[') { stack.push({}); i++; continue; }
        if (ch === ')' || ch === ']') {
          if (stack.length < 2) return null;
          var g = stack.pop(), nm = /^\d+/.exec(str.slice(i + 1)), k = nm ? +nm[0] : 1;
          i += 1 + (nm ? nm[0].length : 0);
          Object.keys(g).forEach(function (e) { stack[stack.length - 1][e] = (stack[stack.length - 1][e] || 0) + g[e] * k; });
          continue;
        }
        var em = /^([A-Z][a-z]?)(\d*)/.exec(str.slice(i));
        if (!em || MASS[em[1]] == null) return null;
        var top = stack[stack.length - 1];
        top[em[1]] = (top[em[1]] || 0) + (em[2] ? +em[2] : 1);
        i += em[0].length;
      }
      if (stack.length !== 1) return null;
      Object.keys(stack[0]).forEach(function (e) { total[e] = (total[e] || 0) + stack[0][e] * mult; });
    }
    return Object.keys(total).length ? total : null;
  }

  // ------------------------------------------------------------------ SMILES (for the common names list, and for anyone who types one)
  function fromSmiles(s) {
    var m = mol(), i = 0, prev = -1, stack = [], ring = {}, nextO = 1, arom = [];
    var ORG = /^(Cl|Br|B|C|N|O|P|S|F|I|b|c|n|o|p|s)/;
    while (i < s.length) {
      var ch = s[i], mm;
      if (ch === '(') { stack.push(prev); i++; continue; }
      if (ch === ')') { prev = stack.pop(); i++; continue; }
      if (ch === '=') { nextO = 2; i++; continue; }
      if (ch === '#') { nextO = 3; i++; continue; }
      if (ch === '-') { nextO = 1; i++; continue; }
      if (ch === '/' || ch === '\\') { i++; continue; }
      if (ch === '.') { prev = -1; i++; continue; }
      if (/[0-9%]/.test(ch)) {
        var d = ch === '%' ? s.substr(i + 1, 2) : ch; i += ch === '%' ? 3 : 1;
        if (ring[d]) { bond(m, ring[d].a, prev, Math.max(ring[d].o, nextO)); delete ring[d]; } else ring[d] = { a: prev, o: nextO };
        nextO = 1; continue;
      }
      var idx;
      if (ch === '[') {
        var end = s.indexOf(']', i); if (end < 0) throw new Error('A [ isn’t closed');
        var inner = s.slice(i + 1, end); i = end + 1;
        var bm = /^(\d*)([A-Z][a-z]?|[a-z]{1,2})(@*)(H\d?)?([+-]+\d?)?$/.exec(inner);
        if (!bm) throw new Error('I can’t read [' + inner + ']');
        var el = bm[2], ar = el === el.toLowerCase();
        if (ar) el = el[0].toUpperCase() + el.slice(1);
        var h = bm[4] ? (bm[4].length > 1 ? +bm[4].slice(1) : 1) : 0, q = 0;
        if (bm[5]) { var sg = bm[5][0] === '+' ? 1 : -1, dn = /\d/.exec(bm[5]); q = sg * (dn ? +dn[0] : bm[5].length); }
        idx = add(m, el, { fixH: h, q: q });
        if (ar) arom.push(idx);
      } else if ((mm = ORG.exec(s.slice(i)))) {
        var e = mm[1]; i += e.length;
        var lo = e === e.toLowerCase() && e !== 'b' ? true : e === 'b';
        if (lo) e = e.toUpperCase();
        idx = add(m, e);
        if (lo) arom.push(idx);
      } else throw new Error('I can’t read “' + ch + '”');
      if (prev >= 0) bond(m, prev, idx, nextO);
      nextO = 1; prev = idx;
    }
    if (Object.keys(ring).length) throw new Error('A ring isn’t closed');
    if (arom.length) kekulize(m, arom);
    return m;
  }
  // aromatic atoms get alternating double bonds
  function kekulize(m, ar) {
    var isA = {}; ar.forEach(function (i) { isA[i] = 1; });
    var n = nbrs(m), want = ar.filter(function (i) {
      var a = m.atoms[i];
      if (a.el === 'C') return bondSum(m, i) + (a.fixH || 0) < 4 || a.fixH == null;
      if (a.el === 'N') return a.fixH == null && n[i].length === 2;
      return false;
    });
    // an aromatic carbon with three neighbours or one H needs a double bond; try to pair them up
    var need = want.filter(function (i) { var a = m.atoms[i]; return a.el === 'C' ? n[i].length + (a.fixH || 0) <= 3 : true; });
    var paired = {};
    function go(k) {
      while (k < need.length && paired[need[k]] != null) k++;
      if (k >= need.length) return true;
      var i = need[k];
      for (var j = 0; j < n[i].length; j++) {
        var t = n[i][j].to;
        if (!isA[t] || paired[t] != null || need.indexOf(t) < 0) continue;
        paired[i] = t; paired[t] = i;
        if (go(k + 1)) return true;
        delete paired[i]; delete paired[t];
      }
      // a nitrogen may stay single (pyrrole-like)
      if (m.atoms[i].el === 'N') { paired[i] = -1; if (go(k + 1)) return true; delete paired[i]; }
      return false;
    }
    go(0);
    Object.keys(paired).forEach(function (i) { var j = paired[i]; if (j > +i) n[i].forEach(function (x) { if (x.to === j) m.bonds[x.i].o = 2; }); });
  }

  // ------------------------------------------------------------------ condensed structural formulas: CH3CH2OH, CH3COOCH2CH3, (CH3)3COH
  function fromCondensed(s) {
    s = s.replace(/\s+/g, '').replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 8320); }).replace(/–|−/g, '-').replace(/≡/g, '#');
    if (!/^[A-Z(]/.test(s) || /[^A-Za-z0-9()=#\-]/.test(s)) return null;
    s = s.replace(/\(CH2\)(\d+)/g, function (w, k) { if (+k > 100) throw new Error('That chain is too long: 100 carbons is the most'); return new Array(+k + 1).join('CH2'); });   // CH3(CH2)8CH3
    var m = mol(), i = 0;
    function free(k) { var v = VALENCE[m.atoms[k].el]; return v ? v[0] - bondSum(m, k) - m.atoms[k].fixH : 0; }
    // one chain: returns its first atom; atoms bond onto the last one that still has room
    function chain(stopAtClose) {
      var list = [], first = -1, leadH = 0, pend = [], nextO = 0;
      while (i < s.length) {
        var ch = s[i];
        if (ch === ')') { if (stopAtClose) break; throw new Error('There’s an extra bracket'); }
        if (ch === '=' || ch === '#' || ch === '-') { nextO = ch === '=' ? 2 : ch === '#' ? 3 : 1; i++; continue; }
        if (ch === '(') {
          i++; var start = m.atoms.length; chain(true);
          if (s[i] !== ')') throw new Error('A bracket isn’t closed');
          i++;
          var nm = /^\d+/.exec(s.slice(i)), k = nm ? +nm[0] : 1; if (nm) i += nm[0].length;
          var groupAtoms = m.atoms.slice(start), groupBonds = m.bonds.filter(function (b) { return b.a >= start; });
          var heads = [start];
          for (var c = 1; c < k; c++) {
            var off = m.atoms.length;
            groupAtoms.forEach(function (a) { m.atoms.push(Object.assign({}, a)); });
            groupBonds.forEach(function (b) { m.bonds.push({ a: b.a - start + off, b: b.b - start + off, o: b.o }); });
            heads.push(off);
          }
          var at = attachTo(list);
          if (at < 0) pend = pend.concat(heads); else heads.forEach(function (h) { bond(m, at, h, 1); });
          continue;
        }
        var em = /^(Cl|Br|Si|[CHNOSPFIB])(\d*)/.exec(s.slice(i));
        if (!em) throw new Error('I can’t read “' + ch + '”');
        i += em[0].length;
        var el = em[1], n = em[2] ? +em[2] : 1;
        if (el === 'H') { if (first < 0 && !list.length) { leadH += n; continue; } throw new Error('Put each H straight after the atom it’s on'); }
        if (n > 1 && el !== 'C') { // Cl2 / O2 style counts on an atom: each one hangs on the last atom
          var tgt = attachTo(list);
          for (var r = 0; r < n; r++) { var x = add(m, el, { fixH: 0 }); if (tgt >= 0) bond(m, tgt, x, 1); }
          continue;
        }
        if (n > 1) throw new Error('Write each carbon separately, like CH3CH2CH3');
        var hm = /^H(\d*)/.exec(s.slice(i)), h = 0;
        if (hm) { h = hm[1] ? +hm[1] : 1; i += hm[0].length; }
        var idx = add(m, el, { fixH: h + (first < 0 ? leadH : 0) });
        if (first < 0) { first = idx; pend.forEach(function (p) { bond(m, idx, p, 1); }); pend = []; }
        var to = attachTo(list);
        if (to >= 0) {
          var o = nextO || 1;
          // a bare O, S or N straight after a carbon with room: C=O, C=S, C≡N
          if (!nextO && h === 0 && el !== 'C' && m.atoms[to].el === 'C' && (VALENCE[el] || [1])[0] > 1) {
            var room = free(to);
            if (room >= 2) o = Math.min(room, VALENCE[el][0]);
          }
          bond(m, to, idx, o);
        }
        nextO = 0;
        list.push(idx);
      }
      return first;
    }
    function attachTo(list) { for (var k = list.length - 1; k >= 0; k--) if (free(list[k]) > 0) return list[k]; return list.length ? list[list.length - 1] : -1; }
    chain(false);
    if (i < s.length) throw new Error('There’s an extra bracket');
    // CH2CHCH3: neighbours both short of bonds share a double bond
    var changed = true;
    while (changed) {
      changed = false;
      m.bonds.forEach(function (b) { if (free(b.a) > 0 && free(b.b) > 0 && m.atoms[b.a].el === 'C' && m.atoms[b.b].el === 'C') { b.o++; changed = true; } });
    }
    m.atoms.forEach(function (a) { if (a.fixH === 0 || a.fixH != null) a.fixH = a.fixH; });
    // fixed hydrogens were only for reading; let carbon etc. work theirs out again when they're full
    m.atoms.forEach(function (a, k) { if (free(k) === 0) a.fixH = null; });
    if (overfull(m).length || m.atoms.some(function (a, k) { return free(k) < 0; })) throw new Error('Some atom has too many bonds');
    if (m.atoms.some(function (a, k) { return a.fixH != null && free(k) > 0; })) throw new Error('Some atom is missing a bond');
    return m;
  }

  // ------------------------------------------------------------------ names
  // the start of the name for a chain of 1 to 100 carbons: meth ... dec, undec, icos, henicos, docos, triacont ... hect
  var STEM = (function () {
    var s = ['meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec', 'tridec', 'tetradec', 'pentadec', 'hexadec', 'heptadec', 'octadec', 'nonadec'];
    var one = ['', 'hen', 'do', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona'];
    for (var n = 20; n < 100; n++) s.push(n === 21 ? 'henicos' : n < 30 ? (one[n % 10] ? one[n % 10] + 'cos' : 'icos') : one[n % 10] + ['tria', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona'][Math.floor(n / 10) - 3] + 'cont');
    return s.concat('hect');
  })();
  var STEMS = STEM.slice().sort(function (a, b) { return b.length - a.length; }).join('|');   // longest first, so hexadec isn't read as hex
  var MULT = { di: 2, tri: 3, tetra: 4, penta: 5, hexa: 6 };
  var SUB = { methyl: 1, ethyl: 2, propyl: 3, butyl: 4, pentyl: 5, hexyl: 6, heptyl: 7, octyl: 8, nonyl: 9, decyl: 10, chloro: 'Cl', bromo: 'Br', iodo: 'I', fluoro: 'F', hydroxy: 'O', amino: 'N' };
  function locs(s) { return s ? s.split(',').map(Number) : null; }
  function alkyl(m, n) { var first = -1, prev = -1; for (var k = 0; k < n; k++) { var c = add(m, 'C'); if (prev >= 0) bond(m, prev, c); else first = c; prev = c; } return first; }
  function fromName(raw) {
    var s = raw.toLowerCase().replace(/[‐–—]/g, '-').replace(/\s+/g, ' ').trim()
      .replace(/^(poly)?\((.*)\)$/, '$2').replace(/\s*-\s*/g, '-').replace(/ acid$/, ' acid');
    if (!s) return null;
    // esters: "ethyl ethanoate"
    var es = new RegExp('^(' + STEMS + ')yl ([a-z0-9,\\-]+?)anoate$').exec(s);
    if (es) {
      var acid = fromName(es[2] + 'anoic acid'); if (!acid) return null;
      var m0 = acid, oh = -1;
      m0.atoms.forEach(function (a, k) { if (a.el === 'O' && bondSum(m0, k) === 1 && m0.bonds.some(function (b) { return (b.a === k || b.b === k) && b.o === 1; })) oh = k; });
      var al = alkyl(m0, STEM.indexOf(es[1]) + 1); bond(m0, oh, al);
      return m0;
    }
    var i = 0, subs = [];
    function take(re) { var r = re.exec(s.slice(i)); if (r) i += r[0].length; return r; }
    // substituents in front: 2-methyl, 2,2-dimethyl, chloro, 1,2-dibromo, 3-ethyl ...
    for (;;) {
      var r = take(/^(?:(\d+(?:,\d+)*)-)?(di|tri|tetra|penta|hexa)?(methyl|ethyl|propyl|butyl|pentyl|hexyl|heptyl|octyl|nonyl|decyl|chloro|bromo|iodo|fluoro|hydroxy|amino)(?!an|en|yn|ane|ene)-?/);
      if (!r) break;
      var L = locs(r[1]), k = r[2] ? MULT[r[2]] : 1;
      if (L && L.length !== k) return null;
      subs.push({ g: r[3], at: L, k: k });
    }
    var cy = take(/^cyclo/), st = take(new RegExp('^(' + STEMS + ')'));
    if (!st) return null;
    var n = STEM.indexOf(st[1]) + 1;
    // the bonds in the chain: -an-, -2-en-, -a-1,3-dien-, -yn-
    var un = take(/^a?(?:-(\d+(?:,\d+)*)-)?(di|tri)?(an|en|yn)/);
    if (!un) return null;
    var kind = un[3], uL = locs(un[1]), uk = un[2] ? MULT[un[2]] : 1;
    // what's on the end
    var rest = s.slice(i), sfx = /^e?(?:-?(\d+(?:,\d+)*)-)?(di|tri)?(ol|al|one|oic acid|oic|amine|amide|nitrile|oyl chloride|e)?$/.exec(rest);
    if (!sfx) return null;
    var fg = sfx[3] || 'e', fL = locs(sfx[1]), fk = sfx[2] ? MULT[sfx[2]] : 1;
    if (fg === 'e' && rest !== 'e' && rest !== '') return null;
    if (fg === 'oic') fg = 'oic acid';
    var m = mol(), C = [];
    for (var c = 0; c < n; c++) { C.push(add(m, 'C')); if (c) bond(m, C[c - 1], C[c]); }
    if (cy) { if (n < 3) return null; bond(m, C[n - 1], C[0]); }
    function at(p) { if (!(p >= 1 && p <= n)) throw new Error('bad'); return C[p - 1]; }
    try {
      if (kind !== 'an') {
        if (!uL) { if (uk > 1) return null; uL = [1]; }
        if (uL.length !== uk) return null;
        uL.forEach(function (p) {
          var a = at(p), b = p === n && cy ? C[0] : at(p + 1);
          m.bonds.forEach(function (x) { if ((x.a === a && x.b === b) || (x.a === b && x.b === a)) x.o = kind === 'en' ? 2 : 3; });
        });
      } else if (uL) return null;
      if (fg !== 'e') {
        if (fL && fL.length !== fk) return null;
        var ends = fk === 2 && !fL ? [1, n] : [1];
        var P = fL || (fg === 'one' ? [2] : ends);
        if (fg === 'one' && !fL && n > 4) return null;   // pentanone: which one?
        P.forEach(function (p) {
          var a = at(p), x;
          if (fg === 'ol') { x = add(m, 'O'); bond(m, a, x); }
          else if (fg === 'amine') { x = add(m, 'N'); bond(m, a, x); }
          else if (fg === 'al' || fg === 'one') { x = add(m, 'O'); bond(m, a, x, 2); }
          else if (fg === 'oic acid') { bond(m, a, add(m, 'O'), 2); bond(m, a, add(m, 'O')); }
          else if (fg === 'amide') { bond(m, a, add(m, 'O'), 2); bond(m, a, add(m, 'N')); }
          else if (fg === 'oyl chloride') { bond(m, a, add(m, 'O'), 2); bond(m, a, add(m, 'Cl')); }
          else if (fg === 'nitrile') { bond(m, a, add(m, 'N'), 3); }
        });
      }
      subs.forEach(function (sb) {
        var hal = typeof SUB[sb.g] === 'string', L = sb.at;
        // no numbers: one halogen goes on carbon 1, one alkyl group on carbon 2 (methylpropene);
        // several only where there's just one way (dichloromethane, tetrafluoroethene)
        if (!L && sb.k === 1) L = [hal || n < 3 ? 1 : 2];
        if (!L) {
          var room = C.map(function (c2) { return hOf(m, c2); }), tot = room.reduce(function (a2, b2) { return a2 + b2; }, 0);
          if (n !== 1 && tot !== sb.k) throw new Error('bad');
          L = []; room.forEach(function (r2, ci) { for (var q = 0; q < r2 && L.length < sb.k; q++) L.push(ci + 1); });
        }
        L.forEach(function (p) {
          var a = at(p), g = SUB[sb.g];
          if (typeof g === 'number') bond(m, a, alkyl(m, g));
          else bond(m, a, add(m, g));
        });
      });
    } catch (e) { return null; }
    if (overfull(m).length) return null;
    return m;
  }

  // well-known molecules by their everyday names
  var COMMON = [
    ['water', 'O'], ['ammonia', 'N'], ['methane', 'C'], ['carbon dioxide', 'O=C=O'], ['carbon monoxide', '[C-]#[O+]'],
    ['hydrogen', '[H][H]'], ['oxygen', 'O=O'], ['nitrogen', 'N#N'], ['chlorine', 'ClCl'], ['bromine', 'BrBr'], ['iodine', 'II'], ['fluorine', 'FF'],
    ['ozone', '[O-][O+]=O'], ['hydrogen chloride', 'Cl'], ['hydrochloric acid', 'Cl'], ['hydrogen bromide', 'Br'], ['hydrogen fluoride', 'F'], ['hydrogen iodide', 'I'],
    ['hydrogen sulfide', 'S'], ['sulfur dioxide', 'O=S=O'], ['sulfur trioxide', 'O=S(=O)=O'], ['hydrogen peroxide', 'OO'],
    ['nitric acid', 'O[N+](=O)[O-]'], ['sulfuric acid', 'OS(=O)(=O)O'], ['phosphoric acid', 'OP(=O)(O)O'], ['nitrogen monoxide', '[N]=O'],
    ['nitrogen dioxide', '[O-][N+]=O'], ['dinitrogen monoxide', 'N#[N+][O-]'], ['phosphorus trichloride', 'ClP(Cl)Cl'], ['phosphorus pentachloride', 'ClP(Cl)(Cl)(Cl)Cl'],
    ['sulfur hexafluoride', 'FS(F)(F)(F)(F)F'], ['silicon tetrachloride', 'Cl[Si](Cl)(Cl)Cl'], ['carbon disulfide', 'S=C=S'], ['silane', '[SiH4]'], ['phosphine', 'P'], ['boron trifluoride', 'FB(F)F'], ['carbon tetrachloride', 'ClC(Cl)(Cl)Cl'],
    ['glucose', 'OCC1OC(O)C(O)C(O)C1O'], ['fructose', 'OCC1(O)OCC(O)C(O)C1O'], ['urea', 'NC(N)=O'],
    ['benzene', 'c1ccccc1'], ['phenol', 'Oc1ccccc1'], ['toluene', 'Cc1ccccc1'], ['methylbenzene', 'Cc1ccccc1'],
    ['aspirin', 'CC(=O)Oc1ccccc1C(=O)O'], ['paracetamol', 'CC(=O)Nc1ccc(O)cc1'], ['caffeine', 'Cn1cnc2c1C(=O)N(C)C(=O)N2C'], ['ibuprofen', 'CC(C)Cc1ccc(cc1)C(C)C(=O)O'],
    ['glycine', 'NCC(=O)O'], ['alanine', 'CC(N)C(=O)O'], ['lactic acid', 'CC(O)C(=O)O'], ['citric acid', 'OC(=O)CC(O)(CC(=O)O)C(=O)O'],
    ['acetic acid', 'CC(=O)O'], ['vinegar', 'CC(=O)O'], ['formic acid', 'OC=O'], ['acetone', 'CC(C)=O'], ['formaldehyde', 'C=O'], ['acetaldehyde', 'CC=O'],
    ['ethylene', 'C=C'], ['propylene', 'CC=C'], ['acetylene', 'C#C'], ['ethylene glycol', 'OCCO'], ['glycerol', 'OCC(O)CO'], ['glycerine', 'OCC(O)CO'],
    ['isopropanol', 'CC(C)O'], ['isopropyl alcohol', 'CC(C)O'], ['rubbing alcohol', 'CC(C)O'], ['alcohol', 'CCO'], ['ethyl acetate', 'CCOC(C)=O'],
    ['chloroform', 'ClC(Cl)Cl'], ['vinyl chloride', 'C=CCl'], ['chloroethene', 'C=CCl'], ['tetrafluoroethene', 'FC(F)=C(F)F'], ['styrene', 'C=Cc1ccccc1'],
    ['isobutane', 'CC(C)C'], ['neopentane', 'CC(C)(C)C'], ['isooctane', 'CC(C)CC(C)(C)C'], ['octane', 'CCCCCCCC'],
    ['nitrous oxide', 'N#[N+][O-]'], ['hydrogen cyanide', 'C#N'], ['methylamine', 'CN'], ['ethylamine', 'CCN'],
    ['propene', 'CC=C'], ['ethyne', 'C#C'], ['cyclohexene', 'C1CCC=CC1'], ['naphthalene', 'c1ccc2ccccc2c1'],
    ['dichloromethane', 'ClCCl'], ['trichloromethane', 'ClC(Cl)Cl'], ['tetrachloromethane', 'ClC(Cl)(Cl)Cl'], ['cfc-12', 'FC(F)(Cl)Cl'], ['dichlorodifluoromethane', 'FC(F)(Cl)Cl'],
    ['sucrose', 'OCC1OC(OC2(CO)OC(CO)C(O)C2O)C(O)C(O)C1O'], ['cholesterol', null], ['diamond', null], ['graphite', null]
  ].filter(function (x) { return x[1]; });

  // ------------------------------------------------------------------ the list of molecules the app knows by name (built once)
  // used to name what you draw and to list the molecules that fit a molecular formula
  var LIB = null;
  function library() {
    if (LIB) return LIB;
    LIB = {};
    function put(name, m, score) {
      if (!m) return;
      var k = key(m), have = LIB[k];
      if (!have || score > have.score) LIB[k] = { name: name, m: m, score: score, f: text(counts(m)) };
    }
    var N = 8, S = STEM;
    function nm(n) { return S[n - 1]; }
    // score: longer main chain, then fewer prefixes, then lower numbers
    function sc(n, nsub, lsum) { return n * 1000 - nsub * 50 - lsum; }
    var sfx = [['ane', 0], ['an-1-ol', 1], ['anal', 1], ['anoic acid', 1], ['an-1-amine', 1], ['anamide', 1], ['anenitrile', 1]];
    for (var n = 1; n <= N; n++) {
      put(nm(n) + 'ane', fromName(nm(n) + 'ane'), sc(n, 0, 0));
      if (n >= 2) for (var p = 1; p <= Math.ceil((n - 1) / 2); p++) {
        put(nm(n) + (n > 3 || p > 1 ? '-' + p + '-ene' : 'ene').replace(/^(\w+)-1-ene$/, n === 2 ? '$1ene' : '$1-1-ene'), fromName(nm(n) + '-' + p + '-ene'), sc(n, 0, p));
        put(nm(n) + (n > 3 ? '-' + p + '-yne' : 'yne'), fromName(nm(n) + '-' + p + '-yne'), sc(n, 0, p));
      }
      if (n >= 3) for (p = 1; p <= Math.ceil(n / 2); p++) put(nm(n) + 'an-' + p + '-ol', fromName(nm(n) + 'an-' + p + '-ol'), sc(n, 0, p));
      else put(nm(n) + 'anol', fromName(nm(n) + 'anol'), sc(n, 0, 1));
      if (n >= 3) for (p = 1; p <= Math.ceil(n / 2); p++) put(nm(n) + 'an-' + p + '-amine', fromName(nm(n) + 'an-' + p + '-amine'), sc(n, 0, p));
      else put(nm(n) + 'anamine', fromName(nm(n) + 'anamine'), sc(n, 0, 1));
      put(nm(n) + 'anal', fromName(nm(n) + 'anal'), sc(n, 0, 1));
      put(nm(n) + 'anoic acid', fromName(nm(n) + 'anoic acid'), sc(n, 0, 1));
      put(nm(n) + 'anamide', fromName(nm(n) + 'anamide'), sc(n, 0, 1));
      if (n >= 2) put(nm(n) + 'anenitrile', fromName(nm(n) + 'anenitrile'), sc(n, 0, 1));
      put(nm(n) + 'anoyl chloride', fromName(nm(n) + 'anoyl chloride'), sc(n, 0, 1));
      if (n >= 3) for (p = 2; p <= Math.ceil(n / 2); p++) put(nm(n) + 'an-' + p + '-one', fromName(nm(n) + 'an-' + p + '-one'), sc(n, 0, p));
      if (n === 2) put('ethane-1,2-diol', fromName('ethane-1,2-diol'), sc(2, 0, 3));
      if (n >= 3 && n <= 6) put('cyclo' + nm(n) + 'ane', fromName('cyclo' + nm(n) + 'ane'), sc(n, 0, 0) + 1);
      ['chloro', 'bromo', 'iodo', 'fluoro'].forEach(function (h) {
        if (n <= 2) put(h + nm(n) + 'ane', fromName(h + nm(n) + 'ane'), sc(n, 1, 1));
        else for (var q = 1; q <= Math.ceil(n / 2); q++) put(q + '-' + h + nm(n) + 'ane', fromName(q + '-' + h + nm(n) + 'ane'), sc(n, 1, q));
      });
      // branched: one or two methyls, one ethyl
      for (var a = 2; a < n; a++) {
        put(a + '-methyl' + nm(n) + 'ane', fromName(a + '-methyl' + nm(n) + 'ane'), sc(n, 1, a));
        for (var b = a; b < n; b++) put(a + ',' + b + '-dimethyl' + nm(n) + 'ane', fromName(a + ',' + b + '-dimethyl' + nm(n) + 'ane'), sc(n, 2, a + b));
        if (a >= 3 && a <= n - 2) put(a + '-ethyl' + nm(n) + 'ane', fromName(a + '-ethyl' + nm(n) + 'ane'), sc(n, 1, a));
        if (n >= 3) for (p = 1; p <= n - 1; p++) if (p !== a) put(a + '-methyl' + nm(n) + 'an-' + p + '-ol', fromName(a + '-methyl' + nm(n) + 'an-' + p + '-ol'), sc(n, 1, a + p * 2));
        if (n >= 3) put(a + '-methyl' + nm(n) + 'an-' + a + '-ol', fromName(a + '-methyl' + nm(n) + 'an-' + a + '-ol'), sc(n, 1, a * 3));
        if (n >= 3) for (p = 1; p < n; p++) put(a + '-methyl' + nm(n) + '-' + p + '-ene', fromName(a + '-methyl' + nm(n) + '-' + p + '-ene'), sc(n, 1, a + p * 2));
      }
      for (p = 1; p <= n; p++) for (var q2 = p; q2 <= n; q2++) ['chloro', 'bromo'].forEach(function (h) {
        if (n >= 2) put(p + ',' + q2 + '-di' + h + nm(n) + 'ane', fromName(p + ',' + q2 + '-di' + h + nm(n) + 'ane'), sc(n, 2, p + q2));
      });
    }
    // esters
    for (var x = 1; x <= 5; x++) for (var y = 1; y <= 5; y++) put(S[x - 1] + 'yl ' + S[y - 1] + 'anoate', fromName(S[x - 1] + 'yl ' + S[y - 1] + 'anoate'), sc(y, 0, 0) + 500);
    put('buta-1,3-diene', fromName('buta-1,3-diene'), 4001);
    put('propane-1,2,3-triol', fromName('propane-1,2,3-triol'), 3001);
    // branched names counted from the wrong end (2-methylpent-3-ene is 4-methylpent-2-ene)
    Object.keys(LIB).forEach(function (k) { var e = LIB[k]; if (/methyl.*(ene|ol)$/.test(e.name) && !/prop/.test(e.name)) e.name = chainName(tidy(e.m)) || e.name; });
    COMMON.forEach(function (c, k) { try { put(c[0], fromSmiles(c[1]), 1e6 - k); } catch (e) { /* skip */ } });
    // the IUPAC name wins over an everyday one where both exist
    ['methane', 'ethene', 'propene', 'ethyne', 'ethanoic acid', 'propanone', 'methanal', 'ethanal', 'methanoic acid', 'ethanol', 'propan-2-ol', 'ethyl ethanoate', 'ethane-1,2-diol', 'propane-1,2,3-triol',
      '2-methylpropane', '2,2-dimethylpropane', 'trichloromethane', 'dichloromethane', 'tetrachloromethane', 'chloroethene', 'tetrafluoroethene', 'methylamine', 'ethylamine']
      .forEach(function (n) { var m = fromName(n) || lookupCommon(n); if (m) { var k = key(m); if (LIB[k]) { LIB[k].other = LIB[k].name !== n ? LIB[k].name : LIB[k].other; LIB[k].name = n; } } });
    return LIB;
  }
  function lookupCommon(n) { for (var k = 0; k < COMMON.length; k++) if (COMMON[k][0] === n) return fromSmiles(COMMON[k][1]); return null; }

  // a fingerprint of a molecule that doesn't depend on how it was drawn (refines atom labels by their neighbours)
  function hash(s) { var h1 = 5381, h2 = 52711; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31) ^ c; } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  function key(m0) {
    var m = tidy(m0), n = nbrs(m);
    var lab = m.atoms.map(function (a, i) { return a.el + hOf(m, i) + '.' + n[i].length + (a.q ? 'q' + a.q : ''); });
    for (var it = 0, far = Math.max(6, Math.ceil(m.atoms.length / 2)); it < far; it++) {   // far enough for the middle of a long chain to know its ends
      lab = lab.map(function (l, i) { return hash(l + '|' + n[i].map(function (x) { return x.o + lab[x.to]; }).sort().join(',')); });
    }
    return text(counts(m)) + ':' + lab.slice().sort().join('');
  }

  // ------------------------------------------------------------------ ions and ionic compounds (no molecules to draw)
  // name, symbol, charge
  var CATIONS = [['lithium', 'Li', 1], ['sodium', 'Na', 1], ['potassium', 'K', 1], ['silver', 'Ag', 1], ['ammonium', 'NH4', 1], ['magnesium', 'Mg', 2], ['calcium', 'Ca', 2], ['barium', 'Ba', 2], ['zinc', 'Zn', 2],
    ['copper(II)', 'Cu', 2], ['iron(III)', 'Fe', 3], ['iron(II)', 'Fe', 2], ['lead(II)', 'Pb', 2], ['aluminium', 'Al', 3], ['copper(I)', 'Cu', 1]];
  var ANIONS = [['chloride', 'Cl', 1], ['bromide', 'Br', 1], ['iodide', 'I', 1], ['fluoride', 'F', 1], ['oxide', 'O', 2], ['sulfide', 'S', 2], ['hydroxide', 'OH', 1], ['nitrate', 'NO3', 1],
    ['sulfate', 'SO4', 2], ['carbonate', 'CO3', 2], ['hydrogencarbonate', 'HCO3', 1], ['phosphate', 'PO4', 3], ['nitride', 'N', 3], ['manganate(VII)', 'MnO4', 1], ['sulfite', 'SO3', 2], ['nitrite', 'NO2', 1], ['ethanoate', 'CH3COO', 1], ['hydride', 'H', 1]];
  var METAL = /^(Li|Be|Na|Mg|Al|K|Ca|Sc|Ti|V|Cr|Mn|Fe|Co|Ni|Cu|Zn|Ga|Rb|Sr|Y|Zr|Nb|Mo|Ag|Cd|In|Sn|Sb|Cs|Ba|La|W|Pt|Au|Hg|Pb|Bi|U)$/;
  var SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function chargeText(n, sign) { return (n > 1 ? SUPS[n] : '') + (sign > 0 ? '⁺' : '⁻'); }
  function ionic(c, a) {
    var g = gcd(c[2], a[2]), nc = a[2] / g, na = c[2] / g;
    function part(sym, n) { return n === 1 ? sym : (/^[A-Z][a-z]?$/.test(sym) ? sym : '(' + sym + ')') + n; }
    var f = part(c[1], nc) + part(a[1], na);
    if (a[1] === 'CH3COO') f = na > 1 ? '(CH3COO)' + na + c[1] : 'CH3COO' + c[1];
    return { name: c[0] + ' ' + a[0], f: f, c: c, a: a, nc: nc, na: na };
  }
  var IONIC = [];
  CATIONS.forEach(function (c) { ANIONS.forEach(function (a) { IONIC.push(ionic(c, a)); }); });
  function ionicInfo(x, lead) {
    var ions = [x.c, x.a].map(function (i, k) { var n = k ? x.na : x.nc; return (n > 1 ? n + ' ' : '') + i[1] + chargeText(i[2], k ? -1 : 1); });
    return { kind: 'info', title: cap1(x.name), fText: x.f, f: readFormula(x.f), note: lead, st: { t: 'ionic', f: x.f, c: x.c, a: x.a, nc: x.nc, na: x.na },
      text: 'The formula gives the ratio of ions: ' + ions.join(' to ') + '.' };
  }
  function cap1(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
  function note(title, f, text, st) { return { kind: 'info', title: title, fText: f, f: f ? readFormula(f) : null, text: text, st: st }; }
  var GIANT = 'The covalent bonds carry on through the whole structure, so the formula is only a ratio.';
  var MIX = 'A mixture, so it has no single formula.';
  var INFO = {
    diamond: note('Diamond', 'C', 'Each carbon atom bonds to four others, all the way through.', { t: 'covalent', name: 'diamond' }),
    graphite: note('Graphite', 'C', 'Each carbon atom bonds to three others, in layers of hexagons. The layers are held together only weakly.', { t: 'covalent', name: 'graphite' }),
    graphene: note('Graphene', 'C', 'A single layer of graphite, one atom thick.', { t: 'covalent', name: 'graphene' }),
    buckminsterfullerene: note('Buckminsterfullerene', 'C60', 'A fullerene: a hollow ball of 60 carbon atoms, in hexagons and pentagons.', { t: 'simple', name: 'buckminsterfullerene' }),
    'carbon nanotube': note('Carbon nanotube', 'C', 'A fullerene: a layer of graphene rolled into a tube.', { t: 'covalent', name: 'carbon nanotube', type: 'Fullerene, a very long tube' }),
    steel: note('Steel', '', 'Iron with a little carbon. The small carbon atoms sit in the gaps.', { t: 'alloy', el: 'Fe', mix: { el: 'C', c: '#3c3c3c', part: .1, gap: 1 } }),
    brass: note('Brass', '', 'Copper and zinc.', { t: 'alloy', el: 'Cu', mix: { el: 'Zn', part: .33, big: 1.06 } }),
    bronze: note('Bronze', '', 'Copper and tin. The tin atoms are bigger.', { t: 'alloy', el: 'Cu', mix: { el: 'Sn', part: .125, big: 1.16 } }),
    silicon: note('Silicon', 'Si', 'Each silicon atom bonds to four others, as in diamond.', { t: 'covalent', name: 'silicon' }),
    'silicon dioxide': note('Silicon dioxide', 'SiO2', GIANT + ' Each silicon bonds to four oxygens, each oxygen to two silicons.', { t: 'covalent', name: 'silicon dioxide' }),
    sulfur: note('Sulfur', 'S8', 'Sulfur exists as rings of eight atoms.', { t: 'simple', name: 'sulfur' }),
    phosphorus: note('Phosphorus', 'P4', 'White phosphorus exists as molecules of four atoms.', { t: 'simple', name: 'phosphorus' }),
    air: note('Air', '', MIX + ' Mostly nitrogen (N2) and oxygen (O2).'),
    petrol: note('Petrol', '', MIX + ' Mostly alkanes. Try octane.'),
    'crude oil': note('Crude oil', '', MIX + ' Mostly alkanes.'),
    paraffin: note('Paraffin', '', MIX + ' A mixture of alkanes.'),
    starch: note('Starch', '', 'A natural polymer made from many glucose units. Try glucose.'),
    cellulose: note('Cellulose', '', 'A natural polymer made from many glucose units. Try glucose.'),
    protein: note('Protein', '', 'A natural polymer made from amino acids. Try glycine.'),
    dna: note('DNA', '', 'A natural polymer made from nucleotides, too big to draw here.'),
    rust: note('Rust', 'Fe2O3', 'Hydrated iron(III) oxide. The water isn’t shown.', { t: 'ionic', f: 'Fe2O3', c: ['iron(III)', 'Fe', 3], a: ['oxide', 'O', 2], nc: 2, na: 3 })
  };
  [['helium', 'He'], ['neon', 'Ne'], ['argon', 'Ar'], ['krypton', 'Kr'], ['xenon', 'Xe']].forEach(function (x) { INFO[x[0]] = note(cap1(x[0]), x[1], 'A noble gas. It exists as single atoms, so there are no bonds.', { t: 'atom', el: x[1], name: x[0] }); });
  [['lithium', 'Li'], ['sodium', 'Na'], ['potassium', 'K'], ['magnesium', 'Mg'], ['calcium', 'Ca'], ['aluminium', 'Al'], ['iron', 'Fe'], ['copper', 'Cu'], ['zinc', 'Zn'], ['silver', 'Ag'], ['gold', 'Au'], ['lead', 'Pb'], ['tin', 'Sn'], ['nickel', 'Ni'],
    ['barium', 'Ba'], ['beryllium', 'Be'], ['rubidium', 'Rb'], ['caesium', 'Cs'], ['titanium', 'Ti'], ['chromium', 'Cr'], ['cobalt', 'Co'], ['tungsten', 'W'], ['platinum', 'Pt']]
    .forEach(function (x) { INFO[x[0]] = note(cap1(x[0]), x[1], 'Layers of positive ions in a sea of delocalised electrons.', { t: 'metal', el: x[1] }); });
  var IONS = 'sodium chloride|magnesium oxide|calcium fluoride|lithium oxide|magnesium chloride|calcium carbonate', NETS = 'diamond|graphite|graphene|silicon dioxide|silicon', ALLOYS = 'steel|brass|bronze',
    METS = 'copper|iron|magnesium|aluminium|sodium|gold|' + ALLOYS, SIMPLES = 'water|methane|carbon dioxide|ammonia|oxygen|buckminsterfullerene|sulfur';
  // everyday names: what they stand for
  var ALIAS = {
    carbon: 'diamond|graphite|graphene|buckminsterfullerene|carbon nanotube', nanotube: 'carbon nanotube', buckyball: 'buckminsterfullerene', c60: 'buckminsterfullerene', fullerene: 'buckminsterfullerene|carbon nanotube', fullerenes: 'buckminsterfullerene|carbon nanotube', cesium: 'caesium',
    'giant ionic': IONS, 'giant ionic lattice': IONS, ionic: IONS, 'ionic compound': IONS, 'ionic compounds': IONS, 'giant covalent': NETS, 'giant covalent structure': NETS, 'giant covalent structures': NETS,
    'giant metallic': METS, metallic: METS, metal: METS, metals: METS, alloy: ALLOYS, alloys: ALLOYS, 'simple molecular': SIMPLES, 'simple molecule': SIMPLES, 'simple molecules': SIMPLES, 'simple covalent': SIMPLES,
    'stearic acid': 'octadecanoic acid', 'palmitic acid': 'hexadecanoic acid', 'oleic acid': 'octadec-9-enoic acid', 'lauric acid': 'dodecanoic acid', 'myristic acid': 'tetradecanoic acid', 'linoleic acid': 'octadeca-9,12-dienoic acid',
    salt: 'sodium chloride', 'table salt': 'sodium chloride', 'common salt': 'sodium chloride', limestone: 'calcium carbonate', chalk: 'calcium carbonate', marble: 'calcium carbonate',
    quicklime: 'calcium oxide', 'slaked lime': 'calcium hydroxide', limewater: 'calcium hydroxide', 'baking soda': 'sodium hydrogencarbonate', 'bicarbonate of soda': 'sodium hydrogencarbonate',
    'caustic soda': 'sodium hydroxide', 'iron oxide': 'iron(III) oxide|iron(II) oxide', 'copper oxide': 'copper(II) oxide|copper(I) oxide', 'iron chloride': 'iron(III) chloride|iron(II) chloride',
    'potassium permanganate': 'potassium manganate(vii)', 'potassium manganate': 'potassium manganate(vii)',
    sand: 'silicon dioxide', silica: 'silicon dioxide', 'marsh gas': 'methane', 'natural gas': 'methane', 'wood alcohol': 'methanol', 'grain alcohol': 'ethanol', antifreeze: 'ethane-1,2-diol',
    'nail polish remover': 'propanone', sugar: 'sucrose', 'laughing gas': 'dinitrogen monoxide', 'nitrogen oxide': 'nitrogen monoxide', 'nitric oxide': 'nitrogen monoxide'
  };
  var POLY = {
    'ethene': ['polyethene', 'polythene', 'polyethylene'], 'propene': ['polypropene', 'polypropylene'], 'chloroethene': ['pvc', 'polychloroethene', 'polyvinylchloride'],
    'tetrafluoroethene': ['ptfe', 'teflon', 'polytetrafluoroethene'], 'styrene': ['polystyrene'], 'but-2-ene': ['polybut-2-ene'], 'but-1-ene': ['polybut-1-ene', 'polybutene']
  };
  var FAMILIES = {
    alkane: ['methane', 'ethane', 'propane', 'butane'], alkene: ['ethene', 'propene', 'but-1-ene', 'but-2-ene'], alcohol: ['methanol', 'ethanol', 'propan-1-ol', 'butan-1-ol'],
    'carboxylic acid': ['methanoic acid', 'ethanoic acid', 'propanoic acid', 'butanoic acid'], ester: ['ethyl ethanoate', 'methyl propanoate', 'propyl methanoate'],
    haloalkane: ['chloromethane', 'bromoethane', '1-chloropropane'], alkyne: ['ethyne', 'propyne'], 'amino acid': ['glycine', 'alanine']
  };

  // British and American spellings, old-style numbering, missing hyphens
  function spell(q) {
    var s = q.toLowerCase().replace(/[‐–—−]/g, '-').replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trim()
      .replace(/sulph/g, 'sulf').replace(/aluminum/g, 'aluminium').replace(/ (gas|molecule|compound)$/, '').replace(/^(the|a) /, '')
      .replace(/^(n|cis|trans|e|z)-(?=[a-z0-9])/, '').replace(/hydrogen ?carbonate/g, 'hydrogencarbonate').replace(/bicarbonate$/, 'hydrogencarbonate')
      .replace(/(iron|copper|lead) \(/g, '$1(');
    s = s.replace(/eicos/g, 'icos').replace(/unicos/g, 'henicos');
    s = s.replace(/(\d) (?=[a-z])/g, '$1-').replace(/(meth|eth|prop|but|pent|hex|hept|oct|non|dec|cos|cont|hect|an|en|yn|a)[ -]?(?=\d)/g, '$1-').replace(/(\d)-?(ol|ene|one|yne)\b/g, '$1-$2')
      .replace(new RegExp('(methyl|chloro|bromo|fluoro|iodo)[ -](?=(' + STEMS + ')(an|en|yn|yl))', 'g'), '$1');
    s = s.replace(new RegExp('^(.*?)(\\d+)-((?:meth)?)(' + STEMS + ')(anol|ene|yne)$'), function (w, pre, n, me, st, end) { return pre + me + st + (end === 'anol' ? 'an-' + n + '-ol' : '-' + n + '-' + end); });
    return s.replace(new RegExp('^(' + STEMS + ')yl-?(?=[a-z]+anoate$)'), '$1yl ');
  }
  // letters to change to get from a to b (a swap counts once)
  function dist(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function closeNames(q) {
    if (q.length < 4 || q.length > 40) return [];
    var max = q.length < 6 ? 1 : q.length < 11 ? 2 : 3, lib = library(), names = {}, got = [];
    Object.keys(lib).forEach(function (k) { names[lib[k].name] = 1; if (lib[k].other) names[lib[k].other] = 1; });
    IONIC.forEach(function (x) { names[x.name] = 1; });
    STEM.forEach(function (st) { names[st + 'ane'] = 1; });
    [INFO, ALIAS, FAMILIES].forEach(function (o) { Object.keys(o).forEach(function (n) { names[n] = 1; }); });
    COMMON.forEach(function (c) { names[c[0]] = 1; });
    var digits = q.replace(/\D/g, '');
    Object.keys(names).forEach(function (n) {
      if (Math.abs(n.length - q.length) > max || (digits && n.replace(/\D/g, '') !== digits)) return;
      var d = dist(q, n); if (d <= max) got.push([d, n]);
    });
    got.sort(function (a, b) { return a[0] - b[0] || a[1].length - b[1].length || (a[1] < b[1] ? -1 : 1); });
    var out = [], seen = {};
    for (var i = 0; i < got.length && out.length < 4 && got[i][0] <= got[0][0]; i++) {
      var r = byName(got[i][1]);
      if (r && !seen[r.title || r.name]) { seen[r.title || r.name] = 1; out.push({ name: got[i][1], m: r.m || null }); }
    }
    return out;
  }
  // a tidied-up name: something that isn't a molecule, an everyday name, a polymer or a family
  function byName(s) {
    var i, x;
    if (ALIAS[s]) {
      var to = ALIAS[s].split('|');
      if (to.length > 1) return { kind: 'many', why: 'which', list: to.map(function (n) { return { name: n, m: null }; }) };
      var r = byName(to[0]); if (r) { r.note = cap1(s) + ' is ' + (/^(limestone|chalk|marble|sand|natural gas)$/.test(s) ? 'mainly ' : '') + to[0] + '.'; return r; }
    }
    if (INFO[s]) return Object.assign({}, INFO[s]);
    var bare = s.replace(/\((?!i+\))|(\))$/g, '').replace(/^poly\s+/, 'poly');
    for (var mono in POLY) if (POLY[mono].indexOf(bare) >= 0 || bare === 'poly' + mono) { var p = byName(mono); p.note = 'That’s a polymer, a very long chain. This is its monomer, ' + mono + '.'; return p; }
    var fam = s.replace(/e?s$/, function (e) { return e === 'es' ? 'e' : ''; });
    if (FAMILIES[fam]) return { kind: 'many', why: 'family', fam: fam, list: FAMILIES[fam].map(function (n) { var m = fromName(n) || lookupCommon(n); return { name: n, m: m }; }) };
    for (i = 0; i < IONIC.length; i++) {
      x = IONIC[i];
      if (x.name.toLowerCase() === s) return ionicInfo(x);
    }
    var two = s.replace(/^(copper|iron|lead) /, '$1(ii) ');
    for (i = 0; two !== s && i < IONIC.length; i++) if (IONIC[i].name.toLowerCase() === two) return ionicInfo(IONIC[i]);
    // an ion by its name
    var ion = s.replace(/ ion$/, ''), all = CATIONS.concat(ANIONS);
    for (i = 0; i < all.length; i++) if (all[i][0].toLowerCase() === ion) return ionInfo(all[i], i < CATIONS.length ? 1 : -1);
    var mn = /[a-z]{3}/.test(s) ? fromName(s) : null;
    var com = lookupCommon(s), m = com || mn;
    if (m) return { kind: 'one', m: m, name: nameOf(m) || s };
    return null;
  }
  function ionInfo(i, sign) {
    var ex = IONIC.filter(function (x) { return (sign > 0 ? x.c : x.a) === i; })[0], pref = IONIC.filter(function (x) { return sign > 0 ? x.c === i && x.a[1] === 'Cl' : x.a === i && x.c[1] === 'Na'; })[0] || ex;
    return { kind: 'info', title: cap1(i[0]) + ' ion', fText: i[1], charge: chargeText(i[2], sign), f: readFormula(i[1]), st: { t: 'ion', i: i, sign: sign },
      text: 'An ion with a charge of ' + i[2] + (sign > 0 ? '+' : '−') + '. It joins ions of the opposite charge in ionic compounds, such as ' + pref.name + ', ' + pref.f + '.' };
  }
  // CO3 2-, CO32-, CO3^2-, SO₄²⁻, Na+, Mg2+
  function readIon(raw) {
    var t = raw.replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 8320); })
      .replace(/[⁰¹²³⁴-⁹]/g, function (d) { return '^' + SUPS.indexOf(d); }).replace(/⁺/g, '+').replace(/[⁻−–]/g, '-').replace(/[\s^{}\[\]]|\)$|^\(/g, '').toLowerCase();
    var m = /^([a-z0-9]+?)(?:(\d?)([+-])|([+-])(\d))?$/.exec(t); if (!m) return null;
    var sign = (m[3] || m[4]) === '+' ? 1 : (m[3] || m[4]) === '-' ? -1 : 0, all = CATIONS.concat(ANIONS), i;
    for (i = 0; i < all.length; i++) {
      var a = all[i], s = i < CATIONS.length ? 1 : -1, sym = a[1].toLowerCase(), n = a[2] > 1 ? String(a[2]) : '';
      if (!sign) { if (t === sym && /^(nh4|oh|so4|co3|no3|po4|hco3|mno4)$/.test(sym)) return ionInfo(a, s); continue; }
      if (sign !== s) continue;
      var bodies = [sym + n, sym + (m[5] ? '' : n)];
      var whole = m[3] ? m[1] + m[2] : m[1];
      if (m[5] ? m[1] === sym && m[5] === String(a[2]) : bodies.indexOf(whole) >= 0 || (a[2] === 1 && whole === sym)) return ionInfo(a, s);
    }
    return sign ? { kind: 'none', why: 'I only know the common ions, such as Na+, Cl- or SO4 2-' } : null;
  }
  // h2o, c2h5oh, nacl: put the capitals back
  function recase(s) {
    var two = ['cl', 'br', 'si'], one = 'chonspfikb', more = ['na', 'mg', 'al', 'ca', 'cu', 'fe', 'zn', 'li', 'ba', 'ag', 'pb', 'mn', 'he', 'ne', 'ar'];
    function C(x) { return x[0].toUpperCase() + x.slice(1); }
    function go(i) {
      if (i >= s.length) return '';
      var c = s[i], pair = s.substr(i, 2), r;
      if (!/[a-z]/.test(c)) { r = go(i + 1); return r == null ? null : c + r; }
      if (two.indexOf(pair) >= 0 && (r = go(i + 2)) != null) return C(pair) + r;
      if (one.indexOf(c) >= 0 && (r = go(i + 1)) != null) return C(c) + r;
      if (more.indexOf(pair) >= 0 && (r = go(i + 2)) != null) return C(pair) + r;
      return null;
    }
    return go(0);
  }
  // a formula with a metal or ammonium in it is ionic
  function ionicFormula(raw) {
    var f = readFormula(raw); if (!f) return null;
    var els = Object.keys(f), t = text(f), i;
    var water = /[·.*]\s*(\d*)H2O$/.exec(raw);
    var base = water ? readFormula(raw.slice(0, water.index)) : f;
    if (!base) return null;
    for (i = 0; i < IONIC.length; i++) if (text(readFormula(IONIC[i].f)) === text(base) && (els.some(function (e) { return METAL.test(e); }) || /NH4/.test(raw))) {
      var x = ionicInfo(IONIC[i]);
      if (water) { x.title = 'Hydrated ' + IONIC[i].name; x.f = f; x.fText = raw; x.text = 'Ionic, with water of crystallisation: ' + (water[1] || 1) + ' H2O for each ' + IONIC[i].f + '. The water isn’t shown in the model.'; }
      return x;
    }
    if (els.some(function (e) { return METAL.test(e); })) {
      if (els.length === 1) { for (var n in INFO) if (INFO[n].fText === t) return Object.assign({}, INFO[n]); }
      return { kind: 'info', title: els.length === 1 ? cap1(NAMES[t] || t) : '', fText: raw, f: f, text: 'This has a metal in it, so it’s ionic (or a metal compound), not a molecule. There’s nothing to draw.' };
    }
    return null;
  }

  // what a typed thing is: a molecule, a list to pick from, something that isn't a molecule, or a formula only
  function find(q) {
    var raw = String(q || '').trim(); if (!raw) return null;
    raw = { C60: 'buckminsterfullerene', S8: 'sulfur', P4: 'phosphorus' }[raw.toUpperCase().replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 8320); })] || raw;
    raw = raw.replace(/[₀-₉]/g, function (d) { return String(d.charCodeAt(0) - 8320); });
    var ion = /[+\-⁺⁻−–^⁰¹²³⁴-⁹]\s*\d?\)?$|^(nh4|oh|so4|co3|no3|po4|hco3|mno4)$/i.test(raw) ? readIon(raw) : null;
    if (ion) return ion;
    var el = { H: 'hydrogen', O: 'oxygen', N: 'nitrogen', F: 'fluorine', Cl: 'chlorine', Br: 'bromine', I: 'iodine', C: 'carbon', S: 'sulfur', P: 'phosphorus', Si: 'silicon', He: 'helium', Ne: 'neon', Ar: 'argon', Kr: 'krypton', Xe: 'xenon', SiO2: 'silicon dioxide' }[raw];
    if (el) { var re = byName(el); if (re.kind === 'one') re.note = cap1(el) + ' goes round in pairs.'; return re; }
    var low = raw.toLowerCase().replace(/\s+/g, ' '), s = spell(raw), named = byName(ALIAS[low] ? low : s);
    if (named) { named.typed = raw; return named; }
    // lower-case (or all-capital) formulas
    if (/^[a-z0-9()·.]+$/.test(raw) || /^[A-Z0-9()]*(CL|NA|BR|MG|CA)[A-Z0-9()]*$/.test(raw)) {
      var rc = recase(raw.toLowerCase());
      if (rc && rc !== raw && (/\d/.test(rc) || ionicFormula(rc) || /^(HCl|HBr|CO|NO)$/.test(rc))) raw = rc;
    }
    var ic = ionicFormula(raw); if (ic) return ic;
    // C2H5COOH, CH3COOC2H5: spell the alkyl group out
    if (/COO|CHO/.test(raw)) raw = raw.replace(/C(\d+)H(\d+)/g, function (w, n, h, at) { return +h !== 2 * n + 1 || n < 2 || n > 100 ? w : at === 0 ? 'CH3' + new Array(+n).join('CH2') : new Array(+n).join('CH2') + 'CH3'; });
    var r = findMolecule(raw);
    if (r && r.kind !== 'none') return r;
    var near = closeNames(s);
    if (near.length) return { kind: 'many', why: 'typo', list: near };
    return r;
  }

  // a name, formula, condensed formula or SMILES
  function findMolecule(raw) {
    var low = raw.toLowerCase().replace(/\s+/g, ' ');
    var lib = library();
    if (/^[a-z ,\-0-9()]+$/i.test(low) && /[a-z]{4}/.test(low) && !/[A-Z].*[A-Z]|\d[A-Z]/.test(raw)) {
      // close names in the list
      var near = Object.keys(lib).map(function (k2) { return lib[k2]; }).filter(function (e) { return e.name.indexOf(low) >= 0 || (e.other && e.other.indexOf(low) >= 0); }).slice(0, 12);
      if (near.length === 1) return { kind: 'one', m: near[0].m, name: near[0].name };
      if (near.length) return { kind: 'many', list: near, why: 'name' };
    }
    // a molecular formula: list what fits
    var f = /^[A-Z]/.test(raw) ? readFormula(raw) : null;
    if (f) {
      var ft = text(f), fits = Object.keys(lib).map(function (k2) { return lib[k2]; }).filter(function (e) { return e.f === ft; }).concat(straight(f, ft))
        .sort(function (a, b) { return a.name.length - b.name.length || (a.name < b.name ? -1 : 1); });
      var digitsOnAtoms = /[A-Z][a-z]?\d/.test(raw.replace(/H\d+/g, '')) || /^[A-Z][a-z]?\d*$/.test(raw);
      if (fits.length && (digitsOnAtoms || !condensedOk(raw))) return fits.length === 1 ? { kind: 'one', m: fits[0].m, name: fits[0].name, typed: raw } : { kind: 'many', list: fits, why: 'formula', f: f };
    }
    // a condensed structural formula
    try { var mc = fromCondensed(raw); if (mc) return { kind: 'one', m: mc, name: nameOf(mc), typed: raw }; } catch (e) { var cerr = e; }
    if (f) return { kind: 'formula', f: f, typed: raw };
    // SMILES
    try { var ms = fromSmiles(raw); if (ms.atoms.length) return { kind: 'one', m: ms, name: nameOf(ms), typed: raw }; } catch (e) { /* not SMILES */ }
    return { kind: 'none', why: cerr && /^[A-Z(]/.test(raw) && /[CHO]/.test(raw) && !/[a-z]{3}/.test(raw) ? cerr.message : null };
  }
  function condensedOk(s) { try { return !!fromCondensed(s); } catch (e) { return false; } }
  function nameOf(m) {
    var k = key(m), e = library()[k]; if (e) return e.name;
    try { var s = chainName(tidy(m)), back = s && fromName(s); return back && key(back) === k ? s : null; } catch (x) { return null; }   // only a name that leads back to the same molecule
  }
  // the simplest long molecules with this formula, past the ones in the list
  function straight(f, ft) {
    var n = f.C || 0, out = []; if (n < 9 || n > 100) return out;
    var s = STEM[n - 1];
    [s + 'ane', '2-methyl' + STEM[n - 2] + 'ane', s + '-1-ene', s + '-1-yne', s + 'an-1-ol', s + 'anal', s + 'an-2-one', s + 'anoic acid', s + 'an-1-amine', '1-chloro' + s + 'ane', '1-bromo' + s + 'ane', '1-iodo' + s + 'ane', '1-fluoro' + s + 'ane',
      'ethyl ' + STEM[n - 3] + 'anoate', 'methyl ' + STEM[n - 2] + 'anoate'].forEach(function (x) {
      var m = fromName(x); if (m && text(counts(m)) === ft && !library()[key(m)]) out.push({ name: x, m: m, f: ft });
    });
    return out;
  }
  // the systematic name of an open chain, worked out: the chain with the main group, then any double bond, then the longest
  var GROUPS = ['acid', 'acyl', 'amide', 'nitrile', 'al', 'one', 'ol', 'amine'];
  function chainName(m) {
    var n = nbrs(m), A = m.atoms;
    if (!A.length || parts(m).length > 1 || cyclic(m) || A.some(function (a) { return a.q || !/^(C|O|N|F|Cl|Br|I)$/.test(a.el); })) return null;
    function isC(i) { return A[i].el === 'C'; }
    function end(i) { return n[i].length === 1; }
    var grp = {}, side = {}, cs = [], bad = false, esterAt = null, i;
    A.forEach(function (a, i2) { if (isC(i2)) cs.push(i2); });
    if (!cs.length) return null;
    cs.forEach(function (c) {
      var dO = 0, oh = 0, nh = 0, cl = 0, cn = 0, hal = [];
      n[c].forEach(function (x) {
        var e = A[x.to].el; if (e === 'C') return;
        if (!end(x.to)) { if (e === 'O' && x.o === 1 && n[x.to].length === 2) esterAt = esterAt || []; if (esterAt) esterAt.push([c, x.to]); else bad = true; return; }
        if (e === 'O' && x.o === 2) dO++; else if (e === 'O') oh++; else if (e === 'N' && x.o === 1) nh++; else if (e === 'N' && x.o === 3) cn++; else if (x.o === 1 && e !== 'N') hal.push(e); else bad = true;
      });
      cl = hal.filter(function (h) { return h === 'Cl'; }).length;
      side[c] = hal; grp[c] = [];
      var tail = n[c].filter(function (x) { return isC(x.to); }).length <= 1;
      if (dO > 1 || (dO && !tail && (oh || nh || cl))) { bad = true; return; }
      if (dO && oh === 1) grp[c].push('acid'); else if (dO && cl === 1 && hal.length === 1) { grp[c].push('acyl'); side[c] = []; } else if (dO && nh === 1) grp[c].push('amide');
      else if (dO && (oh || nh || hal.length)) bad = true;
      else if (dO) grp[c].push(tail ? 'al' : 'one');
      else { while (oh--) grp[c].push('ol'); while (nh--) grp[c].push('amine'); if (cn) grp[c].push('nitrile'); }
    });
    if (bad) return null;
    if (esterAt) {   // an ester: name its acid, and the plain chain on its oxygen
      var os = esterAt.map(function (x) { return x[1]; }); if (os.length !== 2 || os[0] !== os[1]) return null;
      var o = os[0], acidC = esterAt.map(function (x) { return x[0]; }).filter(function (c) { return n[c].some(function (x) { return x.o === 2 && A[x.to].el === 'O'; }); });
      if (acidC.length !== 1) return null;
      var alk = esterAt.filter(function (x) { return x[0] !== acidC[0]; })[0][0], k = plain(alk, o); if (!k || k > 100) return null;
      var gone = {}, stack = [[alk, o]]; while (stack.length) { var u = stack.pop(); gone[u[0]] = 1; n[u[0]].forEach(function (x) { if (x.to !== u[1]) stack.push([x.to, u[0]]); }); }
      var half = mol(), map = {}; A.forEach(function (a, j) { if (!gone[j]) map[j] = add(half, a.el); });
      m.bonds.forEach(function (b) { if (!gone[b.a] && !gone[b.b]) bond(half, map[b.a], map[b.b], b.o); });
      var acid = nameOf(half); return acid && /oic acid$/.test(acid) && !/dioic acid$/.test(acid) ? STEM[k - 1] + 'yl ' + acid.replace(/oic acid$/, 'oate') : null;
    }
    // carbons in an unbranched alkyl group reached from 'from', or 0
    function plain(c, from) {
      var len = 0, p = from;
      for (;;) {
        len++; var next = n[c].filter(function (x) { return x.to !== p; });
        if (!next.length) return len;
        if (next.length > 1 || next[0].o !== 1 || !isC(next[0].to)) return 0;
        p = c; c = next[0].to;
      }
    }
    var all = {}; cs.forEach(function (c) { grp[c].forEach(function (g) { all[g] = 1; }); });
    var main = GROUPS.filter(function (g) { return all[g]; })[0] || null;
    if (GROUPS.some(function (g) { return all[g] && g !== main && g !== 'ol' && g !== 'amine'; })) return null;
    var ends = cs.filter(function (c) { return n[c].filter(function (x) { return isC(x.to); }).length <= 1; });
    if (ends.length > 24) return null;
    var total = m.bonds.filter(function (b) { return isC(b.a) && isC(b.b) && b.o > 1; }).length, need = 0, best = null;
    cs.forEach(function (c) { grp[c].forEach(function (g) { if (g === main) need++; }); });
    function walk(from) {
      var par = {}, st = [from]; par[from] = -1;
      while (st.length) { var u = st.pop(); n[u].forEach(function (x) { if (isC(x.to) && par[x.to] == null) { par[x.to] = u; st.push(x.to); } }); }
      ends.forEach(function (e) { if (e === from && cs.length > 1) return; var p = []; for (var v = e; v !== -1; v = par[v]) p.push(v); consider(p); });
    }
    function low(a, b) { for (var q = 0; q < Math.min(a.length, b.length); q++) if (a[q] !== b[q]) return a[q] - b[q]; return 0; }
    function num(a, b) { return a - b; }
    function consider(p) {
      var at = {}, L = [], en = [], yn = [], pre = {}, ok = true; p.forEach(function (c, q) { at[c] = q + 1; });
      p.forEach(function (c, q) {
        grp[c].forEach(function (g) { if (g === main) L.push(q + 1); else put(g === 'ol' ? 'hydroxy' : 'amino', q + 1); });
        side[c].forEach(function (h) { put({ F: 'fluoro', Cl: 'chloro', Br: 'bromo', I: 'iodo' }[h], q + 1); });
        n[c].forEach(function (x) {
          if (!isC(x.to)) return;
          if (at[x.to]) { if (at[x.to] === q + 2 && x.o > 1) (x.o === 2 ? en : yn).push(q + 1); return; }
          var k2 = x.o === 1 ? plain(x.to, c) : 0; if (!k2 || k2 > 10) ok = false; else put(STEM[k2 - 1] + 'yl', q + 1);
        });
      });
      function put(g, q) { (pre[g] = pre[g] || []).push(q); }
      var locs2 = []; Object.keys(pre).forEach(function (g) { locs2 = locs2.concat(pre[g]); }); locs2.sort(num);
      var c2 = { p: p, L: L, en: en, yn: yn, pre: pre, ok: ok, all: locs2, first: Object.keys(pre).sort().map(function (g) { return pre[g]; }).reduce(function (a, b) { return a.concat(b); }, []) };
      if (!best || better(c2, best)) best = c2;
    }
    function better(a, b) {
      var d = b.L.length - a.L.length || (b.en.length + b.yn.length) - (a.en.length + a.yn.length) || b.p.length - a.p.length || b.all.length - a.all.length ||
        low(a.L, b.L) || low(a.en.concat(a.yn).sort(num), b.en.concat(b.yn).sort(num)) || low(a.all, b.all) || low(a.first, b.first);
      return d < 0;
    }
    ends.forEach(walk);
    var b0 = best, N = b0.p.length;
    if (!b0.ok || N > 100 || b0.L.length !== need || b0.en.length + b0.yn.length !== total || (b0.en.length && b0.yn.length)) return null;
    var times = ['', '', 'di', 'tri', 'tetra', 'penta', 'hexa'], over = false;
    function many(c3) { if (c3 > 6) over = true; return times[c3]; }
    var pres = Object.keys(b0.pre).sort().map(function (g) { var l = b0.pre[g]; return (N === 1 || (N === 2 && b0.all.length === 1 && !main && !total) ? '' : l.join(',') + '-') + many(l.length) + g; }).join(N === 1 ? '' : '-');
    var un = b0.en.length ? b0.en : b0.yn, kind = b0.en.length ? 'en' : b0.yn.length ? 'yn' : 'an', c4 = un.length;
    if (c4 > 3 || need > 3) return null;
    var s2 = pres + STEM[N - 1] + (kind === 'an' ? 'an' : N < 4 && c4 === 1 && (N === 2 || !main) ? kind : (c4 > 1 ? 'a' : '') + '-' + un.join(',') + '-' + many(c4) + kind), l2 = b0.L;
    if (over) return null;
    if (!main) return s2 + 'e';
    var mult = many(l2.length), glue = mult ? 'e' : '';
    if (main === 'acid') return s2 + glue + mult + 'oic acid';
    if (main === 'al') return s2 + glue + mult + 'al';
    if (l2.length > 1 && !/^(ol|one|amine)$/.test(main)) return null;
    if (main === 'acyl') return s2 + 'oyl chloride';
    if (main === 'amide') return s2 + 'amide';
    if (main === 'nitrile') return s2 + 'enitrile';
    return N < 3 && l2.length === 1 ? s2 + main : s2 + glue + '-' + l2.join(',') + '-' + mult + main;
  }

  // ------------------------------------------------------------------ what family it's in
  function family(m0) {
    var m = tidy(m0), n = nbrs(m), out = [], c = counts(m);
    if (!c.C || !c.H || m.atoms.some(function (a) { return !/^(C|H|O|N|F|Cl|Br|I)$/.test(a.el); })) return out;
    var ring = cyclic(m);
    if (ring && rings(m).some(function (r) { return r.some(function (a) { return m.atoms[a].el !== 'C'; }); })) return out;
    function has(f) { return out.indexOf(f) < 0 && out.push(f); }
    var cc2 = false, cc3 = false;
    m.bonds.forEach(function (b) { var A = m.atoms[b.a].el, B = m.atoms[b.b].el; if (A === 'C' && B === 'C') { if (b.o === 2) cc2 = true; if (b.o === 3) cc3 = true; } });
    m.atoms.forEach(function (a, i) {
      if (a.el === 'C') {
        var dO = 0, sO = [], N1 = 0, hal = 0, nTriple = 0;
        n[i].forEach(function (x) {
          var e = m.atoms[x.to].el;
          if (e === 'O' && x.o === 2) dO++;
          if (e === 'O' && x.o === 1) sO.push(x.to);
          if (e === 'N' && x.o === 1) N1++;
          if (e === 'N' && x.o === 3) nTriple++;
          if (/^(F|Cl|Br|I)$/.test(e)) hal++;
        });
        if (dO && sO.length) {
          if (sO.some(function (o) { return hOf(m, o) === 1; })) has('carboxylic acid');
          else has('ester');
        } else if (dO && N1) has('amide');
        else if (dO && n[i].some(function (x) { return /^(Cl|Br)$/.test(m.atoms[x.to].el); })) has('acyl chloride');
        else if (dO) has(hOf(m, i) >= 1 || n[i].filter(function (x) { return m.atoms[x.to].el === 'C'; }).length < 2 ? 'aldehyde' : 'ketone');
        else {
          if (sO.some(function (o) { return hOf(m, o) === 1; })) has(benzeneLike(m) && rings(m).some(function (r) { return r.indexOf(i) >= 0; }) ? 'phenol' : 'alcohol');
          if (sO.some(function (o) { return n[o].length === 2 && n[o].every(function (y) { return m.atoms[y.to].el === 'C' && !n[y.to].some(function (z) { return z.o === 2 && m.atoms[z.to].el === 'O'; }); }); })) has('ether');
          if (N1 && n[i].some(function (x) { return m.atoms[x.to].el === 'N' && n[x.to].every(function (y) { return m.atoms[y.to].el === 'C' && !n[y.to].some(function (z) { return m.atoms[z.to].el === 'O' && z.o === 2; }); }); })) has('amine');
          if (hal && !n[i].some(function (x) { return x.o > 1; })) has('haloalkane');
          if (nTriple) has('nitrile');
        }
      }
    });
    var only = m.atoms.every(function (a) { return a.el === 'C'; });
    if (only) {
      if (cc3) has('alkyne'); else if (cc2) has(benzeneLike(m) ? 'arene' : ring ? 'cycloalkene' : 'alkene'); else has(ring ? 'cycloalkane' : 'alkane');
    } else if (cc2 && !benzeneLike(m)) has('alkene');
    return out;
  }
  var GENERAL = { alkane: 'CₙH₂ₙ₊₂', alkene: 'CₙH₂ₙ', cycloalkane: 'CₙH₂ₙ', alkyne: 'CₙH₂ₙ₋₂', alcohol: 'CₙH₂ₙ₊₁OH', 'carboxylic acid': 'CₙH₂ₙ₊₁COOH', haloalkane: 'CₙH₂ₙ₊₁X', aldehyde: 'CₙH₂ₙ₊₁CHO', ketone: 'CₙH₂ₙO', ester: 'CₙH₂ₙO₂', amine: 'CₙH₂ₙ₊₁NH₂' };
  // does the general formula hold for this one? (not for diols, dienes and the like)
  function fitsGeneral(f, c) {
    var n = c.C, H = c.H || 0, O = c.O || 0, X = (c.F || 0) + (c.Cl || 0) + (c.Br || 0) + (c.I || 0), N = c.N || 0;
    var want = { alkane: [2 * n + 2, 0], alkene: [2 * n, 0], cycloalkane: [2 * n, 0], alkyne: [2 * n - 2, 0], alcohol: [2 * n + 2, 1], 'carboxylic acid': [2 * n, 2], haloalkane: [2 * n + 1, 0], aldehyde: [2 * n, 1], ketone: [2 * n, 1], ester: [2 * n, 2], amine: [2 * n + 3, 0] }[f];
    return !!want && H === want[0] && O === want[1] && X === (f === 'haloalkane' ? 1 : 0) && N === (f === 'amine' ? 1 : 0);
  }
  function benzeneLike(m) { var r = rings(m); return r.some(function (ring) { if (ring.length !== 6) return false; var d = 0; m.bonds.forEach(function (b) { if (b.o === 2 && ring.indexOf(b.a) >= 0 && ring.indexOf(b.b) >= 0) d++; }); return d === 3; }); }
  function cyclic(m) { return m.bonds.length >= m.atoms.length - parts(m).length + 1; }

  // ------------------------------------------------------------------ rings (bonds that aren't bridges), small molecules only
  function rings(m) {
    var n = nbrs(m), N = m.atoms.length, tin = [], low = [], t = 0, bridge = {};
    function dfs(u, pe) {
      tin[u] = low[u] = ++t;
      n[u].forEach(function (x) {
        if (x.i === pe) return;
        if (tin[x.to]) low[u] = Math.min(low[u], tin[x.to]);
        else { dfs(x.to, x.i); low[u] = Math.min(low[u], low[x.to]); if (low[x.to] > tin[u]) bridge[x.i] = 1; }
      });
    }
    for (var i = 0; i < N; i++) if (!tin[i]) dfs(i, -1);
    // ring systems: atoms joined by non-bridge bonds
    var seen = [], out = [];
    for (i = 0; i < N; i++) {
      if (seen[i] || !n[i].some(function (x) { return !bridge[x.i]; })) continue;
      var st = [i], c = [], nb = 0; seen[i] = 1;
      while (st.length) { var u = st.pop(); c.push(u); n[u].forEach(function (x) { if (!bridge[x.i]) { nb++; if (!seen[x.to]) { seen[x.to] = 1; st.push(x.to); } } }); }
      nb /= 2;
      if (nb === c.length) { // one simple ring: put its atoms in order round it
        var ord = [c[0]], prev = -1, cur = c[0];
        while (ord.length < c.length) {
          var nx = n[cur].filter(function (x) { return !bridge[x.i] && x.to !== prev; })[0].to;
          prev = cur; cur = nx; ord.push(cur);
        }
        out.push(ord);
      } else { c.fused = true; out.push(c); }
    }
    return out;
  }

  // ------------------------------------------------------------------ a condensed structural formula from a molecule
  function longestPath(m, n, nodes) {
    function far(s) {
      var d = {}, par = {}, q = [s]; d[s] = 0;
      while (q.length) { var u = q.shift(); n[u].forEach(function (x) { if (d[x.to] == null && nodes[x.to]) { d[x.to] = d[u] + 1; par[x.to] = u; q.push(x.to); } }); }
      var best = s; Object.keys(d).forEach(function (k) { if (d[k] > d[best] || (d[k] === d[best] && better(+k, best))) best = +k; });
      return { end: best, par: par };
    }
    // a path should start and end on a carbon with most hydrogens, and an OH beats a =O
    function better(a, b) { return endScore(a) > endScore(b); }
    function endScore(i) { var a = m.atoms[i]; return (a.el === 'C' ? 10 : 0) + hOf(m, i) + (n[i].some(function (x) { return x.o > 1 && m.atoms[x.to].el === 'C'; }) ? 2 : 0) + (a.el !== 'C' && n[i].some(function (x) { return x.o > 1; }) ? -5 : 0); }
    var start = +Object.keys(nodes)[0], A = far(start).end, r = far(A), path = [r.end];
    while (path[path.length - 1] !== A) path.push(r.par[path[path.length - 1]]);
    // start at the carbon end
    if (endScore(path[path.length - 1]) > endScore(path[0])) path.reverse();
    return path;
  }
  function condensed(m0) {
    var m = tidy(m0); if (!m.atoms.length) return '';
    if (parts(m).length > 1 || cyclic(m) || !m.atoms.some(function (a) { return a.el === 'C'; })) return null;
    var n = nbrs(m), all = {};
    m.atoms.forEach(function (a, i) { if (!(n[i].length === 1 && /^(F|Cl|Br|I)$/.test(a.el) && m.atoms.length > 2)) all[i] = 1; });
    if (m.atoms.length === 1) return group(0, -1);
    var path = longestPath(m, n, all);
    if (Object.keys(all).length === 1) path = [+Object.keys(all)[0]];
    // a C=O on the end of the chain is written after its carbon, not as part of the chain (CH3CHO)
    function endO(i) { return path.length > 1 && m.atoms[i].el === 'O' && n[i].length === 1 && n[i][0].o === 2; }
    if (endO(path[path.length - 1])) path.pop();
    if (endO(path[0])) path.shift();
    if (!m.atoms.some(function (a, i) { return hOf(m, i); }) && !m.bonds.some(function (b) { return m.atoms[b.a].el === 'C' && m.atoms[b.b].el === 'C'; })) return null;
    function H(i) { var h = hOf(m, i); return h ? 'H' + (h > 1 ? h : '') : ''; }
    function sub(i, from) {   // a branch written outward from its first atom
      var rest = n[i].filter(function (x) { return x.to !== from; });
      if (!rest.length) return m.atoms[i].el + H(i);
      var sideOn = {}; var all2 = {}; (function walk(u, p) { all2[u] = 1; n[u].forEach(function (x) { if (x.to !== p) walk(x.to, u); }); })(i, from);
      var p2 = (function () { // longest way out from i
        var d = {}, par = {}, q = [i]; d[i] = 0;
        while (q.length) { var u = q.shift(); n[u].forEach(function (x) { if (d[x.to] == null && all2[x.to]) { d[x.to] = d[u] + 1; par[x.to] = u; q.push(x.to); } }); }
        var best = i; Object.keys(d).forEach(function (k) { if (d[k] > d[best]) best = +k; });
        var pp = [best]; while (pp[pp.length - 1] !== i) pp.push(par[pp[pp.length - 1]]);
        return pp.reverse();
      })();
      return line(p2, from, sideOn);
    }
    function group(i) { return m.atoms[i].el + H(i); }
    // esters are written acid part first: CH3CH2COOCH3
    function esterText() {
      var found = null, count = 0;
      m.atoms.forEach(function (a, c) {
        if (a.el !== 'C') return;
        var dO = n[c].filter(function (x) { return x.o === 2 && m.atoms[x.to].el === 'O'; }), sO = n[c].filter(function (x) { return x.o === 1 && m.atoms[x.to].el === 'O' && n[x.to].length === 2; });
        if (dO.length === 1 && sO.length === 1) { count++; found = [c, sO[0].to, dO[0].to]; }
      });
      if (count !== 1) return '';
      var c = found[0], o = found[1], rest = n[c].filter(function (x) { return x.to !== o && x.to !== found[2]; });
      if (rest.length && m.atoms[rest[0].to].el !== 'C') return '';
      var alc = n[o].filter(function (x) { return x.to !== c; })[0].to;
      if (m.atoms[alc].el !== 'C') return '';
      var acid = 'H';
      if (rest.length) {   // the acid's chain reads towards the COO; leave branched ones alone
        var out2 = sub(rest[0].to, c), bits = out2.match(/C(H\d?)?((Cl|Br|F|I)\d?)*/g);
        if (!bits || bits.join('') !== out2) return '';
        acid = bits.reverse().join('');
      }
      return acid + 'COO' + sub(alc, o);
    }
    function line(p, before) {
      var s = '';
      p.forEach(function (u, k) {
        var prevA = k ? p[k - 1] : before, nextA = p[k + 1];
        if (k) { var bo = n[u].filter(function (x) { return x.to === prevA; })[0].o; if (bo === 2 && !(m.atoms[u].el === 'O' || m.atoms[prevA].el === 'O')) s += '='; if (bo === 3 && m.atoms[u].el !== 'N') s += '≡'; }
        var sides = n[u].filter(function (x) { return x.to !== prevA && x.to !== nextA; });
        var dbl = sides.filter(function (x) { return x.o === 2 && m.atoms[x.to].el === 'O' && n[x.to].length === 1; });
        var hal = sides.filter(function (x) { return x.o === 1 && n[x.to].length === 1 && /^(F|Cl|Br|I)$/.test(m.atoms[x.to].el); });
        var other = sides.filter(function (x) { return dbl.indexOf(x) < 0 && hal.indexOf(x) < 0; });
        s += m.atoms[u].el + H(u);
        // halogens straight after: CH2Cl, CCl3
        var hc = {}; hal.forEach(function (x) { var e = m.atoms[x.to].el; hc[e] = (hc[e] || 0) + 1; });
        Object.keys(hc).sort().forEach(function (e) { s += e + (hc[e] > 1 ? hc[e] : ''); });
        // branches in brackets, the same ones counted: C(CH3)3
        var bs = other.map(function (x) { return (x.o === 2 ? '=' : x.o === 3 ? '≡' : '') + sub(x.to, u); }), cnt = {};
        bs.forEach(function (b) { cnt[b] = (cnt[b] || 0) + 1; });
        Object.keys(cnt).forEach(function (b) { s += '(' + b + ')' + (cnt[b] > 1 ? cnt[b] : ''); });
        dbl.forEach(function () { s += 'O'; });
      });
      return s;
    }
    var out = esterText() || line(path, -1).replace(/^OH/, 'HO');
    // a long run of CH2 is counted: CH3(CH2)8CH3
    out = out.replace(/(?:CH2){7,}(?![\d])/g, function (w, at, whole) { var k = w.length / 3, last = /^[A-Z]/.test(whole.slice(at + w.length)) && !/^CH3|^COO|^CHO|^CN|^C[HO≡=]/.test(whole.slice(at + w.length)) ? 1 : 0; return '(CH2)' + (k - last) + (last ? 'CH2' : ''); });
    return { HOCHO: 'HCOOH', OCHO: 'HCOO', CH2O: 'HCHO' }[out] || out;
  }

  // ------------------------------------------------------------------ laying a molecule out flat
  // skeletal layout: chains zigzag at 120°, rings as regular polygons; coordinates in bond lengths
  function layout(m0, withH) {
    var m = clone(m0), n = nbrs(m), N = m.atoms.length, P = [];
    if (!N) return m;
    var rs = rings(m);
    if (rs.some(function (r) { return r.fused; })) return forceLayout(m, withH);
    if (!rs.length && N > 20) { var fold = foldLayout(m, n); if (fold) return fold; }
    var ringOf = {}; rs.forEach(function (r, k) { r.forEach(function (a) { ringOf[a] = k; }); });
    var placedRing = {};
    function rot(d, ang) { var c = Math.cos(ang), s = Math.sin(ang); return [d[0] * c - d[1] * s, d[0] * s + d[1] * c]; }
    function placeRing(k, at, from, dirIn) {
      // ring k, its atom 'at' already placed at P[at], reached along dirIn from 'from' (or nothing)
      var r = rs[k], L = r.length, R = 1 / (2 * Math.sin(Math.PI / L)), i0 = r.indexOf(at);
      var d = dirIn || [1, 0], cx = P[at][0] + d[0] * R, cy = P[at][1] + d[1] * R;
      var a0 = Math.atan2(P[at][1] - cy, P[at][0] - cx);
      placedRing[k] = 1;
      for (var j = 1; j < L; j++) { var a = r[(i0 + j) % L], ang = a0 + 2 * Math.PI * j / L; P[a] = [cx + R * Math.cos(ang), cy + R * Math.sin(ang)]; }
      r.forEach(function (a) { var out = [P[a][0] - cx, P[a][1] - cy], l = Math.hypot(out[0], out[1]); grow(a, null, [out[0] / l, out[1] / l], 1, true); });
    }
    // place the neighbours of 'a' (other than those already placed), given the way we came in
    function grow(a, from, dir, turn, ringAtom) {
      var kids = n[a].filter(function (x) { return P[x.to] == null && (!withH ? true : true); });
      if (!kids.length) return;
      // the main chain carries on first (the neighbour with the most beyond it)
      kids.sort(function (x, y) { return size(y.to, a) - size(x.to, a); });
      var lin = n[a].some(function (x) { return x.o === 3; }) || (n[a].filter(function (x) { return x.o === 2; }).length === 2);
      var dirs;
      if (ringAtom) dirs = kids.length === 1 ? [dir] : [rot(dir, -Math.PI / 6), rot(dir, Math.PI / 6)];
      else if (from == null) dirs = [[Math.cos(-Math.PI / 6), Math.sin(-Math.PI / 6)], [-1, 0], [Math.cos(Math.PI / 2), Math.sin(Math.PI / 2)], [0, -1]];
      else if (lin) dirs = [dir];
      else if (kids.length === 1) dirs = [rot(dir, turn * Math.PI / 3)];
      else if (kids.length === 2) dirs = [rot(dir, turn * Math.PI / 3), rot(dir, -turn * Math.PI / 3)];
      else dirs = [dir, rot(dir, Math.PI / 2), rot(dir, -Math.PI / 2)];
      if (from == null && !ringAtom) {   // first atom: the chain goes right, others spread round
        dirs = kids.length === 1 ? [[Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)]] : kids.length === 2 ? [[Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)], [-Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)]] :
          kids.length === 3 ? [[1, 0], rot([1, 0], 2 * Math.PI / 3), rot([1, 0], -2 * Math.PI / 3)] : [[1, 0], [0, 1], [-1, 0], [0, -1]];
      }
      kids.forEach(function (x, k) {
        var d = dirs[k % dirs.length];
        if (k >= dirs.length) d = rot(d, Math.PI / 4);
        var t = x.to;
        P[t] = [P[a][0] + d[0], P[a][1] + d[1]];
        if (ringOf[t] != null && !placedRing[ringOf[t]]) placeRing(ringOf[t], t, a, d);
        else grow(t, a, d, -turn * (k === 0 ? 1 : -1) * (kids.length === 1 ? 1 : 1), false);
      });
    }
    var sizeMemo = {};
    function size(t, from) {
      var k = t + ':' + from; if (sizeMemo[k] != null) return sizeMemo[k];
      var seen = {}; seen[from] = 1; var st = [t], c = 0; seen[t] = 1;
      while (st.length) { var u = st.pop(); c++; n[u].forEach(function (x) { if (!seen[x.to]) { seen[x.to] = 1; st.push(x.to); } }); }
      return (sizeMemo[k] = c);
    }
    var off = 0;
    parts(m).forEach(function (comp) {
      var nodes = {}; comp.forEach(function (i) { nodes[i] = 1; });
      var start = comp.length > 1 ? longestPath(m, n, nodes)[0] : comp[0];
      if (ringOf[start] == null) {
        var ringA = comp.filter(function (i) { return ringOf[i] != null; });
        P[start] = [0, 0];
        if (!ringA.length) grow(start, null, [1, 0], -1, false);
        else { // a chain on a ring: start from the ring
          var r0 = ringA[0]; P = []; P[r0] = [0, 0]; placeRing(ringOf[r0], r0, null, [0, -1]);
        }
      } else { P[start] = [0, 0]; placeRing(ringOf[start], start, null, [0, -1]); }
      comp.forEach(function (i) { if (P[i] == null) P[i] = [Math.random(), Math.random()]; });
      // move this part to the right of the last
      var minx = Infinity, maxx = -Infinity; comp.forEach(function (i) { minx = Math.min(minx, P[i][0]); maxx = Math.max(maxx, P[i][0]); });
      comp.forEach(function (i) { P[i][0] += off - minx; });
      off += maxx - minx + 1.6;
    });
    m.atoms.forEach(function (a, i) { a.x = P[i][0]; a.y = P[i][1]; });
    // overlaps: nudge apart a little
    relax2d(m, 60);
    return m;
  }
  // a chain too long for one line goes back and forth in rows, every corner still 120°, so it can be read
  function foldLayout(m, n) {
    if (parts(m).length > 1) return null;
    var nodes = {}; m.atoms.forEach(function (a, i) { nodes[i] = 1; });
    var path = longestPath(m, n, nodes), L = path.length; if (L <= 20) return null;
    var row = Math.max(14, Math.round(Math.sqrt(L * 3.5))), P = [], on = {}, u = Math.PI / 6, dirs = [], right = true;
    path.forEach(function (a) { on[a] = 1; });
    while (dirs.length < L - 1) {
      for (var k = 0; k < row; k++) dirs.push(right ? (k % 2 ? 1 : -1) : (k % 2 ? 5 : 7));   // along: steps of 30° either side of flat
      if (row % 2) dirs.push(right ? 1 : 5);
      // down to the next row; the last step already points down, so this alternates and then turns back
      dirs = dirs.concat(right ? [3, 1, 3, 5] : [3, 5, 3, 1]);
      right = !right;
    }
    P[path[0]] = [0, 0];
    path.forEach(function (a, k) { if (k) { var p = P[path[k - 1]], d = dirs[k - 1] * u; P[a] = [p[0] + Math.cos(d), p[1] + Math.sin(d)]; } });
    function out(a, from, ang, turn) {
      var kids = n[a].filter(function (x) { return x.to !== from && !on[x.to]; });
      kids.forEach(function (x, k) {
        var d = kids.length === 1 ? ang + turn * Math.PI / 3 : ang + (k ? 1 : -1) * Math.PI / 3 * (k > 1 ? 0 : 1);
        P[x.to] = [P[a][0] + Math.cos(d), P[a][1] + Math.sin(d)]; out(x.to, a, d, -turn);
      });
    }
    path.forEach(function (a, k) {
      var kids = n[a].filter(function (x) { return !on[x.to]; }); if (!kids.length) return;
      var sx = 0, sy = 0; [path[k - 1], path[k + 1]].forEach(function (b) { if (b != null) { sx += P[a][0] - P[b][0]; sy += P[a][1] - P[b][1]; } });
      var ang = Math.atan2(sy, sx), spread = kids.length === 1 ? [0] : kids.length === 2 ? [-u, u] : [-1, 0, 1];
      kids.forEach(function (x, q) { var d = ang + (spread[q] || 0); P[x.to] = [P[a][0] + Math.cos(d), P[a][1] + Math.sin(d)]; out(x.to, a, d, 1); });
    });
    m.atoms.forEach(function (a, i) { a.x = P[i][0]; a.y = P[i][1]; });
    relax2d(m, 30);
    m.folded = true;
    return m;
  }
  function forceLayout(m, withH) {
    var N = m.atoms.length;
    m.atoms.forEach(function (a, i) { a.x = Math.cos(i * 2.4) * Math.sqrt(i + 1); a.y = Math.sin(i * 2.4) * Math.sqrt(i + 1); });
    relax2d(m, 600, true);
    return m;
  }
  function relax2d(m, steps, angles) {
    var n = nbrs(m), N = m.atoms.length, A = m.atoms;
    for (var s = 0; s < steps; s++) {
      for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) {
        var dx = A[j].x - A[i].x, dy = A[j].y - A[i].y, d = Math.hypot(dx, dy) || 1e-3, bonded = n[i].some(function (x) { return x.to === j; });
        var want = bonded ? 1 : angles ? (n[i].some(function (x) { return n[x.to].some(function (y) { return y.to === j; }); }) ? Math.sqrt(3) : 1.6) : .7;
        if (!bonded && !angles && d > want) continue;
        if (!bonded && angles && d > want && !n[i].some(function (x) { return n[x.to].some(function (y) { return y.to === j; }); })) continue;
        var f = (d - want) / d * (bonded || angles ? .25 : .5);
        A[i].x += dx * f; A[i].y += dy * f; A[j].x -= dx * f; A[j].y -= dy * f;
      }
    }
  }

  // displayed formula: every atom and bond. Chains go across, with hydrogens straight up, down and at the ends,
  // as they're drawn in GCSE answers; anything with a ring keeps the skeletal shape with hydrogens round it.
  function displayed(m0) {
    var m = tidy(m0), n = nbrs(m);
    if (!m.atoms.length) return m;
    if (!cyclic(m)) { var g = grid(m, n, 1) || grid(m, n, 2); if (g) return g; }
    var sk = layout(m, true), out = clone(sk), n2 = nbrs(sk);
    out.atoms.forEach(function (a) { a.x *= 1.6; a.y *= 1.6; });
    sk.atoms.forEach(function (a0, i) {
      var h = hOf(sk, i), a = out.atoms[i]; out.atoms[i].fixH = 0; if (!h) return;
      var used = n2[i].map(function (x) { return Math.atan2(out.atoms[x.to].y - a.y, out.atoms[x.to].x - a.x); });
      for (var k = 0; k < h; k++) {
        var best = gap(used), bs = -1;
        for (var c = 0; c < 36; c++) {
          var ang = c * Math.PI / 18, x = a.x + Math.cos(ang) * .9, y = a.y + Math.sin(ang) * .9, sc = Infinity;
          used.forEach(function (u) { var d = Math.abs(((ang - u) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); sc = Math.min(sc, d * 1.4); });
          out.atoms.forEach(function (b, j) { if (j !== i) sc = Math.min(sc, Math.hypot(b.x - x, b.y - y)); });
          if (sc > bs + 1e-6) { bs = sc; best = ang; }
        }
        used.push(best);
        bond(out, i, add(out, 'H', { x: a.x + Math.cos(best) * .9, y: a.y + Math.sin(best) * .9 }), 1);
      }
    });
    out.spaced = true;
    return out;
  }
  function gap(used) {
    if (!used.length) return 0;
    if (used.length === 1) return used[0] + Math.PI;
    var s = used.map(function (u) { return (u + 4 * Math.PI) % (2 * Math.PI); }).sort(function (a, b) { return a - b; }), best = 0, at = 0;
    for (var i = 0; i < s.length; i++) { var nx = i + 1 < s.length ? s[i + 1] : s[0] + 2 * Math.PI, g = nx - s[i]; if (g > best) { best = g; at = s[i] + g / 2; } }
    return at;
  }
  function grid(m, n, K) {
    var out = mol(), pos = {}, used = {};
    var all = {}; m.atoms.forEach(function (a, i) { all[i] = 1; });
    var comps = parts(m), x0 = 0;
    for (var c = 0; c < comps.length; c++) {
      var nodes = {}; comps[c].forEach(function (i) { nodes[i] = 1; });
      var path = comps[c].length > 1 ? longestPath(m, n, nodes) : [comps[c][0]];
      var map = {};
      var ok = true;
      function put(i, x, y) {
        var k = x + ',' + y; if (used[k]) return false;
        used[k] = 1; map[i] = add(out, m.atoms[i].el, { x: x, y: y, q: m.atoms[i].q, fixH: 0 }); return true;
      }
      function putH(i, x, y) { var k = x + ',' + y; if (used[k]) return false; used[k] = 1; bond(out, map[i], add(out, 'H', { x: x, y: y }), 1); return true; }
      var D = [[0, -1], [0, 1], [-1, 0], [1, 0]];
      path.forEach(function (a, k) { if (!put(a, x0 + k * K, 0)) ok = false; });
      path.forEach(function (a, k) { if (k) bond(out, map[path[k - 1]], map[a], n[a].filter(function (x) { return x.to === path[k - 1]; })[0].o); });
      // everything off the main chain goes straight up or down from it, then carries on in that direction
      function branch(a, from, dir) {
        var x = out.atoms[map[a]].x, y = out.atoms[map[a]].y;
        var kids = n[a].filter(function (z) { return z.to !== from && map[z.to] == null; });
        var hs = hOf(m, a);
        var dirs = [dir, [dir[1], dir[0]], [-dir[1], -dir[0]]];
        if (from == null) dirs = D;
        kids.forEach(function (z) {
          for (var t = 0; t < dirs.length; t++) {
            var d = dirs[t];
            if (put(z.to, x + d[0] * K, y + d[1] * K)) { bond(out, map[a], map[z.to], z.o); dirs.splice(t, 1); branch(z.to, a, d); return; }
          }
          ok = false;
        });
        for (var h = 0; h < hs; h++) {
          var done = false;
          for (var t = 0; t < dirs.length && !done; t++) if (putH(a, x + dirs[t][0], y + dirs[t][1])) { dirs.splice(t, 1); done = true; }
          if (!done) ok = false;
        }
      }
      path.forEach(function (a, k) {
        var x = out.atoms[map[a]].x, y = out.atoms[map[a]].y, prevA = path[k - 1], nextA = path[k + 1];
        var sides = n[a].filter(function (z) { return z.to !== prevA && z.to !== nextA; });
        var free = [[0, -1], [0, 1]], het = m.atoms[a].el !== 'C';
        if (k === 0) free[het ? 'unshift' : 'push']([-1, 0]); if (k === path.length - 1) free[het ? 'unshift' : 'push']([1, 0]);
        // big branches first, the =O up
        sides.sort(function (p, q) { return (q.o === 2 ? 1 : 0) - (p.o === 2 ? 1 : 0); });
        sides.forEach(function (z) {
          for (var t = 0; t < free.length; t++) {
            var d = free[t];
            if (put(z.to, x + d[0] * K, y + d[1] * K)) { bond(out, map[a], map[z.to], z.o); free.splice(t, 1); branch(z.to, a, d); return; }
          }
          ok = false;
        });
        for (var h = 0; h < hOf(m, a); h++) {
          var done = false;
          for (var t = 0; t < free.length && !done; t++) if (putH(a, x + free[t][0], y + free[t][1])) { free.splice(t, 1); done = true; }
          if (!done) ok = false;
        }
      });
      if (!ok) return null;
      var mx = -Infinity; out.atoms.forEach(function (a) { mx = Math.max(mx, a.x); }); x0 = mx + 2;
      out.spaced = K > 1;
    }
    // =O drawn straight up, and an O–H on the chain end carrying on to the right, look right; spread it all to bond length
    out.atoms.forEach(function (a) { a.x *= 1; a.y *= 1; });
    return out;
  }

  // ------------------------------------------------------------------ 3D
  // starts from the flat layout, then pulls every bond to its length and every angle to its VSEPR shape
  // a long chain is folded back and forth, as in a crystal of poly(ethene); stretched out it would be too thin to see
  function foldedModel(t) {
    if (t.atoms.length <= 20 || cyclic(t)) return null;
    var m = layout(t); if (!m.folded) return null;
    var n = nbrs(m), N = m.atoms.length;
    for (var i = 0; i < N; i++) {
      var h = hOf(m, i), a = m.atoms[i], sx = 0, sy = 0; a.fixH = 0; a.z = (Math.sin(i * 12.9898) * 43758.5453 % 1) * .2;
      n[i].forEach(function (x) { sx += a.x - m.atoms[x.to].x; sy += a.y - m.atoms[x.to].y; });
      var l = Math.hypot(sx, sy) || 1; sx /= l; sy /= l;
      for (var k = 0; k < h; k++) {
        var side = h === 1 ? (n[i].length > 2 ? 1 : 0) : k === 0 ? 1 : k === 1 ? -1 : 0, r = side ? .35 : .75;
        var id = add(m, 'H', { x: a.x + sx * r, y: a.y + sy * r }); m.atoms[id].z = side * .9; m.atoms[id].fixH = 0; bond(m, i, id, 1);
      }
    }
    return m;
  }
  function build3d(m0) {
    var m = foldedModel(tidy(m0)) || displayed(m0), n = nbrs(m), A = m.atoms, N = A.length;
    if (!N) return { atoms: [], bonds: [] };
    var P = A.map(function (a, i) { return [a.x * 1.4, a.y * 1.4, a.z != null ? a.z : (Math.sin(i * 12.9898) * 43758.5453 % 1) * .4]; });
    function len(i, j, o) { var r = (COVR[A[i].el] || 1) + (COVR[A[j].el] || 1); return r * (o === 2 ? .87 : o === 3 ? .78 : 1); }
    var cons = [];
    m.bonds.forEach(function (b) { cons.push([b.a, b.b, len(b.a, b.b, b.o), 1]); });
    A.forEach(function (a, i) {
      var nb = n[i]; if (nb.length < 2) return;
      var bsum = 0; nb.forEach(function (x) { bsum += x.o; });
      var lp = Math.max(0, Math.round(((OUTER[a.el] || 4) - bsum - a.q) / 2));
      if (a.el === 'C' && a.q) lp = a.q < 0 ? 1 : 0;
      var sn = nb.length + lp, ang = sn <= 2 ? 180 : sn === 3 ? 120 : sn === 4 ? (lp === 1 ? 107 : lp === 2 ? 104.5 : 109.5) : 90;
      if (sn >= 5 && nb.length >= 5) ang = 90;
      var th = ang * Math.PI / 180;
      for (var p = 0; p < nb.length; p++) for (var q = p + 1; q < nb.length; q++) {
        var l1 = len(i, nb[p].to, nb[p].o), l2 = len(i, nb[q].to, nb[q].o);
        var t = th;
        if (sn === 5 || sn === 6) t = nb.length === 5 && (p === 0 && q === 1) ? Math.PI : th;
        cons.push([nb[p].to, nb[q].to, Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(t)), .6]);
      }
    });
    // double bonds keep everything on them flat, on the same sides as drawn
    m.bonds.forEach(function (b) {
      if (b.o !== 2) return;
      var x = b.a, y = b.b, AX = n[x].filter(function (z) { return z.to !== y; }), BY = n[y].filter(function (z) { return z.to !== x; });
      var L = len(x, y, 2);
      AX.forEach(function (p) {
        BY.forEach(function (q) {
          var ax = A[x], ay = A[y], ap = A[p.to], aq = A[q.to];
          var cr = function (o, u, v) { return (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x); };
          var same = cr(ax, ay, ap) * cr(ax, ay, aq) > 0;
          var l1 = len(x, p.to, p.o), l2 = len(y, q.to, q.o), c = Math.cos(Math.PI / 3), s = Math.sin(Math.PI / 3);
          var px = -l1 * c, py = l1 * s, qx = L + l2 * c, qy = (same ? 1 : -1) * l2 * s;
          cons.push([p.to, q.to, Math.hypot(qx - px, qy - py), .4]);
        });
      });
    });
    var near = {}; cons.forEach(function (c) { near[c[0] + ',' + c[1]] = near[c[1] + ',' + c[0]] = 1; });
    var rep = [];
    function list(far) { rep = [];
    for (var i = 0; i < N; i++) for (var j = i + 1; j < N; j++) if (!(far && (Math.abs(P[i][0] - P[j][0]) > far || Math.abs(P[i][1] - P[j][1]) > far || Math.abs(P[i][2] - P[j][2]) > far)) && !near[i + ',' + j]) rep.push([i, j, (A[i].el === 'H' || A[j].el === 'H') ? (A[i].el === 'H' && A[j].el === 'H' ? 2.3 : 2.6) : 3.0]); }
    list(0);
    for (var it = 0; it < 500; it++) {
      if (N > 120 && it % 25 === 0) list(5);   // big ones: only the atoms close enough to touch
      var k = it < 60 ? .3 : .5;
      cons.forEach(function (c) { pull(c[0], c[1], c[2], c[3] * k, false); });
      rep.forEach(function (c) { pull(c[0], c[1], c[2], .08, true); });
      if (it < 40) P.forEach(function (p, i2) { p[2] += Math.sin(i2 * 7.1 + it) * .02; });
    }
    function pull(i, j, want, w, onlyPush) {
      var a = P[i], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
      if (onlyPush && d >= want) return;
      var f = (d - want) / d * .5 * w;
      a[0] += dx * f; a[1] += dy * f; a[2] += dz * f; b[0] -= dx * f; b[1] -= dy * f; b[2] -= dz * f;
    }
    // centre it
    var cx = 0, cy = 0, cz = 0; P.forEach(function (p) { cx += p[0]; cy += p[1]; cz += p[2]; });
    cx /= N; cy /= N; cz /= N;
    return { atoms: A.map(function (a, i2) { return { el: a.el, x: P[i2][0] - cx, y: P[i2][1] - cy, z: P[i2][2] - cz }; }), bonds: m.bonds.map(function (b) { return { a: b.a, b: b.b, o: b.o }; }) };
  }

  return {
    MASS: MASS, NAMES: NAMES, VALENCE: VALENCE, GENERAL: GENERAL,
    mol: mol, add: add, bond: bond, clone: clone, nbrs: nbrs, hOf: hOf, overfull: overfull, tidy: tidy, parts: parts,
    counts: counts, order: order, empirical: empirical, text: text, mr: mr, share: share,
    readFormula: readFormula, fromSmiles: fromSmiles, fromCondensed: fromCondensed, fromName: fromName,
    find: find, nameOf: nameOf, key: key, library: library, chainName: chainName, family: family, fitsGeneral: fitsGeneral, condensed: condensed,
    layout: layout, displayed: displayed, build3d: build3d, rings: rings, isNonmetal: isNonmetal
  };
})();
