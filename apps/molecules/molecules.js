/* Structures (/apps/molecules/): giant ionic, covalent and metallic structures (structures.js), and molecules: draw a molecule or type its name or formula; see its molecular, empirical,
   structural, displayed and skeletal formulas, its Mr, and a 3D model you can turn. The chemistry is in chem.js. */
(function () {
  'use strict';
  var PL = window.JBR_PLAIN, CH = window.JBR_CHEM, ST = window.JBR_STRUCT, app = document.getElementById('app');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; }
  function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
  // C2H6O -> C<sub>2</sub>H<sub>6</sub>O
  function sub(s) { return esc(s).replace(/(\d+)/g, '<sub>$1</sub>'); }

  var SITE = ' ';   // the apps are a site of their own: nothing leads back to the revision site
  var ROOT = { t: 'Apps', href: '/apps/' };
  var ELS = ['C', 'H', 'O', 'N', 'Cl', 'Br', 'I', 'F', 'S', 'P'];
  var EXAMPLES = [['Simple molecular', ['water', 'ethanol', 'C4H10', 'glucose']], ['Giant ionic', ['sodium chloride', 'MgO', 'calcium carbonate']], ['Giant covalent', ['diamond', 'graphite', 'silicon dioxide']], ['Giant metallic', ['copper', 'magnesium', 'steel']]];

  // the corner button that makes a viewer fill the screen, and puts it back
  function fullBtn(what) {
    return '<button type="button" class="mo-fs" data-full aria-label="Full screen: ' + what + '" title="Full screen"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="in" d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/><path class="ex" d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17"/></svg></button>';
  }
  var DICE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3.5"/><circle cx="8" cy="8" r="1.6"/><circle cx="16" cy="8" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="8" cy="16" r="1.6"/><circle cx="16" cy="16" r="1.6"/></svg>';

  var box = el('<div class="mo">' +
    '<div class="mo-head"><h1 class="big"><span class="t" data-f="Structures">Structures</span></h1>' +
    '<form class="mo-q" autocomplete="off"><label class="sr" for="mo-in">Name or formula</label>' +
      '<input id="mo-in" type="text" spellcheck="false" autocapitalize="off" placeholder="A name or formula: ethanol, NaCl, diamond">' +
      '<button type="button" class="mo-dice" data-dice aria-label="Random structure" title="Random structure">' + DICE + '</button>' +
      '<button type="submit" class="mo-go">Show</button></form></div>' +
    '<p class="mo-ex">' + EXAMPLES.map(function (g) { return '<span class="mo-eg">' + g[0] + ': ' + g[1].map(function (x) { return '<button type="button" class="mo-w" data-q="' + esc(x) + '">' + (/^[A-Z]/.test(x) ? sub(x) : esc(x)) + '</button>'; }).join(', ') + '</span>'; }).join('') + '</p>' +
    '<div class="mo-msg" role="status" aria-live="polite"></div>' +
    '<div class="mo-seg mo-tabs" data-g="tab" role="radiogroup" aria-label="Show"><button type="button" role="radio" data-v="draw" aria-checked="true">Draw</button><button type="button" role="radio" data-v="model" aria-checked="false">3D model</button><button type="button" role="radio" data-v="out" aria-checked="false">Formulas</button></div>' +
    '<div class="mo-lay" data-tab="draw">' +
      '<section class="mo-draw" aria-label="Drawing board">' +
        '<div class="mo-bar">' +
          '<div class="mo-seg" data-g="el" role="radiogroup" aria-label="Atom">' + ELS.map(function (e) { return '<button type="button" role="radio" data-v="' + e + '" aria-checked="' + (e === 'C') + '" title="' + esc(cap(CH.NAMES[e] || e)) + '">' + e + '</button>'; }).join('') + '</div>' +
          '<div class="mo-seg" data-g="o" role="radiogroup" aria-label="Bond">' +
            '<button type="button" role="radio" data-v="1" aria-checked="true" title="Single bond">Single</button><button type="button" role="radio" data-v="2" aria-checked="false" title="Double bond">Double</button><button type="button" role="radio" data-v="3" aria-checked="false" title="Triple bond">Triple</button></div>' +
          '<div class="mo-seg" data-g="mode" role="radiogroup" aria-label="Tool">' +
            '<button type="button" role="radio" data-v="draw" aria-checked="true">Draw</button><button type="button" role="radio" data-v="ring" aria-checked="false">Ring</button><button type="button" role="radio" data-v="benzene" aria-checked="false">Benzene</button><button type="button" role="radio" data-v="erase" aria-checked="false">Erase</button></div>' +
          '<div class="mo-acts"><button type="button" class="mo-w" data-a="undo">Undo</button><button type="button" class="mo-w" data-a="tidy">Tidy</button><button type="button" class="mo-w" data-a="clear">Clear</button></div>' +
        '</div>' +
        '<div class="mo-board"><div class="mo-dia" hidden></div><svg class="mo-svgb" role="img" aria-label="Your molecule"></svg><p class="mo-warn" role="status"></p><p class="mo-hint">Tap to add an atom. Drag from an atom to bond a new one. Tap an atom to add to it, or to change it to the chosen element. Tap a bond to make it double.</p>' + fullBtn('drawing') + '</div>' +
        '<p class="mo-now"></p>' +
      '</section>' +
      '<section class="mo-3d" aria-label="3D model">' +
        '<div class="mo-bar"><div class="mo-seg" data-g="look" role="radiogroup" aria-label="Model"><button type="button" role="radio" data-v="ball" aria-checked="true">Ball and stick</button><button type="button" role="radio" data-v="space" aria-checked="false">Space filling</button></div>' +
        '<div class="mo-seg" data-g="spin" role="radiogroup" aria-label="Spin"><button type="button" role="radio" data-v="1" aria-checked="true">Spin</button><button type="button" role="radio" data-v="0" aria-checked="false">Still</button></div></div>' +
        '<div class="mo-stage"><canvas class="mo-cv" aria-label="3D model: drag to turn it, pinch or scroll to zoom"></canvas>' + fullBtn('3D model') + '</div>' +
        '<p class="mo-key"></p>' +
      '</section>' +
      '<div class="mo-out" aria-live="polite"></div>' +
    '</div>' +
  '</div>');
  document.title = 'Structures · Apps';
  PL.frame({ app: app, key: 'apps:molecules', ownTitle: true, main: [box], root: ROOT, up: ROOT, site: SITE, foots: ' ', mainCls: 'W' });
  var logo = document.querySelector('#logo'); if (logo) logo.remove();

  var input = $('#mo-in', box), msg = $('.mo-msg', box), out = $('.mo-out', box), svg = $('.mo-svgb', box), boardEl = $('.mo-board', box), hint = $('.mo-hint', box);
  var tool = { el: 'C', o: 1, mode: 'draw' }, M = CH.mol(), undo = [], typedName = null;

  // ------------------------------------------------------------------ the bars of choices
  box.addEventListener('click', function (e) {
    var fs = e.target.closest('[data-full]');
    if (fs) { var part = fs.closest('.mo-draw, .mo-3d, figure'); setFull(part === full ? null : part); return; }
    if (e.target.closest('[data-dice]')) { roll(); return; }
    var b = e.target.closest('.mo-seg button');
    if (b) {
      var g = b.parentNode, k = g.getAttribute('data-g'), v = b.getAttribute('data-v');
      $$('button', g).forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
      if (k === 'el') { tool.el = v; if (tool.mode !== 'draw') pick('mode', 'draw'); }
      else if (k === 'o') { tool.o = +v; if (tool.mode !== 'draw') pick('mode', 'draw'); }
      else if (k === 'mode') tool.mode = v;
      else if (k === 'look') view.look(v);
      else if (k === 'spin') view.spin(v === '1');
      else if (k === 'tab') { lay.setAttribute('data-tab', v); window.dispatchEvent(new Event('resize')); }
      return;
    }
    var w = e.target.closest('.mo-w');
    if (w && w.hasAttribute('data-q')) { input.value = w.getAttribute('data-q'); show(input.value); return; }
    if (w && w.getAttribute('data-a') === 'save') { savePicture(w); return; }
    if (w && w.getAttribute('data-a') === 'undo') { back(); return; }
    if (w && w.getAttribute('data-a') === 'clear') { keep(); M = CH.mol(); done(); return; }
    if (w && w.getAttribute('data-a') === 'tidy') { if (M.atoms.length) { keep(); M = fit(CH.layout(M)); changed(); } return; }
    var c = e.target.closest('[data-pick]');
    if (c) {
      var it = picks[+c.getAttribute('data-pick')]; if (!it) return;
      input.value = it.name; address(it.name);
      $$('[data-pick]', msg).forEach(function (x) { x.classList.toggle('on', x === c); });
      open(it);
      answers();
    }
  });
  // full screen: the part covers the page, and the browser's own bars go too where it allows that (an iPhone doesn't)
  var full = null;
  function native() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function setFull(part) {
    if (full) full.classList.remove('mo-full');
    full = part;
    document.documentElement.classList.toggle('mo-fulled', !!full);
    $$('[data-full]', box).forEach(function (b) { b.title = full && full.contains(b) ? 'Exit full screen' : 'Full screen'; });
    if (full) {
      full.classList.add('mo-full');
      var ask = full.requestFullscreen || full.webkitRequestFullscreen;
      if (ask) try { var p = ask.call(full); if (p && p.catch) p.catch(function () {}); } catch (e) { /* covering the page is enough */ }
    } else if (native()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    window.dispatchEvent(new Event('resize'));
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) {
    document.addEventListener(n, function () { if (!native() && full) setFull(null); else window.dispatchEvent(new Event('resize')); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && full) setFull(null); });

  // the dice: a giant structure, a simple molecule or anything from the library, but not the one on show
  var bag = null, GIANTS = ['sodium chloride', 'magnesium oxide', 'potassium bromide', 'calcium fluoride', 'lithium oxide', 'magnesium chloride', 'aluminium oxide', 'calcium carbonate', 'sodium hydroxide', 'copper(II) sulfate', 'zinc sulfide', 'diamond', 'graphite', 'graphene', 'silicon dioxide', 'silicon', 'buckminsterfullerene', 'carbon nanotube', 'sulfur', 'copper', 'iron', 'magnesium', 'aluminium', 'sodium', 'gold', 'steel', 'brass', 'bronze'];
  function roll() {
    if (!bag) { var lib = CH.library(); bag = Object.keys(lib).map(function (k) { return lib[k].name; }); }
    var n, from, way = Math.random(), easy = way < .7; do {   // most of the library is long names, so it gets fewer goes
      from = way < .4 ? GIANTS : bag; n = from[Math.floor(Math.random() * from.length)]; } while (n === input.value || (easy && from === bag && (n.length > 15 || /di|\d,/.test(n))));
    input.value = n; show(n);
  }
  function open(it) { if (it.m) load(it.m, it.name, true); else { var r = CH.find(it.name); if (r && r.kind === 'info') noStructure(r); } }
  function address(q) { history.replaceState(null, '', '#' + encodeURIComponent(q)); remember({ q: q }); }
  function remember(v) { try { localStorage.setItem('mo-last', JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function narrow() { return window.matchMedia('(max-width: 959px)').matches; }
  // on a phone, show the answer to what was just typed, and put the keyboard away
  function answers() { if (narrow()) { input.blur(); tab('out'); } }
  function tab(v) { var b = $('.mo-tabs button[data-v="' + v + '"]', box); if (lay.getAttribute('data-tab') !== v) b.click(); }
  function back() { if (!undo.length) return; M = JSON.parse(undo.pop()); done(); }
  function pick(g, v) { tool[g] = v; $$('.mo-seg[data-g="' + g + '"] button', box).forEach(function (x) { x.setAttribute('aria-checked', String(x.getAttribute('data-v') === v)); }); }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && (document.activeElement !== input || !input.value) && undo.length) { e.preventDefault(); back(); }
  });

  // ------------------------------------------------------------------ typing a name or formula
  var picks = [];
  $('.mo-q', box).addEventListener('submit', function (e) { e.preventDefault(); if (input.value.trim()) { show(input.value); answers(); } });
  function say(h, bad) { msg.innerHTML = h || ''; msg.classList.toggle('bad', !!bad); fitPage(); }
  function show(q) {
    q = String(q || '').trim(); if (!q) return;
    address(q);
    var r; try { r = CH.find(q); } catch (e) { r = { kind: 'none' }; }
    picks = [];
    if (!r || r.kind === 'none') {
      say('I don’t know “' + esc(q) + '”. ' + (r && r.why ? esc(r.why) + '.' : 'Try a name like propan-1-ol or copper, a formula like C3H8O or NaCl, or draw a molecule.'), true);
      keep(); M = CH.mol(); typedName = null; draw(); view.set(null); $('.mo-now', box).textContent = '';
      out.innerHTML = '<p class="mo-fam">Nothing to show for that.</p>';
      return;
    }
    if (r.kind === 'many') {
      picks = r.list;
      var lead = r.why === 'formula' ? sub(CH.text(r.f)) + ' could be any of these: ' : r.why === 'family' ? cap(r.fam) + 's' + (CH.GENERAL[r.fam] ? ', ' + CH.GENERAL[r.fam] : '') + ': ' : r.why === 'which' ? 'Which one? ' : 'Did you mean ';
      say(lead + r.list.map(function (x, i) { return '<button type="button" class="mo-w' + (i ? '' : ' on') + '" data-pick="' + i + '">' + esc(x.name) + '</button>'; }).join(', ') + (r.why === 'typo' || r.why === 'name' ? '?' : ''));
      open(r.list[0]);
      return;
    }
    if (r.kind === 'info') { say(r.note ? esc(r.note) : ''); noStructure(r); return; }
    if (r.kind === 'formula') { say(''); noStructure({ title: '', fText: q, f: r.f, text: 'I can’t work out a structure from this formula alone. Try its name, or draw it.' }); return; }
    say(r.note ? esc(r.note) : '');
    load(r.m, r.name || null, true);
  }
  // a typed molecule goes on the board, laid out neatly
  function load(m, name, keepMsg) {
    if (!keepMsg) say('');
    keep();
    M = fit(CH.layout(CH.tidy(m)));
    typedName = name;
    changed();
  }

  // ------------------------------------------------------------------ the drawing board
  var U = 46, ox = 0, oy = 0, W = 600, Hh = 400;
  function size() { var r = boardEl.getBoundingClientRect(); W = Math.max(200, r.width); Hh = Math.max(200, r.height); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); }
  // centre a molecule on the board, at a size that fits
  function fit(m) {
    size();
    if (!m.atoms.length) return m;
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    m.atoms.forEach(function (a) { x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); });
    var pad = m.folded ? 40 : 80;
    U = Math.max(m.folded ? 8 : 14, Math.min(full ? 110 : 62, (W - pad) / Math.max(1, x1 - x0), (Hh - pad) / Math.max(1, y1 - y0)));
    ox = W / 2 - (x0 + x1) / 2 * U; oy = Hh / 2 - (y0 + y1) / 2 * U;
    return m;
  }
  function keep() { undo.push(JSON.stringify(M)); if (undo.length > 60) undo.shift(); }
  function px(a) { return [ox + a.x * U, oy + a.y * U]; }
  function toU(e) { var r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left - ox) / U, y: (e.clientY - r.top - oy) / U }; }
  function atomAt(p, not) {
    var best = -1, bd = .36;
    M.atoms.forEach(function (a, i) { var d = Math.hypot(a.x - p.x, a.y - p.y); if (i !== not && d < bd) { bd = d; best = i; } });
    return best;
  }
  function bondAt(p) {
    var best = -1, bd = .2;
    M.bonds.forEach(function (b, i) {
      var A = M.atoms[b.a], B = M.atoms[b.b], dx = B.x - A.x, dy = B.y - A.y, L = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / L)), d = Math.hypot(A.x + dx * t - p.x, A.y + dy * t - p.y);
      if (t > .15 && t < .85 && d < bd) { bd = d; best = i; }
    });
    return best;
  }
  // the way to grow a new atom from atom i: a zigzag at 120°, into the most open space
  function freeDir(i) {
    var a = M.atoms[i], n = CH.nbrs(M)[i], used = n.map(function (x) { var b = M.atoms[x.to]; return Math.atan2(b.y - a.y, b.x - a.x); });
    if (!used.length) return -Math.PI / 6;
    var cands = [];
    if (used.length === 1) cands = [used[0] + 2 * Math.PI / 3, used[0] - 2 * Math.PI / 3];
    else for (var k = 0; k < 12; k++) cands.push(k * Math.PI / 6);
    var best = cands[0], bs = -1;
    cands.forEach(function (c) {
      var x = a.x + Math.cos(c), y = a.y + Math.sin(c), s = Infinity;
      M.atoms.forEach(function (b, j) { if (j !== i) s = Math.min(s, Math.hypot(b.x - x, b.y - y)); });
      used.forEach(function (u) { var d = Math.abs(((c - u) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); s = Math.min(s, d * 1.2 + .3); });
      if (s > bs + 1e-6) { bs = s; best = c; }
    });
    return best;
  }
  function snapEnd(from, p) {
    var a = M.atoms[from], ang = Math.atan2(p.y - a.y, p.x - a.x), st = Math.PI / 6;
    ang = Math.round(ang / st) * st;
    return { x: a.x + Math.cos(ang), y: a.y + Math.sin(ang) };
  }
  function addRing(at, p, arom) {
    var cx, cy, start;
    if (at >= 0) { var d = freeDir(at), A = M.atoms[at]; cx = A.x + Math.cos(d) * 2; cy = A.y + Math.sin(d) * 2; start = d + Math.PI; }
    else { cx = p.x; cy = p.y; start = -Math.PI / 2; }
    var ids = [];
    for (var k = 0; k < 6; k++) { var ang = start + k * Math.PI / 3; ids.push(CH.add(M, 'C', { x: cx + Math.cos(ang), y: cy + Math.sin(ang) })); }
    ids.forEach(function (id, k) { CH.bond(M, id, ids[(k + 1) % 6], arom && k % 2 === 0 ? 2 : 1); });
    if (at >= 0) CH.bond(M, at, ids[0], 1);
  }
  function removeAtom(i) {
    M.bonds = M.bonds.filter(function (b) { return b.a !== i && b.b !== i; }).map(function (b) { return { a: b.a > i ? b.a - 1 : b.a, b: b.b > i ? b.b - 1 : b.b, o: b.o }; });
    M.atoms.splice(i, 1);
  }

  var drag = null;
  svg.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    svg.setPointerCapture(e.pointerId);
    $('.mo-warn', box).textContent = '';
    var p = toU(e);
    drag = { p: p, atom: atomAt(p), moved: false, end: null };
    drag.bond = drag.atom < 0 ? bondAt(p) : -1;
  });
  svg.addEventListener('pointermove', function (e) {
    var p = toU(e);
    hover = atomAt(p);
    if (!drag) { draw(); return; }
    if (!drag.moved && Math.hypot(p.x - drag.p.x, p.y - drag.p.y) > .3) drag.moved = true;
    if (drag.moved && tool.mode === 'draw') {
      var tgt = atomAt(p, drag.atom);
      if (drag.atom >= 0) drag.end = tgt >= 0 ? { x: M.atoms[tgt].x, y: M.atoms[tgt].y, to: tgt } : snapEnd(drag.atom, p);
      else drag.end = tgt >= 0 ? { x: M.atoms[tgt].x, y: M.atoms[tgt].y, to: tgt } : p;
      draw();
    }
  });
  svg.addEventListener('pointerleave', function () { if (!drag) { hover = -1; draw(); } });
  svg.addEventListener('pointercancel', function () { drag = null; draw(); });
  // the most bonds an atom can be given by hand (a halogen makes one)
  function most(el) { var v = CH.VALENCE[el]; return !v ? 99 : /^(F|Cl|Br|I)$/.test(el) ? 1 : v[v.length - 1]; }
  function bondsOn(m, i) { var s = 0; m.bonds.forEach(function (b) { if (b.a === i || b.b === i) s += b.o; }); return s; }
  function tooFull(m) { return m.atoms.map(function (a, i) { return i; }).filter(function (i) { return !m.atoms[i].q && bondsOn(m, i) > most(m.atoms[i].el); }); }
  // an edit that gives an atom too many bonds is taken back, with the reason
  function commit() {
    var bad = tooFull(M), was = JSON.parse(undo[undo.length - 1]);
    if (bad.length > tooFull(was).length) {
      var el = M.atoms[bad[bad.length - 1]].el, n = most(el);
      M = JSON.parse(undo.pop()); draw();
      // on the board, so nothing moves under the finger
      $('.mo-warn', box).textContent = cap(CH.NAMES[el] || el) + ' can only make ' + n + ' bond' + (n > 1 ? 's' : '') + '.';
      return;
    }
    done();
  }
  function grow(i) { var a = M.atoms[i], ang = freeDir(i), n = CH.add(M, tool.el, { x: a.x + Math.cos(ang), y: a.y + Math.sin(ang) }); CH.bond(M, i, n, tool.o); }
  // would atom i have room for its bonds if it became this element?
  function fitsAs(i, el) { return bondsOn(M, i) <= most(el); }
  svg.addEventListener('pointerup', function (e) {
    if (!drag) return;
    var d = drag; drag = null;
    var p = toU(e);
    if (tool.mode === 'erase') {
      if (d.atom >= 0) { keep(); removeAtom(d.atom); done(); }
      else if (d.bond >= 0) { keep(); M.bonds.splice(d.bond, 1); done(); }
      else draw();
      return;
    }
    if (tool.mode === 'ring' || tool.mode === 'benzene') { keep(); addRing(d.atom, d.p, tool.mode === 'benzene'); commit(); return; }
    if (!d.moved) {
      keep();
      if (d.atom >= 0) {
        var a = M.atoms[d.atom];
        // H (and anything that wouldn't fit there) is added on; otherwise a different element replaces the atom
        if (a.el !== tool.el && tool.el !== 'H' && fitsAs(d.atom, tool.el)) a.el = tool.el;
        else grow(d.atom);
      } else if (d.bond >= 0) {
        var b = M.bonds[d.bond], was = b.o;
        b.o = tool.o !== 1 && b.o !== tool.o ? tool.o : b.o % 3 + 1;
        if (was > 1 && tooFull(M).length) b.o = 1;   // round the cycle, back to single
      } else CH.add(M, tool.el, { x: p.x, y: p.y });
      commit();
      return;
    }
    if (!d.end) { draw(); return; }
    keep();
    var from = d.atom >= 0 ? d.atom : CH.add(M, tool.el, { x: d.p.x, y: d.p.y });
    var to = d.end.to != null ? d.end.to : CH.add(M, tool.el, { x: d.end.x, y: d.end.y });
    if (from !== to) CH.bond(M, from, to, tool.o);
    commit();
  });
  function done() {
    typedName = null; say(''); picks = [];
    input.value = ''; history.replaceState(null, '', location.pathname);
    remember({ m: M });
    changed();
  }

  var hover = -1, dia = $('.mo-dia', box);
  // the flat diagram of a giant structure, until something is drawn
  function showDia(h) { if (!h && dia.hidden) return; dia.innerHTML = h; dia.hidden = !h; }
  function draw() {
    size();
    var h = '', m = M, bad = {};
    CH.overfull(m).forEach(function (i) { bad[i] = 1; });
    var lab = m.atoms.map(function (a, i) { return a.el !== 'C' || !CH.nbrs(m)[i].length; });
    m.bonds.forEach(function (b) { h += bondSvg(px(m.atoms[b.a]), px(m.atoms[b.b]), b.o, lab[b.a] ? U * .3 : 0, lab[b.b] ? U * .3 : 0, Math.max(2.5, U * .08), ''); });
    if (drag && drag.end && tool.mode === 'draw') {
      var s = drag.atom >= 0 ? px(M.atoms[drag.atom]) : [ox + drag.p.x * U, oy + drag.p.y * U];
      h += bondSvg(s, [ox + drag.end.x * U, oy + drag.end.y * U], tool.o, 0, 0, Math.max(2.5, U * .08), ' mo-ghost');
    }
    m.atoms.forEach(function (a, i) {
      var p = px(a), hc = CH.hOf(m, i), c = bad[i] ? ' bad' : '';
      if (i === hover) h += '<circle class="mo-hov" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (U * .36) + '"/>';
      if (!lab[i]) { h += '<circle class="mo-dot' + c + '" cx="' + p[0] + '" cy="' + p[1] + '" r="' + Math.max(3, U * .07) + '"/>'; return; }
      h += label(p, a.el, hc, U * .42, c, leftH(m, i));
    });
    svg.innerHTML = h;
    if (M.atoms.length || (drag && drag.moved)) showDia('');
    hint.hidden = !!M.atoms.length || !dia.hidden;
  }
  // a label like OH or NH2 reads HO when the bond comes in from the right
  function leftH(m, i) { var n = CH.nbrs(m)[i], sx = 0; n.forEach(function (x) { sx += m.atoms[x.to].x - m.atoms[i].x; }); return n.length === 1 && sx > .3; }
  function label(p, e, hc, fs, cls, left) {
    var we = fs * (e.length > 1 ? 1.02 : e === 'I' ? .3 : .66), d = fs * .25;
    var hs = hc ? 'H' + (hc > 1 ? '<tspan dy="' + d + '" font-size="' + fs * .7 + '">' + hc + '</tspan>' : '') : '';
    var back = hc > 1 ? ' dy="' + (-d) + '"' : '';
    var t = !hc ? '<tspan>' + e + '</tspan>' : left ? hs + '<tspan' + back + '>' + e + '</tspan>' : e + hs;
    var x = !hc ? p[0] : left ? p[0] + we / 2 : p[0] - we / 2, anchor = !hc ? 'middle' : left ? 'end' : 'start';
    return '<text class="mo-l' + cls + '" x="' + x + '" y="' + p[1] + '" font-size="' + fs + '" text-anchor="' + anchor + '" dominant-baseline="central">' + t + '</text>';
  }
  function bondSvg(a, b, o, ta, tb, gapPx, cls, inner) {
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    var A = [a[0] + ux * ta, a[1] + uy * ta], B = [b[0] - ux * tb, b[1] - uy * tb], s = '';
    function ln(p, q, k) { return '<line class="mo-b' + cls + '" x1="' + (p[0] + nx * k) + '" y1="' + (p[1] + ny * k) + '" x2="' + (q[0] + nx * k) + '" y2="' + (q[1] + ny * k) + '"/>'; }
    if (o === 1) s = ln(A, B, 0);
    else if (o === 2 && inner) { var sh = L * .14; s = ln(A, B, 0) + ln([A[0] + ux * sh, A[1] + uy * sh], [B[0] - ux * sh, B[1] - uy * sh], gapPx * 2 * inner); }
    else if (o === 2) s = ln(A, B, -gapPx) + ln(A, B, gapPx);
    else s = ln(A, B, -gapPx * 1.6) + ln(A, B, 0) + ln(A, B, gapPx * 1.6);
    return s;
  }
  // on a computer the page fills the window and doesn't scroll: the board, model and formulas share what's left
  var lay = $('.mo-lay', box);
  function fitPage() {
    var top = lay.getBoundingClientRect().top + window.scrollY, foot = document.querySelector('.pl-foot'), page = document.getElementById('page');
    var below = (foot ? foot.offsetHeight : 0) + (page ? parseFloat(getComputedStyle(page).paddingBottom) || 0 : 0);
    var h = Math.max(220, Math.floor(window.innerHeight - top - below - 2));
    lay.style.setProperty('--lay-h', h + 'px');
  }
  window.addEventListener('resize', function () { var w0 = W, h0 = Hh; fitPage(); size(); if (Math.abs(W - w0) > 2 || Math.abs(Hh - h0) > 2) { M = fit(M); draw(); } });

  // ------------------------------------------------------------------ the formulas
  var timer = 0;
  function changed() { draw(); clearTimeout(timer); timer = setTimeout(analyse, 60); }
  // something with no molecule to draw: ions, ionic compounds, giant structures, or a formula I can't build
  function noStructure(r) {
    keep(); M = CH.mol(); typedName = null;
    var s = r.st ? ST.build(r.st) : null;
    showDia(s ? s.diagram : ''); draw(); view.set(s && s.model);
    var f = r.f, rows = [], charged = r.charge || '';
    $('.mo-now', box).textContent = r.title || r.fText || '';
    if (r.fText) rows.push(['Formula', sub(r.fText) + charged]);
    if (f && !charged) {
      var ordr = typedOrder(r.fText, f), emp = CH.empirical(f), mr = CH.mr(f), single = Object.keys(f).length === 1;
      if (!single && !/[(·.]/.test(r.fText)) rows.push(['Empirical formula', sub(CH.text(emp, ordr))]);
      rows.push([single ? (f[Object.keys(f)[0]] > 1 ? 'Relative formula mass, M<sub>r</sub>' : 'Relative atomic mass, A<sub>r</sub>') : 'Relative formula mass, M<sub>r</sub>', mr == null ? 'Not known' : fmt(mr)]);
      if (!single) rows.push(['By mass', bymass(f)]);
    }
    out.innerHTML = '<h2 class="mo-name">' + (r.title ? esc(r.title) : sub(r.fText)) + '</h2>' + (s && s.type ? '<p class="mo-fam">' + s.type + '</p>' : '') + '<p class="mo-fam' + (s && s.type ? ' soft' : '') + '">' + esc(r.text).replace(/([A-Za-z)])(\d+)/g, '$1<sub>$2</sub>').replace(/([A-Za-z\)])<sub>(\d+)<\/sub>([+⁺\-])/g, '$1<sub>$2</sub>$3') + '</p>' + (rows.length ? table(rows) : '') + (s && s.props.length + s.extra.length ? table(s.props.concat(s.extra), 1) : '');
  }
  function typedOrder(s, f) { var o = []; (s.match(/[A-Z][a-z]?/g) || []).forEach(function (e) { if (o.indexOf(e) < 0 && f[e]) o.push(e); }); return o; }
  function fmt(v) { return String(v).replace(/\.0$/, ''); }
  function bymass(c) { return CH.share(c).map(function (x) { return esc(x.el) + ' ' + (Math.round(x.pc * 10) / 10) + '%'; }).join(', '); }
  function table(rows, words) { return '<dl class="mo-t' + (words ? ' mo-p' : '') + '">' + rows.map(function (r) { return '<div class="mo-r"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function analyse() {
    var now = $('.mo-now', box);
    if (!M.atoms.length) { now.textContent = ''; out.innerHTML = '<p class="mo-fam">Draw a molecule, or type its name or formula.</p>'; view.set(null); return; }
    var t = CH.tidy(M), c = CH.counts(t), emp = CH.empirical(c), bad = CH.overfull(M), np = CH.parts(t).length;
    var name = bad.length ? null : (CH.nameOf(t) || typedName), fam = bad.length ? [] : CH.family(t);
    var cond = bad.length ? null : CH.condensed(t), mr = CH.mr(c);
    var warn = bad.map(function (i) { var e = M.atoms[i].el, v = CH.VALENCE[e]; return cap(CH.NAMES[e] || e) + ' can only make ' + v[v.length - 1] + ' bond' + (v[v.length - 1] > 1 ? 's' : ''); });
    warn = warn.filter(function (w, i) { return warn.indexOf(w) === i; });
    var h = '<h2 class="mo-name">' + (name ? esc(cap(name)) : '<span class="soft">' + (bad.length ? 'Not a real molecule yet' : 'No name I know') + '</span>') + '</h2>';
    if (warn.length) h += '<p class="mo-fam bad">' + esc(warn.join('. ')) + '.</p>';
    if (np > 1) h += '<p class="mo-fam">These are ' + np + ' separate molecules. The formulas are for all of them together.</p>';
    if (fam.length) h += '<p class="mo-fam">' + fam.map(function (f) { return cap(f) + (CH.GENERAL[f] && fam.length === 1 && CH.fitsGeneral(f, c) ? ' <span class="soft">(general formula ' + CH.GENERAL[f] + ')</span>' : ''); }).join(', ') + '</p>';
    var rows = [['Molecular formula', sub(CH.text(c, t))], ['Empirical formula', sub(CH.text(emp, t))]];
    rows.push(['Structural formula', cond ? sub(cond).replace(/=/g, '<span class="mo-eq">=</span>') : '<span class="soft">' + (np > 1 ? 'Draw one molecule at a time' : CH.parts(t).length && /C/.test(CH.text(c)) && CH.rings(t).length ? 'Not written for rings: see the skeletal formula' : 'The same as its molecular formula') + '</span>']);
    now.innerHTML = (name ? esc(cap(name)) + ', ' : '') + sub(CH.text(c, t));
    h += table(rows);
    if (!bad.length) {
      var heavy = t.atoms.length;
      h += '<div class="mo-pics"><figure><figcaption>Displayed formula <button type="button" class="mo-w" data-a="save">Save picture</button>' + fullBtn('displayed formula') + '</figcaption>' + picture(CH.displayed(t), 'displayed') + '</figure>' +
        (heavy > 1 && c.C ? '<figure><figcaption>Skeletal formula <button type="button" class="mo-w" data-a="save">Save picture</button>' + fullBtn('skeletal formula') + '</figcaption>' + picture(CH.layout(t), 'skeletal') + '</figure>' : '') + '</div>';
    }
    h += table([['Relative formula mass, M<sub>r</sub>', mr == null ? 'Not known' : fmt(mr)], ['By mass', bymass(c)]]);
    if (!bad.length && np === 1) h += table([['Structure', ST.SIMPLE[0]]].concat(mr > 300 && c.C > 20 ? [['Melting point', 'Higher than for small molecules. The forces between molecules this long add up.'], ST.SIMPLE[1][1]] : ST.SIMPLE[1]), 1);
    out.innerHTML = h;
    view.set(bad.length ? null : CH.build3d(t));
  }
  // a molecule as an SVG picture, every atom shown (displayed) or carbons as corners (skeletal)
  function picture(m, kind) {
    if (!m.atoms.length) return '';
    var S = kind === 'displayed' ? (m.spaced ? 34 : 44) : 40, pad = 26, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    // skeletal: flip so it reads the usual way up
    m.atoms.forEach(function (a) { x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); });
    var w = (x1 - x0) * S + pad * 2, hh = (y1 - y0) * S + pad * 2;
    function P(a) { return [(a.x - x0) * S + pad, (a.y - y0) * S + pad]; }
    var n = CH.nbrs(m), ringAtoms = {}, rs = kind === 'skeletal' ? CH.rings(m) : [];
    rs.forEach(function (r, k) { if (!r.fused) r.forEach(function (a) { ringAtoms[a] = k; }); });
    var show = m.atoms.map(function (a, i) { return kind === 'displayed' || a.el !== 'C' || !n[i].length; });
    var s = '';
    m.bonds.forEach(function (b) {
      var inner = 0;
      if (kind === 'skeletal' && b.o === 2 && ringAtoms[b.a] != null && ringAtoms[b.a] === ringAtoms[b.b]) {
        var r = rs[ringAtoms[b.a]], cx = 0, cy = 0; r.forEach(function (a) { cx += m.atoms[a].x; cy += m.atoms[a].y; }); cx /= r.length; cy /= r.length;
        var A = m.atoms[b.a], B = m.atoms[b.b], side = (B.x - A.x) * (cy - A.y) - (B.y - A.y) * (cx - A.x);
        inner = side > 0 ? 1 : -1;
      }
      s += bondSvg(P(m.atoms[b.a]), P(m.atoms[b.b]), b.o, show[b.a] ? 12 : 0, show[b.b] ? 12 : 0, 3, '', inner);
    });
    m.atoms.forEach(function (a, i) { if (show[i]) s += label(P(a), a.el, kind === 'displayed' ? 0 : CH.hOf(m, i), 17, '', leftH(m, i)); });
    // a long one keeps a size you can read, and scrolls sideways in its own box
    var wide = kind === 'displayed' && w > 760;
    return (wide ? '<div class="mo-wide" tabindex="0" role="group" aria-label="Displayed formula, scrolls sideways">' : '') + '<svg class="mo-pic" viewBox="0 0 ' + w + ' ' + hh + '" width="' + w + '" height="' + hh + '" role="img" aria-label="' + kind + ' formula">' + s + '</svg>' + (wide ? '</div>' : '');
  }

  // the picture as a PNG file: black on white whatever the theme, at three times the size
  function savePicture(btn) {
    var fig = btn.closest('figure'), svg0 = $('.mo-pic', fig), w = +svg0.getAttribute('width'), h = +svg0.getAttribute('height');
    var xml = new XMLSerializer().serializeToString(svg0).replace('<svg', '<svg style="font:500 17px Arial,sans-serif"')
      .replace(/<line /g, '<line stroke="#000" stroke-width="1.8" stroke-linecap="round" ');
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'), x = c.getContext('2d'), k = Math.min(3, 16000 / w); c.width = Math.round(w * k); c.height = Math.round(h * k);
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      var a = document.createElement('a'), name = ($('.mo-name', out).textContent || 'molecule').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      a.href = c.toDataURL('image/png'); a.download = name + '-' + (/Skeletal/.test(fig.textContent) ? 'skeletal' : 'displayed') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }

  // ------------------------------------------------------------------ the 3D model
  var COL = { H: '#f1f1f1', C: '#3c3c3c', N: '#3b5bdb', O: '#e03131', F: '#8fd14f', Cl: '#2f9e44', Br: '#a0522d', I: '#7048e8', S: '#f2c200', P: '#f08c00', B: '#f4a7a7', Si: '#c8a165' };
  Object.keys(ST.COL).forEach(function (e) { COL[e] = COL[e] || ST.COL[e]; });
  var VDW = { H: 1.1, C: 1.7, N: 1.55, O: 1.52, F: 1.47, Cl: 1.75, Br: 1.85, I: 1.98, S: 1.8, P: 1.8, B: 1.92, Si: 2.1 };
  function mulI() { var a = .45, c = Math.cos(a), s = Math.sin(a), b = -.5, d = Math.cos(b), e = Math.sin(b); return [[d, 0, e], [s * e, c, -s * d], [-c * e, s, c * d]]; }
  var view = (function () {
    var cv = $('.mo-cv', box), stage = $('.mo-stage', box), ctx = cv.getContext('2d'), key = $('.mo-key', box);
    var model = null, bits = [], R = mulI(), zoom = 1, look = 'ball', spin = true, raf = 0, last = 0, grab = null, pts = {};
    function mul(A, B) { var C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) for (var k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j]; return C; }
    function rx(a) { var c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }
    function ry(a) { var c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }
    function shade(hex, k) {
      var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
      function f(v) { return Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); }
      return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
    }
    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(50, t - last) : 16; last = t;
      if (spin && !grab && model) R = mul(ry(dt * .0005), R);
      if (bits.length) fly(dt);
      paint();
      if ((spin || bits.length) && model && !document.hidden && stage.isConnected) raf = requestAnimationFrame(frame);
    }
    // delocalised electrons: each wanders through the structure, turning back at its edges
    function free() {
      bits = []; if (!model || !model.free) return;
      var f = model.free, lim = [0, 0, 0]; model.atoms.forEach(function (a) { lim = [Math.max(lim[0], Math.abs(a.x)), Math.max(lim[1], Math.abs(a.y)), Math.max(lim[2], Math.abs(a.z))]; });
      for (var i = 0; i < f.n; i++) {
        var p = [0, 1, 2].map(function (k) { return (Math.random() * 2 - 1) * lim[k]; }), v = [0, 1, 2].map(function () { return (Math.random() - .5) * .004; });
        if (f.planes) { p[1] = f.planes[i % f.planes.length]; v[1] = 0; p[0] *= .75; p[2] *= .75; }
        bits.push({ p: p, v: v, lim: f.planes ? [lim[0] * .75, 9, lim[2] * .75] : lim });
      }
    }
    function fly(dt) { bits.forEach(function (b) { for (var k = 0; k < 3; k++) { b.p[k] += b.v[k] * dt; if (Math.abs(b.p[k]) > b.lim[k]) b.v[k] = -Math.abs(b.v[k]) * (b.p[k] > 0 ? 1 : -1); } }); }
    function go() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function paint() {
      var dpr = window.devicePixelRatio || 1, w = stage.clientWidth, h = stage.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!model) return;
      var A = model.atoms, ext = 1;
      A.forEach(function (a) { ext = Math.max(ext, Math.hypot(a.x, a.y, a.z) + (look === 'space' ? a.vr || VDW[a.el] || 1.8 : a.r || .5)); });
      var S = Math.min(w, h) / 2 / ext * .92 * zoom, cx = w / 2, cy = h / 2, D = ext * 4;
      function at3(a) {
        var x = R[0][0] * a.x + R[0][1] * a.y + R[0][2] * a.z, y = R[1][0] * a.x + R[1][1] * a.y + R[1][2] * a.z, z = R[2][0] * a.x + R[2][1] * a.y + R[2][2] * a.z;
        var f = D / (D - z);
        return { x: cx + x * S * f, y: cy + y * S * f, z: z, f: f };
      }
      var P = A.map(at3);
      var items = [], dark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() === '#000';
      A.forEach(function (a, i) {
        var r = (look === 'space' ? (a.vr || VDW[a.el] || 1.8) : a.r || (a.el === 'H' ? .24 : .36)) * S * P[i].f;
        items.push({ z: P[i].z, f: function () {
          var c = a.el === 'C' && dark ? '#707070' : a.c || COL[a.el] || '#c070c0', p = P[i], g = ctx.createRadialGradient(p.x - r * .35, p.y - r * .4, r * .1, p.x, p.y, r);
          g.addColorStop(0, shade(c, .55)); g.addColorStop(.45, c); g.addColorStop(1, shade(c, -.45));
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
          if (a.el === 'H' && !dark) { ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); }
          if (a.lab && r > 11) { ctx.fillStyle = a.el === 'H' ? '#000' : '#fff'; ctx.font = '500 ' + Math.min(20, r * .8) + 'px Inter Tight, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(a.lab, p.x, p.y); }
        } });
      });
      bits.forEach(function (b) {
        var p = at3({ x: b.p[0], y: b.p[1], z: b.p[2] });
        items.push({ z: p.z, f: function () { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, model.free.r * S * p.f), 0, 2 * Math.PI); ctx.fillStyle = '#1c7ed6'; ctx.fill(); } });
      });
      if (look === 'ball') model.bonds.forEach(function (b) {
        if (b.k === 'line') {   // between ions: only a line to show the lattice, not a bond
          var e = P[b.a], g2 = P[b.b];
          items.push({ z: (e.z + g2.z) / 2 - .3, f: function () { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(g2.x, g2.y); ctx.lineWidth = 1.2; ctx.strokeStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.35)'; ctx.stroke(); } });
          return;
        }
        var p = P[b.a], q = P[b.b], dx = q.x - p.x, dy = q.y - p.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        var w0 = .13 * S * (p.f + q.f) / 2, offs = b.o === 1 ? [0] : b.o === 2 ? [-1, 1] : [-1.7, 0, 1.7], ww = b.o === 1 ? w0 : w0 * .62;
        [[p, b.a, 0, .5], [q, b.b, .5, 1]].forEach(function (half) {
          var c = A[half[1]].el === 'C' && dark ? '#707070' : A[half[1]].c || COL[A[half[1]].el] || '#c070c0', z = p.z + (q.z - p.z) * (half[2] + half[3]) / 2;
          items.push({ z: z - .3, f: function () {
            offs.forEach(function (o) {
              var ox2 = nx * o * ww * 1.1, oy2 = ny * o * ww * 1.1;
              var x1 = p.x + dx * half[2] + ox2, y1 = p.y + dy * half[2] + oy2, x2 = p.x + dx * half[3] + ox2, y2 = p.y + dy * half[3] + oy2;
              ctx.lineCap = 'butt';
              ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = ww + 1.5; ctx.strokeStyle = shade(c, -.5); ctx.stroke();
              ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = ww; ctx.strokeStyle = shade(c, .1); ctx.stroke();
            });
          } });
        });
      });
      items.sort(function (a, b) { return a.z - b.z; }).forEach(function (it) { it.f(); });
    }
    // turning it: drag; zooming: wheel or two fingers
    cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; grab = { d: dist() }; });
    cv.addEventListener('pointermove', function (e) {
      var p = pts[e.pointerId]; if (!p || !grab) return;
      var ids = Object.keys(pts);
      if (ids.length === 1) { R = mul(mul(ry((e.clientX - p.x) * .01), rx(-(e.clientY - p.y) * .01)), R); }
      p.x = e.clientX; p.y = e.clientY;
      if (ids.length === 2) { var d = dist(); if (grab.d) zoom = Math.max(.4, Math.min(4, zoom * d / grab.d)); grab.d = d; }
      paint();
    });
    function dist() { var k = Object.keys(pts); return k.length === 2 ? Math.hypot(pts[k[0]].x - pts[k[1]].x, pts[k[0]].y - pts[k[1]].y) : 0; }
    function up(e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) { grab = null; if (spin || bits.length) go(); } else grab = { d: dist() }; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { if (!model) return; e.preventDefault(); zoom = Math.max(.4, Math.min(4, zoom * Math.exp(-e.deltaY * .0015))); paint(); }, { passive: false });
    window.addEventListener('resize', function () { paint(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && (spin || bits.length)) go(); });
    return {
      set: function (m) {
        var giant = !!(model && model.key) !== !!(m && m.key);
        model = m && m.atoms.length ? m : null; if (giant || (m && m.key)) zoom = 1; free();
        stage.classList.toggle('empty', !model);
        var els = {}; if (model) model.atoms.forEach(function (a) { els[a.el] = 1; });
        if (model && model.key) key.innerHTML = model.key.map(function (k) { return '<span>' + (k[0] ? '<i class="' + (k[0] === 'e' ? 'e' : '') + '" style="background:' + (k[0] === 'e' ? '#1c7ed6' : COL[k[0]] || k[0]) + '"></i>' : '') + esc(k[1]) + '</span>'; }).join('');
        else key.innerHTML = Object.keys(els).sort(function (a, b) { return (a === 'C' ? -2 : a === 'H' ? -1 : 0) - (b === 'C' ? -2 : b === 'H' ? -1 : 0) || (a < b ? -1 : 1); })
          .map(function (e) { return '<span><i style="background:' + (COL[e] || '#c070c0') + '"></i>' + esc(cap(CH.NAMES[e] || e)) + '</span>'; }).join('');
        paint(); if (spin || bits.length) go();
      },
      look: function (v) { look = v; paint(); },
      spin: function (v) { spin = v; if (v) go(); }
    };
  })();

  // ------------------------------------------------------------------ start: what the address names, what was here last, or ethanol
  fitPage();
  var last = null; try { last = JSON.parse(localStorage.getItem('mo-last')); } catch (e) { /* none */ }
  var named = decodeURIComponent(location.hash.replace(/^#/, ''));
  var first = named || (last && last.q) || 'ethanol', drawn = !named && last && last.m && last.m.atoms && last.m.atoms.length ? last.m : null;
  if (!drawn) input.value = first;
  requestAnimationFrame(function () {
    if (drawn) { M = fit(drawn); changed(); }
    else { show(first); undo = []; if (named && narrow()) tab('out'); }
    if (window.matchMedia('(pointer: fine)').matches) { input.focus(); input.select(); }
  });
  window.addEventListener('hashchange', function () { var q = decodeURIComponent(location.hash.replace(/^#/, '')); if (q && q !== input.value) { input.value = q; show(q); } });
})();
