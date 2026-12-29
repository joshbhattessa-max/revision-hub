/* Computer science apps (/apps): Logic gates, Trace tables, Code tracer. Self-contained: this file brings its own styles
   and its own tiny pseudocode reader, so nothing else in /apps needs to change but the three list lines. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ styles (injected once)
  (function () {
    if (document.getElementById('cs2-css')) return;
    var s = document.createElement('style'); s.id = 'cs2-css';
    s.textContent = [
      '.vb.lg { max-width: 940px; } .lg-two { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0 48px; } .lg-two > * { max-width: 100%; }',
      '.lg-svg { display: block; fill: none; stroke: var(--fg); stroke-width: 2.2; stroke-linejoin: round; max-width: 100%; max-height: 210px; height: auto; margin: 6px 0 12px; }',
      '.lg-svg text { font: 500 21px "Inter Tight", sans-serif; fill: var(--fg); stroke: none; text-anchor: middle; dominant-baseline: central; }',
      '.lg-svg .lg-w { stroke-width: 1.8; } .lg-svg .lg-b { fill: var(--bg); }',
      '.lg-tab { border-collapse: collapse; margin: 4px 0 8px; } .lg-tab th, .lg-tab td { padding: 3px 0; min-width: 48px; text-align: left; font-weight: 500; font-variant-numeric: tabular-nums; }',
      '.lg-tab th { color: var(--mid); font-size: var(--s); } .lg-tab th.q, .lg-tab td.q { padding-left: 22px; }',
      '.lg-c { min-width: 40px; min-height: 30px; cursor: pointer; font: inherit; color: var(--fg); text-align: left; border-bottom: 1.5px solid color-mix(in srgb, var(--fg) 25%, transparent); }',
      '.lg-c:focus-visible, .lg-c:hover { border-bottom-color: var(--fg); } .lg-c.ok { border-bottom-color: transparent; } .lg-c.no { color: var(--red); border-bottom-color: var(--red); }',
      '.lg-fix { color: var(--mid); font-size: var(--s); margin-left: 6px; }',
      '.lg-ex { max-width: 460px; margin-bottom: 4px; font-size: var(--L); letter-spacing: -.03em; text-transform: uppercase; }',
      '.lg-ch { display: flex; flex-wrap: wrap; gap: 8px 22px; } .lg-ch .tl-btn { font-size: var(--T); } .lg-ch .tl-btn.yes { text-decoration: underline; } .lg-ch .tl-btn.no { color: var(--red); }',
      '.lg-ch .tl-btn:disabled:not(.yes):not(.no) { opacity: .4; }',
      '.cp { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 8px 40px; align-items: start; padding-top: 10px; }',
      '.cp-code { margin: 0; font: 500 14.5px/1.55 ui-monospace, "SF Mono", Menlo, Consolas, monospace; white-space: pre; overflow-x: auto; max-width: 100%; }',
      '.cp-code div { display: flex; padding: 0 8px 0 0; border-left: 3px solid transparent; } .cp-code div.on { border-left-color: var(--fg); background: color-mix(in srgb, var(--fg) 8%, transparent); }',
      '.cp-code i { font-style: normal; color: var(--faded); min-width: 2.2em; text-align: right; padding-right: 12px; user-select: none; }',
      '.cp-h { color: var(--mid); font-size: var(--s); padding: 2px 0 4px; }',
      '.cp-vars { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px 14px; min-height: 2.6em; }',
      '.cp-v { border-bottom: 1.5px solid color-mix(in srgb, var(--fg) 25%, transparent); padding: 2px 0; } .cp-v b { display: block; font-weight: 500; color: var(--mid); font-size: var(--s); }',
      '.cp-v span { font-size: var(--M); letter-spacing: -.02em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; } .cp-v.new { border-bottom-color: var(--fg); } .cp-v.new b { color: var(--fg); }',
      '.cp-out { margin: 0; min-height: 2.4em; font: 500 14.5px/1.5 ui-monospace, "SF Mono", Menlo, Consolas, monospace; white-space: pre-wrap; }',
      '.cp-say { min-height: 2.9em; padding: 10px 0 2px; max-width: 62ch; } .cp-say b { font-weight: 500; }',
      '.cp-in { width: 100%; box-sizing: border-box; min-height: 34px; } .cp-help { font-size: 12px; padding-top: 4px; max-width: 62ch; } .cp-v.wide { grid-column: 1 / -1; }',
      '.cp-own { width: 100%; box-sizing: border-box; font: 500 14.5px/1.5 ui-monospace, "SF Mono", Menlo, Consolas, monospace; min-height: 0; resize: none; }',
      '.cp-names { display: flex; flex-wrap: wrap; gap: 0 4px; padding-top: 2px; } .cp-names .tl-word.on { color: var(--fg); }',
      '.cp-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0 26px; padding-top: 6px; } .cp-acts .tl-go { margin-right: 6px; }',
      '.tc-tab input { display: inline-block; vertical-align: middle; width: 76px; font-size: var(--T); min-height: 0 !important; height: 28px !important; margin: 0; padding: 0 2px; } .tc-tab td { vertical-align: middle; } .tc-tab td { padding: 2px 18px 2px 0; } .tc-tab td.l, .tc-tab th.l { color: var(--mid); font-size: var(--s); min-width: 40px; }',
      '.tc-tab input.ok:not([type=checkbox]):not([type=radio]) { border-bottom-color: transparent !important; } .tc-tab input.no:not([type=checkbox]):not([type=radio]) { color: var(--red); border-bottom-color: var(--red) !important; } .tc-fix { color: var(--mid); font-size: var(--s); margin-left: 4px; } .tc-tab { width: auto; } .tc-tab td { white-space: nowrap; }',
      '.tc-tab tr.on td.l { color: var(--fg); } .tc-tab td.x { color: var(--faded); }',
      '@media (max-width: 760px) { .cp-names.going { display: none; } .cp-names .tl-word { min-height: 30px; margin-right: 8px; } .lg-c { min-height: 34px; min-width: 56px; } .lg-tab td { padding: 1px 0; } .tc-tab input { width: 58px; height: 30px !important; } .tc-tab td { padding-right: 12px; } .cp { grid-template-columns: minmax(0, 1fr); } .cp-code { font-size: 13px; line-height: 1.4; } .tc-tab td { padding-top: 1px; padding-bottom: 1px; } .lg-svg { max-height: 150px; } }'
    ].join('\n');
    document.head.appendChild(s);
  })();

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // =================================================================== LOGIC GATES
  var GATES = { AND: 1, OR: 1, XOR: 1, NAND: 1, NOR: 1 };
  // words or symbols: ∧ . · & for AND, ∨ + | for OR, ¬ ! ~ or a bar (A̅, A') for NOT, ⊕ for XOR
  function lgParse(src) {
    var s = String(src).replace(/^\s*[A-Za-z]\s*=/, '')
      .replace(/([A-Za-z])[\u0304\u0305]+/g, '(NOT $1)')
      .replace(/&&?|[∧·⋅•.*×^]/g, ' AND ').replace(/\|\|?|[∨+]/g, ' OR ').replace(/[¬!~¯]/g, ' NOT ').replace(/⊕/g, ' XOR ')
      .replace(/[\[{]/g, '(').replace(/[\]}]/g, ')').replace(/[’‘′`]/g, '\'').toUpperCase();
    var bad = /[^A-Z()'\s]/.exec(s);
    if (bad) throw new Error('I can’t read “' + bad[0] + '”. Use letters, gates and brackets.');
    var toks = s.match(/\(|\)|'|[A-Z]+/g) || [], p = 0;
    if (!toks.length) throw new Error('Type an expression, like A AND NOT B.');
    if (toks.length > 40) throw new Error('That is too long to draw.');
    function peek() { return toks[p]; }
    function bin(ops, next) {
      var a = next();
      while (ops.indexOf(peek()) >= 0) { var o = toks[p++]; a = { op: o, a: a, b: next() }; }
      return a;
    }
    function or() { return bin(['OR', 'NOR'], xor); }
    function xor() { return bin(['XOR'], and); }
    function and() { return bin(['AND', 'NAND'], not); }
    function not() { if (peek() === 'NOT') { p++; return { op: 'NOT', a: not() }; } var a = atom(); while (peek() === '\'') { p++; a = { op: 'NOT', a: a }; } return a; }
    function atom() {
      var t = toks[p++];
      if (t === undefined) throw new Error('Something is missing at the end.');
      if (t === '(') { var e = or(); if (toks[p++] !== ')') throw new Error('A bracket is not closed.'); return e; }
      if (/^[A-Z]$/.test(t)) return { op: 'in', n: t };
      if (GATES[t] || t === 'NOT') throw new Error(t + (t === 'NOT' ? ' needs something after it.' : ' needs something on its left.'));
      if (t === ')') throw new Error('There is a ) with no ( before it.');
      if (t === '\'') throw new Error('A \' goes after a letter or a bracket, like A\'.');
      if (/^[A-D]{2,3}$/.test(t)) throw new Error('Write ' + t + ' as ' + t.split('').join('.') + ' or with AND between.');
      throw new Error('“' + t.toLowerCase() + '” is not an input (use single letters like A, B) or a gate (AND, OR, NOT, XOR, NAND, NOR).');
    }
    var tree = or();
    if (p < toks.length) throw new Error(toks[p] === ')' ? 'There is a ) with no ( before it.' : 'Something is missing before “' + toks[p] + '”.');
    return tree;
  }
  function inputs(t, o) { o = o || {}; if (t.op === 'in') o[t.n] = 1; else { inputs(t.a, o); if (t.b) inputs(t.b, o); } return Object.keys(o).sort(); }
  function ev(t, v) {
    if (t.op === 'in') return v[t.n];
    var a = ev(t.a, v), b = t.b ? ev(t.b, v) : 0;
    switch (t.op) {
      case 'NOT': return a ? 0 : 1; case 'AND': return a & b; case 'OR': return a | b; case 'XOR': return a ^ b;
      case 'NAND': return (a & b) ? 0 : 1; default: return (a | b) ? 0 : 1;
    }
  }
  function rows(names) {   // every input combination, A first, 0 0 0 at the top
    var out = [];
    for (var r = 0; r < (1 << names.length); r++) {
      var v = {}; names.forEach(function (n, i) { v[n] = (r >> (names.length - 1 - i)) & 1; });
      out.push(v);
    }
    return out;
  }
  // draw it: inputs on the left, each gate one column further right than the ones feeding it
  function draw(tree) {
    var leaf = 0, parts = [], maxh = 0;
    function height(n) { return n.op === 'in' ? 0 : 1 + Math.max(height(n.a), n.b ? height(n.b) : 0); }
    function place(n) {
      if (n.op === 'in') { n.y = 28 + leaf * 54; leaf++; n.ox = 34; return; }
      place(n.a); if (n.b) place(n.b);
      n.h = height(n); maxh = Math.max(maxh, n.h);
      n.x = 66 + (n.h - 1) * 130;
      n.y = n.b ? (n.a.y + n.b.y) / 2 : n.a.y;
      n.ox = n.x + (n.op === 'NOT' ? 50 : /^N/.test(n.op) ? 70 : 60);
    }
    function wire(c, px, py) { var m = Math.floor(px) - 22; parts.push('<path class="lg-w" d="M' + c.ox + ' ' + c.y + 'H' + m + 'V' + py + 'H' + px + '"/>'); }
    function gate(n) {
      var x = n.x, y = n.y, d, bubble = '';
      if (n.op === 'NOT') { d = 'M' + x + ' ' + (y - 22) + 'V' + (y + 22) + 'L' + (x + 45) + ' ' + y + 'Z'; bubble = '<circle class="lg-b" cx="' + (x + 50) + '" cy="' + y + '" r="5"/>'; }
      else if (n.op === 'AND' || n.op === 'NAND') d = 'M' + x + ' ' + (y - 25) + 'H' + (x + 32) + 'A28 25 0 0 1 ' + (x + 32) + ' ' + (y + 25) + 'H' + x + 'Z';
      else d = 'M' + x + ' ' + (y - 25) + 'C' + (x + 30) + ' ' + (y - 25) + ' ' + (x + 50) + ' ' + (y - 12) + ' ' + (x + 60) + ' ' + y + 'C' + (x + 50) + ' ' + (y + 12) + ' ' + (x + 30) + ' ' + (y + 25) + ' ' + x + ' ' + (y + 25) + 'Q' + (x + 15) + ' ' + y + ' ' + x + ' ' + (y - 25) + 'Z';
      if (n.op === 'XOR') d += 'M' + (x - 8) + ' ' + (y - 25) + 'Q' + (x + 7) + ' ' + y + ' ' + (x - 8) + ' ' + (y + 25);
      if (n.op === 'NAND' || n.op === 'NOR') bubble = '<circle class="lg-b" cx="' + (x + 65) + '" cy="' + y + '" r="5"/>';
      parts.push('<path d="' + d + '"/>' + bubble);
      var back = n.op === 'OR' || n.op === 'NOR' ? x + 5.5 : n.op === 'XOR' ? x - 2.5 : x;   // the curved back of an OR
      if (n.op === 'NOT') { wire(n.a, x, y); } else { wire(n.a, back, y - 13); wire(n.b, back, y + 13); }
      if (n.a.op !== 'in') gate(n.a); else leafIt(n.a);
      if (n.b) { if (n.b.op !== 'in') gate(n.b); else leafIt(n.b); }
    }
    function leafIt(n) { parts.push('<text x="11" y="' + n.y + '">' + n.n + '</text><path class="lg-w" d="M24 ' + n.y + 'H' + n.ox + '"/>'); }
    place(tree);
    var W, H = Math.max(leaf, 1) * 54 + 6, ox;
    if (tree.op === 'in') { leafIt(tree); ox = tree.ox; } else { gate(tree); ox = tree.ox; }
    W = ox + 62;
    parts.push('<path class="lg-w" d="M' + ox + ' ' + tree.y + 'H' + (ox + 28) + '"/><text x="' + (ox + 44) + '" y="' + tree.y + '">Q</text>');
    return '<svg class="lg-svg" viewBox="0 0 ' + W + ' ' + H + '" style="width:' + Math.min(W, 560) + 'px" role="img" aria-label="Logic circuit">' + parts.join('') + '</svg>';
  }
  function exprText(t) {   // for the check line: A AND NOT B
    if (t.op === 'in') return t.n;
    if (t.op === 'NOT') return 'NOT ' + (t.a.op === 'in' || t.a.op === 'NOT' ? exprText(t.a) : '(' + exprText(t.a) + ')');
    function side(x) { return x.op === 'in' || x.op === 'NOT' ? exprText(x) : '(' + exprText(x) + ')'; }
    return side(t.a) + ' ' + t.op + ' ' + side(t.b);
  }

  var CIRCUITS = ['A AND (NOT B)', '(A OR B) AND C', 'NOT A OR B', '(A AND B) OR C', '(A AND B) OR (NOT C)', '(A OR B) AND (NOT C)',
    '(A XOR B) AND C', 'NOT (A OR B) AND C', '(A NAND B) AND (A OR B)', 'NOT (A AND B) OR C', '(A AND B) NOR C', '(A OR B) XOR C',
    'NOT A AND NOT B', 'A OR (B AND C)', '(NOT A) NAND B', 'NOT (A XOR B)'];
  var ONE = ['A AND B', 'A OR B', 'NOT A', 'A NAND B', 'A NOR B', 'A XOR B'];
  var WHY = { AND: 'Q is 1 only when both inputs are 1.', OR: 'Q is 1 when at least one input is 1.', NOT: 'NOT flips the input.',
    NAND: 'NOT AND: Q is 0 only when both inputs are 1.', NOR: 'NOT OR: Q is 1 only when both inputs are 0.', XOR: 'Q is 1 when the inputs are different.' };
  function touch() { return matchMedia('(hover: none)').matches; }
  function focus(n) { if (n && !touch()) n.focus({ preventScroll: true }); }

  // a truth table: fixed inputs, an output column you fill in (or that is shown)
  function tableHtml(names, tree, mode) {
    var rs = rows(names);
    return '<table class="lg-tab"><thead><tr>' + names.map(function (n) { return '<th scope="col">' + n + '</th>'; }).join('') + '<th scope="col" class="q">Q</th></tr></thead><tbody>' +
      rs.map(function (v, i) {
        return '<tr>' + names.map(function (n) { return '<td>' + v[n] + '</td>'; }).join('') + '<td class="q">' +
          (mode === 'fill' ? '<button type="button" class="lg-c" data-r="' + i + '" data-v="" aria-label="Output for row ' + (i + 1) + ', empty">·</button>' : ev(tree, v)) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  T.def('logic', { open: function (el) {
    var st = T.load('logic', { mode: 'gates' }), last = {};
    el.innerHTML = '<div class="tl-row">' + T.seg('mode', [['gates', 'Gates'], ['circuits', 'Circuits'], ['write', 'Write it'], ['which', 'Which gate?'], ['own', 'Your own']], st.mode) + '</div><div class="vb lg"></div>';
    var stage = $('.lg', el), cur = null;

    function note(t) { return '<p class="tl-note soft">' + t + '</p>'; }
    // a random one, never the same as last time
    function fresh(list, k) { var x; do { x = pick(list); } while (x === last[k]); last[k] = x; return x; }
    function nextButton() { $$('.vb-n', stage).forEach(function (x) { x.remove(); }); $('.tl-acts', stage).innerHTML = '<button type="button" class="tl-go" data-a="next">Another</button>'; focus($('[data-a=next]', stage)); }

    // ---- fill in the table of a drawn gate or circuit
    function fillQ() {
      var src = st.mode === 'gates' ? fresh(ONE, 'g') : fresh(CIRCUITS, 'c');
      var tree = lgParse(src), names = inputs(tree);
      cur = { tree: tree, names: names, done: false };
      stage.innerHTML = '<p class="cs-how">' + (st.mode === 'gates' ? 'Fill in the output Q.' : 'Work out the output Q for every row.') + '</p><div class="lg-two">' + draw(tree) + tableHtml(names, tree, 'fill') + '</div>' +
        '<div class="vb-r" aria-live="polite"></div><div class="tl-acts"><button type="button" class="tl-go" data-a="check">Check</button></div>' +
        '<p class="soft vb-n">' + (touch() ? 'Tap a box to change it between 0 and 1.' : 'Type 0 or 1 down the column, then press Enter. A click also changes a box.') + '</p>';
      focus($('.lg-c', stage));
    }
    function setCell(b, v) { b.dataset.v = v; b.textContent = v === '' ? '·' : v; b.setAttribute('aria-label', 'Output for row ' + (+b.dataset.r + 1) + ', ' + (v === '' ? 'empty' : v)); }
    stage.addEventListener('click', function (e) {
      var c = e.target.closest('.lg-c');
      if (c && cur && !cur.done) { setCell(c, c.dataset.v === '1' ? '0' : '1'); return; }
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'check') checkFill();
      else if (a.dataset.a === 'next') start();
    });
    stage.addEventListener('keydown', function (e) {
      var c = e.target.closest && e.target.closest('.lg-c'); if (!c || !cur || cur.done || e.ctrlKey || e.metaKey || e.altKey) return;
      var all = $$('.lg-c', stage), i = all.indexOf(c);
      function to(n) { if (n) n.focus(); }
      if (e.key === '0' || e.key === '1') { setCell(c, e.key); to(all[i + 1]); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { if (c.dataset.v === '' && all[i - 1]) { setCell(all[i - 1], ''); to(all[i - 1]); } else setCell(c, ''); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to(all[i + 1]);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to(all[i - 1]);
      else if (e.key === 'Enter') { var gap = all.filter(function (b) { return b.dataset.v === ''; })[0]; if (gap) to(gap); else checkFill(); }
      else return;
      e.preventDefault();
    });
    function checkFill() {
      var rs = rows(cur.names), right = 0;
      var gap = $$('.lg-c', stage).filter(function (b) { return b.dataset.v === ''; })[0];
      if (gap) { $('.vb-r', stage).innerHTML = '<p class="soft">Fill in every box first.</p>'; gap.focus({ preventScroll: true }); return; }
      cur.done = true;
      $$('.lg-c', stage).forEach(function (b) {
        var want = ev(cur.tree, rs[+b.dataset.r]), ok = +b.dataset.v === want; if (ok) right++;
        b.classList.add(ok ? 'ok' : 'no');
        if (!ok) b.insertAdjacentHTML('afterend', '<span class="lg-fix">' + want + '</span>');
      });
      $('.vb-r', stage).innerHTML = '<p>' + right + ' of ' + rs.length + ' right. <span class="soft">Q = ' + esc(exprText(cur.tree)) + (st.mode === 'gates' ? '. ' + WHY[cur.tree.op] : '') + '</span></p>';
      nextButton();
    }

    // ---- write the Boolean expression for a circuit (anything with the same truth table counts)
    function writeQ() {
      var tree = lgParse(fresh(CIRCUITS, 'w'));
      cur = { tree: tree, done: false };
      stage.innerHTML = '<p class="cs-how">Write the Boolean expression for this circuit.</p>' + draw(tree) +
        '<form class="lg-wf" autocomplete="off"><input class="lg-ex tl-search" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Your expression" placeholder="Q = "></form>' +
        '<div class="vb-r" aria-live="polite"></div><div class="tl-acts"><button type="button" class="tl-go" data-a="write">Check</button></div>' +
        '<p class="soft vb-n">Use AND, OR, NOT and brackets, or the symbols . + ¬</p>';
      $('.lg-wf', stage).addEventListener('submit', function (e) { e.preventDefault(); checkWrite(); });
      $('[data-a=write]', stage).addEventListener('click', checkWrite);
      focus($('.lg-ex', stage));
    }
    function checkWrite() {
      if (!cur || cur.done) return;
      var box = $('.lg-ex', stage), res = $('.vb-r', stage), t;
      try { t = lgParse(box.value); } catch (e) { res.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; return; }
      var all = inputs({ op: 'AND', a: cur.tree, b: t }), diff = rows(all).filter(function (v) { return ev(cur.tree, v) !== ev(t, v); })[0];
      cur.done = true; box.readOnly = true;
      res.innerHTML = diff ? '<p>Not quite. With ' + all.map(function (n) { return n + ' = ' + diff[n]; }).join(', ') + ' yours gives ' + ev(t, diff) + ' but the circuit gives ' + ev(cur.tree, diff) + '.</p><p>Q = <b>' + esc(exprText(cur.tree)) + '</b></p>'
        : '<p>Right. <span class="soft">Q = ' + esc(exprText(cur.tree)) + '</span></p>';
      nextButton();
    }

    // ---- which gate gives this table
    function whichQ() {
      var names = ['AND', 'OR', 'NAND', 'NOR', 'XOR'], right = fresh(names, 'q'), tree = lgParse('A ' + right + ' B'), order = shuffle(names);
      cur = { right: right, order: order, tree: tree, done: false };
      stage.innerHTML = '<p class="cs-how">Which gate gives this truth table?</p>' + tableHtml(['A', 'B'], tree, 'show') +
        '<div class="lg-ch">' + order.map(function (n, i) { return '<button type="button" class="tl-btn" data-g="' + i + '">' + T.pickKey(i) + n + '</button>'; }).join('') + '</div>' +
        T.pickForm('Or type the name or letter') + '<div class="vb-r" aria-live="polite"></div>';
      T.onPick(stage, order.map(function (n) { return [n]; }), { letters: true, near: true }, function (i) { answer($('[data-g="' + i + '"]', stage)); });
    }
    stage.addEventListener('click', function (e) { var g = e.target.closest('[data-g]'); if (g) answer(g); });
    function answer(b) {
      if (!b || !cur || cur.done || cur.right === undefined) return;
      cur.done = true;
      var got = cur.order[+b.dataset.g], ok = got === cur.right;
      $$('[data-g]', stage).forEach(function (x) { x.disabled = true; var n = cur.order[+x.dataset.g]; x.classList.toggle('yes', n === cur.right); x.classList.toggle('no', x === b && !ok); });
      $('.vb-r', stage).innerHTML = '<p>' + (ok ? 'Right: ' : 'It’s ') + '<b>' + cur.right + '</b>. ' + WHY[cur.right] + '</p>' + draw(cur.tree) +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">Next</button></div>';
      T.pickDone(stage);
    }

    // ---- type any expression
    function ownQ() {
      cur = null;
      stage.innerHTML = '<input class="lg-ex tl-search" type="text" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-label="Boolean expression" value="' + esc(st.own != null ? st.own : 'NOT (A AND B) OR C') + '" placeholder="A AND NOT B">' +
        note('Up to three inputs. AND, OR, NOT, XOR, NAND, NOR or the symbols . + ¬, and brackets. NOT goes first, then AND, then XOR, then OR.') + '<div class="lg-own lg-two"></div>';
      var inp = $('.lg-ex', stage);
      function show() {
        st.own = inp.value; T.save('logic', st);
        var box = $('.lg-own', stage);
        try {
          var t = lgParse(inp.value), ns = inputs(t);
          if (ns.length > 3) throw new Error('Up to three different inputs, please.');
          box.innerHTML = draw(t) + tableHtml(ns, t, 'show');
        } catch (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; }
      }
      inp.addEventListener('input', show); show();
      focus(inp);
    }

    function start() { if (st.mode === 'which') whichQ(); else if (st.mode === 'own') ownQ(); else if (st.mode === 'write') writeQ(); else fillQ(); }
    T.onSeg(el, function (k, v) { st[k] = v; T.save('logic', st); start(); });
    start();
  } });

  // =================================================================== A TINY PSEUDOCODE READER (for trace tables and the code tracer)
  // Reads AQA pseudocode, OCR Exam Reference Language and simple Python (indented blocks).
  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function tidy(s) {   // what phones and exam papers type
    return s.replace(/[“”]/g, '"').replace(/[‘’]/g, '\'').replace(/←/g, '<-').replace(/≠/g, '!=').replace(/≤/g, '<=').replace(/≥/g, '>=')
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\u00a0/g, ' ');
  }
  function tokenize(s) {
    var out = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i)))) { out.push({ k: 'n', v: parseFloat(m[0]), x: m[0] }); i += m[0].length; continue; }
      if (c === '"' || c === '\'') { var j = s.indexOf(c, i + 1); if (j < 0) throw new Error('A quote is not closed'); out.push({ k: 's', v: s.slice(i + 1, j), x: s.slice(i, j + 1) }); i = j + 1; continue; }
      if ((m = /^[A-Za-z_][A-Za-z_0-9]*/.exec(s.slice(i)))) {
        var w = m[0], lw = w.toLowerCase();
        out.push(['and', 'or', 'not', 'mod', 'div', 'true', 'false'].indexOf(lw) >= 0 ? { k: lw, x: w } : { k: 'v', v: w, x: w }); i += w.length; continue;
      }
      if ((m = /^(<=|>=|==|!=|<>|\*\*|\/\/|[-+*\/%^()\[\]<>=,.:])/.exec(s.slice(i)))) {
        out.push({ k: m[0] === '<>' ? '!=' : m[0] === '==' ? '=' : m[0] === '**' ? '^' : m[0], x: m[0] }); i += m[0].length; continue;
      }
      throw new Error('I can’t read “' + c + '”');
    }
    return out;
  }
  function fmt(v) {
    if (typeof v === 'number') return String(+v.toPrecision(10));
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (Array.isArray(v)) return '[' + v.map(quoted).join(', ') + ']';
    if (v == null) return 'None';
    return String(v);
  }
  function quoted(v) { return typeof v === 'string' ? '"' + v + '"' : fmt(v); }
  function num(x, what) { if (typeof x !== 'number' || !isFinite(x)) throw new Error((what || 'This') + ' needs a number, not ' + quoted(x)); return x; }
  function toNum(x) { var s = String(x).trim(), n = Number(s); if (!s || !isFinite(n)) throw new Error(quoted(x) + ' is not a number'); return n; }
  function short(x) { if ((typeof x === 'string' || Array.isArray(x)) && x.length > 500) throw new Error('This gets too long'); return x; }
  function indexOf(a, i) {
    if (!Array.isArray(a) && typeof a !== 'string') throw new Error('Only a list or a string has positions');
    num(i, 'A position');
    var k = i < 0 ? a.length + i : i;
    if (k !== Math.floor(k) || k < 0 || k >= a.length) throw new Error('There is no position ' + fmt(i) + (a.length ? ' (positions go from 0 to ' + (a.length - 1) + ')' : ' in an empty one'));
    return k;
  }
  function apply(o, x, y, c) {
    switch (o) {
      case '=': case '!=':
        var same = Array.isArray(x) || Array.isArray(y) ? JSON.stringify(x) === JSON.stringify(y) : x === y || (!c.py && typeof x !== typeof y && (typeof x === 'number' || typeof y === 'number') && String(x) === String(y));
        return o === '=' ? same : !same;
      case '<': case '>': case '<=': case '>=':
        if (typeof x !== typeof y || (typeof x !== 'number' && typeof x !== 'string')) throw new Error('Can’t compare ' + quoted(x) + ' with ' + quoted(y) + (typeof x !== typeof y ? '. Use int() to turn text into a number' : ''));
        return o === '<' ? x < y : o === '>' ? x > y : o === '<=' ? x <= y : x >= y;
      case '+':
        if (Array.isArray(x) && Array.isArray(y)) return short(x.concat(y));
        if (typeof x === 'string' || typeof y === 'string') {
          if (c.py && typeof x !== typeof y) throw new Error('Python can’t join text and a number. Use str()');
          return short(fmt(x) + fmt(y));
        }
        return num(x, '+') + num(y, '+');
      case '*':
        if (typeof x === 'string' && typeof y === 'number') { if (x.length * y > 500) throw new Error('This gets too long'); return new Array(Math.max(0, Math.floor(y)) + 1).join(x); }
        return num(x, '*') * num(y, '*');
    }
    num(x, o.toUpperCase()); num(y, o.toUpperCase());
    if (o === '-') return x - y;
    if (o === '^') return Math.pow(x, y);
    if (y === 0) throw new Error('Divided by zero');
    if (o === '/') return x / y;
    if (o === 'div' || o === '//') return c.py ? Math.floor(x / y) : Math.trunc(x / y);
    return c.py ? x - y * Math.floor(x / y) : x % y;   // mod and %
  }
  // input() gives text (as Python and OCR do); AQA's USERINPUT and INPUT x make a number where they can
  function userinput(c) { var s = input(c); return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s; }
  function input(c) {
    if (c.at >= c.inputs.length) throw new Error('The program asks for input. Type the values in the Inputs box');
    return c.inputs[c.at++];
  }
  var BUILT = {
    len: function (a) { if (typeof a !== 'string' && !Array.isArray(a)) throw new Error('LEN needs a list or a string'); return a.length; },
    int: function (a) { return Math.trunc(toNum(a)); }, string_to_int: function (a) { return Math.trunc(toNum(a)); },
    float: toNum, real: toNum, string_to_real: toNum, str: fmt, string: fmt, int_to_string: fmt, real_to_string: fmt,
    bool: function (a) { return !!a && String(a).toLowerCase() !== 'false'; },
    abs: function (a) { return Math.abs(num(a, 'abs')); }, round: function (a, d) { var m = Math.pow(10, d || 0); return Math.round(num(a, 'round') * m) / m; },
    asc: function (a) { return String(a).charCodeAt(0); }, ord: function (a) { return String(a).charCodeAt(0); }, char_to_code: function (a) { return String(a).charCodeAt(0); },
    chr: function (a) { return String.fromCharCode(num(a, 'chr')); }, code_to_char: function (a) { return String.fromCharCode(num(a, 'CODE_TO_CHAR')); },
    position: function (s, x) { return String(s).indexOf(x); },
    substring: function (a, b, s) { return String(s).slice(a, b + 1); },   // AQA: from, to (both counted), string
    random_int: function (a, b) { return rand(a, b); }, random: function (a, b) { return rand(a, b); },
    sum: function (a) { return a.reduce(function (t, x) { return t + num(x, 'sum'); }, 0); },
    max: function () { var a = Array.isArray(arguments[0]) ? arguments[0] : [].slice.call(arguments); return Math.max.apply(null, a); },
    min: function () { var a = Array.isArray(arguments[0]) ? arguments[0] : [].slice.call(arguments); return Math.min.apply(null, a); }
  };
  function member(o, name, args) {   // x.length, x.upper, names.append("Sam")
    var n = name.toLowerCase();
    if (n === 'length') return o.length;
    if (Array.isArray(o)) {
      if (n === 'append') { if (o.length >= 200) throw new Error('This list gets too long'); o.push(args[0]); return null; }
      if (n === 'pop' && o.length) return args.length ? o.splice(indexOf(o, args[0]), 1)[0] : o.pop();
    } else if (typeof o === 'string') {
      if (n === 'upper') return o.toUpperCase();
      if (n === 'lower') return o.toLowerCase();
      if (n === 'substring') return o.substr(args[0], args[1]);   // OCR: from, how many
      if (n === 'left') return o.slice(0, args[0]);
      if (n === 'right') return o.slice(o.length - args[0]);
      if (n === 'isdigit') return /^\d+$/.test(o);
    }
    throw new Error('I don’t know .' + name + ' here');
  }
  function look(c, name) {
    if (own(c.scope, name)) return c.scope[name];
    if (own(c.globals, name)) return c.globals[name];
    throw new Error(name + ' has no value yet');
  }
  // an expression to a function of the run (c)
  function expr(src) {
    var t = tokenize(src), p = 0;
    function peek() { return t[p] && t[p].k; }
    function eat(k) { if (peek() !== k) throw new Error(k === ')' || k === ']' ? 'A bracket is not closed' : 'Something is missing (' + k + ')'); p++; }
    function lvl(next, ops) {
      return function () {
        var a = next();
        while (ops.indexOf(peek()) >= 0) {
          var o = t[p++].k, b = next();
          a = (function (l, r, o) {
            if (o === 'or') return function (c) { return l(c) || r(c); };
            if (o === 'and') return function (c) { return l(c) && r(c); };
            return function (c) { return apply(o, l(c), r(c), c); };
          })(a, b, o);
        }
        return a;
      };
    }
    var or = lvl(function () { return and(); }, ['or']);
    var and = lvl(function () { return nt(); }, ['and']);
    var cmp = lvl(function () { return add(); }, ['=', '!=', '<', '>', '<=', '>=']);
    var add = lvl(function () { return mul(); }, ['+', '-']);
    var mul = lvl(function () { return un(); }, ['*', '/', '//', 'div', 'mod', '%']);
    function nt() { if (peek() === 'not') { p++; var a = nt(); return function (c) { return !a(c); }; } return cmp(); }
    function un() { if (peek() === '-') { p++; var a = un(); return function (c) { return -num(a(c), '-'); }; } return pow(); }
    function pow() { var a = post(); if (peek() !== '^') return a; p++; var b = un(); return function (c) { return apply('^', a(c), b(c), c); }; }
    function list(end) {
      var a = [];
      if (peek() === end) { p++; return a; }
      for (;;) { a.push(or()); if (peek() !== ',') break; p++; }
      eat(end); return a;
    }
    function vals(a, c) { return a.map(function (f) { return f(c); }); }
    function post() {
      var a = prim();
      for (;;) {
        if (peek() === '[') { p++; a = index(a); }
        else if (peek() === '.') {
          p++; var m = t[p++]; if (!m || m.k !== 'v') throw new Error('Something is missing after the dot');
          var args = []; if (peek() === '(') { p++; args = list(')'); }
          a = (function (o, n, args) { return function (c) { return member(o(c), n, vals(args, c)); }; })(a, m.v, args);
        } else return a;
      }
    }
    function index(base) {   // a[i], a[i][j], a[i, j] and Python slices s[1:3]
      var from = peek() === ':' ? null : or();
      if (peek() === ':') {
        p++; var to = peek() === ']' ? null : or(); eat(']');
        return function (c) { return base(c).slice(from ? from(c) : 0, to ? to(c) : undefined); };
      }
      var at = [from];
      while (peek() === ',') { p++; at.push(or()); }
      eat(']');
      return at.reduce(function (b, i) { return function (c) { var o = b(c); return o[indexOf(o, i(c))]; }; }, base);
    }
    function prim() {
      var x = t[p++]; if (!x) throw new Error('Something is missing at the end');
      if (x.k === 'n' || x.k === 's') return function () { return x.v; };
      if (x.k === 'true') return function () { return true; };
      if (x.k === 'false') return function () { return false; };
      if (x.k === 'v') {
        var nm = x.v, low = nm.toLowerCase();
        if (peek() === '(') {
          p++; var args = list(')');
          return function (c) {
            if (own(c.funcs, nm)) return c.call(nm, vals(args, c));
            if (low === 'input') return input(c);
            if (low === 'userinput') return userinput(c);
            if (!own(BUILT, low)) throw new Error('I don’t know the function ' + nm);
            return BUILT[low].apply(null, vals(args, c));
          };
        }
        if (low === 'userinput') return userinput;
        return function (c) { return look(c, nm); };
      }
      if (x.k === '(') { var e = or(); eat(')'); return e; }
      if (x.k === '[') { var items = list(']'); return function (c) { return vals(items, c); }; }
      throw new Error('I didn’t expect “' + x.x + '” there');
    }
    var f = or(); if (p < t.length) throw new Error('I didn’t expect “' + t[p].x + '” there');
    // the sum with the numbers put in, to say why: total + i  ->  3 + 2
    f.work = function (c) {
      var used = false, ops = false, s = '';
      t.forEach(function (x, i) {
        var w = x.x, nx = t[i + 1] && t[i + 1].k, pv = i && t[i - 1].k;
        if (x.k === 'v' && nx !== '(' && nx !== '[' && pv !== '.') {
          var v = own(c.scope, x.v) ? c.scope[x.v] : own(c.globals, x.v) ? c.globals[x.v] : undefined;
          if (v !== undefined && !Array.isArray(v)) { w = quoted(v); used = true; }
        }
        if (['n', 's', 'v', 'true', 'false', '(', ')', '[', ']', ',', '.', ':'].indexOf(x.k) < 0) ops = true;
        var tight = !i || x.k === ')' || x.k === ']' || x.k === ',' || x.k === '.' || pv === '.' || pv === '(' || pv === '[' || ((x.k === '(' || x.k === '[') && (pv === 'v' || pv === ']')) || (pv === '-' && (i < 2 || /^[^nsv)\]]/.test(t[i - 2].k)));
        s += (tight ? '' : ' ') + w;
      });
      return used && ops ? s : '';
    };
    return f;
  }

  // ---- text to lines: comments off, Python's indented blocks turned into end lines
  function quoteless(s) { return s.replace(/"[^"]*"|'[^']*'/g, function (q) { return q.replace(/[^"']/g, '_'); }); }
  function uncomment(s, py, names) {
    var bare = quoteless(s), h = bare.indexOf('#'), at = -1;
    while ((at = bare.indexOf('//', at + 1)) >= 0) {
      var before = bare.slice(0, at).trim(), after = s.slice(at + 2).trim(), first = (/^[A-Za-z_]\w*|^\d|^\(/.exec(after) || [''])[0];
      // // is a comment, unless it reads as whole-number division: x // 2
      var divides = /[\w)\]]$/.test(before) && (/^[\d(]/.test(first) || own(names, first)) && !/[\w)\]]\s+(?!(and|or|mod|div)\b)[A-Za-z_\d]/i.test(after);
      if (!divides) break;
    }
    var cut = [h, at].filter(function (x) { return x >= 0; });
    return cut.length ? s.slice(0, Math.min.apply(null, cut)) : s;
  }
  var OPENS = /^(for|while|if|elif|else|def)\b.*:$/;
  var ENDS = { 'for': 'endfor', 'while': 'endwhile', 'if': 'endif', def: 'endsubroutine' };
  function head(l) { return (/^[A-Za-z]+/.exec(l) || [''])[0].toLowerCase(); }
  function fail(msg, line) { var e = new Error(msg); e.line = line; return e; }
  function parseCode(src) {
    var raw = tidy(String(src).replace(/\r/g, '')).replace(/\t/g, '    ').replace(/\s+$/, '').split('\n'), names = {};
    if (raw.length > 60) throw new Error('Keep it to 60 lines.');
    raw.forEach(function (l) { var m = /^\s*(?:for\s+)?([A-Za-z_]\w*)\s*(?:\[.*\])?\s*(?:=|<-|\bin\b)/i.exec(l); if (m) names[m[1]] = 1; });
    var py = raw.some(function (l) { return OPENS.test(l.replace(/#.*$/, '').trim()); });
    var list = [];
    raw.forEach(function (l, i) {
      var t = uncomment(l, py, names).trim().replace(/;$/, '');
      if (t) list.push({ n: i + 1, ind: /^\s*/.exec(l)[0].length, t: t });
    });
    if (!list.length) throw new Error('Type a program first.');
    if (py) list = python(list);
    else list.forEach(function (o) {
      o.t = o.t.replace(/^end\s+(if|while|for|subroutine|function|procedure)\b/i, 'end$1').replace(/^else\s+if\b/i, 'elseif').replace(/^end(function|procedure)\b/i, 'endsubroutine');
    });
    var at = 0, funcs = {};
    function block(ends, opener) {
      var out = [];
      while (at < list.length) {
        var o = list[at], h = head(o.t);
        if (ends.indexOf(h) >= 0) return out;
        at++;
        try { var s = statement(o, h); if (s) out.push(s); } catch (e) { if (e.line == null) e.line = o.n; throw e; }
      }
      if (ends.length) throw fail('This ' + head(opener.t) + ' is never closed (missing ' + (ends.indexOf('next') >= 0 ? 'next or endfor' : ends[ends.length - 1]) + ')' + (/^for .* in range/i.test(opener.t) ? '. In Python, put a colon at the end of this line' : ''), opener.n);
      return out;
    }
    function body(ends, o) { var b = block(ends, o); at++; return b; }
    function cond(s) { var c = s.replace(/\s*:$/, '').replace(/\s+then$/i, '').trim(); if (!c) throw new Error('The condition is missing'); return expr(c); }
    function statement(o, h) {
      var l = o.t, n = o.n, m;
      if (h === 'for') {
        if ((m = /^for\s+([A-Za-z_]\w*)\s*(?:=|<-|\bfrom\b)\s*(.+?)\s+to\s+(.+?)(?:\s+step\s+(.+))?$/i.exec(l)))
          return { t: 'for', n: n, v: m[1], a: expr(m[2]), b: expr(m[3]), s: m[4] ? expr(m[4]) : null, body: body(['next', 'endfor'], o) };
        if ((m = /^for\s+([A-Za-z_]\w*)\s+in\s+range\s*\((.*)\)$/i.exec(l))) {
          var a = expr('[' + m[2] + ']');
          return { t: 'for', n: n, v: m[1], range: a, body: body(['next', 'endfor'], o) };
        }
        if ((m = /^for\s+([A-Za-z_]\w*)\s+in\s+(.+)$/i.exec(l))) return { t: 'each', n: n, v: m[1], a: expr(m[2]), body: body(['next', 'endfor'], o) };
        throw new Error('Write it as: for i = 1 to 5');
      }
      if (h === 'while') { var c = cond(l.slice(5).replace(/\s+do$/i, '')); return { t: 'while', n: n, c: c, body: body(['endwhile'], o) }; }
      if (/^(repeat|do)$/i.test(l)) {
        var rb = block(['until'], o), u = list[at++];
        try { return { t: 'repeat', n: n, un: u.n, c: cond(u.t.slice(5)), body: rb }; } catch (e) { e.line = u.n; throw e; }
      }
      if (h === 'if') {
        if (/\bthen\s+\S/i.test(quoteless(l))) throw new Error('Put the lines under the if on their own lines');
        var br = [{ n: n, c: cond(l.slice(2)) }], no = [];
        br[0].body = block(['elseif', 'else', 'endif'], o);
        while (at < list.length && head(list[at].t) === 'elseif') {
          var ei = list[at++];
          try { var b = { n: ei.n, c: cond(ei.t.slice(6)) }; } catch (e) { e.line = ei.n; throw e; }
          b.body = block(['elseif', 'else', 'endif'], o); br.push(b);
        }
        if (at < list.length && head(list[at].t) === 'else') { at++; no = block(['endif'], o); }
        at++; return { t: 'if', n: n, br: br, no: no };
      }
      if (/^(subroutine|function|procedure|def)\s/i.test(l)) {
        if (!(m = /^\w+\s+([A-Za-z_]\w*)\s*(?:\((.*)\))?\s*:?$/.exec(l))) throw new Error('Write it as: subroutine name(a, b)');
        var params = (m[2] || '').split(',').map(function (x) { return x.trim().replace(/:.*$/, ''); }).filter(Boolean);
        funcs[m[1]] = { n: n, params: params };
        funcs[m[1]].body = body(['endsubroutine'], o);
        return null;
      }
      if (h === 'return') { var r = l.slice(6).trim(); return { t: 'return', n: n, e: r ? expr(r) : null }; }
      if (h === 'print' || h === 'output') {
        if ((m = /^(?:print|output)\b\s*(?![\s=<\[+*\/-])(.*)$/i.exec(l))) {
          var rest = m[1].trim();
          if (rest[0] === '(' && closing(rest) === rest.length - 1) rest = rest.slice(1, -1);
          return { t: 'print', n: n, e: expr('[' + rest + ']') };
        }
      }
      if ((m = /^(?:input|userinput)\s+([A-Za-z_]\w*)$/i.exec(l))) return { t: 'set', n: n, v: m[1], at: [], e: userinput };
      if ((m = /^array\s+([A-Za-z_]\w*)\s*\[(.+)\]$/i.exec(l))) return { t: 'array', n: n, v: m[1], size: expr('[' + m[2] + ']') };
      if (/^global\s+[A-Za-z_]\w*(\s*,\s*\w+)*$/i.test(l)) return { t: 'global', n: n, vs: l.slice(6).split(',').map(function (x) { return x.trim(); }) };
      if (/^pass$/i.test(l)) return null;
      var as = assign(l.replace(/^(const|constant|global)\s+/i, ''));
      if (as) {
        var rhs = as.op.length === 2 && as.op !== '<-' ? as.lhs + ' ' + as.op[0] + (/^([\w.]+|"[^"]*"|'[^']*')$/.test(as.rhs) ? ' ' + as.rhs : ' (' + as.rhs + ')') : as.rhs;
        if (!(m = /^([A-Za-z_]\w*)\s*(\[.*\])?$/.exec(as.lhs))) throw new Error('Only a variable name can go on the left of ' + (as.op === '<-' ? '←' : as.op));
        var ix = m[2] ? m[2].slice(1, -1).split(/\]\s*\[|,/).map(expr) : [];
        return { t: 'set', n: n, v: m[1], at: ix, e: expr(rhs) };
      }
      if (/^(call\s+)?[A-Za-z_][\w.]*\s*\(.*\)$/i.test(l) || /^call\s+\w+$/i.test(l)) return { t: 'do', n: n, e: expr(/^call\s+\w+$/i.test(l) ? l.slice(4).trim() + '()' : l.replace(/^call\s+/i, '')) };
      if (/^(end\w*|next|else|elseif|until)\b/i.test(l)) throw new Error('This ' + h + ' has nothing to close');
      throw new Error('I don’t understand this line');
    }
    var ast = block([]);
    return { lines: raw, ast: ast, funcs: funcs, py: py, asks: /\b(userinput|input)\b/i.test(quoteless(list.map(function (o) { return o.t; }).join('\n'))) };
  }
  function closing(s) {   // where the first bracket closes
    var bare = quoteless(s), d = 0;
    for (var i = 0; i < bare.length; i++) { if (bare[i] === '(') d++; else if (bare[i] === ')' && !--d) return i; }
    return -1;
  }
  function assign(l) {
    var bare = quoteless(l), d = 0;
    for (var i = 0; i < bare.length; i++) {
      var c = bare[i];
      if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--;
      if (d) continue;
      var m = /^(<-|\+=|-=|\*=|\/=|=(?!=))/.exec(bare.slice(i));
      if (m) return i && !/[<>!=]/.test(bare[i - 1]) ? { lhs: l.slice(0, i).trim(), op: m[0], rhs: l.slice(i + m[0].length).trim() } : null;
    }
    return null;
  }
  function python(list) {
    var out = [], stack = [], want = null;
    function close(o) { out.push({ n: o.n, ind: o.ind, t: ENDS[o.kind] }); }
    list.forEach(function (o) {
      var h = head(o.t), more = h === 'elif' || h === 'else';
      if (want && o.ind <= want.ind) throw fail('Indent the lines under this one', want.n);
      if (!want && o.ind > (stack.length ? stack[stack.length - 1].body : list[0].ind)) throw fail('This line is indented more than it should be', o.n);
      if (want) { want.body = o.ind; stack.push(want); want = null; }
      while (stack.length && o.ind < stack[stack.length - 1].body) {
        var top = stack.pop();
        if (more && top.ind === o.ind && top.kind === 'if') break;
        close(top);
      }
      if (o.ind !== (stack.length ? stack[stack.length - 1].body : list[0].ind)) throw fail('The indent here doesn’t match the lines above', o.n);
      var t = o.t.replace(/\s*:$/, '');
      if (h === 'elif') t = 'elseif ' + t.slice(4);
      out.push({ n: o.n, ind: o.ind, t: t });
      if (OPENS.test(o.t)) want = { n: o.n, ind: o.ind, kind: more ? 'if' : h };
      else if (more) throw fail('Put a colon after ' + h, o.n);
      else if (/^(for|while|if|def)\b/.test(o.t)) throw fail('Put a colon at the end of this line', o.n);
    });
    if (want) throw fail('Indent the lines under this one', want.n);
    while (stack.length) close(stack.pop());
    return out;
  }

  var LIMIT = 1000;
  // run it: a list of steps {line, vars, out, say, ch (variable changed), kind}
  function run(prog, inputs) {
    var out = [], steps = [], err = null, depth = 0;
    var c = { globals: {}, funcs: prog.funcs, py: prog.py, inputs: inputs || [], at: 0 };
    c.scope = c.globals;
    function copy(a, b) { Object.keys(b).forEach(function (k) { a[k] = b[k]; }); return a; }
    function snap(line, say, ch, kind, extra) {
      if (steps.length >= LIMIT) throw fail('This runs for more than ' + LIMIT + ' steps, so a loop may never stop. Check that its condition can change', line);
      var s = { line: line, vars: JSON.parse(JSON.stringify(copy(copy({}, c.globals), c.scope))), out: out.slice(), say: say, ch: ch || null, kind: kind };
      steps.push(extra ? copy(s, extra) : s);
    }
    function home(name) { return c.shared && c.shared[name] ? c.globals : c.scope; }
    function b(v) { return '<b>' + esc(v) + '</b>'; }
    function setv(s, name, ix, f) {
      var work = f.work ? f.work(c) : '', val = f(c), to = home(name), label = name;
      if (val === undefined || val === null) throw new Error('There is no value to store here');
      if (Array.isArray(val)) val = val.slice();
      if (ix.length) {
        var box = look(c, name);
        ix.forEach(function (i, k) {
          var at = i(c);
          if (!Array.isArray(box)) throw new Error(label + ' is not a list');
          label += '[' + fmt(at) + ']'; at = indexOf(box, at);
          if (k < ix.length - 1) box = box[at]; else box[at] = val;
        });
      } else to[name] = val;
      snap(s.n, (work ? b(label) + ' = ' + esc(work) + ', so it becomes ' : b(label) + ' becomes ') + b(quoted(val)) + '.', name, 'set');
    }
    function test(n, f, yes, no) {
      var work = f.work(c), r = !!f(c);
      snap(n, 'Test: ' + (work ? esc(work) + ' is ' : '') + b(r ? 'true' : 'false') + ', so ' + (r ? yes : no), '', 'test');
      return r;
    }
    function loopVar(s, v) { home(s.v)[s.v] = v; snap(s.n, 'Loop: ' + b(s.v) + ' is now ' + b(quoted(v)) + '.', s.v, 'set'); }
    function exec(list) { list.forEach(one); }
    function one(s) {
      try {
        if (s.t === 'set') setv(s, s.v, s.at, s.e);
        else if (s.t === 'print') {
          var bits = s.e(c), o = '';
          bits.forEach(function (x, i) { o += (i && !/\s$/.test(o) ? ' ' : '') + fmt(x); });
          out.push(o); snap(s.n, 'Prints ' + b(o) + '.', '', 'print');
        } else if (s.t === 'if') {
          for (var k = 0; k < s.br.length; k++) {
            var br = s.br[k];
            if (test(br.n, br.c, 'do the lines under it.', k < s.br.length - 1 ? 'try the next test.' : s.no.length ? 'do the else part.' : 'skip them.')) { exec(br.body); return; }
          }
          exec(s.no);
        } else if (s.t === 'while') {
          while (test(s.n, s.c, 'go round again.', 'leave the loop.')) exec(s.body);
        } else if (s.t === 'repeat') {
          do { exec(s.body); } while (!test(s.un, s.c, 'stop.', 'go round again.'));
        } else if (s.t === 'for') {
          var from, to, by = 1;
          if (s.range) {
            var r = s.range(c); from = r.length > 1 ? r[0] : 0; to = r.length > 1 ? r[1] : r[0]; if (r.length > 2) by = r[2];
          } else { from = s.a(c); to = s.b(c); if (s.s) by = s.s(c); }
          num(from, 'for'); num(to, 'for'); num(by, 'step');
          if (!by) throw new Error('A step of 0 never ends');
          for (var i = from; s.range ? (by > 0 ? i < to : i > to) : (by > 0 ? i <= to : i >= to); i += by) { loopVar(s, i); exec(s.body); }
        } else if (s.t === 'each') {
          var all = s.a(c);
          for (var j = 0; j < all.length; j++) { loopVar(s, all[j]); exec(s.body); }
        } else if (s.t === 'array') {
          var size = s.size(c);
          if (size.reduce(function (a, x) { return a * num(x, 'array'); }, 1) > 100) throw new Error('Keep arrays to 100 places');
          var make = function (d) { var a = []; for (var i = 0; i < size[d]; i++) a.push(d < size.length - 1 ? make(d + 1) : 0); return a; };
          home(s.v)[s.v] = make(0); snap(s.n, 'Makes an empty list called ' + b(s.v) + '.', s.v, 'set');
        } else if (s.t === 'global') s.vs.forEach(function (v) { if (c.shared) c.shared[v] = true; });
        else if (s.t === 'do') { var was = steps.length; s.e(c); if (steps.length === was) snap(s.n, 'Runs this line.', '', 'do'); }
        else if (s.t === 'return') {
          if (!depth) throw new Error('return only works inside a subroutine');
          var w = s.e ? s.e.work(c) : '', v = s.e ? s.e(c) : null;
          snap(s.n, s.e ? 'Returns ' + (w ? esc(w) + ' = ' : '') + b(quoted(v)) + '.' : 'Goes back.', '', 'return');
          throw { ret: true, value: v };
        }
      } catch (e) { if (!e.ret && e.line == null) e.line = s.n; throw e; }
    }
    c.call = function (name, args) {
      var f = c.funcs[name], was = c.scope, shared = c.shared, value = null;
      if (args.length !== f.params.length) throw new Error(name + ' needs ' + f.params.length + ' value' + (f.params.length === 1 ? '' : 's') + ' in its brackets');
      if (++depth > 30) throw new Error(name + ' keeps calling itself and never stops');
      c.scope = {}; c.shared = {};
      f.params.forEach(function (x, i) { c.scope[x] = args[i]; });
      snap(f.n, 'Starts ' + b(name) + (args.length ? ' with ' + f.params.map(function (x, i) { return b(x + ' = ' + quoted(args[i])); }).join(', ') : '') + '.', '', 'call');
      try { exec(f.body); } catch (e) { if (!e.ret) throw e; value = e.value; }
      c.scope = was; c.shared = shared; depth--;
      return value;
    };
    try { exec(prog.ast); } catch (e) { err = { msg: e instanceof RangeError ? 'This goes too deep' : e.message, line: e.line }; }
    return { steps: steps, err: err };
  }

  // programs to practise on: [name, code, goodForTable]
  var BANK = [
    ['Adding up', function () { var n = rand(3, 5); return 'total = 0\nfor i = 1 to ' + n + '\n  total = total + i\nnext i\nprint(total)'; }, 1],
    ['Doubling', function () { var s = rand(1, 3), l = rand(12, 40); return 'x = ' + s + '\ncount = 0\nwhile x < ' + l + '\n  x = x * 2\n  count = count + 1\nendwhile\nprint(count)'; }, 1],
    ['Odd and even', function () { var n = rand(4, 5); return 'evens = 0\nodds = 0\nfor n = 1 to ' + n + '\n  if n mod 2 = 0 then\n    evens = evens + n\n  else\n    odds = odds + n\n  endif\nnext n\nprint(evens)\nprint(odds)'; }, 1],
    ['Swap', function () { var a = rand(1, 9), b = rand(10, 20); return 'a = ' + a + '\nb = ' + b + '\ntemp = a\na = b\nb = temp\nprint(a)\nprint(b)'; }, 1],
    ['Countdown', function () { var s = rand(2, 3), n = s * rand(2, 3); return 'n = ' + n + '\nwhile n > 0\n  print(n)\n  n = n - ' + s + '\nendwhile'; }, 1],
    ['Repeat until', function () { var m = pick([2, 3]); return 'x = 1\nrepeat\n  x = x * ' + m + '\nuntil x > ' + rand(20, 60) + '\nprint(x)'; }, 1],
    ['Factorial', function () { var n = rand(3, 4); return 'f = 1\nfor i = 1 to ' + n + '\n  f = f * i\nnext i\nprint(f)'; }, 1],
    ['Digit sum', function () { var n = rand(100, 999); return 'n = ' + n + '\ntotal = 0\nwhile n > 0\n  total = total + n mod 10\n  n = n div 10\nendwhile\nprint(total)'; }, 1],
    ['Counting down in steps', function () { var s = rand(2, 4); return 'for i = ' + s * 3 + ' to 0 step -' + s + '\n  print(i)\nnext i'; }, 1],
    ['Largest in a list', function () { var a = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); return 'nums = [' + a.join(', ') + ']\nbig = nums[0]\nfor i = 1 to 3\n  if nums[i] > big then\n    big = nums[i]\n  endif\nnext i\nprint(big)'; }, 1],
    ['Linear search', function () { var a = shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4); return 'nums = [' + a.join(', ') + ']\ntarget = ' + a[rand(1, 3)] + '\nfound = False\ni = 0\nwhile found = False\n  if nums[i] = target then\n    found = True\n  else\n    i = i + 1\n  endif\nendwhile\nprint(i)'; }, 1],
    ['Fibonacci', function () { return 'a = 0\nb = 1\nfor i = 1 to 5\n  c = a + b\n  a = b\n  b = c\nnext i\nprint(b)'; }, 0],
    ['Collatz', function () { return 'n = ' + pick([5, 6, 7]) + '\nsteps = 0\nwhile n <> 1\n  if n mod 2 = 0 then\n    n = n div 2\n  else\n    n = n * 3 + 1\n  endif\n  steps = steps + 1\nendwhile\nprint(steps)'; }, 0],
    ['Building a string', function () { return 'line = ""\nfor i = 1 to 4\n  line = line + "*"\n  print(line)\nnext i'; }, 0],
    ['Bubble sort', function () { return 'a = [' + shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).join(', ') + ']\nfor p = 1 to 3\n  for i = 0 to 2\n    if a[i] > a[i + 1] then\n      t = a[i]\n      a[i] = a[i + 1]\n      a[i + 1] = t\n    endif\n  next i\nnext p\nprint(a)'; }, 0],
    ['Subroutine', function () { return 'subroutine square(n)\n  return n * n\nendsubroutine\ntotal = 0\nfor i = 1 to ' + rand(3, 4) + '\n  total = total + square(i)\nnext i\nprint(total)'; }, 0]
  ];

  function codeHtml(prog) {
    var depth = 0;
    return prog.lines.map(function (raw, i) {
      var l = raw.trim(), h = head(l), pad = raw;
      if (!prog.py) {
        var d = depth;
        if (/^(next|end\w*|else|elseif|until)\b/i.test(l)) d--;
        if (/^(next|end\w*|until)\b/i.test(l)) depth--;
        if (/^(for|while|subroutine|function|procedure)\b/i.test(l) || /^(repeat|do)$/i.test(l) || (h === 'if' && !/\bthen\s+\S/i.test(l))) depth++;
        pad = new Array(Math.max(d, 0) + 1).join('  ') + l;
      }
      return '<div data-l="' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(pad) + '</div>';
    }).join('');
  }
  // the rows of a trace table: every new value and every output (a list being set up is just given)
  function tableRows(steps) { return steps.filter(function (s) { return s.kind === 'print' || (s.kind === 'set' && !Array.isArray(s.vars[s.ch])); }); }
  function makeProg(not) {
    var pool = BANK.filter(function (b) { return b[2] && b[0] !== not; });
    for (var k = 0; k < 40; k++) {
      var b = pick(pool), code = b[1](), prog = parseCode(code), r = run(prog);
      if (tableRows(r.steps).length <= 12) return { name: b[0], code: code, prog: prog, res: r };
    }
    return null;
  }

  // =================================================================== TRACE TABLES
  function same(a, b) {
    function clean(x) { return String(x).replace(/[“”‘’]/g, '"').replace(/−/g, '-').trim().replace(/^["']|["']$/g, '').trim().toLowerCase(); }
    a = clean(a); b = clean(b);
    if (a === b) return true;
    var n = /^-?(\d+(\.\d*)?|\.\d+)$/;
    return n.test(a) && n.test(b) && Math.abs(a - b) < 1e-9;
  }
  T.def('trace', { open: function (el) {
    el.innerHTML = '<div class="cp"><div><p class="cp-h">Program</p><div class="cp-code"></div></div><div><p class="cp-h tc-h"></p><div class="tc-wrap"></div><div class="vb-r" aria-live="polite"></div><div class="cp-acts"></div></div></div>';
    var code = $('.cp-code', el), wrap = $('.tc-wrap', el), acts = $('.cp-acts', el), res = $('.vb-r', el), head = $('.tc-h', el), cur = null;
    function start() {
      var p = makeProg(T.load('trace', '')); if (!p) return;
      T.save('trace', p.name);
      var rowsA = tableRows(p.res.steps), vars = [], hasOut = false;
      rowsA.forEach(function (s) { if (s.kind === 'print') hasOut = true; else if (vars.indexOf(s.ch) < 0) vars.push(s.ch); });
      cur = { p: p, rows: rowsA, vars: vars, hasOut: hasOut, done: false };
      code.innerHTML = codeHtml(p.prog);
      head.textContent = 'Trace table: ' + p.name.toLowerCase() + '. Write the new value in the box on each line it changes.';
      // a number keypad on phones where every answer in the column is a whole number
      function pad(list) { return list.every(function (w) { return /^\d+$/.test(fmt(w)); }) ? ' inputmode="numeric"' : ''; }
      var kv = vars.map(function (v) { return pad(rowsA.filter(function (s) { return s.ch === v; }).map(function (s) { return s.vars[v]; })); });
      var ko = pad(rowsA.filter(function (s) { return s.kind === 'print'; }).map(function (s) { return s.out[s.out.length - 1]; }));
      function box(i, col, kind, label) { return '<td><input type="text" data-i="' + i + '" data-c="' + col + '"' + kind + ' autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="' + (i === rowsA.length - 1 ? 'done' : 'next') + '" aria-label="' + label + '"></td>'; }
      wrap.innerHTML = '<table class="tl-table tc-tab"><thead><tr><th class="l" scope="col">Line</th>' + vars.map(function (v) { return '<th scope="col">' + esc(v) + '</th>'; }).join('') + (hasOut ? '<th scope="col">Output</th>' : '') + '</tr></thead><tbody>' +
        rowsA.map(function (s, i) {
          var cells = vars.map(function (v, k) { return s.kind === 'set' && s.ch === v ? box(i, k, kv[k], esc(v) + ' on line ' + s.line) : '<td class="x">·</td>'; });
          if (hasOut) cells.push(s.kind === 'print' ? box(i, vars.length, ko, 'Output on line ' + s.line) : '<td class="x">·</td>');
          return '<tr data-i="' + i + '"><td class="l">' + s.line + '</td>' + cells.join('') + '</tr>';
        }).join('') + '</tbody></table>';
      res.innerHTML = '';
      acts.innerHTML = '<button type="button" class="tl-go" data-a="check">Check</button>';
      var f = $('input', wrap); if (f) focus(f); mark(f ? +f.dataset.i : null);
    }
    function mark(i) { $$('.cp-code div', el).forEach(function (d) { d.classList.toggle('on', i != null && +d.dataset.l === cur.rows[i].line); }); $$('tr', wrap).forEach(function (r) { r.classList.toggle('on', i != null && +r.dataset.i === i); }); }
    // after checking, a wrong box says how the value came about
    function why(inp) {
      var s = cur.rows[+inp.dataset.i];
      $('.tc-why', res).innerHTML = '<b>Line ' + s.line + '.</b> ' + s.say;
    }
    wrap.addEventListener('focusin', function (e) {
      var inp = e.target.closest('input'); if (!inp || !cur) return;
      mark(+inp.dataset.i); if (cur.done && inp.classList.contains('no')) why(inp);
    });
    wrap.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.matches('input') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var all = $$('input', wrap), i = all.indexOf(t), to = null;
      function column(d) {   // the nearest box above or below in the same column, else just the one before or after
        for (var k = i + d; all[k]; k += d) if (all[k].dataset.c === t.dataset.c) return all[k];
        return all[i + d];
      }
      var start = t.selectionStart === 0, end = t.selectionEnd === t.value.length;
      if (e.key === 'Enter') { e.preventDefault(); if (all[i + 1] && !cur.done) all[i + 1].focus(); else check(); return; }
      if (e.key === 'ArrowDown') to = column(1);
      else if (e.key === 'ArrowUp') to = column(-1);
      else if (e.key === 'ArrowRight' && end) to = all[i + 1];
      else if (e.key === 'ArrowLeft' && start) to = all[i - 1];
      else return;
      e.preventDefault(); if (to) { to.focus(); to.select(); }
    });
    function check() {
      if (!cur || cur.done) return;
      var ins = $$('input', wrap), gap = ins.filter(function (x) { return !x.value.trim(); })[0];
      if (gap) { res.innerHTML = '<p class="soft">Fill in every box first.</p>'; gap.focus({ preventScroll: true }); return; }
      cur.done = true; var right = 0, first = null;
      ins.forEach(function (x) {
        var s = cur.rows[+x.dataset.i], want = s.kind === 'print' ? s.out[s.out.length - 1] : s.vars[s.ch], ok = same(x.value, fmt(want));
        if (ok) right++; else first = first || x;
        x.classList.add(ok ? 'ok' : 'no'); x.readOnly = true;
        if (!ok) x.insertAdjacentHTML('afterend', '<span class="tc-fix">' + esc(fmt(want)) + '</span>');
      });
      res.innerHTML = '<p>' + right + ' of ' + ins.length + ' right.</p>' + (first ? '<p class="tc-why"></p>' : '');
      if (first) { why(first); mark(+first.dataset.i); } else mark(null);
      acts.innerHTML = '<button type="button" class="tl-go" data-a="next">Another</button>';
      focus($('[data-a=next]', acts));
    }
    acts.addEventListener('click', function (e) { var a = e.target.closest('[data-a]'); if (!a) return; if (a.dataset.a === 'check') check(); else start(); });
    start();
  } });

  // =================================================================== CODE TRACER
  T.def('tracer', { open: function (el) {
    var st = T.load('tracer', { mode: 'examples', own: 'total = 0\nfor i = 1 to 4\n  total = total + i\nnext i\nprint(total)' });
    el.innerHTML = '<div class="tl-row">' + T.seg('mode', [['examples', 'Examples'], ['own', 'Your own code']], st.mode) + '</div>' +
      '<div class="cp-names"></div><div class="cp"><div><div class="cp-h">Program</div><div class="cp-code"></div><div class="cp-own-w"></div></div>' +
      '<div><p class="cp-h">Variables</p><div class="cp-vars"></div><p class="cp-h">Output</p><pre class="cp-out"></pre></div></div>' +
      '<p class="cp-say" aria-live="polite"></p><div class="cp-acts"></div>';
    var names = $('.cp-names', el), code = $('.cp-code', el), ownW = $('.cp-own-w', el), vars = $('.cp-vars', el), outEl = $('.cp-out', el), say = $('.cp-say', el), acts = $('.cp-acts', el);
    var cur = null, at = -1, ownErr = '';
    var which = BANK.map(function (b) { return b[0]; }).indexOf(st.ex); if (which < 0) which = 0;

    function load(prog, inputs) { var r = run(prog, inputs); cur = { prog: prog, steps: r.steps, err: r.err }; at = -1; show(); }
    function pickExample(i) {
      which = i; st.ex = BANK[i][0]; T.save('tracer', st);
      $$('.tl-word', names).forEach(function (w, k) { w.classList.toggle('on', k === i); });
      load(parseCode(BANK[i][1]()));
    }
    function setup() {
      if (st.mode === 'examples') {
        names.innerHTML = BANK.map(function (b, i) { return '<button type="button" class="tl-word" data-p="' + i + '">' + esc(b[0]) + '</button>'; }).join('');
        ownW.innerHTML = ''; pickExample(which);
      } else {
        names.innerHTML = '';
        ownW.innerHTML = '<textarea class="cp-own" rows="' + Math.max(8, Math.min(14, String(st.own).split('\n').length + 1)) + '" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-label="Your program">' + esc(st.own) + '</textarea>' +
          '<div class="cp-in-w"><p class="cp-h">Inputs, in order, with commas between</p><input class="cp-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="5, 12, Sam" aria-label="Inputs" value="' + esc(st.inputs || '') + '"></div>' +
          '<p class="soft cp-help">AQA pseudocode, OCR reference language or simple Python: <code>x ← 3</code> or <code>x = 3</code>, <code>for</code>, <code>while</code>, <code>repeat … until</code>, <code>if</code>, lists and subroutines.</p>';
        runOwn();
      }
    }
    function runOwn() {
      var ta = $('.cp-own', el), box = $('.cp-in', el); st.own = ta.value; st.inputs = box.value; T.save('tracer', st);
      try {
        var prog = parseCode(st.own); ownErr = '';
        $('.cp-in-w', el).hidden = !prog.asks;
        load(prog, st.inputs.trim() ? st.inputs.split(',').map(function (x) { return x.trim().replace(/^["'“‘]|["'”’]$/g, ''); }) : []);
      } catch (e) { cur = null; ownErr = (e.line ? 'Line ' + e.line + ': ' : '') + e.message.replace(/\.?$/, '.'); show(); }
    }
    function errText() { return '<span class="tl-err">Line ' + (cur.err.line || '?') + ': ' + esc(cur.err.msg) + '.</span>'; }
    function show() {
      var mine = st.mode === 'own', editing = mine && (!cur || at < 0);
      code.hidden = editing;
      names.classList.toggle('going', !!cur && at >= 0);   // phones: the list makes room while stepping
      $$('.cp-own, .cp-help', el).forEach(function (x) { x.hidden = !editing; });
      var inw = $('.cp-in-w', el); if (inw) inw.hidden = !editing || !/\b(userinput|input)\b/i.test(st.own);
      if (!cur) {
        code.innerHTML = ''; vars.innerHTML = ''; outEl.textContent = ''; say.innerHTML = '<span class="tl-err">' + esc(ownErr) + '</span>'; acts.innerHTML = ''; return;
      }
      code.innerHTML = codeHtml(cur.prog);
      var s = at >= 0 ? cur.steps[at] : null, v = s ? s.vars : {};
      $$('.cp-code div', el).forEach(function (d) { d.classList.toggle('on', !!s && +d.dataset.l === s.line); });
      var list = Object.keys(v);
      vars.innerHTML = list.length ? list.map(function (k) { var val = fmt(v[k]); return '<div class="cp-v' + (s && s.ch === k ? ' new' : '') + (val.length > 9 ? ' wide' : '') + '"><b>' + esc(k) + '</b><span>' + esc(val) + '</span></div>'; }).join('') : '<span class="soft">Nothing yet</span>';
      outEl.textContent = s ? (s.out.length > 10 ? '…\n' : '') + s.out.slice(-10).join('\n') : '';
      var last = at >= cur.steps.length - 1;
      if (at < 0) say.innerHTML = cur.steps.length ? (cur.err ? '<span class="soft">It stops with a mistake. Step through to see where.</span>' : mine ? '' : 'Press <b>Step</b> to run the first line.') : cur.err ? errText() : '';
      else say.innerHTML = '<b>Line ' + s.line + '.</b> ' + s.say + (last ? (cur.err ? ' ' + errText() : ' <span class="soft">The program has finished.</span>') : '');
      acts.innerHTML = '<button type="button" class="tl-go" data-a="step"' + (last ? ' disabled' : '') + '>Step</button>' +
        '<button type="button" class="tl-btn" data-a="back"' + (at < 0 ? ' disabled' : '') + '>Back</button>' +
        '<button type="button" class="tl-btn" data-a="end"' + (last ? ' disabled' : '') + '>Run to the end</button>' +
        '<button type="button" class="tl-btn" data-a="reset"' + (at < 0 ? ' disabled' : '') + '>' + (mine ? 'Edit code' : 'Start again') + '</button>' +
        (mine ? '' : '<button type="button" class="tl-btn" data-a="new">Different numbers</button>');
    }
    function go(a, kb) {
      if (!cur) return;
      if (a === 'step' && at < cur.steps.length - 1) at++;
      else if (a === 'back' && at >= 0) at--;
      else if (a === 'end') at = cur.steps.length - 1;
      else if (a === 'reset') at = -1;
      else if (a === 'new') { pickExample(which); return; }
      show();
      if (!kb) return;
      var f = $('[data-a=' + a + ']', acts), s = $('[data-a=step]', acts), b = $('[data-a=reset]', acts);
      var n = f && !f.disabled ? f : s && !s.disabled ? s : b; if (n && !n.disabled) n.focus({ preventScroll: true });
    }
    el.addEventListener('click', function (e) {
      var w = e.target.closest('[data-p]'); if (w) { pickExample(+w.dataset.p); return; }
      var a = e.target.closest('[data-a]'); if (a && !a.disabled) go(a.dataset.a, e.detail === 0);
    });
    el.addEventListener('input', function (e) { if (e.target.matches('.cp-own, .cp-in')) runOwn(); });
    // Enter keeps the indent (one more after a colon), Tab indents; Ctrl+Enter runs
    el.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.matches('.cp-own')) return;
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); t.blur(); go('step'); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (e.key !== 'Enter' && e.key !== 'Tab')) return;
      var before = t.value.slice(0, t.selectionStart), line = before.slice(before.lastIndexOf('\n') + 1);
      var add = e.key === 'Tab' ? '    ' : '\n' + /^[ \t]*/.exec(line)[0] + (/:\s*$/.test(line) ? '    ' : '');
      e.preventDefault(); t.setRangeText(add, t.selectionStart, t.selectionEnd, 'end'); runOwn();
    });
    T.onSeg(el, function (k, v) { st[k] = v; T.save('tracer', st); setup(); });
    function keys(e) {
      if (e.target.matches && e.target.matches('textarea, input, [role=radio]')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { go('step'); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go('back'); e.preventDefault(); }
    }
    document.addEventListener('keydown', keys);
    setup();
    return function () { document.removeEventListener('keydown', keys); };
  } });
})(window.JBR_TOOLS);
