/* Reference tools: periodic table, equation and formula sheets, physics equations (tools.js) */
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
  var KIND = { a: 'Alkali metals (group 1)', e: 'Alkaline earth metals (group 2)', t: 'Transition metals', p: 'Other metals', m: 'Metalloids', n: 'Non-metals', h: 'Halogens (group 7)', g: 'Noble gases (group 0)', l: 'Lanthanides', c: 'Actinides' };
  var STATE = { H: 'gas', He: 'gas', N: 'gas', O: 'gas', F: 'gas', Ne: 'gas', Cl: 'gas', Ar: 'gas', Kr: 'gas', Xe: 'gas', Rn: 'gas', Br: 'liquid', Hg: 'liquid' };
  function shells(z) {   // GCSE electron arrangement, for the first 20
    if (z > 20) return null;
    var cap = [2, 8, 8, 2], out = [];
    for (var i = 0; i < 4 && z > 0; i++) { var n = Math.min(z, cap[i]); out.push(n); z -= n; }
    return out.join(', ');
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
    box.innerHTML = '<div class="tl-row tl-wrap">' + T.seg('kind', [['', 'All']].concat(Object.keys(KIND).map(function (k) { return [k, KIND[k].replace(/ \(.*/, '')]; })), '') + '</div>' +
      '<div class="pt-scroll"><div class="pt">' + html + '</div></div><div class="pt-info" aria-live="polite"><p class="soft">Tap an element. The groups are numbered 1 to 7 and 0, as at GCSE. Each box shows the atomic number at the top and the relative atomic mass at the bottom.</p></div>';
    var info = $('.pt-info', box), grid = $('.pt', box);
    function show(e) {
      $$('.pt-e', grid).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.z === e.z)); });
      var g = e.g ? (e.g < 3 ? e.g : e.g === 18 ? '0 (18)' : (e.g > 12 ? (e.g - 10) + ' (' + e.g + ')' : e.g + ' (transition)')) : '–';
      var sh = shells(e.z);
      info.innerHTML = '<p class="pt-name">' + esc(e.n) + ' <span class="soft">' + esc(e.s) + '</span></p><table class="tl-table"><tbody>' +
        '<tr><td class="soft">Atomic number</td><td>' + e.z + ' (' + e.z + ' protons, ' + e.z + ' electrons in an atom)</td></tr>' +
        '<tr><td class="soft">Relative atomic mass</td><td>' + esc(e.m) + '</td></tr>' +
        (e.z <= 92 ? '<tr><td class="soft">Neutrons (most common atom)</td><td>about ' + Math.max(0, Math.round(parseFloat(e.m)) - e.z) + '</td></tr>' : '') +
        '<tr><td class="soft">Group</td><td>' + g + '</td></tr><tr><td class="soft">Period</td><td>' + e.p + '</td></tr>' +
        '<tr><td class="soft">Kind</td><td>' + esc(KIND[e.k]) + '</td></tr>' +
        '<tr><td class="soft">At room temperature</td><td>' + (STATE[e.s] || 'solid') + '</td></tr>' +
        (sh ? '<tr><td class="soft">Electron arrangement</td><td>' + sh + '</td></tr>' : '') + '</tbody></table>';
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('.pt-e'); if (b) show(E[+b.dataset.z - 1]); });
    T.onSeg(box, function (k, v) { kind = v; grid.classList.toggle('pick', !!v); $$('.pt-e', grid).forEach(function (b) { b.classList.toggle('on', !!v && b.classList.contains('k-' + v)); }); });
  } });

  // ------------------------------------------------------------------ formula sheets
  var SHEETS = {
    Maths: [
      ['Number and algebra', [
        ['Quadratic formula', 'x = (−b ± √(b² − 4ac)) / 2a', 'for ax² + bx + c = 0'],
        ['Difference of two squares', 'a² − b² = (a + b)(a − b)'],
        ['Completing the square', 'x² + bx + c = (x + b/2)² − (b/2)² + c'],
        ['Index laws', 'aᵐ × aⁿ = aᵐ⁺ⁿ,  aᵐ ÷ aⁿ = aᵐ⁻ⁿ,  (aᵐ)ⁿ = aᵐⁿ,  a⁰ = 1,  a⁻ⁿ = 1/aⁿ,  a^(1/n) = ⁿ√a'],
        ['Surds', '√a × √b = √(ab),  √a / √b = √(a/b)'],
        ['nth term (arithmetic)', 'a + (n − 1)d', 'a is the first term, d the common difference'],
        ['Sum of an arithmetic series', 'Sₙ = n/2 (2a + (n − 1)d)'],
        ['Compound interest', 'A = P(1 + r/100)ⁿ'],
        ['Percentage change', 'change ÷ original × 100'],
        ['Speed, density, pressure', 'speed = distance ÷ time,  density = mass ÷ volume,  pressure = force ÷ area']]],
      ['Graphs', [
        ['Straight line', 'y = mx + c', 'm is the gradient, c where it crosses the y-axis'],
        ['Gradient', 'm = (y₂ − y₁) / (x₂ − x₁)'],
        ['Perpendicular gradients', 'm₁ × m₂ = −1'],
        ['Midpoint', '((x₁ + x₂)/2, (y₁ + y₂)/2)'],
        ['Distance between points', '√((x₂ − x₁)² + (y₂ − y₁)²)'],
        ['Circle, centre the origin', 'x² + y² = r²'],
        ['Circle, centre (a, b)', '(x − a)² + (y − b)² = r²']]],
      ['Shapes', [
        ['Area of a triangle', '½ × base × height,  or  ½ab sin C'],
        ['Area of a trapezium', '½(a + b)h'],
        ['Area of a parallelogram', 'base × perpendicular height'],
        ['Circle', 'area = πr²,  circumference = 2πr = πd'],
        ['Arc and sector', 'arc = θ/360 × 2πr,  sector = θ/360 × πr²'],
        ['Prism and cylinder', 'volume = area of cross-section × length,  cylinder = πr²h'],
        ['Cylinder surface', 'curved area = 2πrh'],
        ['Cone', 'volume = ⅓πr²h,  curved surface area = πrl'],
        ['Pyramid', 'volume = ⅓ × area of base × height'],
        ['Sphere', 'volume = ⁴⁄₃πr³,  surface area = 4πr²'],
        ['Angles', 'interior angles of an n-sided polygon add to (n − 2) × 180°, exterior angles to 360°']]],
      ['Triangles', [
        ['Pythagoras', 'a² + b² = c²', 'c is the hypotenuse'],
        ['SOH CAH TOA', 'sin θ = opp/hyp,  cos θ = adj/hyp,  tan θ = opp/adj'],
        ['Sine rule', 'a / sin A = b / sin B = c / sin C'],
        ['Cosine rule', 'a² = b² + c² − 2bc cos A'],
        ['Exact values', 'sin 30° = ½, sin 45° = √2/2, sin 60° = √3/2;  cos 30° = √3/2, cos 45° = √2/2, cos 60° = ½;  tan 30° = √3/3, tan 45° = 1, tan 60° = √3;  sin 0° = cos 90° = tan 0° = 0, sin 90° = cos 0° = 1']]],
      ['Probability and statistics', [
        ['Either of two that can’t both happen', 'P(A or B) = P(A) + P(B)'],
        ['Both of two independent events', 'P(A and B) = P(A) × P(B)'],
        ['Any two events', 'P(A or B) = P(A) + P(B) − P(A and B)'],
        ['Conditional', 'P(A given B) = P(A and B) / P(B)'],
        ['Not happening', 'P(not A) = 1 − P(A)'],
        ['Mean from a table', 'Σfx ÷ Σf'],
        ['Frequency density', 'frequency ÷ class width']]]
    ],
    Chemistry: [
      ['Amounts', [
        ['Moles', 'moles = mass (g) ÷ Mr', 'n = m / Mr'],
        ['Avogadro constant', '6.02 × 10²³ particles in one mole'],
        ['Concentration', 'concentration (mol/dm³) = moles ÷ volume (dm³)', 'or in g/dm³: mass ÷ volume'],
        ['Volume units', '1 dm³ = 1000 cm³, so dm³ = cm³ ÷ 1000'],
        ['Gas volume', 'volume (dm³) = moles × 24', 'one mole of any gas takes 24 dm³ at room temperature and pressure'],
        ['Percentage by mass', 'Ar × number of atoms ÷ Mr × 100'],
        ['Empirical formula', 'divide each mass by Ar, then by the smallest answer']]],
      ['Reactions', [
        ['Percentage yield', 'actual yield ÷ theoretical yield × 100'],
        ['Atom economy', 'Mr of the useful product ÷ total Mr of the reactants × 100'],
        ['Mean rate of reaction', 'quantity of reactant used or product made ÷ time'],
        ['Energy change', 'energy to break bonds − energy released making bonds', 'negative means exothermic'],
        ['Heat energy (calorimetry)', 'Q = mcΔT', 'c of water is 4.18 J/g/°C'],
        ['Rf value', 'distance moved by the substance ÷ distance moved by the solvent'],
        ['Titration', 'moles = concentration × volume (dm³), then use the ratio in the equation']]],
      ['Ions to know', [
        ['Positive', 'H⁺, Na⁺, K⁺, Ag⁺, NH₄⁺, Mg²⁺, Ca²⁺, Cu²⁺, Fe²⁺, Zn²⁺, Fe³⁺, Al³⁺'],
        ['Negative', 'OH⁻, Cl⁻, Br⁻, I⁻, NO₃⁻, HCO₃⁻, O²⁻, S²⁻, SO₄²⁻, CO₃²⁻'],
        ['Acids', 'HCl hydrochloric, H₂SO₄ sulfuric, HNO₃ nitric'],
        ['Acid reactions', 'acid + metal → salt + hydrogen;  acid + base → salt + water;  acid + carbonate → salt + water + carbon dioxide']]]
    ],
    Biology: [
      ['Cells and the body', [
        ['Magnification', 'magnification = image size ÷ real size'],
        ['Units', '1 mm = 1000 µm,  1 µm = 1000 nm'],
        ['Surface area to volume', 'surface area ÷ volume'],
        ['Cardiac output', 'cardiac output = stroke volume × heart rate'],
        ['BMI', 'mass (kg) ÷ height (m)²'],
        ['Percentage change in mass', '(final − start) ÷ start × 100']]],
      ['Plants and ecology', [
        ['Photosynthesis', 'carbon dioxide + water → glucose + oxygen  (6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂)'],
        ['Aerobic respiration', 'glucose + oxygen → carbon dioxide + water'],
        ['Anaerobic respiration', 'muscles: glucose → lactic acid;  yeast: glucose → ethanol + carbon dioxide'],
        ['Light intensity', 'proportional to 1 / distance²'],
        ['Rate', '1000 ÷ time, or amount ÷ time'],
        ['Mean rate of water uptake', 'distance the bubble moves × cross-section of the tube ÷ time'],
        ['Population estimate', '(first catch × second catch) ÷ number marked in the second catch'],
        ['Efficiency of energy transfer', 'energy in the next level ÷ energy in this level × 100']]]
    ]
  };
  function sheetHtml(list) {
    return list.map(function (sec) {
      return '<h2 class="g">' + esc(sec[0]) + '</h2><dl class="fx">' + sec[1].map(function (r) {
        return '<div class="fx-r"><dt>' + esc(r[0]) + '</dt><dd><span class="fx-e">' + esc(r[1]) + '</span>' + (r[2] ? '<span class="soft">' + esc(r[2]) + '</span>' : '') + '</dd></div>';
      }).join('') + '</dl>';
    }).join('');
  }
  T.def('formulas', { open: function (box) {
    var st = T.load('sheet', 'Maths'); if (!SHEETS[st]) st = 'Maths';
    box.innerHTML = '<div class="tl-row">' + T.seg('s', Object.keys(SHEETS).map(function (k) { return [k, k]; }), st) + '<button type="button" class="tl-btn" data-a="print">Print</button></div><div class="fx-out"></div>';
    function draw() { $('.fx-out', box).innerHTML = sheetHtml(SHEETS[st]); }
    T.onSeg(box, function (k, v) { st = v; T.save('sheet', v); draw(); });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-a=print]')) window.print(); });
    draw();
  } });

  // ------------------------------------------------------------------ physics equations, with a solver
  // [name, equation as shown, quantities [symbol, name, unit], f(values) = 0]
  var PHY = [
    ['Forces and motion', [
      ['Weight', 'W = m g', [['W', 'weight', 'N'], ['m', 'mass', 'kg'], ['g', 'gravitational field strength', 'N/kg']], function (o) { return o.W - o.m * o.g; }],
      ['Resultant force', 'F = m a', [['F', 'force', 'N'], ['m', 'mass', 'kg'], ['a', 'acceleration', 'm/s²']], function (o) { return o.F - o.m * o.a; }],
      ['Work done', 'W = F s', [['W', 'work done', 'J'], ['F', 'force', 'N'], ['s', 'distance moved along the force', 'm']], function (o) { return o.W - o.F * o.s; }],
      ['Speed', 'v = s / t', [['v', 'speed', 'm/s'], ['s', 'distance', 'm'], ['t', 'time', 's']], function (o) { return o.v * o.t - o.s; }],
      ['Acceleration', 'a = (v − u) / t', [['a', 'acceleration', 'm/s²'], ['v', 'final speed', 'm/s'], ['u', 'starting speed', 'm/s'], ['t', 'time', 's']], function (o) { return o.a * o.t - (o.v - o.u); }],
      ['Speed, acceleration and distance', 'v² − u² = 2 a s', [['v', 'final speed', 'm/s'], ['u', 'starting speed', 'm/s'], ['a', 'acceleration', 'm/s²'], ['s', 'distance', 'm']], function (o) { return o.v * o.v - o.u * o.u - 2 * o.a * o.s; }],
      ['Momentum', 'p = m v', [['p', 'momentum', 'kg m/s'], ['m', 'mass', 'kg'], ['v', 'velocity', 'm/s']], function (o) { return o.p - o.m * o.v; }],
      ['Force and momentum', 'F = (m v − m u) / t', [['F', 'force', 'N'], ['m', 'mass', 'kg'], ['v', 'final velocity', 'm/s'], ['u', 'starting velocity', 'm/s'], ['t', 'time', 's']], function (o) { return o.F * o.t - o.m * (o.v - o.u); }],
      ['Moment', 'M = F d', [['M', 'moment', 'N m'], ['F', 'force', 'N'], ['d', 'perpendicular distance to the pivot', 'm']], function (o) { return o.M - o.F * o.d; }],
      ['Spring (Hooke’s law)', 'F = k e', [['F', 'force', 'N'], ['k', 'spring constant', 'N/m'], ['e', 'extension', 'm']], function (o) { return o.F - o.k * o.e; }],
      ['Pressure', 'p = F / A', [['p', 'pressure', 'Pa'], ['F', 'force', 'N'], ['A', 'area', 'm²']], function (o) { return o.p * o.A - o.F; }],
      ['Pressure in a liquid', 'p = h ρ g', [['p', 'pressure', 'Pa'], ['h', 'depth', 'm'], ['ρ', 'density', 'kg/m³'], ['g', 'gravitational field strength', 'N/kg']], function (o) { return o.p - o.h * o['ρ'] * o.g; }]]],
    ['Energy', [
      ['Kinetic energy', 'Eₖ = ½ m v²', [['Ek', 'kinetic energy', 'J'], ['m', 'mass', 'kg'], ['v', 'speed', 'm/s']], function (o) { return o.Ek - .5 * o.m * o.v * o.v; }],
      ['Gravitational potential energy', 'Eₚ = m g h', [['Ep', 'gravitational potential energy', 'J'], ['m', 'mass', 'kg'], ['g', 'gravitational field strength', 'N/kg'], ['h', 'height', 'm']], function (o) { return o.Ep - o.m * o.g * o.h; }],
      ['Elastic potential energy', 'Eₑ = ½ k e²', [['Ee', 'elastic potential energy', 'J'], ['k', 'spring constant', 'N/m'], ['e', 'extension', 'm']], function (o) { return o.Ee - .5 * o.k * o.e * o.e; }],
      ['Specific heat capacity', 'ΔE = m c Δθ', [['E', 'energy', 'J'], ['m', 'mass', 'kg'], ['c', 'specific heat capacity', 'J/kg °C'], ['θ', 'temperature change', '°C']], function (o) { return o.E - o.m * o.c * o['θ']; }],
      ['Specific latent heat', 'E = m L', [['E', 'energy', 'J'], ['m', 'mass', 'kg'], ['L', 'specific latent heat', 'J/kg']], function (o) { return o.E - o.m * o.L; }],
      ['Power', 'P = E / t', [['P', 'power', 'W'], ['E', 'energy transferred', 'J'], ['t', 'time', 's']], function (o) { return o.P * o.t - o.E; }],
      ['Power and work', 'P = W / t', [['P', 'power', 'W'], ['W', 'work done', 'J'], ['t', 'time', 's']], function (o) { return o.P * o.t - o.W; }],
      ['Efficiency', 'efficiency = useful output ÷ total input', [['eff', 'efficiency', '(0 to 1)'], ['out', 'useful energy out', 'J'], ['in', 'total energy in', 'J']], function (o) { return o.eff * o['in'] - o.out; }]]],
    ['Electricity', [
      ['Charge', 'Q = I t', [['Q', 'charge', 'C'], ['I', 'current', 'A'], ['t', 'time', 's']], function (o) { return o.Q - o.I * o.t; }],
      ['Potential difference', 'V = I R', [['V', 'potential difference', 'V'], ['I', 'current', 'A'], ['R', 'resistance', 'Ω']], function (o) { return o.V - o.I * o.R; }],
      ['Power', 'P = I V', [['P', 'power', 'W'], ['I', 'current', 'A'], ['V', 'potential difference', 'V']], function (o) { return o.P - o.I * o.V; }],
      ['Power and resistance', 'P = I² R', [['P', 'power', 'W'], ['I', 'current', 'A'], ['R', 'resistance', 'Ω']], function (o) { return o.P - o.I * o.I * o.R; }],
      ['Energy and charge', 'E = Q V', [['E', 'energy', 'J'], ['Q', 'charge', 'C'], ['V', 'potential difference', 'V']], function (o) { return o.E - o.Q * o.V; }],
      ['Energy and power', 'E = P t', [['E', 'energy', 'J'], ['P', 'power', 'W'], ['t', 'time', 's']], function (o) { return o.E - o.P * o.t; }],
      ['Transformer', 'Vₚ / Vₛ = nₚ / nₛ', [['Vp', 'primary voltage', 'V'], ['Vs', 'secondary voltage', 'V'], ['np', 'primary turns', ''], ['ns', 'secondary turns', '']], function (o) { return o.Vp * o.ns - o.Vs * o.np; }],
      ['Transformer power', 'Vₚ Iₚ = Vₛ Iₛ', [['Vp', 'primary voltage', 'V'], ['Ip', 'primary current', 'A'], ['Vs', 'secondary voltage', 'V'], ['Is', 'secondary current', 'A']], function (o) { return o.Vp * o.Ip - o.Vs * o.Is; }],
      ['Force on a wire', 'F = B I l', [['F', 'force', 'N'], ['B', 'magnetic flux density', 'T'], ['I', 'current', 'A'], ['l', 'length', 'm']], function (o) { return o.F - o.B * o.I * o.l; }]]],
    ['Matter, waves and space', [
      ['Density', 'ρ = m / V', [['ρ', 'density', 'kg/m³'], ['m', 'mass', 'kg'], ['V', 'volume', 'm³']], function (o) { return o['ρ'] * o.V - o.m; }],
      ['Wave speed', 'v = f λ', [['v', 'wave speed', 'm/s'], ['f', 'frequency', 'Hz'], ['λ', 'wavelength', 'm']], function (o) { return o.v - o.f * o['λ']; }],
      ['Period', 'T = 1 / f', [['T', 'period', 's'], ['f', 'frequency', 'Hz']], function (o) { return o.T * o.f - 1; }],
      ['Gas pressure and volume', 'p₁ V₁ = p₂ V₂', [['p1', 'pressure before', 'Pa'], ['V1', 'volume before', 'm³'], ['p2', 'pressure after', 'Pa'], ['V2', 'volume after', 'm³']], function (o) { return o.p1 * o.V1 - o.p2 * o.V2; }],
      ['Gas pressure and temperature', 'p₁ / T₁ = p₂ / T₂', [['p1', 'pressure before', 'Pa'], ['T1', 'temperature before', 'K'], ['p2', 'pressure after', 'Pa'], ['T2', 'temperature after', 'K']], function (o) { return o.p1 * o.T2 - o.p2 * o.T1; }],
      ['Orbital speed', 'v = 2πr / T', [['v', 'orbital speed', 'm/s'], ['r', 'orbit radius', 'm'], ['T', 'time for one orbit', 's']], function (o) { return o.v * o.T - 2 * Math.PI * o.r; }],
      ['Magnification (lens)', 'magnification = image height ÷ object height', [['M', 'magnification', ''], ['hi', 'image height', 'm'], ['ho', 'object height', 'm']], function (o) { return o.M * o.ho - o.hi; }],
      ['Red shift', 'Δλ / λ₀ = v / c', [['dl', 'change in wavelength', 'm'], ['l0', 'wavelength at the source', 'm'], ['v', 'speed of the galaxy', 'm/s'], ['c', 'speed of light', 'm/s']], function (o) { return o.dl * o.c - o.v * o.l0; }]]]
  ];
  function solve(f, vals, k) {
    // the unknown, from where f(...) = 0, by the secant method from a few starting places
    function g(x) { var o = {}; for (var j in vals) o[j] = vals[j]; o[k] = x; return f(o); }
    var starts = [1, 10, 0.1, 100, 1e-3, 1e4, -1, 1e6];
    for (var s = 0; s < starts.length; s++) {
      var a = starts[s], b = a * 1.1 + .01, fa = g(a), fb = g(b);
      for (var i = 0; i < 200 && isFinite(fb); i++) {
        if (Math.abs(fb) < 1e-12 * (1 + Math.abs(b))) break;
        var c = b - fb * (b - a) / (fb - fa); if (!isFinite(c)) break;
        a = b; fa = fb; b = c; fb = g(b);
      }
      if (isFinite(b) && Math.abs(g(b)) < 1e-9 * (1 + Math.abs(b))) {
        // a squared quantity: give the positive answer
        if (b < 0 && Math.abs(g(-b)) < 1e-9 * (1 + Math.abs(b))) b = -b;
        return b;
      }
    }
    return NaN;
  }
  T.def('physics-equations', { open: function (box) {
    var q = '';
    box.innerHTML = '<input class="tl-search" type="search" placeholder="Find an equation, e.g. power" aria-label="Find an equation" autocomplete="off"><div class="phy"></div>' +
      '<p class="soft tl-note">Tap an equation to work it out: fill in the ones you know and it finds the other. On Earth, g = 9.8 N/kg (some boards use 10).</p>';
    var out = $('.phy', box), open = null;
    function draw() {
      out.innerHTML = PHY.map(function (sec, si) {
        var rows = sec[1].map(function (r, ri) { return [r, si + ':' + ri]; }).filter(function (x) {
          return !q || (x[0][0] + ' ' + x[0][1] + ' ' + x[0][2].map(function (v) { return v[1]; }).join(' ')).toLowerCase().indexOf(q) >= 0;
        });
        if (!rows.length) return '';
        return '<h2 class="g">' + esc(sec[0]) + '</h2>' + rows.map(function (x) {
          var r = x[0], on = open === x[1];
          return '<div class="phy-r' + (on ? ' on' : '') + '"><button type="button" class="phy-h" data-o="' + x[1] + '" aria-expanded="' + on + '"><span class="phy-n">' + esc(r[0]) + '</span><span class="fx-e">' + esc(r[1]) + '</span></button>' +
            '<div class="phy-u soft">' + r[2].map(function (v) { return esc(v[0] + ' ' + v[1]) + (v[2] ? ' (' + esc(v[2]) + ')' : ''); }).join(' · ') + '</div>' +
            (on ? '<form class="phy-s" data-o="' + x[1] + '">' + r[2].map(function (v) { return '<label><span>' + esc(v[1]) + (v[2] ? ' <i class="soft">' + esc(v[2]) + '</i>' : '') + '</span><input inputmode="decimal" name="' + esc(v[0]) + '" autocomplete="off" placeholder="?"></label>'; }).join('') + '<p class="phy-a" aria-live="polite"></p></form>' : '') + '</div>';
        }).join('');
      }).join('') || '<p class="soft">No equation matches that.</p>';
    }
    function work(form) {
      var p = form.dataset.o.split(':'), r = PHY[+p[0]][1][+p[1]], vals = {}, empty = [];
      r[2].forEach(function (v) {
        var raw = form.elements[v[0]].value.trim(), x;
        if (!raw) { empty.push(v); return; }
        try { x = T.compile(raw.replace(/×\s*10\^/g, 'e').replace(/(\d)\s*e\s*(-?\d)/g, '$1e$2'))({}); } catch (e) { x = NaN; }
        vals[v[0]] = x;
      });
      var a = $('.phy-a', form);
      if (empty.length !== 1) { a.textContent = empty.length ? 'Fill in all but one.' : 'Leave one empty to work it out.'; return; }
      var k = empty[0], v = solve(r[3], vals, k[0]);
      a.innerHTML = isNaN(v) ? 'That has no answer.' : esc(k[1]) + ' = <b>' + esc(T.num(v, 4)) + '</b> ' + esc(k[2]);
    }
    box.querySelector('.tl-search').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); draw(); });
    out.addEventListener('click', function (e) { var b = e.target.closest('.phy-h'); if (!b) return; open = open === b.dataset.o ? null : b.dataset.o; draw(); var f = $('.phy-s input', out); if (f && !matchMedia('(hover: none)').matches) f.focus(); });
    out.addEventListener('input', function (e) { var f = e.target.closest('.phy-s'); if (f) work(f); });
    out.addEventListener('submit', function (e) { e.preventDefault(); });
    draw();
  } });
})(window.JBR_TOOLS);
