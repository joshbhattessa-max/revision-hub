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
      '<div class="pt-lay"><div class="pt-scroll"><div class="pt">' + html + '</div></div><aside class="pt-info" aria-live="polite"><p class="soft">Tap an element to see it here.</p><p class="soft">Each box shows the atomic number at the top and the relative atomic mass at the bottom. The groups are numbered 1 to 7 and 0, as at GCSE.</p></aside></div>';
    var info = $('.pt-info', box), grid = $('.pt', box);
    function show(e) {
      $$('.pt-e', grid).forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.z === e.z)); });
      var g = e.g ? (e.g < 3 ? e.g : e.g === 18 ? '0 (18)' : (e.g > 12 ? (e.g - 10) + ' (' + e.g + ')' : e.g + ' (transition)')) : '–';
      var sh = shells(e.z);
      info.innerHTML = '<p class="pt-sym">' + esc(e.s) + '</p><p class="pt-name">' + esc(e.n) + '</p><table class="tl-table pt-t"><tbody>' +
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

  // ------------------------------------------------------------------ maths typeset with KaTeX (vendor/katex), loaded once
  var KX = '/vendor/katex-0.19.4/', kx = null;
  function katex() {
    if (!kx) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KX + 'katex.min.css'; document.head.appendChild(l);
      kx = T.script(KX + 'katex.min.js').then(function () { return document.fonts && document.fonts.load ? document.fonts.load('20px KaTeX_Main').catch(function () {}) : null; }).catch(function (e) { kx = null; throw e; });
    }
    return kx;
  }
  function tex(src, big) {
    try { return window.katex.renderToString(src, { displayMode: !!big, throwOnError: false, output: 'html' }); } catch (e) { return esc(src); }
  }
  // plain words with $maths$ inside
  function words(s) { return String(s).split(/(\$[^$]+\$)/).map(function (x) { return /^\$.+\$$/.test(x) ? tex(x.slice(1, -1)) : esc(x); }).join(''); }
  var R = String.raw;
  // an equation wider than its space is made smaller to fit, so nothing scrolls sideways
  function fit(root) {
    $$('.fx-e .katex-display, .phy-a .katex-display', root).forEach(function (d) {
      var k = d.firstElementChild, room = d.clientWidth;
      if (!k || !room) return;
      k.style.fontSize = ''; k.style.display = 'inline-block';
      var w = k.getBoundingClientRect().width;
      k.style.display = '';
      if (w > room) k.style.fontSize = (parseFloat(getComputedStyle(k).fontSize) * room / w * 0.97) + 'px';
    });
  }
  // keeps the equations in a box fitted as the window changes; returns the stop function
  function fitting(box) {
    var go = function () { fit(box); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    if (!window.ResizeObserver) { window.addEventListener('resize', go); return function () { window.removeEventListener('resize', go); }; }
    var w = 0, ro = new ResizeObserver(function () { if (box.clientWidth !== w) { w = box.clientWidth; go(); } });
    ro.observe(box); return function () { ro.disconnect(); };
  }

  // ------------------------------------------------------------------ formula sheets: [name, equation(s) in LaTeX, note]
  var SHEETS = {
    Maths: [
      ['Number and algebra', [
        ['Quadratic formula', R`x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}`, 'Solves $ax^2 + bx + c = 0$'],
        ['Difference of two squares', R`a^2 - b^2 = (a + b)(a - b)`],
        ['Completing the square', R`x^2 + bx + c = \left(x + \tfrac{b}{2}\right)^2 - \left(\tfrac{b}{2}\right)^2 + c`],
        ['Index laws', R`a^m \times a^n = a^{m+n} \qquad a^m \div a^n = a^{m-n} \qquad (a^m)^n = a^{mn}`, null, [R`a^0 = 1 \qquad a^{-n} = \dfrac{1}{a^n} \qquad a^{\frac{1}{n}} = \sqrt[n]{a}`]],
        ['Surds', R`\sqrt{a} \times \sqrt{b} = \sqrt{ab} \qquad \dfrac{\sqrt{a}}{\sqrt{b}} = \sqrt{\dfrac{a}{b}}`],
        ['nth term of an arithmetic sequence', R`u_n = a + (n - 1)d`, '$a$ is the first term and $d$ the common difference'],
        ['Sum of an arithmetic series', R`S_n = \dfrac{n}{2}\big(2a + (n - 1)d\big)`],
        ['Compound interest', R`A = P\left(1 + \dfrac{r}{100}\right)^n`, '$P$ is the amount at the start, $r$ the rate in percent, $n$ the number of years'],
        ['Percentage change', R`\text{percentage change} = \dfrac{\text{change}}{\text{original}} \times 100`],
        ['Speed, density and pressure', R`\text{speed} = \dfrac{\text{distance}}{\text{time}} \qquad \text{density} = \dfrac{\text{mass}}{\text{volume}} \qquad \text{pressure} = \dfrac{\text{force}}{\text{area}}`]]],
      ['Graphs', [
        ['Straight line', R`y = mx + c`, '$m$ is the gradient and $c$ where the line crosses the $y$-axis'],
        ['Gradient', R`m = \dfrac{y_2 - y_1}{x_2 - x_1}`],
        ['Perpendicular lines', R`m_1 \times m_2 = -1`],
        ['Midpoint', R`\left(\dfrac{x_1 + x_2}{2},\ \dfrac{y_1 + y_2}{2}\right)`],
        ['Distance between two points', R`d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}`],
        ['Circle with its centre at the origin', R`x^2 + y^2 = r^2`],
        ['Circle with centre (a, b)', R`(x - a)^2 + (y - b)^2 = r^2`]]],
      ['Shapes', [
        ['Area of a triangle', R`A = \tfrac{1}{2} b h \qquad A = \tfrac{1}{2} ab \sin C`],
        ['Area of a trapezium', R`A = \tfrac{1}{2}(a + b)h`],
        ['Area of a parallelogram', R`A = b h`, '$h$ is the perpendicular height'],
        ['Circle', R`A = \pi r^2 \qquad C = 2\pi r = \pi d`],
        ['Arc length and sector area', R`\text{arc} = \dfrac{\theta}{360} \times 2\pi r \qquad \text{sector} = \dfrac{\theta}{360} \times \pi r^2`],
        ['Prism and cylinder', R`V = \text{area of cross-section} \times \text{length} \qquad V_{\text{cylinder}} = \pi r^2 h`],
        ['Curved surface of a cylinder', R`A = 2\pi r h`],
        ['Cone', R`V = \tfrac{1}{3}\pi r^2 h \qquad \text{curved surface area} = \pi r l`, '$l$ is the slant height'],
        ['Pyramid', R`V = \tfrac{1}{3} \times \text{area of base} \times h`],
        ['Sphere', R`V = \tfrac{4}{3}\pi r^3 \qquad A = 4\pi r^2`],
        ['Angles in a polygon', R`\text{interior angles} = (n - 2) \times 180^\circ \qquad \text{exterior angles} = 360^\circ`, 'For a shape with $n$ sides']]],
      ['Triangles', [
        ['Pythagoras’ theorem', R`a^2 + b^2 = c^2`, '$c$ is the hypotenuse'],
        ['Trigonometry (SOH CAH TOA)', R`\sin\theta = \dfrac{\text{opp}}{\text{hyp}} \qquad \cos\theta = \dfrac{\text{adj}}{\text{hyp}} \qquad \tan\theta = \dfrac{\text{opp}}{\text{adj}}`],
        ['Sine rule', R`\dfrac{a}{\sin A} = \dfrac{b}{\sin B} = \dfrac{c}{\sin C}`],
        ['Cosine rule', R`a^2 = b^2 + c^2 - 2bc\cos A`],
        ['Exact values', R`\begin{array}{c|ccccc} & 0^\circ & 30^\circ & 45^\circ & 60^\circ & 90^\circ \\ \hline \sin & 0 & \tfrac{1}{2} & \tfrac{\sqrt{2}}{2} & \tfrac{\sqrt{3}}{2} & 1 \\[4pt] \cos & 1 & \tfrac{\sqrt{3}}{2} & \tfrac{\sqrt{2}}{2} & \tfrac{1}{2} & 0 \\[4pt] \tan & 0 & \tfrac{\sqrt{3}}{3} & 1 & \sqrt{3} & \end{array}`]]],
      ['Probability and statistics', [
        ['Either of two that can’t both happen', R`P(A \text{ or } B) = P(A) + P(B)`],
        ['Two independent events', R`P(A \text{ and } B) = P(A) \times P(B)`],
        ['Any two events', R`P(A \cup B) = P(A) + P(B) - P(A \cap B)`],
        ['Conditional probability', R`P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}`],
        ['Not happening', R`P(A') = 1 - P(A)`],
        ['Mean from a frequency table', R`\bar{x} = \dfrac{\sum f x}{\sum f}`],
        ['Frequency density', R`\text{frequency density} = \dfrac{\text{frequency}}{\text{class width}}`]]]
    ],
    Chemistry: [
      ['Amounts', [
        ['Moles', R`n = \dfrac{m}{M_r}`, '$n$ in moles, $m$ in grams'],
        ['Avogadro constant', R`N_A = 6.02 \times 10^{23}\ \text{per mole}`],
        ['Concentration', R`c = \dfrac{n}{V}`, '$c$ in $\\mathrm{mol/dm^3}$ and $V$ in $\\mathrm{dm^3}$. In $\\mathrm{g/dm^3}$ it is mass ÷ volume'],
        ['Volume units', R`1\ \text{dm}^3 = 1000\ \text{cm}^3`],
        ['Volume of a gas', R`V = n \times 24\ \text{dm}^3`, 'At room temperature and pressure'],
        ['Percentage by mass', R`\%\ \text{by mass} = \dfrac{A_r \times \text{number of atoms}}{M_r} \times 100`],
        ['Empirical formula', R`\text{ratio of atoms} = \dfrac{\text{mass}}{A_r}`, 'Work this out for each element, then divide each by the smallest']]],
      ['Reactions', [
        ['Percentage yield', R`\%\ \text{yield} = \dfrac{\text{actual yield}}{\text{theoretical yield}} \times 100`],
        ['Atom economy', R`\text{atom economy} = \dfrac{M_r \text{ of the useful product}}{\text{total } M_r \text{ of the reactants}} \times 100`],
        ['Mean rate of reaction', R`\text{rate} = \dfrac{\text{amount used or made}}{\text{time}}`],
        ['Energy change', R`\Delta H = \text{bonds broken} - \text{bonds made}`, 'Negative means exothermic'],
        ['Heat energy (calorimetry)', R`Q = m c \Delta T`, 'For water, $c = 4.18\\ \\mathrm{J/g/{}^\\circ C}$'],
        ['Rf value', R`R_f = \dfrac{\text{distance moved by the substance}}{\text{distance moved by the solvent}}`],
        ['Titration', R`n = c \times V`, 'Then use the ratio in the balanced equation']]],
      ['Ions and acids', [
        ['Positive ions', R`\mathrm{H^+,\ Na^+,\ K^+,\ Ag^+,\ NH_4^{\,+}} \qquad \mathrm{Mg^{2+},\ Ca^{2+},\ Cu^{2+},\ Fe^{2+},\ Zn^{2+}} \qquad \mathrm{Fe^{3+},\ Al^{3+}}`],
        ['Negative ions', R`\mathrm{OH^-,\ Cl^-,\ Br^-,\ I^-} \qquad \mathrm{NO_3^{\,-},\ HCO_3^{\,-}} \qquad \mathrm{O^{2-},\ S^{2-},\ SO_4^{\,2-},\ CO_3^{\,2-}}`],
        ['Acids', R`\mathrm{HCl} \quad \mathrm{H_2SO_4} \quad \mathrm{HNO_3}`, 'Hydrochloric, sulfuric and nitric acid'],
        ['Acid and metal', R`\text{acid} + \text{metal} \rightarrow \text{salt} + \text{hydrogen}`],
        ['Acid and base', R`\text{acid} + \text{base} \rightarrow \text{salt} + \text{water}`],
        ['Acid and carbonate', R`\begin{aligned} &\text{acid} + \text{carbonate} \\ &\rightarrow \text{salt} + \text{water} + \text{carbon dioxide} \end{aligned}`]]]
    ],
    Biology: [
      ['Cells and the body', [
        ['Magnification', R`\text{magnification} = \dfrac{\text{image size}}{\text{real size}}`],
        ['Units', R`1\ \text{mm} = 1000\ \mu\text{m} \qquad 1\ \mu\text{m} = 1000\ \text{nm}`],
        ['Surface area to volume ratio', R`\text{ratio} = \dfrac{\text{surface area}}{\text{volume}}`],
        ['Cardiac output', R`\text{cardiac output} = \text{stroke volume} \times \text{heart rate}`],
        ['Body mass index', R`\text{BMI} = \dfrac{\text{mass (kg)}}{\text{height (m)}^2}`],
        ['Percentage change in mass', R`\%\ \text{change} = \dfrac{\text{final} - \text{start}}{\text{start}} \times 100`]]],
      ['Plants and ecology', [
        ['Photosynthesis', R`6\mathrm{CO_2} + 6\mathrm{H_2O} \rightarrow \mathrm{C_6H_{12}O_6} + 6\mathrm{O_2}`, 'Carbon dioxide and water make glucose and oxygen'],
        ['Aerobic respiration', R`\mathrm{C_6H_{12}O_6} + 6\mathrm{O_2} \rightarrow 6\mathrm{CO_2} + 6\mathrm{H_2O}`],
        ['Anaerobic respiration', R`\text{muscles: glucose} \rightarrow \text{lactic acid}`, null, [R`\text{yeast: glucose} \rightarrow \text{ethanol} + \text{carbon dioxide}`]],
        ['Light intensity', R`\text{light intensity} \propto \dfrac{1}{d^2}`, '$d$ is the distance from the light'],
        ['Rate', R`\text{rate} = \dfrac{1000}{\text{time}}`, 'Or $\\dfrac{\\text{amount}}{\\text{time}}$'],
        ['Population estimate', R`N = \dfrac{\text{first catch} \times \text{second catch}}{\text{marked in the second catch}}`],
        ['Efficiency of energy transfer', R`\text{efficiency} = \dfrac{\text{energy in the next level}}{\text{energy in this level}} \times 100`]]]
    ]
  };
  // wide windows: what you tap opens in a panel at the side; phones: under its name
  var SIDE = window.matchMedia('(min-width: 960px)');
  function lay(names, body, empty) {
    return SIDE.matches ? '<div class="fx-lay"><div class="fx-list">' + names + '</div><aside class="fx-side" aria-live="polite">' + (body || '<p class="soft">' + empty + '</p>') + '</aside></div>' : names;
  }
  function sheetBody(r) {
    return '<div class="fx-b"><p class="fx-t">' + esc(r[0]) + '</p><div class="fx-e">' + [r[1]].concat(r[3] || []).join(' \\qquad ').split(/\s*\\qquad\s*/).map(function (x) { return tex(x, true); }).join('') + '</div>' + (r[2] ? '<p class="fx-w soft">' + words(r[2]) + '</p>' : '') + '</div>';
  }
  // the names of a sheet; the one tapped shows its equation (every one when printing)
  function sheetHtml(list, open, all) {
    var body = '';
    var names = list.map(function (sec, si) {
      return '<h2 class="g">' + esc(sec[0]) + '</h2><div class="fx">' + sec[1].map(function (r, ri) {
        var id = si + ':' + ri, on = open === id;
        if (on) body = sheetBody(r);
        return '<div class="fx-r' + (on ? ' on' : '') + '"><button type="button" class="fx-n" data-o="' + id + '" aria-expanded="' + on + '">' + esc(r[0]) + '</button>' +
          (all || (on && !SIDE.matches) ? sheetBody(r) : '') + '</div>';
      }).join('') + '</div>';
    }).join('');
    return all ? names : lay(names, body, 'Tap a name to see its equation here.');
  }
  T.def('formulas', { open: function (box) {
    var st = T.load('sheet', 'Maths'), open = null; if (!SHEETS[st]) st = 'Maths';
    box.innerHTML = '<p class="soft">Loading…</p>';
    katex().then(function () {
      box.innerHTML = '<div class="tl-row">' + T.seg('s', Object.keys(SHEETS).map(function (k) { return [k, k]; }), st) + '<button type="button" class="tl-btn" data-a="print">Print them all</button></div><div class="fx-out"></div>';
      function draw(all) { $('.fx-out', box).innerHTML = sheetHtml(SHEETS[st], open, all); fit(box); }
      T.onSeg(box, function (k, v) { st = v; open = null; T.save('sheet', v); draw(); });
      box.addEventListener('click', function (e) {
        var n = e.target.closest('.fx-n'), a = e.target.closest('[data-a]');
        if (n) { open = open === n.dataset.o ? null : n.dataset.o; draw(); }
        if (a && a.dataset.a === 'print') { draw(true); setTimeout(function () { window.print(); draw(); }, 50); }
      });
      var re = function () { draw(); };
      SIDE.addEventListener ? SIDE.addEventListener('change', re) : SIDE.addListener(re);
      draw();
      var unfit = fitting(box);
      stopSheet = function () { unfit(); SIDE.removeEventListener ? SIDE.removeEventListener('change', re) : SIDE.removeListener(re); };
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
    var stopSheet = null;
    return function () { if (stopSheet) stopSheet(); };
  } });

  // ------------------------------------------------------------------ physics equations, with a solver
  // [name, equation in LaTeX, quantities [key, symbol in LaTeX, name, unit in LaTeX], f(values) = 0]
  var PHY = [
    ['Forces and motion', [
      ['Weight', R`W = mg`, [['W', 'W', 'weight', 'N'], ['m', 'm', 'mass', 'kg'], ['g', 'g', 'gravitational field strength', 'N/kg']], function (o) { return o.W - o.m * o.g; }],
      ['Resultant force', R`F = ma`, [['F', 'F', 'force', 'N'], ['m', 'm', 'mass', 'kg'], ['a', 'a', 'acceleration', 'm/s^2']], function (o) { return o.F - o.m * o.a; }],
      ['Work done', R`W = Fs`, [['W', 'W', 'work done', 'J'], ['F', 'F', 'force', 'N'], ['s', 's', 'distance moved along the force', 'm']], function (o) { return o.W - o.F * o.s; }],
      ['Speed', R`v = \dfrac{s}{t}`, [['v', 'v', 'speed', 'm/s'], ['s', 's', 'distance', 'm'], ['t', 't', 'time', 's']], function (o) { return o.v * o.t - o.s; }],
      ['Acceleration', R`a = \dfrac{v - u}{t}`, [['a', 'a', 'acceleration', 'm/s^2'], ['v', 'v', 'final speed', 'm/s'], ['u', 'u', 'starting speed', 'm/s'], ['t', 't', 'time', 's']], function (o) { return o.a * o.t - (o.v - o.u); }],
      ['Speed, acceleration and distance', R`v^2 - u^2 = 2as`, [['v', 'v', 'final speed', 'm/s'], ['u', 'u', 'starting speed', 'm/s'], ['a', 'a', 'acceleration', 'm/s^2'], ['s', 's', 'distance', 'm']], function (o) { return o.v * o.v - o.u * o.u - 2 * o.a * o.s; }],
      ['Momentum', R`p = mv`, [['p', 'p', 'momentum', 'kg\\,m/s'], ['m', 'm', 'mass', 'kg'], ['v', 'v', 'velocity', 'm/s']], function (o) { return o.p - o.m * o.v; }],
      ['Force and change in momentum', R`F = \dfrac{mv - mu}{t}`, [['F', 'F', 'force', 'N'], ['m', 'm', 'mass', 'kg'], ['v', 'v', 'final velocity', 'm/s'], ['u', 'u', 'starting velocity', 'm/s'], ['t', 't', 'time', 's']], function (o) { return o.F * o.t - o.m * (o.v - o.u); }],
      ['Moment of a force', R`M = Fd`, [['M', 'M', 'moment', 'N\\,m'], ['F', 'F', 'force', 'N'], ['d', 'd', 'perpendicular distance to the pivot', 'm']], function (o) { return o.M - o.F * o.d; }],
      ['Hooke’s law', R`F = ke`, [['F', 'F', 'force', 'N'], ['k', 'k', 'spring constant', 'N/m'], ['e', 'e', 'extension', 'm']], function (o) { return o.F - o.k * o.e; }],
      ['Pressure', R`p = \dfrac{F}{A}`, [['p', 'p', 'pressure', 'Pa'], ['F', 'F', 'force', 'N'], ['A', 'A', 'area', 'm^2']], function (o) { return o.p * o.A - o.F; }],
      ['Pressure in a liquid', R`p = h \rho g`, [['p', 'p', 'pressure', 'Pa'], ['h', 'h', 'depth', 'm'], ['rho', '\\rho', 'density', 'kg/m^3'], ['g', 'g', 'gravitational field strength', 'N/kg']], function (o) { return o.p - o.h * o.rho * o.g; }]]],
    ['Energy', [
      ['Kinetic energy', R`E_k = \tfrac{1}{2} m v^2`, [['Ek', 'E_k', 'kinetic energy', 'J'], ['m', 'm', 'mass', 'kg'], ['v', 'v', 'speed', 'm/s']], function (o) { return o.Ek - .5 * o.m * o.v * o.v; }],
      ['Gravitational potential energy', R`E_p = mgh`, [['Ep', 'E_p', 'gravitational potential energy', 'J'], ['m', 'm', 'mass', 'kg'], ['g', 'g', 'gravitational field strength', 'N/kg'], ['h', 'h', 'height', 'm']], function (o) { return o.Ep - o.m * o.g * o.h; }],
      ['Elastic potential energy', R`E_e = \tfrac{1}{2} k e^2`, [['Ee', 'E_e', 'elastic potential energy', 'J'], ['k', 'k', 'spring constant', 'N/m'], ['e', 'e', 'extension', 'm']], function (o) { return o.Ee - .5 * o.k * o.e * o.e; }],
      ['Specific heat capacity', R`\Delta E = m c \Delta\theta`, [['E', '\\Delta E', 'energy', 'J'], ['m', 'm', 'mass', 'kg'], ['c', 'c', 'specific heat capacity', 'J/kg\\,{}^\\circ C'], ['th', '\\Delta\\theta', 'temperature change', '{}^\\circ C']], function (o) { return o.E - o.m * o.c * o.th; }],
      ['Specific latent heat', R`E = mL`, [['E', 'E', 'energy', 'J'], ['m', 'm', 'mass', 'kg'], ['L', 'L', 'specific latent heat', 'J/kg']], function (o) { return o.E - o.m * o.L; }],
      ['Power', R`P = \dfrac{E}{t}`, [['P', 'P', 'power', 'W'], ['E', 'E', 'energy transferred', 'J'], ['t', 't', 'time', 's']], function (o) { return o.P * o.t - o.E; }],
      ['Power and work done', R`P = \dfrac{W}{t}`, [['P', 'P', 'power', 'W'], ['W', 'W', 'work done', 'J'], ['t', 't', 'time', 's']], function (o) { return o.P * o.t - o.W; }],
      ['Efficiency', R`\text{efficiency} = \dfrac{\text{useful output}}{\text{total input}}`, [['eff', '\\text{eff}', 'efficiency (0 to 1)', ''], ['out', '\\text{out}', 'useful energy out', 'J'], ['in', '\\text{in}', 'total energy in', 'J']], function (o) { return o.eff * o['in'] - o.out; }]]],
    ['Electricity', [
      ['Charge', R`Q = It`, [['Q', 'Q', 'charge', 'C'], ['I', 'I', 'current', 'A'], ['t', 't', 'time', 's']], function (o) { return o.Q - o.I * o.t; }],
      ['Potential difference', R`V = IR`, [['V', 'V', 'potential difference', 'V'], ['I', 'I', 'current', 'A'], ['R', 'R', 'resistance', '\\Omega']], function (o) { return o.V - o.I * o.R; }],
      ['Power', R`P = IV`, [['P', 'P', 'power', 'W'], ['I', 'I', 'current', 'A'], ['V', 'V', 'potential difference', 'V']], function (o) { return o.P - o.I * o.V; }],
      ['Power and resistance', R`P = I^2 R`, [['P', 'P', 'power', 'W'], ['I', 'I', 'current', 'A'], ['R', 'R', 'resistance', '\\Omega']], function (o) { return o.P - o.I * o.I * o.R; }],
      ['Energy and charge', R`E = QV`, [['E', 'E', 'energy', 'J'], ['Q', 'Q', 'charge', 'C'], ['V', 'V', 'potential difference', 'V']], function (o) { return o.E - o.Q * o.V; }],
      ['Energy and power', R`E = Pt`, [['E', 'E', 'energy', 'J'], ['P', 'P', 'power', 'W'], ['t', 't', 'time', 's']], function (o) { return o.E - o.P * o.t; }],
      ['Transformer turns', R`\dfrac{V_p}{V_s} = \dfrac{n_p}{n_s}`, [['Vp', 'V_p', 'primary voltage', 'V'], ['Vs', 'V_s', 'secondary voltage', 'V'], ['np', 'n_p', 'primary turns', ''], ['ns', 'n_s', 'secondary turns', '']], function (o) { return o.Vp * o.ns - o.Vs * o.np; }],
      ['Transformer power', R`V_p I_p = V_s I_s`, [['Vp', 'V_p', 'primary voltage', 'V'], ['Ip', 'I_p', 'primary current', 'A'], ['Vs', 'V_s', 'secondary voltage', 'V'], ['Is', 'I_s', 'secondary current', 'A']], function (o) { return o.Vp * o.Ip - o.Vs * o.Is; }],
      ['Force on a wire in a magnetic field', R`F = BIl`, [['F', 'F', 'force', 'N'], ['B', 'B', 'magnetic flux density', 'T'], ['I', 'I', 'current', 'A'], ['l', 'l', 'length', 'm']], function (o) { return o.F - o.B * o.I * o.l; }]]],
    ['Matter, waves and space', [
      ['Density', R`\rho = \dfrac{m}{V}`, [['rho', '\\rho', 'density', 'kg/m^3'], ['m', 'm', 'mass', 'kg'], ['V', 'V', 'volume', 'm^3']], function (o) { return o.rho * o.V - o.m; }],
      ['Wave speed', R`v = f \lambda`, [['v', 'v', 'wave speed', 'm/s'], ['f', 'f', 'frequency', 'Hz'], ['lam', '\\lambda', 'wavelength', 'm']], function (o) { return o.v - o.f * o.lam; }],
      ['Period', R`T = \dfrac{1}{f}`, [['T', 'T', 'period', 's'], ['f', 'f', 'frequency', 'Hz']], function (o) { return o.T * o.f - 1; }],
      ['Gas pressure and volume', R`p_1 V_1 = p_2 V_2`, [['p1', 'p_1', 'pressure before', 'Pa'], ['V1', 'V_1', 'volume before', 'm^3'], ['p2', 'p_2', 'pressure after', 'Pa'], ['V2', 'V_2', 'volume after', 'm^3']], function (o) { return o.p1 * o.V1 - o.p2 * o.V2; }],
      ['Gas pressure and temperature', R`\dfrac{p_1}{T_1} = \dfrac{p_2}{T_2}`, [['p1', 'p_1', 'pressure before', 'Pa'], ['T1', 'T_1', 'temperature before', 'K'], ['p2', 'p_2', 'pressure after', 'Pa'], ['T2', 'T_2', 'temperature after', 'K']], function (o) { return o.p1 * o.T2 - o.p2 * o.T1; }],
      ['Orbital speed', R`v = \dfrac{2\pi r}{T}`, [['v', 'v', 'orbital speed', 'm/s'], ['r', 'r', 'radius of the orbit', 'm'], ['T', 'T', 'time for one orbit', 's']], function (o) { return o.v * o.T - 2 * Math.PI * o.r; }],
      ['Magnification of a lens', R`\text{magnification} = \dfrac{\text{image height}}{\text{object height}}`, [['M', 'M', 'magnification', ''], ['hi', 'h_i', 'image height', 'm'], ['ho', 'h_o', 'object height', 'm']], function (o) { return o.M * o.ho - o.hi; }],
      ['Red shift', R`\dfrac{\Delta\lambda}{\lambda_0} = \dfrac{v}{c}`, [['dl', '\\Delta\\lambda', 'change in wavelength', 'm'], ['l0', '\\lambda_0', 'wavelength at the source', 'm'], ['v', 'v', 'speed of the galaxy', 'm/s'], ['c', 'c', 'speed of light', 'm/s']], function (o) { return o.dl * o.c - o.v * o.l0; }]]]
  ];
  function unit(u) { return u ? tex('\\mathrm{' + u + '}') : ''; }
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
  // a number in LaTeX: 1.2 × 10^5 as standard form
  function texNum(v) {
    var s = T.num(v, 4), m = /^(.*) × 10\^(−?-?\d+)$/.exec(s);
    return m ? m[1].replace('−', '-') + ' \\times 10^{' + m[2].replace('−', '-') + '}' : s.replace('−', '-');
  }
  T.def('physics-equations', { open: function (box) {
    var q = '', open = null;
    box.innerHTML = '<p class="soft">Loading…</p>';
    katex().then(function () {
      box.innerHTML = '<input class="tl-search" type="search" placeholder="Find an equation, e.g. power" aria-label="Find an equation" autocomplete="off"><div class="phy"></div>' +
        '<p class="soft tl-note">Tap an equation to see it. Fill in the values you know and it works out the other. On Earth, ' + tex('g = 9.8\\ \\mathrm{N/kg}') + ' (some boards use 10).</p>';
      var out = $('.phy', box);
      function phyBody(r, id) {
        return '<div class="fx-b"><p class="fx-t">' + esc(r[0]) + '</p><div class="fx-e">' + tex(r[1], true) + '</div>' +
          '<form class="phy-s" data-o="' + id + '">' + r[2].map(function (v) {
            return '<label><span class="phy-k">' + tex(v[1]) + '</span><span class="phy-what soft">' + esc(v[2]) + (v[3] ? ', in ' + unit(v[3]) : '') + '</span><input inputmode="decimal" name="' + esc(v[0]) + '" autocomplete="off" placeholder="?" aria-label="' + esc(v[2]) + '"></label>';
          }).join('') + '<div class="phy-a" aria-live="polite"></div></form></div>';
      }
      function draw() {
        var body = '';
        var names = PHY.map(function (sec, si) {
          var rows = sec[1].map(function (r, ri) { return [r, si + ':' + ri]; }).filter(function (x) {
            return !q || (x[0][0] + ' ' + x[0][2].map(function (v) { return v[2]; }).join(' ')).toLowerCase().indexOf(q) >= 0;
          });
          if (!rows.length) return '';
          return '<h2 class="g">' + esc(sec[0]) + '</h2><div class="fx">' + rows.map(function (x) {
            var r = x[0], on = open === x[1];
            if (on) body = phyBody(r, x[1]);
            return '<div class="fx-r' + (on ? ' on' : '') + '"><button type="button" class="fx-n" data-o="' + x[1] + '" aria-expanded="' + on + '">' + esc(r[0]) + '</button>' + (on && !SIDE.matches ? phyBody(r, x[1]) : '') + '</div>';
          }).join('') + '</div>';
        }).join('') || '<p class="soft">No equation matches that.</p>';
        out.innerHTML = lay(names, body, 'Tap a name to see its equation here and work it out.');
        fit(out);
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
        if (empty.length !== 1) { a.innerHTML = '<p class="soft">' + (empty.length ? 'Fill in all but one.' : 'Leave one empty to work it out.') + '</p>'; return; }
        var k = empty[0], v = solve(r[3], vals, k[0]);
        a.innerHTML = isNaN(v) ? '<p class="soft">That has no answer.</p>' : tex(k[1] + ' = ' + texNum(v) + (k[3] ? '\\ \\mathrm{' + k[3] + '}' : ''), true);
        fit(form);
      }
      box.querySelector('.tl-search').addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); draw(); });
      out.addEventListener('click', function (e) { var b = e.target.closest('.fx-n'); if (!b) return; open = open === b.dataset.o ? null : b.dataset.o; draw(); var f = $('.phy-s input', out); if (f && !matchMedia('(hover: none)').matches) f.focus({ preventScroll: true }); });
      out.addEventListener('input', function (e) { var f = e.target.closest('.phy-s'); if (f) work(f); });
      out.addEventListener('submit', function (e) { e.preventDefault(); });
      re = function () { draw(); };
      SIDE.addEventListener ? SIDE.addEventListener('change', re) : SIDE.addListener(re);
      draw();
      unfit = fitting(box);
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
    var re = null, unfit = null;
    return function () { if (unfit) unfit(); if (re) { SIDE.removeEventListener ? SIDE.removeEventListener('change', re) : SIDE.removeListener(re); } };
  } });
})(window.JBR_TOOLS);
