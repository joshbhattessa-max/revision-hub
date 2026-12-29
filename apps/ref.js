/* Reference tools: periodic table with a Bohr model of each element (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ periodic table
  // symbol, name, relative atomic mass (as on exam data sheets), group (0 = lanthanide/actinide row), period, kind
  var E = ('H,Hydrogen,1,1,1,n|He,Helium,4,18,1,g|Li,Lithium,7,1,2,a|Be,Beryllium,9,2,2,e|B,Boron,11,13,2,m|C,Carbon,12,14,2,n|N,Nitrogen,14,15,2,n|O,Oxygen,16,16,2,n|F,Fluorine,19,17,2,h|Ne,Neon,20,18,2,g|' +
    'Na,Sodium,23,1,3,a|Mg,Magnesium,24,2,3,e|Al,Aluminium,27,13,3,p|Si,Silicon,28,14,3,m|P,Phosphorus,31,15,3,n|S,Sulfur,32,16,3,n|Cl,Chlorine,35.5,17,3,h|Ar,Argon,40,18,3,g|' +
    'K,Potassium,39,1,4,a|Ca,Calcium,40,2,4,e|Sc,Scandium,45,3,4,t|Ti,Titanium,48,4,4,t|V,Vanadium,51,5,4,t|Cr,Chromium,52,6,4,t|Mn,Manganese,55,7,4,t|Fe,Iron,56,8,4,t|Co,Cobalt,59,9,4,t|Ni,Nickel,59,10,4,t|Cu,Copper,63.5,11,4,t|Zn,Zinc,65,12,4,t|Ga,Gallium,70,13,4,p|Ge,Germanium,73,14,4,m|As,Arsenic,75,15,4,m|Se,Selenium,79,16,4,n|Br,Bromine,80,17,4,h|Kr,Krypton,84,18,4,g|' +
    'Rb,Rubidium,85,1,5,a|Sr,Strontium,88,2,5,e|Y,Yttrium,89,3,5,t|Zr,Zirconium,91,4,5,t|Nb,Niobium,93,5,5,t|Mo,Molybdenum,96,6,5,t|Tc,Technetium,98,7,5,t|Ru,Ruthenium,101,8,5,t|Rh,Rhodium,103,9,5,t|Pd,Palladium,106,10,5,t|Ag,Silver,108,11,5,t|Cd,Cadmium,112,12,5,t|In,Indium,115,13,5,p|Sn,Tin,119,14,5,p|Sb,Antimony,122,15,5,m|Te,Tellurium,128,16,5,m|I,Iodine,127,17,5,h|Xe,Xenon,131,18,5,g|' +
    'Cs,Caesium,133,1,6,a|Ba,Barium,137,2,6,e|La,Lanthanum,139,3,6,l|Ce,Cerium,140,0,6,l|Pr,Praseodymium,141,0,6,l|Nd,Neodymium,144,0,6,l|Pm,Promethium,145,0,6,l|Sm,Samarium,150,0,6,l|Eu,Europium,152,0,6,l|Gd,Gadolinium,157,0,6,l|Tb,Terbium,159,0,6,l|Dy,Dysprosium,162.5,0,6,l|Ho,Holmium,165,0,6,l|Er,Erbium,167,0,6,l|Tm,Thulium,169,0,6,l|Yb,Ytterbium,173,0,6,l|Lu,Lutetium,175,0,6,l|' +
    'Hf,Hafnium,178.5,4,6,t|Ta,Tantalum,181,5,6,t|W,Tungsten,184,6,6,t|Re,Rhenium,186,7,6,t|Os,Osmium,190,8,6,t|Ir,Iridium,192,9,6,t|Pt,Platinum,195,10,6,t|Au,Gold,197,11,6,t|Hg,Mercury,201,12,6,t|Tl,Thallium,204,13,6,p|Pb,Lead,207,14,6,p|Bi,Bismuth,209,15,6,p|Po,Polonium,209,16,6,p|At,Astatine,210,17,6,h|Rn,Radon,222,18,6,g|' +
    'Fr,Francium,223,1,7,a|Ra,Radium,226,2,7,e|Ac,Actinium,227,3,7,c|Th,Thorium,232,0,7,c|Pa,Protactinium,231,0,7,c|U,Uranium,238,0,7,c|Np,Neptunium,237,0,7,c|Pu,Plutonium,244,0,7,c|Am,Americium,243,0,7,c|Cm,Curium,247,0,7,c|Bk,Berkelium,247,0,7,c|Cf,Californium,251,0,7,c|Es,Einsteinium,252,0,7,c|Fm,Fermium,257,0,7,c|Md,Mendelevium,258,0,7,c|No,Nobelium,259,0,7,c|Lr,Lawrencium,262,0,7,c|' +
    'Rf,Rutherfordium,267,4,7,t|Db,Dubnium,268,5,7,t|Sg,Seaborgium,269,6,7,t|Bh,Bohrium,270,7,7,t|Hs,Hassium,269,8,7,t|Mt,Meitnerium,278,9,7,t|Ds,Darmstadtium,281,10,7,t|Rg,Roentgenium,282,11,7,t|Cn,Copernicium,285,12,7,t|Nh,Nihonium,286,13,7,p|Fl,Flerovium,289,14,7,p|Mc,Moscovium,290,15,7,p|Lv,Livermorium,293,16,7,p|Ts,Tennessine,294,17,7,h|Og,Oganesson,294,18,7,g')
    .split('|').map(function (r, i) { var a = r.split(','); return { z: i + 1, s: a[0], n: a[1], m: a[2], g: +a[3], p: +a[4], k: a[5] }; });
  T.elements = E;   // for Paper templates (the printable table)
  var KIND = { a: 'Alkali metals (group 1)', e: 'Alkaline earth metals (group 2)', t: 'Transition metals', p: 'Other metals', m: 'Metalloids', n: 'Non-metals', h: 'Halogens (group 7)', g: 'Noble gases (group 0)', l: 'Lanthanides', c: 'Actinides' };
  var STATE = { H: 'gas', He: 'gas', N: 'gas', O: 'gas', F: 'gas', Ne: 'gas', Cl: 'gas', Ar: 'gas', Kr: 'gas', Xe: 'gas', Rn: 'gas', Br: 'liquid', Hg: 'liquid' };
  function shells(z) {   // GCSE electron arrangement, for the first 20
    if (z > 20) return null;
    var cap = [2, 8, 8, 2], out = [];
    for (var i = 0; i < 4 && z > 0; i++) { var n = Math.min(z, cap[i]); out.push(n); z -= n; }
    return out.join(', ');
  }
  // electrons in each shell, for every element: filled in the usual order (1s 2s 2p 3s 3p 4s 3d...), with the known exceptions
  var ODD = { 24: [2, 8, 13, 1], 29: [2, 8, 18, 1], 41: [2, 8, 18, 12, 1], 42: [2, 8, 18, 13, 1], 44: [2, 8, 18, 15, 1], 45: [2, 8, 18, 16, 1], 46: [2, 8, 18, 18],
    47: [2, 8, 18, 18, 1], 78: [2, 8, 18, 32, 17, 1], 79: [2, 8, 18, 32, 18, 1] };
  function allShells(z) {
    if (ODD[z]) return ODD[z].slice();
    var order = [], out = [];
    for (var s = 1; s <= 8; s++) for (var n = Math.ceil(s / 2); n <= s; n++) { var l = s - n; if (l < n && l < 4) order.push([n, l]); }
    order.sort(function (a, b) { return (a[0] + a[1]) - (b[0] + b[1]) || a[0] - b[0]; });
    for (var i = 0; i < order.length && z > 0; i++) { var k = Math.min(z, 4 * order[i][1] + 2); out[order[i][0] - 1] = (out[order[i][0] - 1] || 0) + k; z -= k; }
    for (var j = 0; j < out.length; j++) out[j] = out[j] || 0;
    return out;
  }
  // a Bohr model: the nucleus, with each shell's electrons spaced round its ring; the rings turn slowly
  function bohr(e) {
    var sh = e.z <= 20 ? shells(e.z).split(', ').map(Number) : allShells(e.z), n = sh.length, C = 150;
    var r0 = 34, step = n > 1 ? Math.min(30, (C - 10 - r0 - 8) / (n - 1)) : 0, nu = Math.max(0, Math.round(parseFloat(e.m)) - e.z);
    var svg = '<svg class="pt-bohr" viewBox="0 0 300 300" role="img" aria-label="Bohr model of ' + esc(e.n) + ': ' + sh.join(', ') + ' electrons in its shells">';
    sh.forEach(function (k, i) {
      var r = r0 + 8 + i * step, dots = '';
      for (var j = 0; j < k; j++) { var a = 2 * Math.PI * j / k - Math.PI / 2; dots += '<circle cx="' + (C + r * Math.cos(a)).toFixed(1) + '" cy="' + (C + r * Math.sin(a)).toFixed(1) + '" r="' + (k > 18 ? 2.6 : 3.6) + '"/>'; }
      svg += '<circle class="ring" cx="150" cy="150" r="' + r.toFixed(1) + '"/><g class="spin" style="animation-duration:' + (14 + i * 7) + 's' + (i % 2 ? ';animation-direction:reverse' : '') + '">' + dots + '</g>';
    });
    svg += '<circle class="nuc" cx="150" cy="150" r="' + (r0 - 6) + '"/><text x="150" y="146" class="nuc-s">' + esc(e.s) + '</text>' +
      (e.z <= 92 ? '<text x="150" y="162" class="nuc-pn">' + e.z + 'p ' + nu + 'n</text>' : '<text x="150" y="162" class="nuc-pn">' + e.z + 'p</text>') + '</svg>';
    return '<figure class="pt-fig">' + svg + '<figcaption class="soft">' + sh.join(', ') + (e.z > 20 ? ' (beyond GCSE: the shells after the first three hold more than 8)' : '') + '</figcaption></figure>';
  }
  T.def('periodic-table', { open: function (box) {
    var sel = null, kind = null;
    function cell(e, col, row) {
      return '<button type="button" class="pt-e k-' + e.k + '" data-z="' + e.z + '" style="grid-column:' + col + ';grid-row:' + row + '" aria-label="' + esc(e.n) + '">' +
        '<span class="pt-z">' + e.z + '</span><b>' + esc(e.s) + '</b><span class="pt-m">' + esc(e.m) + '</span></button>';
    }
    var html = '', li = 0, ai = 0;
    E.forEach(function (e) {
      if (e.g) html += cell(e, e.g, e.p + 1);
      else if (e.p === 6) html += cell(e, 4 + li++, 10);
      else html += cell(e, 4 + ai++, 11);
    });
    [1, 2, 13, 14, 15, 16, 17, 18].forEach(function (g) { html += '<span class="pt-grp" style="grid-column:' + g + '">' + (g < 3 ? g : g === 18 ? 0 : g - 10) + '</span>'; });
    var kinds = [['', 'All']].concat(Object.keys(KIND).map(function (k) { return [k, KIND[k].replace(/ \(.*/, '')]; }));
    box.innerHTML = '<div class="tl-row tl-wrap pt-kinds">' + T.seg('kind', kinds, '') + '</div>' +
      '<select class="pt-kind" aria-label="Show">' + kinds.map(function (k) { return '<option value="' + k[0] + '">' + esc(k[0] ? k[1] : 'All elements') + '</option>'; }).join('') + '</select>' +
      '<div class="pt-lay"><div class="pt-scroll"><div class="pt">' + html + '</div></div><aside class="pt-info" aria-live="polite"><button type="button" class="pt-x" aria-label="Close">×</button><div class="pt-body"><p class="soft">Tap an element to see it here.</p><p class="soft">Each box shows the atomic number at the top and the relative atomic mass at the bottom. The groups are numbered 1 to 7 and 0, as at GCSE.</p></div></aside></div>';
    var info = $('.pt-body', box), side = $('.pt-info', box), grid = $('.pt', box);
    $('.pt-x', box).addEventListener('click', function () { side.classList.remove('open'); $$('.pt-e', grid).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); });
    function show(e) {
      $$('.pt-e', grid).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.z === e.z)); });
      var g = e.g ? (e.g < 3 ? e.g : e.g === 18 ? '0 (18)' : (e.g > 12 ? (e.g - 10) + ' (' + e.g + ')' : e.g + ' (transition)')) : '–';
      var sh = shells(e.z);
      side.classList.add('open');
      info.innerHTML = '<p class="pt-sym">' + esc(e.s) + '</p><p class="pt-name">' + esc(e.n) + '</p><div class="pt-two"><table class="tl-table pt-t"><tbody>' +
        '<tr><td class="soft"><span class="pt-long">Atomic number</span><span class="pt-short">Atomic no.</span></td><td>' + e.z + '<span class="pt-more"> (' + e.z + ' protons, ' + e.z + ' electrons in an atom)</span></td></tr>' +
        '<tr><td class="soft"><span class="pt-long">Relative atomic mass</span><span class="pt-short">Mass</span></td><td>' + esc(e.m) + '</td></tr>' +
        (e.z <= 92 ? '<tr><td class="soft"><span class="pt-long">Neutrons (most common atom)</span><span class="pt-short">Neutrons</span></td><td>about ' + Math.max(0, Math.round(parseFloat(e.m)) - e.z) + '</td></tr>' : '') +
        '<tr><td class="soft">Group</td><td>' + g + '</td></tr><tr><td class="soft">Period</td><td>' + e.p + '</td></tr>' +
        '<tr><td class="soft">Kind</td><td>' + esc(KIND[e.k]) + '</td></tr>' +
        '<tr><td class="soft"><span class="pt-long">At room temperature</span><span class="pt-short">State</span></td><td>' + (STATE[e.s] || 'solid') + '</td></tr>' +
        (sh ? '<tr><td class="soft"><span class="pt-long">Electron arrangement</span><span class="pt-short">Electrons</span></td><td>' + sh + '</td></tr>' : '') + '</tbody></table>' + bohr(e) + '</div>';
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('.pt-e'); if (b) show(E[+b.dataset.z - 1]); });
    $('.pt-kind', box).addEventListener('change', function (ev) { var v = ev.target.value; kind = v; grid.classList.toggle('pick', !!v); $$('.pt-e', grid).forEach(function (b) { b.classList.toggle('on', !!v && b.classList.contains('k-' + v)); }); });
    T.onSeg(box, function (k, v) { kind = v; grid.classList.toggle('pick', !!v); $$('.pt-e', grid).forEach(function (b) { b.classList.toggle('on', !!v && b.classList.contains('k-' + v)); }); });
  } });
})(window.JBR_TOOLS);
