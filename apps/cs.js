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
      '.lg-svg { display: block; fill: none; stroke: var(--fg); stroke-width: 2.2; stroke-linejoin: round; max-width: 100%; max-height: 210px; height: auto; margin: 6px 0 12px; }',
      '.lg-svg text { font: 500 21px "Inter Tight", sans-serif; fill: var(--fg); stroke: none; text-anchor: middle; dominant-baseline: central; }',
      '.lg-svg .lg-w { stroke-width: 1.8; } .lg-svg .lg-b { fill: var(--bg); }',
      '.lg-tab { border-collapse: collapse; margin: 4px 0 8px; } .lg-tab th, .lg-tab td { padding: 3px 0; min-width: 48px; text-align: left; font-weight: 500; font-variant-numeric: tabular-nums; }',
      '.lg-tab th { color: var(--mid); font-size: var(--s); } .lg-tab th.q, .lg-tab td.q { padding-left: 22px; }',
      '.lg-c { min-width: 40px; min-height: 30px; font: inherit; color: var(--fg); text-align: left; border-bottom: 1.5px solid color-mix(in srgb, var(--fg) 25%, transparent); }',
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
      '.cp-own { width: 100%; box-sizing: border-box; font: 500 14.5px/1.5 ui-monospace, "SF Mono", Menlo, Consolas, monospace; min-height: 0; resize: none; }',
      '.cp-names { display: flex; flex-wrap: wrap; gap: 0 4px; padding-top: 2px; } .cp-names .tl-word.on { color: var(--fg); }',
      '.cp-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0 26px; padding-top: 6px; } .cp-acts .tl-go { margin-right: 6px; }',
      '.tc-tab input { width: 76px; font-size: var(--T); min-height: 0; height: 26px; padding: 0 2px; } .tc-tab td { vertical-align: middle; } .tc-tab td { padding: 3px 18px 3px 0; } .tc-tab td.l, .tc-tab th.l { color: var(--mid); font-size: var(--s); min-width: 40px; }',
      '.tc-tab input.ok { border-bottom-color: transparent; } .tc-tab input.no { color: var(--red); border-bottom-color: var(--red); } .tc-fix { color: var(--mid); font-size: var(--s); margin-left: 4px; }',
      '.tc-tab tr.on td.l { color: var(--fg); } .tc-tab td.x { color: var(--faded); }',
      '@media (max-width: 760px) { .cp { grid-template-columns: minmax(0, 1fr); } .cp-code { font-size: 13px; } .lg-svg { max-height: 150px; } }'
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
  function lgParse(src) {
    var toks = String(src).toUpperCase().match(/\(|\)|[A-Z]+/g) || [], p = 0;
    if (!toks.length) throw new Error('Type an expression, like A AND NOT B.');
    function peek() { return toks[p]; }
    function bin(ops, next) {
      var a = next();
      while (ops.indexOf(peek()) >= 0) { var o = toks[p++]; a = { op: o, a: a, b: next() }; }
      return a;
    }
    function or() { return bin(['OR', 'NOR'], xor); }
    function xor() { return bin(['XOR'], and); }
    function and() { return bin(['AND', 'NAND'], not); }
    function not() { if (peek() === 'NOT') { p++; return { op: 'NOT', a: not() }; } return atom(); }
    function atom() {
      var t = toks[p++];
      if (t === undefined) throw new Error('Something is missing at the end.');
      if (t === '(') { var e = or(); if (toks[p++] !== ')') throw new Error('A bracket is not closed.'); return e; }
      if (/^[A-Z]$/.test(t)) return { op: 'in', n: t };
      if (GATES[t] || t === 'NOT') throw new Error(t + ' needs something on its left' + (t === 'NOT' ? ' or right.' : '.'));
      if (t === ')') throw new Error('There is a ) with no ( before it.');
      throw new Error('“' + t.toLowerCase() + '” is not an input (use single letters like A, B) or a gate (AND, OR, NOT, XOR, NAND, NOR).');
    }
    var tree = or();
    if (p < toks.length) throw new Error(toks[p] === ')' ? 'There is a ) with no ( before it.' : 'Unexpected “' + toks[p].toLowerCase() + '”.');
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
      n.x = 64 + (n.h - 1) * 130;
      n.y = n.b ? (n.a.y + n.b.y) / 2 : n.a.y;
      n.ox = n.x + (n.op === 'NOT' ? 50 : /^N/.test(n.op) ? 70 : 60);
    }
    function wire(c, px, py) { var m = px - 22; parts.push('<path class="lg-w" d="M' + c.ox + ' ' + c.y + 'H' + m + 'V' + py + 'H' + px + '"/>'); }
    function gate(n) {
      var x = n.x, y = n.y, d, bubble = '';
      if (n.op === 'NOT') { d = 'M' + x + ' ' + (y - 22) + 'V' + (y + 22) + 'L' + (x + 45) + ' ' + y + 'Z'; bubble = '<circle class="lg-b" cx="' + (x + 50) + '" cy="' + y + '" r="5"/>'; }
      else if (n.op === 'AND' || n.op === 'NAND') d = 'M' + x + ' ' + (y - 25) + 'H' + (x + 32) + 'A28 25 0 0 1 ' + (x + 32) + ' ' + (y + 25) + 'H' + x + 'Z';
      else d = 'M' + x + ' ' + (y - 25) + 'C' + (x + 30) + ' ' + (y - 25) + ' ' + (x + 50) + ' ' + (y - 12) + ' ' + (x + 60) + ' ' + y + 'C' + (x + 50) + ' ' + (y + 12) + ' ' + (x + 30) + ' ' + (y + 25) + ' ' + x + ' ' + (y + 25) + 'Q' + (x + 15) + ' ' + y + ' ' + x + ' ' + (y - 25) + 'Z';
      if (n.op === 'XOR') d += 'M' + (x - 8) + ' ' + (y - 25) + 'Q' + (x + 7) + ' ' + y + ' ' + (x - 8) + ' ' + (y + 25);
      if (n.op === 'NAND' || n.op === 'NOR') bubble = '<circle class="lg-b" cx="' + (x + 65) + '" cy="' + y + '" r="5"/>';
      parts.push('<path d="' + d + '"/>' + bubble);
      if (n.op === 'NOT') { wire(n.a, x, y); } else { wire(n.a, x, y - 13); wire(n.b, x, y + 13); }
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
    '(A XOR B) AND C', 'NOT (A OR B) AND C', '(A NAND B) AND (A OR B)', 'NOT (A AND B) OR C', '(A AND B) NOR C', '(A OR B) XOR C'];
  var ONE = ['A AND B', 'A OR B', 'NOT A', 'A NAND B', 'A NOR B', 'A XOR B'];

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
    var st = T.load('logic', { mode: 'gates' });
    el.innerHTML = '<div class="tl-row">' + T.seg('mode', [['gates', 'Gates'], ['circuits', 'Circuits'], ['which', 'Which gate?'], ['own', 'Your own']], st.mode) + '</div><div class="vb lg"></div>';
    var stage = $('.lg', el), cur = null;

    function note(t) { return '<p class="tl-note soft">' + t + '</p>'; }

    // ---- fill in the table of a drawn gate or circuit
    function fillQ() {
      var src = st.mode === 'gates' ? pick(ONE) : pick(CIRCUITS);
      var tree = lgParse(src), names = inputs(tree);
      cur = { tree: tree, names: names, done: false };
      stage.innerHTML = '<p class="cs-how">' + (st.mode === 'gates' ? 'Fill in the output Q.' : 'Work out the output Q for every row.') + '</p>' + draw(tree) + tableHtml(names, tree, 'fill') +
        '<div class="vb-r" aria-live="polite"></div><div class="tl-acts"><button type="button" class="tl-go" data-a="check">Check</button></div>' +
        '<p class="soft vb-n">Click a box to flip it between 0 and 1, or select one and type 0 or 1.</p>';
      var first = $('.lg-c', stage); if (first && !matchMedia('(hover: none)').matches) first.focus({ preventScroll: true });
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
      var c = e.target.closest && e.target.closest('.lg-c'); if (!c || !cur || cur.done) return;
      var all = $$('.lg-c', stage), i = all.indexOf(c);
      if (e.key === '0' || e.key === '1') { setCell(c, e.key); if (all[i + 1]) all[i + 1].focus(); e.preventDefault(); }
      else if (e.key === 'Backspace' || e.key === 'Delete') { setCell(c, ''); e.preventDefault(); }
      else if (e.key === 'ArrowDown' && all[i + 1]) { all[i + 1].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowUp' && all[i - 1]) { all[i - 1].focus(); e.preventDefault(); }
    });
    function checkFill() {
      var rs = rows(cur.names), right = 0, blank = false;
      $$('.lg-c', stage).forEach(function (b) { if (b.dataset.v === '') blank = true; });
      if (blank) { $('.vb-r', stage).innerHTML = '<p class="soft">Fill in every box first.</p>'; return; }
      cur.done = true;
      $$('.lg-c', stage).forEach(function (b) {
        var want = ev(cur.tree, rs[+b.dataset.r]), ok = +b.dataset.v === want; if (ok) right++;
        b.classList.add(ok ? 'ok' : 'no');
        if (!ok) b.insertAdjacentHTML('afterend', '<span class="lg-fix">' + want + '</span>');
      });
      $('.vb-r', stage).innerHTML = '<p>' + right + ' of ' + rs.length + ' right. <span class="soft">Q = ' + esc(exprText(cur.tree)) + '</span></p>';
      $('.tl-acts', stage).innerHTML = '<button type="button" class="tl-go" data-a="next">Another</button>';
      var n = $('[data-a=next]', stage); if (n && !matchMedia('(hover: none)').matches) n.focus({ preventScroll: true });
    }

    // ---- which gate gives this table
    function whichQ() {
      var names = ['AND', 'OR', 'NAND', 'NOR', 'XOR'], right = pick(names), tree = lgParse('A ' + right + ' B'), order = shuffle(names);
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
      var why = { AND: 'Q is 1 only when both inputs are 1.', OR: 'Q is 1 when at least one input is 1.', NAND: 'NOT AND: Q is 0 only when both inputs are 1.',
        NOR: 'NOT OR: Q is 1 only when both inputs are 0.', XOR: 'Q is 1 when the inputs are different.' };
      $('.vb-r', stage).innerHTML = '<p>' + (ok ? 'Right: ' : 'It’s ') + '<b>' + cur.right + '</b>. ' + why[cur.right] + '</p>' + draw(cur.tree) +
        '<div class="tl-acts"><button type="button" class="tl-go" data-a="next">Next</button></div>';
      T.pickDone(stage);
    }

    // ---- type any expression
    function ownQ() {
      cur = null;
      stage.innerHTML = '<input class="lg-ex tl-search" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Boolean expression" value="' + esc(st.own || 'NOT (A AND B) OR C') + '" placeholder="A AND NOT B">' +
        note('Use letters for inputs (up to three) and AND, OR, NOT, XOR, NAND, NOR. Brackets work. NOT goes first, then AND, then XOR, then OR.') + '<div class="lg-own"></div>';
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
      if (!matchMedia('(hover: none)').matches) inp.focus({ preventScroll: true });
    }

    function start() { if (st.mode === 'which') whichQ(); else if (st.mode === 'own') ownQ(); else fillQ(); }
    T.onSeg(el, function (k, v) { st[k] = v; T.save('logic', st); start(); });
    start();
  } });

  // =================================================================== A TINY PSEUDOCODE READER (for trace tables and the code tracer)
  // set x = 3 is just x = 3; for i = 1 to 5 [step 2] ... next i; while c ... endwhile; repeat ... until c; if c then ... else ... endif; print(x)
  function tokenize(s) {
    var out = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^\d+(\.\d+)?/.exec(s.slice(i)))) { out.push({ k: 'n', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if (c === '"' || c === '\'') { var j = s.indexOf(c, i + 1); if (j < 0) throw new Error('A quote is not closed'); out.push({ k: 's', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      if ((m = /^[A-Za-z_][A-Za-z_0-9]*/.exec(s.slice(i)))) {
        var w = m[0], lw = w.toLowerCase();
        out.push(['and', 'or', 'not', 'mod', 'div', 'true', 'false'].indexOf(lw) >= 0 ? { k: lw } : { k: 'v', v: w }); i += w.length; continue;
      }
      if ((m = /^(<=|>=|==|!=|<>|[-+*\/%()<>=,])/.exec(s.slice(i)))) { out.push({ k: m[0] === '<>' ? '!=' : m[0] === '==' ? '=' : m[0] }); i += m[0].length; continue; }
      throw new Error('I can’t read “' + c + '”');
    }
    return out;
  }
  function fmt(v) {
    if (typeof v === 'number') return String(+v.toPrecision(10));
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    return String(v);
  }
  // an expression to a function of the variables
  function expr(src) {
    var t = tokenize(src), p = 0;
    function peek() { return t[p] && t[p].k; }
    function eat(k) { if (peek() !== k) throw new Error('Expected ' + k); p++; }
    function lvl(next, ops) {
      return function () {
        var a = next();
        while (ops.indexOf(peek()) >= 0) {
          var o = t[p++].k, b = next(), l = a;
          a = (function (l, b, o) { return function (v) { return apply(o, l(v), b(v)); }; })(l, b, o);
        }
        return a;
      };
    }
    function apply(o, x, y) {
      switch (o) {
        case 'or': return x || y; case 'and': return x && y;
        case '=': return x === y; case '!=': return x !== y; case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y;
        case '+': if (typeof x !== typeof y) { return fmt(x) + fmt(y); } return x + y;
        case '-': return x - y; case '*': return x * y;
        case '/': if (y === 0) throw new Error('Divided by zero'); return x / y;
        case 'div': if (y === 0) throw new Error('Divided by zero'); return Math.trunc(x / y);
        case 'mod': case '%': if (y === 0) throw new Error('Divided by zero'); return x % y;
      }
    }
    var or = lvl(function () { return and(); }, ['or']);
    var and = lvl(function () { return nt(); }, ['and']);
    var cmp = lvl(function () { return add(); }, ['=', '!=', '<', '>', '<=', '>=']);
    var add = lvl(function () { return mul(); }, ['+', '-']);
    var mul = lvl(function () { return un(); }, ['*', '/', 'div', 'mod', '%']);
    function nt() { if (peek() === 'not') { p++; var a = nt(); return function (v) { return !a(v); }; } return cmp(); }
    function un() { if (peek() === '-') { p++; var a = un(); return function (v) { return -a(v); }; } return prim(); }
    function prim() {
      var x = t[p++]; if (!x) throw new Error('Something is missing at the end');
      if (x.k === 'n' || x.k === 's') return function () { return x.v; };
      if (x.k === 'true') return function () { return true; };
      if (x.k === 'false') return function () { return false; };
      if (x.k === 'v') { var nm = x.v; return function (v) { if (!Object.prototype.hasOwnProperty.call(v, nm)) throw new Error(nm + ' has no value yet'); return v[nm]; }; }
      if (x.k === '(') { var e = or(); eat(')'); return e; }
      throw new Error('Unexpected ' + (x.k === 'v' ? x.v : x.k));
    }
    var f = or(); if (p < t.length) throw new Error('Unexpected ' + (t[p].v != null ? t[p].v : t[p].k));
    return f;
  }
  // text -> blocks
  function parseCode(src) {
    var lines = String(src).replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/(\/\/|#).*$/, '').trim(); }).filter(function (l) { return l; });
    if (!lines.length) throw new Error('Type a program first.');
    if (lines.length > 30) throw new Error('Keep it to 30 lines.');
    var at = 0;
    function head(l) { return (/^[A-Za-z]+/.exec(l) || [''])[0].toLowerCase(); }
    function block(ends) {
      var out = [];
      while (at < lines.length) {
        var l = lines[at], h = head(l);
        if (ends.indexOf(h) >= 0) return out;
        var n = at + 1, m; at++;
        try {
          if (h === 'for' && (m = /^for\s+([A-Za-z_]\w*)\s*(?:=|from)\s*(.+?)\s+to\s+(.+?)(?:\s+step\s+(.+))?$/i.exec(l))) {
            var body = block(['next', 'endfor']); if (at >= lines.length) throw new Error('This for has no next');
            at++; out.push({ t: 'for', n: n, v: m[1], a: expr(m[2]), b: expr(m[3]), s: m[4] ? expr(m[4]) : function () { return 1; }, body: body, text: l });
          } else if (h === 'while') {
            var wb = block(['endwhile']); if (at >= lines.length) throw new Error('This while has no endwhile');
            at++; out.push({ t: 'while', n: n, c: expr(l.slice(5)), body: wb, text: l });
          } else if (h === 'repeat' && /^repeat$/i.test(l)) {
            var rb = block(['until']); if (at >= lines.length) throw new Error('This repeat has no until');
            var un = lines[at], un_n = at + 1; at++;
            out.push({ t: 'repeat', n: n, un: un_n, c: expr(un.slice(5)), body: rb, text: l });
          } else if (h === 'if') {
            m = /^if\s+(.+?)\s+then$/i.exec(l); if (!m) throw new Error('Write it as: if … then');
            var yes = block(['else', 'endif']), no = [], eln = 0;
            if (at < lines.length && head(lines[at]) === 'else') { eln = at + 1; at++; no = block(['endif']); }
            if (at >= lines.length) throw new Error('This if has no endif');
            at++; out.push({ t: 'if', n: n, eln: eln, c: expr(m[1]), yes: yes, no: no, text: l });
          } else if ((h === 'print' || h === 'output') && (m = /^(?:print|output)\s*(.+)$/i.exec(l))) {
            out.push({ t: 'print', n: n, e: expr(m[1]), text: l });
          } else if ((m = /^([A-Za-z_]\w*)\s*(?:=|<-|←)\s*(.+)$/.exec(l)) && !/^==/.test(m[2])) {
            out.push({ t: 'set', n: n, v: m[1], e: expr(m[2]), text: l });
          } else throw new Error('I don’t understand this line');
        } catch (e) { e.line = n; throw e; }
      }
      if (ends.length) { var x = new Error('Something is not closed (missing ' + ends[ends.length - 1] + ')'); x.line = lines.length; throw x; }
      return out;
    }
    var ast = block([]);
    return { lines: lines, ast: ast };
  }
  var LIMIT = 400;
  // run it: a list of steps {line, vars, out, say, ch (variable changed), kind}
  function run(prog) {
    var vars = {}, out = [], steps = [], err = null;
    function snap(line, say, ch, kind) {
      if (steps.length >= LIMIT) { var e = new Error('This program runs for too long (over ' + LIMIT + ' steps), so it may never stop'); e.line = line; throw e; }
      steps.push({ line: line, vars: JSON.parse(JSON.stringify(vars)), out: out.slice(), say: say, ch: ch || null, kind: kind });
    }
    function setv(n, name, val, say) { vars[name] = val; snap(n, say, name, 'set'); }
    function exec(list) {
      list.forEach(function (s) {
        try {
          if (s.t === 'set') { var v = s.e(vars); setv(s.n, s.v, v, '<b>' + esc(s.v) + '</b> becomes <b>' + esc(fmt(v)) + '</b>.'); }
          else if (s.t === 'print') { var o = fmt(s.e(vars)); out.push(o); snap(s.n, 'Prints <b>' + esc(o) + '</b>.', '', 'print'); }
          else if (s.t === 'if') {
            var c = !!s.c(vars); snap(s.n, 'Test: <b>' + (c ? 'true' : 'false') + '</b>, so ' + (c ? 'do the lines under it.' : (s.no.length ? 'do the else part.' : 'skip them.')), '', 'test');
            exec(c ? s.yes : s.no);
          } else if (s.t === 'while') {
            for (;;) { var w = !!s.c(vars); snap(s.n, 'Test: <b>' + (w ? 'true' : 'false') + '</b>, so ' + (w ? 'go round again.' : 'leave the loop.'), '', 'test'); if (!w) break; exec(s.body); }
          } else if (s.t === 'repeat') {
            for (;;) { exec(s.body); var u = !!s.c(vars); snap(s.un, 'Test: <b>' + (u ? 'true' : 'false') + '</b>, so ' + (u ? 'stop.' : 'go round again.'), '', 'test'); if (u) break; }
          } else if (s.t === 'for') {
            var a = s.a(vars), b = s.b(vars), st = s.s(vars);
            if (!st) throw new Error('A step of 0 never ends');
            for (var i = a; st > 0 ? i <= b : i >= b; i += st) { setv(s.n, s.v, i, 'Loop: <b>' + esc(s.v) + '</b> is now <b>' + esc(fmt(i)) + '</b>.'); exec(s.body); }
          }
        } catch (e) { if (e.line == null) e.line = s.n; throw e; }
      });
    }
    try { exec(prog.ast); } catch (e) { err = { msg: e.message, line: e.line }; }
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
    ['Fibonacci', function () { return 'a = 0\nb = 1\nfor i = 1 to 5\n  c = a + b\n  a = b\n  b = c\nnext i\nprint(b)'; }, 0],
    ['Collatz', function () { return 'n = ' + pick([5, 6, 7]) + '\nsteps = 0\nwhile n <> 1\n  if n mod 2 = 0 then\n    n = n div 2\n  else\n    n = n * 3 + 1\n  endif\n  steps = steps + 1\nendwhile\nprint(steps)'; }, 0],
    ['Building a string', function () { return 'line = ""\nfor i = 1 to 4\n  line = line + "*"\n  print(line)\nnext i'; }, 0]
  ];

  function codeHtml(prog, on) {
    return prog.lines.map(function (l, i) {
      var ind = 0, h = (/^[A-Za-z]+/.exec(l) || [''])[0].toLowerCase();
      return { l: l, h: h };
    }).reduce(function (acc, o, i) {
      var depth = acc.depth, h = o.h;
      if (['next', 'endfor', 'endwhile', 'endif', 'else', 'until'].indexOf(h) >= 0) depth--;
      acc.html += '<div data-l="' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(new Array(Math.max(depth, 0) + 1).join('  ') + o.l) + '</div>';
      if (['for', 'while', 'repeat', 'else'].indexOf(h) >= 0 || (h === 'if' && /then$/i.test(o.l))) depth++;
      acc.depth = depth; return acc;
    }, { html: '', depth: 0 }).html;
  }
  function makeProg(i, forTable) {
    var pool = BANK.filter(function (b) { return !forTable || b[2]; });
    for (var k = 0; k < 20; k++) {
      var b = i == null ? pick(pool) : BANK[i], code = b[1](), prog = parseCode(code), r = run(prog);
      if (!forTable || r.steps.filter(function (s) { return s.kind === 'set' || s.kind === 'print'; }).length <= 12) return { name: b[0], code: code, prog: prog, res: r };
    }
    return null;
  }

  // =================================================================== TRACE TABLES
  function same(a, b) {
    a = String(a).trim().toLowerCase().replace(/^["']|["']$/g, ''); b = String(b).trim().toLowerCase().replace(/^["']|["']$/g, '');
    if (a === b) return true;
    var x = parseFloat(a), y = parseFloat(b);
    return /^-?\d*\.?\d+$/.test(a) && /^-?\d*\.?\d+$/.test(b) && Math.abs(x - y) < 1e-9;
  }
  T.def('trace', { open: function (el) {
    el.innerHTML = '<div class="cp"><div><p class="cp-h">Program</p><div class="cp-code" role="img" aria-label="Program"></div></div><div><p class="cp-h tc-h"></p><div class="tc-wrap"></div><div class="vb-r" aria-live="polite"></div><div class="cp-acts"></div></div></div>';
    var code = $('.cp-code', el), wrap = $('.tc-wrap', el), acts = $('.cp-acts', el), res = $('.vb-r', el), head = $('.tc-h', el), cur = null;
    code.removeAttribute('role');
    function start() {
      var p = makeProg(null, true); if (!p) return;
      var rowsA = p.res.steps.filter(function (s) { return s.kind === 'set' || s.kind === 'print'; }), vars = [], hasOut = false;
      rowsA.forEach(function (s) { if (s.kind === 'print') hasOut = true; else if (vars.indexOf(s.ch) < 0) vars.push(s.ch); });
      cur = { p: p, rows: rowsA, vars: vars, hasOut: hasOut, done: false };
      code.innerHTML = codeHtml(p.prog);
      head.textContent = 'Trace table: ' + p.name.toLowerCase() + '. Write the new value in the box on each line it changes.';
      wrap.innerHTML = '<table class="tl-table tc-tab"><thead><tr><th class="l" scope="col">Line</th>' + vars.map(function (v) { return '<th scope="col">' + esc(v) + '</th>'; }).join('') + (hasOut ? '<th scope="col">Output</th>' : '') + '</tr></thead><tbody>' +
        rowsA.map(function (s, i) {
          var cells = vars.map(function (v) { return s.kind === 'set' && s.ch === v ? '<td><input type="text" data-i="' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="' + esc(v) + ' on line ' + s.line + '"></td>' : '<td class="x">·</td>'; });
          if (hasOut) cells.push(s.kind === 'print' ? '<td><input type="text" data-i="' + i + '" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Output on line ' + s.line + '"></td>' : '<td class="x">·</td>');
          return '<tr data-i="' + i + '"><td class="l">' + s.line + '</td>' + cells.join('') + '</tr>';
        }).join('') + '</tbody></table>';
      res.innerHTML = '';
      acts.innerHTML = '<button type="button" class="tl-go" data-a="check">Check</button>';
      var f = $('input', wrap); if (f && !matchMedia('(hover: none)').matches) f.focus({ preventScroll: true });
    }
    function mark(i) { $$('.cp-code div', el).forEach(function (d) { d.classList.toggle('on', i != null && +d.dataset.l === cur.rows[i].line); }); $$('tr', wrap).forEach(function (r) { r.classList.toggle('on', i != null && +r.dataset.i === i); }); }
    wrap.addEventListener('focusin', function (e) { var inp = e.target.closest('input'); if (inp && cur) mark(+inp.dataset.i); });
    wrap.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.matches('input')) return;
      e.preventDefault(); var all = $$('input', wrap), i = all.indexOf(e.target);
      if (all[i + 1]) all[i + 1].focus(); else check();
    });
    function check() {
      if (!cur || cur.done) return;
      var ins = $$('input', wrap);
      if (ins.some(function (x) { return !x.value.trim(); })) { res.innerHTML = '<p class="soft">Fill in every box first.</p>'; return; }
      cur.done = true; var right = 0;
      ins.forEach(function (x) {
        var s = cur.rows[+x.dataset.i], want = s.kind === 'print' ? s.out[s.out.length - 1] : s.vars[s.ch], ok = same(x.value, fmt(want));
        if (ok) right++; x.classList.add(ok ? 'ok' : 'no'); x.readOnly = true;
        if (!ok) x.insertAdjacentHTML('afterend', '<span class="tc-fix">' + esc(fmt(want)) + '</span>');
      });
      mark(null);
      res.innerHTML = '<p>' + right + ' of ' + ins.length + ' right.</p>';
      acts.innerHTML = '<button type="button" class="tl-go" data-a="next">Another</button>';
      var n = $('[data-a=next]', acts); if (n && !matchMedia('(hover: none)').matches) n.focus({ preventScroll: true });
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
    var cur = null, at = -1, which = 0, ownErr = '';

    function load(prog, name, code0) {
      var r = run(prog); cur = { prog: prog, steps: r.steps, err: r.err, name: name, code0: code0 }; at = -1; show();
    }
    function pickExample(i) {
      which = i; var b = BANK[i], c = b[1](), prog = parseCode(c); load(prog, b[0], c); names.querySelectorAll('.tl-word').forEach(function (w, k) { w.classList.toggle('on', k === i); });
    }
    function setup() {
      if (st.mode === 'examples') {
        names.innerHTML = BANK.map(function (b, i) { return '<button type="button" class="tl-word" data-p="' + i + '">' + esc(b[0]) + '</button>'; }).join('');
        ownW.innerHTML = ''; pickExample(which);
      } else {
        names.innerHTML = '';
        ownW.innerHTML = '<textarea class="cp-own" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your program">' + esc(st.own) + '</textarea>' +
          '<p class="soft" style="font-size:12px;padding-top:4px">Lines: <code>x = 3</code>, <code>for i = 1 to 5</code> … <code>next i</code>, <code>while x &lt; 9</code> … <code>endwhile</code>, <code>repeat</code> … <code>until x &gt; 9</code>, <code>if x &gt; 2 then</code> … <code>else</code> … <code>endif</code>, <code>print(x)</code>. Also and, or, not, mod, div.</p>';
        runOwn();
      }
    }
    function runOwn() {
      var ta = $('.cp-own', el); st.own = ta.value; T.save('tracer', st);
      try { var prog = parseCode(st.own); ownErr = ''; load(prog, 'Your program', st.own); }
      catch (e) { cur = null; ownErr = (e.line ? 'Line ' + e.line + ': ' : '') + e.message + '.'; show(); }
    }
    function show() {
      if (!cur) {
        code.innerHTML = ''; vars.innerHTML = ''; outEl.textContent = ''; say.innerHTML = '<span class="tl-err">' + esc(ownErr) + '</span>'; acts.innerHTML = ''; return;
      }
      code.innerHTML = codeHtml(cur.prog);
      var s = at >= 0 ? cur.steps[at] : null, prev = at > 0 ? cur.steps[at - 1] : null, v = s ? s.vars : {};
      $$('.cp-code div', el).forEach(function (d) { d.classList.toggle('on', !!s && +d.dataset.l === s.line); });
      var list = Object.keys(v);
      vars.innerHTML = list.length ? list.map(function (k) { return '<div class="cp-v' + (s && s.ch === k ? ' new' : '') + '"><b>' + esc(k) + '</b><span>' + esc(fmt(v[k])) + '</span></div>'; }).join('') : '<span class="soft">Nothing yet</span>';
      outEl.textContent = s ? s.out.join('\n') : '';
      var last = at >= cur.steps.length - 1;
      if (at < 0) say.innerHTML = cur.steps.length || cur.err ? 'Press <b>Step</b> to run the first line.' : '';
      else say.innerHTML = '<b>Line ' + s.line + '.</b> ' + s.say + (last && cur.err ? '' : (last ? ' <span class="soft">The program has finished.</span>' : ''));
      if (last && cur.err && at >= 0) say.innerHTML += ' <span class="tl-err">Line ' + (cur.err.line || '?') + ': ' + esc(cur.err.msg) + '.</span>';
      if (last && cur.err && at < 0) say.innerHTML = '<span class="tl-err">Line ' + (cur.err.line || '?') + ': ' + esc(cur.err.msg) + '.</span>';
      acts.innerHTML = '<button type="button" class="tl-go" data-a="step"' + (last ? ' disabled' : '') + '>Step</button>' +
        '<button type="button" class="tl-btn" data-a="back"' + (at < 0 ? ' disabled' : '') + '>Back</button>' +
        '<button type="button" class="tl-btn" data-a="end"' + (last ? ' disabled' : '') + '>Run to the end</button>' +
        '<button type="button" class="tl-btn" data-a="reset"' + (at < 0 ? ' disabled' : '') + '>Start again</button>' +
        (st.mode === 'examples' ? '<button type="button" class="tl-btn" data-a="new">Different numbers</button>' : '');
      
    }
    function go(a, kb) {
      if (!cur && a !== 'new') return;
      if (a === 'step' && at < cur.steps.length - 1) at++;
      else if (a === 'back' && at >= 0) at--;
      else if (a === 'end') at = cur.steps.length - 1;
      else if (a === 'reset') at = -1;
      else if (a === 'new') { pickExample(which); return; }
      show();
      if (!kb) return;
      var f = $('[data-a=' + a + ']', acts), s = $('[data-a=step]', acts), b = $('[data-a=reset]', acts);
      (f && !f.disabled ? f : s && !s.disabled ? s : b).focus({ preventScroll: true });
    }
    el.addEventListener('click', function (e) {
      var w = e.target.closest('[data-p]'); if (w) { pickExample(+w.dataset.p); return; }
      var a = e.target.closest('[data-a]'); if (a && !a.disabled) go(a.dataset.a, e.detail === 0);
    });
    el.addEventListener('input', function (e) { if (e.target.matches('.cp-own')) runOwn(); });
    T.onSeg(el, function (k, v) { st[k] = v; T.save('tracer', st); setup(); });
    function keys(e) {
      if (e.target.matches && e.target.matches('textarea, input')) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { go('step'); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go('back'); e.preventDefault(); }
    }
    document.addEventListener('keydown', keys);
    setup();
    return function () { document.removeEventListener('keydown', keys); };
  } });
})(window.JBR_TOOLS);
