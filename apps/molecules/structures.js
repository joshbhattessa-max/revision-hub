/* Structures app: the giant structures. Given what chem.js found (its .st: {t: 'ionic' | 'ion' | 'metal' | 'alloy' | 'covalent' | 'simple', ...}),
   builds the 3D model (atoms or ions, lines, moving electrons), the flat diagram for the board, and the lines about
   its type and properties. Lengths are in ångströms. */
window.JBR_STRUCT = (function () {
  'use strict';
  var CH = window.JBR_CHEM;
  // ionic radii; for ions of several atoms, about how far their middle sits from a neighbour
  var IR = { Li: .76, Na: 1.02, K: 1.38, Ag: 1.15, NH4: 1.5, Mg: .72, Ca: 1, Ba: 1.35, Zn: .74, Cu2: .73, Fe3: .65, Fe2: .78, Pb: 1.19, Al: .54, Cu1: .77,
    Cl: 1.81, Br: 1.96, I: 2.2, F: 1.33, O: 1.4, S: 1.84, N: 1.46, H: 1.4, OH: 1.6, NO3: 2.2, SO4: 2.6, CO3: 2.2, HCO3: 2.6, PO4: 2.6, MnO4: 2.7, SO3: 2.5, NO2: 2.1, CH3COO: 2.9 };
  var COL = { Li: '#b197fc', Na: '#9775fa', K: '#7048e8', Mg: '#66a80f', Ca: '#74b816', Ba: '#2b8a3e', Al: '#9aa7b4', Zn: '#8595a8', Cu: '#c8743a', Fe: '#b5651d', Pb: '#6b7280', Ag: '#b8bec6', Au: '#e0a800', Sn: '#8f9aa5', Ni: '#8aa39b', Mn: '#a55eea',
    Ti: '#a5adb8', Cr: '#8a9bb0', Co: '#c07a9a', Pt: '#aeb4bd', W: '#7d8793', Be: '#9fb35a', Rb: '#6741d9', Cs: '#5f3dc4' };
  function sup(q) { var n = Math.abs(q); return (n > 1 ? '⁰¹²³⁴'[n] : '') + (q > 0 ? '⁺' : '⁻'); }
  function subs(s) { return s.replace(/\d/g, function (d) { return '₀₁₂₃₄₅₆₇₈₉'[d]; }); }
  function cap(s) { return s[0].toUpperCase() + s.slice(1); }
  function mono(sym) { return /^[A-Z][a-z]?$/.test(sym); }
  function d2(a, b) { var x = a.x - b.x, y = a.y - b.y, z = a.z - b.z; return x * x + y * y + z * z; }
  function link(atoms, d, slack, k) {
    var out = [], lim = d * d * (slack || 1.08) * (slack || 1.08);
    for (var i = 0; i < atoms.length; i++) for (var j = i + 1; j < atoms.length; j++) if (d2(atoms[i], atoms[j]) < lim) out.push({ a: i, b: j, o: 1, k: k });
    return out;
  }
  function centre(m) {
    var c = [0, 0, 0], n = m.atoms.length; m.atoms.forEach(function (a) { c[0] += a.x / n; c[1] += a.y / n; c[2] += a.z / n; });
    m.atoms.forEach(function (a) { a.x -= c[0]; a.y -= c[1]; a.z -= c[2]; }); return m;
  }

  // ------------------------------------------------------------------ ionic
  // an ion of several atoms, about its middle atom
  function group(sym) {
    var s = 1 / Math.sqrt(3), T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (v) { return v.map(function (x) { return x * s; }); });
    function round(el, x, d, dirs) { return { atoms: [{ el: el, x: 0, y: 0, z: 0 }].concat(dirs.map(function (v) { return { el: x, x: v[0] * d, y: v[1] * d, z: v[2] * d }; })), bonds: dirs.map(function (v, i) { return { a: 0, b: i + 1, o: 1 }; }) }; }
    var tri = [0, 1, 2].map(function (k) { var a = k * 2 * Math.PI / 3 + Math.PI / 2; return [Math.cos(a), Math.sin(a), 0]; });
    if (sym === 'NH4') return round('N', 'H', 1.03, T);
    if (sym === 'SO4') return round('S', 'O', 1.49, T);
    if (sym === 'PO4') return round('P', 'O', 1.54, T);
    if (sym === 'MnO4') return round('Mn', 'O', 1.63, T);
    if (sym === 'CO3') return round('C', 'O', 1.29, tri);
    if (sym === 'NO3') return round('N', 'O', 1.24, tri);
    if (sym === 'SO3') return round('S', 'O', 1.5, T.slice(1));
    if (sym === 'NO2') return round('N', 'O', 1.24, tri.slice(1));
    if (sym === 'OH') return centre(round('O', 'H', .97, [[0, 1, 0]]));
    return centre(CH.build3d(CH.fromSmiles(sym === 'HCO3' ? 'OC(=O)[O-]' : 'CC(=O)[O-]')));
  }
  function radius(i) { return IR[i[1] + i[2]] || IR[i[1]] || 1; }
  // the compounds whose real lattice this is; the rest are laid out simply, with the right ratio
  var ROCK = /^((Li|Na|K)(F|Cl|Br|I|H)|Ag(F|Cl|Br)|(Mg|Ca|Ba)(O|S)|FeO|PbS)$/, BLENDE = /^(ZnS|CuCl|CuBr|CuI)$/, FLUOR = /^(CaF2|BaF2|PbF2)$/, ANTI = /^(Li2O|Na2O|K2O|Li2S|Na2S|K2S)$/, LAYER = /^(MgCl2|FeCl2|ZnCl2)$/;
  function ionic(st) {
    var poly = !mono(st.c[1]) || !mono(st.a[1]), rc = radius(st.c), ra = radius(st.a), d = rc + ra, sites = [], touch, exact = false, near = 0, corner = 0;
    if (BLENDE.test(st.f) || FLUOR.test(st.f) || ANTI.test(st.f)) {
      // a cube of one ion, corners and faces, with the other in the gaps between four of them
      var u = d * 4 / Math.sqrt(3) / 4, anti = ANTI.test(st.f), half = BLENDE.test(st.f); exact = true; near = half ? 4 : anti ? 4 : 8;
      corner = 1;
      for (var x = 0; x <= 4; x += 2) for (var y = 0; y <= 4; y += 2) for (var z = 0; z <= 4; z += 2) if ((x + y + z) % 4 === 0) sites.push([x * u, y * u, z * u, anti ? 1 : 0]);
      for (x = 1; x <= 3; x += 2) for (y = 1; y <= 3; y += 2) for (z = 1; z <= 3; z += 2) if (!half || (x + y + z) % 4 === 3) sites.push([x * u, y * u, z * u, anti ? 0 : 1]);
    } else {
      // ions taking turns along every row; with a ratio other than 1 to 1, some places are left empty, evenly
      var odd = st.nc !== st.na, n = poly ? 3 : odd ? 5 : 4, few = st.nc < st.na ? 0 : 1, lo = Math.min(st.nc, st.na), hi = Math.max(st.nc, st.na);
      exact = !odd ? ROCK.test(st.f) : LAYER.test(st.f) && st.f !== 'ZnCl2'; near = 6;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) for (var k = 0; k < n; k++) {
        var w = (i + j + k) % 2, s = i + j + k - w;
        if (odd && w === few) { if (hi === 2 ? s / 2 % 2 !== 1 : hi === 3 && lo === 1 ? (i - j + 9) % 3 !== 0 : (i - j + 9) % 3 === 0) continue; }
        sites.push([i * d, j * d, k * d, w]);
      }
    }
    var pos = sites.map(function (s) { return { x: s[0], y: s[1], z: s[2], w: s[3] }; });
    var lines = link(pos, d, 1.05).filter(function (b) { return pos[b.a].w !== pos[b.b].w; }), used = {};
    lines.forEach(function (b) { used[b.a] = used[b.b] = 1; });
    var m = { atoms: [], bonds: [], key: [] }, first = {};
    var groups = [st.c, st.a].map(function (i) { return mono(i[1]) ? null : group(i[1]); });
    pos.forEach(function (p, q) {
      if (!used[q] && !corner) return;
      first[q] = put(m, p, p.w ? st.a : st.c, p.w ? -1 : 1, groups[p.w]);
    });
    lines.forEach(function (b) { m.bonds.push({ a: first[b.a], b: first[b.b], o: 1, k: 'line' }); });
    m.key = [ionKey(st.c, 1), ionKey(st.a, -1)];
    return { m: centre(m), exact: exact, near: near };
  }
  function put(m, p, ion, sign, g) {
    var at = m.atoms.length;
    if (!g) { var r = radius(ion); m.atoms.push({ el: ion[1], x: p.x, y: p.y, z: p.z, r: r * .42 + .08, vr: r, c: COL[ion[1]], lab: ion[1] + sup(sign * ion[2]) }); return at; }
    g.atoms.forEach(function (a) { m.atoms.push({ el: a.el, x: p.x + a.x, y: p.y + a.y, z: p.z + a.z, c: COL[a.el] }); });
    g.bonds.forEach(function (b) { m.bonds.push({ a: b.a + at, b: b.b + at, o: b.o }); });
    return at;
  }
  function ionKey(i, sign) { return [mono(i[1]) ? COL[i[1]] || i[1] : null, cap(i[0].replace(/\(.*/, '')) + ' ions, ' + subs(i[1]) + sup(sign * i[2])]; }

  // ------------------------------------------------------------------ metals: layers of positive ions, electrons moving through
  // how it packs, how far apart, electrons each atom gives up
  var METALS = { Li: ['bcc', 3.04, 1], Na: ['bcc', 3.72, 1], K: ['bcc', 4.54, 1], Rb: ['bcc', 4.95, 1], Cs: ['bcc', 5.31, 1], Fe: ['bcc', 2.48, 2], Ba: ['bcc', 4.35, 2], Cr: ['bcc', 2.5, 3], W: ['bcc', 2.74, 2],
    Be: ['hcp', 2.22, 2], Mg: ['hcp', 3.2, 2], Zn: ['hcp', 2.66, 2], Ti: ['hcp', 2.9, 2], Co: ['hcp', 2.5, 2],
    Ca: ['fcc', 3.95, 2], Al: ['fcc', 2.86, 3], Cu: ['fcc', 2.56, 2], Ag: ['fcc', 2.89, 1], Au: ['fcc', 2.88, 1], Pb: ['fcc', 3.5, 2], Ni: ['fcc', 2.49, 2], Pt: ['fcc', 2.77, 2], Sn: ['fcc', 3.1, 2] };
  function metal(sym, mix) {
    var M = METALS[sym], d = M[1], pts = [], i, j, k;
    if (M[0] === 'bcc') {
      var a = d * 2 / Math.sqrt(3);
      for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { pts.push([i * a, j * a, k * a]); if (i < 2 && j < 2 && k < 2) pts.push([(i + .5) * a, (j + .5) * a, (k + .5) * a]); }
    } else for (k = 0; k < 3; k++) {
      var sh = M[0] === 'hcp' ? k % 2 : k;
      for (i = -4; i <= 4; i++) for (j = -4; j <= 4; j++) {
        var x = (i + j / 2) * d + sh * d / 2, y = j * d * Math.sqrt(3) / 2 + sh * d / (2 * Math.sqrt(3));
        if (Math.hypot(x - d / 2, y - d * .29) < d * 2.05) pts.push([x, k * d * Math.sqrt(2 / 3), y]);   // layers lie flat, one above another
      }
    }
    var m = { atoms: pts.map(function (p) { return { el: sym, x: p[0], y: p[1], z: p[2], r: d * .3, vr: d / 2, c: COL[sym], lab: mix ? '' : sym + sup(M[2]) }; }), bonds: [], key: [[COL[sym], mix ? cap(CH.NAMES[sym] || sym) : cap(CH.NAMES[sym] || sym) + ' ions, ' + sym + sup(M[2])]] };
    if (mix) {
      var N = m.atoms.length, step = Math.max(2, Math.round(1 / mix.part));
      if (mix.gap) {   // steel: small carbon atoms in the gaps
        var at = m.atoms.slice(0, N), b0 = d * 2 / Math.sqrt(3);
        [[.5, 0, 0], [1.5, 1, 1], [1, 1.5, 2], [0, 2, 1.5], [2, .5, 1]].forEach(function (g) {
          var c = { el: mix.el, x: g[0] * b0, y: g[1] * b0, z: g[2] * b0, r: d * .15, vr: d * .25, c: mix.c };
          at.forEach(function (q) { var l = Math.sqrt(d2(q, c)); if (l < d * .75) { var f = d * .1 / l; q.x += (q.x - c.x) * f; q.y += (q.y - c.y) * f; q.z += (q.z - c.z) * f; } });   // the layers are pushed out of line
          m.atoms.push(c);
        });
      } else m.atoms.forEach(function (q, n) {
        if ((n * 7 + 3) % step) return;
        q.el = mix.el; q.c = COL[mix.el]; q.r *= mix.big; q.vr *= mix.big; q.swap = 1;
      });
      if (!mix.gap) m.atoms.filter(function (q) { return q.swap; }).forEach(function (c) {
        m.atoms.forEach(function (q) { var l = Math.sqrt(d2(q, c)); if (q !== c && l < d * 1.2) { var f = d * (mix.big - 1) * .5 / l; q.x += (q.x - c.x) * f; q.y += (q.y - c.y) * f; q.z += (q.z - c.z) * f; } });
      });
      m.key.push([mix.c || COL[mix.el], cap(CH.NAMES[mix.el] || mix.name)]);
    }
    centre(m);
    m.free = { n: Math.min(90, pts.length * M[2]), r: d * .07 };
    m.key.push(['e', 'Delocalised electrons']);
    return m;
  }

  // ------------------------------------------------------------------ giant covalent, and the carbon cages
  function carbon(x, y, z, el) { return { el: el || 'C', x: x, y: y, z: z }; }
  function diamond(el, a, R) {
    var out = [], q = a / 4, B = [[0, 0, 0], [0, 2, 2], [2, 0, 2], [2, 2, 0], [1, 1, 1], [1, 3, 3], [3, 1, 3], [3, 3, 1]];
    for (var i = -2; i < 2; i++) for (var j = -2; j < 2; j++) for (var k = -2; k < 2; k++) B.forEach(function (b) {
      var p = carbon((b[0] + 4 * i) * q, (b[1] + 4 * j) * q, (b[2] + 4 * k) * q, el); if (Math.hypot(p.x, p.y, p.z) < R) out.push(p);
    });
    return out;
  }
  function trim(atoms, d) {   // drop the atoms on the edge held by one bond
    for (;;) { var n = atoms.map(function () { return 0; }); link(atoms, d).forEach(function (b) { n[b.a]++; n[b.b]++; }); var keep = atoms.filter(function (a, i) { return n[i] > 1; }); if (keep.length === atoms.length) return atoms; atoms = keep; }
  }
  function sheet(R, z, shift) {
    var out = [], c = 1.42, w = c * Math.sqrt(3);
    for (var i = -8; i <= 8; i++) for (var j = -8; j <= 8; j++) [0, c].forEach(function (o) {
      var x = i * w + j * w / 2, y = j * c * 1.5 + o + (shift || 0); if (Math.hypot(x, y - c) < R) out.push(carbon(x, z, y));
    });
    return out;
  }
  var K = { diamond: function () { var a = trim(diamond('C', 3.567, 4.4), 1.545); return { atoms: a, bonds: link(a, 1.545) }; },
    silicon: function () { var a = trim(diamond('Si', 5.431, 6.7), 2.352); return { atoms: a, bonds: link(a, 2.352) }; },
    'silicon dioxide': function () {
      var big = diamond('Si', 7.16, 11), si = big.filter(function (p) { return Math.hypot(p.x, p.y, p.z) < 6.1; }), at = si.slice(), bonds = [], seen = {};
      si.forEach(function (s, i) { big.forEach(function (t) {
        var l = Math.sqrt(d2(s, t)); if (l < .1 || l > 3.3) return;
        var o = carbon((s.x + t.x) / 2, (s.y + t.y) / 2, (s.z + t.z) / 2, 'O'), id = [o.x, o.y, o.z].map(function (v) { return v.toFixed(2); }).join();
        if (seen[id] == null) { seen[id] = at.length; at.push(o); }
        bonds.push({ a: i, b: seen[id], o: 1 });
      }); });
      return { atoms: at, bonds: bonds };
    },
    graphite: function () {
      var a = []; [-1, 0, 1].forEach(function (k) { a = a.concat(trim(sheet(5, k * 3.35, k ? 1.42 : 0), 1.42)); });
      return { atoms: a, bonds: link(a, 1.42), free: { n: 36, r: .13, planes: [-1.68, 1.68] }, key: [['C', 'Carbon'], ['e', 'Delocalised electrons']] };
    },
    graphene: function () { var a = trim(sheet(8, 0), 1.42); return { atoms: a, bonds: link(a, 1.42) }; },
    buckminsterfullerene: function () {
      var f = (1 + Math.sqrt(5)) / 2, a = [], seen = {}, s = 1.42 / 2;
      [[0, 1, 3 * f], [1, 2 + f, 2 * f], [f, 2, 2 * f + 1]].forEach(function (v) { for (var r = 0; r < 3; r++) for (var g = 0; g < 8; g++) {
        var p = [v[r], v[(r + 1) % 3], v[(r + 2) % 3]].map(function (x, i) { return (g >> i & 1 ? -x : x) * s; }), id = p.map(function (x) { return (x + 1e-9).toFixed(2).replace('-0.00', '0.00'); }).join();
        if (!seen[id]) { seen[id] = 1; a.push(carbon(p[0], p[1], p[2])); }
      } });
      return { atoms: a, bonds: link(a, 1.42) };
    },
    'carbon nanotube': function () {
      var c = 1.42, w = c * Math.sqrt(3), N = 9, R = N * w / (2 * Math.PI), a = [];
      for (var j = -4; j < 4; j++) for (var i = 0; i < N; i++) [0, c].forEach(function (o) { var t = (i + (j & 1) / 2) / N * 2 * Math.PI; a.push(carbon(j * c * 1.5 + o, R * Math.cos(t), R * Math.sin(t))); });
      return centre({ atoms: a, bonds: link(a, 1.42) });
    },
    sulfur: function () { var a = []; for (var k = 0; k < 8; k++) { var t = k * Math.PI / 4; a.push(carbon(2.34 * Math.cos(t), k % 2 ? .5 : -.5, 2.34 * Math.sin(t), 'S')); } return { atoms: a, bonds: a.map(function (x, i) { return { a: i, b: (i + 1) % 8, o: 1 }; }) }; },
    phosphorus: function () { var s = 2.21 / Math.sqrt(8), a = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (v) { return carbon(v[0] * s, v[1] * s, v[2] * s, 'P'); }); return { atoms: a, bonds: link(a, 2.21) }; }
  };

  // ------------------------------------------------------------------ flat diagrams for the board
  function svg(w, h, s, label, cap2) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + label + '">' + s + '</svg><p>' + cap2 + '</p>'; }
  function txt(x, y, s, fs, extra) { return '<text x="' + x + '" y="' + y + '" font-size="' + fs + '" text-anchor="middle" dominant-baseline="central"' + (extra || '') + '>' + s + '</text>'; }
  var SHELL = { F: 7, Cl: 7, Br: 7, I: 7, O: 6, S: 6, N: 5, H: 1 };
  // one ion in square brackets with its charge; simple ones with their outer shell, dots its own electrons, crosses gained
  function ionPic(ion, sign, n, x) {
    var one = mono(ion[1]), w = one ? 128 : 50 + ion[1].length * 17, h = one ? 128 : 60, y = 80, cx = x + w / 2, s = '';
    if (n > 1) { s += txt(x - 14, y, n, 24); }
    s += '<path class="st-l" d="M' + (x + 10) + ' ' + (y - h / 2) + 'h-8v' + h + 'h8M' + (x + w - 10) + ' ' + (y - h / 2) + 'h8v' + h + 'h-8"/>';
    s += '<text x="' + (x + w + 5) + '" y="' + (y - h / 2 + 6) + '" font-size="18">' + (ion[2] > 1 ? ion[2] : '') + (sign > 0 ? '+' : '−') + '</text>';
    s += txt(cx, y, one ? ion[1] : ion[1].replace(/\d/g, '<tspan font-size="15" dy="5">$&</tspan><tspan dy="-5">\u200b</tspan>'), 24);
    if (one) {
      s += '<circle class="st-l" cx="' + cx + '" cy="' + y + '" r="46"/>';
      var own = sign < 0 ? SHELL[ion[1]] || 0 : 0, all = sign < 0 ? own + ion[2] : 0;
      for (var k = 0; k < all; k++) {
        var side = k % 4, second = k >= 4, t = side * Math.PI / 2 + (all > 4 || all === 2 ? (second ? .16 : -.16) : 0);
        if (all === 2) t = k ? .16 : -.16;
        var ex = cx + 46 * Math.sin(t), ey = y - 46 * Math.cos(t);
        s += k < own ? '<circle class="st-d" cx="' + ex + '" cy="' + ey + '" r="4.5"/>' : '<path class="st-x" d="M' + (ex - 4.5) + ' ' + (ey - 4.5) + 'l9 9m0 -9l-9 9"/>';
      }
    }
    return { s: s, w: w };
  }
  function ionDiagram(list) {
    var x = 24, s = '', any = false, gain = false;
    list.forEach(function (i) { if (i[2] > 1) x += 22; var p = ionPic(i[0], i[1], i[2], x); s += p.s; x += p.w + 44; if (mono(i[0][1])) { any = true; if (i[1] < 0) gain = true; } });
    return svg(x, 160, s, 'The ions', any ? 'Outer shells only.' + (gain ? ' Dots are its own electrons, crosses are the ones it gained.' : ' The metal has lost its outer electrons.') : 'The ions, with their charges.');
  }
  function metalDiagram(sym, q, mix) {
    var s = '', cols = 6, rows = 4, seed = 7, n = 0;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var x = 46 + c * 62 + (r % 2 ? 31 : 0), y = 44 + r * 62, odd = mix && !mix.gap && (n * 7 + 3) % Math.max(2, Math.round(1 / mix.part)) === 0; n++;
      var rr = odd ? 20 * Math.max(.8, 1 + (mix.big - 1) * 3) : 20;
      s += '<circle class="' + (odd ? 'st-f' : 'st-l') + '" cx="' + x + '" cy="' + y + '" r="' + rr + '"/>' + txt(x, y, (odd ? mix.el : sym) + (mix ? '' : '<tspan font-size="11" dy="-6">' + (q > 1 ? q : '') + '+</tspan>'), 15, odd ? ' class="st-inv"' : '');
      if (mix && mix.gap && n % 5 === 2) s += '<circle class="st-f" cx="' + (x + 31) + '" cy="' + (y + 20) + '" r="8"/>';
      else if (!mix) for (var e = 0; e < Math.min(3, q); e++) s += '<circle class="st-e" cx="' + (x + 31 + (rnd() - .5) * 12) + '" cy="' + (y + (e - (q - 1) / 2) * 17 + (rnd() - .5) * 8) + '" r="3.5"/>';
    }
    return svg(430, 274, s, 'Rows of metal ions', mix ? 'Atoms of different sizes, so the layers can’t slide as easily.' : 'Layers of positive ions. The small dots are delocalised electrons.');
  }
  function netDiagram(name) {
    var s = '', i, j;
    if (name === 'graphite' || name === 'graphene') {
      var c = 34, w = c * Math.sqrt(3), P = {};
      for (i = 0; i < 6; i++) for (j = 0; j < 4; j++) for (var k = 0; k < 6; k++) {
        var cx = 50 + i * w + (j % 2 ? w / 2 : 0), cy = 45 + j * c * 1.5, a = k * Math.PI / 3 + Math.PI / 6, b = a + Math.PI / 3;
        var p = [cx + c * Math.cos(a), cy + c * Math.sin(a)], q = [cx + c * Math.cos(b), cy + c * Math.sin(b)], id = Math.round(p[0] + q[0]) + ',' + Math.round(p[1] + q[1]);
        if (!P[id]) { P[id] = 1; s += '<line class="st-l" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"/>'; }
        id = Math.round(p[0]) + ':' + Math.round(p[1]); if (!P[id]) { P[id] = 1; s += '<circle class="st-d" cx="' + p[0] + '" cy="' + p[1] + '" r="5"/>'; }
      }
      return svg(436, 244, s, 'A layer of hexagons', 'One layer from above. Each carbon makes 3 bonds.');
    }
    if (name === 'sulfur') {
      for (i = 0; i < 8; i++) { var t = i * Math.PI / 4 + Math.PI / 8, u = t + Math.PI / 4, R = 80; s += '<line class="st-l" x1="' + (110 + R * Math.cos(t + .17)) + '" y1="' + (110 + R * Math.sin(t + .17)) + '" x2="' + (110 + R * Math.cos(u - .17)) + '" y2="' + (110 + R * Math.sin(u - .17)) + '"/>' + txt(110 + R * Math.cos(t), 110 + R * Math.sin(t), 'S', 20); }
      return svg(220, 220, s, 'A ring of eight sulfur atoms', 'One molecule: a ring of eight atoms.');
    }
    if (!/diamond|silicon/.test(name)) return '';
    var el = name === 'diamond' ? 'C' : 'Si', ox = name === 'silicon dioxide', g = ox ? 92 : 66, n = ox ? 3 : 4, m = ox ? 60 : 46, end = m + (n - 1) * g;
    function ln(x1, y1, x2, y2) { return '<line class="st-l" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/>'; }
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) {
      var x = m + i * g, y = m + j * g; s += txt(x, y, el, 20);
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(function (d) {
        var last = (d[0] === 1 && i === n - 1) || (d[1] === 1 && j === n - 1) || (d[0] === -1 && i === 0) || (d[1] === -1 && j === 0);
        if (ox) { s += ln(x + d[0] * 15, y + d[1] * 15, x + d[0] * 35, y + d[1] * 35); if (last || d[0] + d[1] > 0) s += txt(x + d[0] * 46, y + d[1] * 46, 'O', 20); }
        else if (last || d[0] + d[1] > 0) s += ln(x + d[0] * 14, y + d[1] * 14, x + d[0] * (last ? 36 : g - 14), y + d[1] * (last ? 36 : g - 14));
      });
    }
    return svg(end + m, end + m, s, 'The bonds, drawn flat', ox ? 'Drawn flat. Each silicon makes 4 bonds, each oxygen 2.' : 'Drawn flat. Each ' + (el === 'C' ? 'carbon' : 'silicon') + ' makes 4 bonds, and they carry on in every direction.');
  }

  // ------------------------------------------------------------------ what kind it is, and what that means
  var TYPE = {
    ionic: ['Giant ionic lattice', [['Melting point', 'High. Strong electrostatic forces between oppositely charged ions act in all directions, and take a lot of energy to overcome.'], ['Conducts electricity', 'Not as a solid, because the ions can’t move. It does when molten or dissolved, because then they can.']]],
    metal: ['Giant metallic lattice', [['Melting point', 'High for most metals. There is strong attraction between the positive ions and the delocalised electrons.'], ['Conducts electricity', 'Yes. The delocalised electrons move and carry charge through the whole structure.'], ['Bends and shapes', 'Yes. The layers can slide over each other.']]],
    alloy: ['Alloy, a giant metallic lattice', [['Hardness', 'Harder than the pure metal. Atoms of different sizes distort the layers, so they can’t slide as easily.'], ['Conducts electricity', 'Yes. The delocalised electrons move and carry charge.']]],
    covalent: ['Giant covalent structure', [['Melting point', 'Very high. Many strong covalent bonds have to be broken.'], ['Conducts electricity', 'No. It has no delocalised electrons or ions.']]],
    simple: ['Simple molecular', [['Melting point', 'Low. The forces between molecules are weak, and only they are overcome, not the covalent bonds.'], ['Conducts electricity', 'No, not when pure. The molecules have no overall charge.']]]
  };
  var OWN = {
    silicon: [['Melting point', 'High. Many strong covalent bonds have to be broken.'], ['Conducts electricity', 'Only a little. It is a semiconductor.']],
    graphite: [['Melting point', 'Very high. Many strong covalent bonds have to be broken.'], ['Conducts electricity', 'Yes. Each carbon has one delocalised electron, free to move between the layers.'], ['Soft and slippery', 'Yes. Only weak forces hold the layers together, so they slide.']],
    graphene: [['Strength', 'Very strong for its weight. Every bond is a strong covalent bond.'], ['Conducts electricity', 'Yes. Each carbon has one delocalised electron.']],
    'carbon nanotube': [['Strength', 'High tensile strength. The covalent bonds run along the tube.'], ['Conducts electricity', 'Yes. Each carbon has one delocalised electron.']],
    buckminsterfullerene: [['Melting point', 'Low next to diamond. The forces between the molecules are weak.'], ['Conducts electricity', 'Not well. Electrons can’t pass from one molecule to the next.']]
  };
  function build(st) {
    var out = { type: '', props: [], model: null, diagram: '', extra: [] }, T;
    if (st.t === 'ionic') {
      var r = ionic(st); out.model = r.m; T = TYPE.ionic; out.diagram = ionDiagram([[st.c, 1, st.nc], [st.a, -1, st.na]]);
      if (r.exact && st.nc === st.na) out.extra.push(['Arrangement', 'Each ion has ' + r.near + ' of the opposite charge around it']);
      if (!r.exact) out.extra.push(['The 3D model', 'Simplified. The ions and their ratio are right, the exact arrangement is not']);
    } else if (st.t === 'ion') {
      var m = { atoms: [], bonds: [], key: [ionKey(st.i, st.sign)] }; put(m, { x: 0, y: 0, z: 0 }, st.i, st.sign, mono(st.i[1]) ? null : group(st.i[1]));
      m.key[0][1] = m.key[0][1].replace(' ions', ' ion'); out.model = m; out.diagram = ionDiagram([[st.i, st.sign, 1]]); return out;
    } else if (st.t === 'metal') { out.model = metal(st.el); out.diagram = metalDiagram(st.el, METALS[st.el][2]); T = TYPE.metal; }
    else if (st.t === 'alloy') { out.model = metal(st.el, st.mix); out.diagram = metalDiagram(st.el, METALS[st.el][2], st.mix); T = TYPE.alloy; }
    else if (st.t === 'atom') { out.model = { atoms: [{ el: st.el, x: 0, y: 0, z: 0, r: .8, vr: 1.5, c: '#4dabf7', lab: st.el }], bonds: [], key: [['#4dabf7', cap(st.name)]] }; out.type = 'Single atoms'; out.props = [['Melting point', 'Very low. The forces between the atoms are very weak.']]; return out; }
    else { out.model = K[st.name](); out.diagram = netDiagram(st.name); T = TYPE[st.t]; }
    out.type = st.type || T[0]; out.props = OWN[st.name] || T[1];
    return out;
  }
  return { build: build, METALS: METALS, SIMPLE: TYPE.simple, COL: COL };
})();
