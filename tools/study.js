/* Study tools: grade calculator, revision timetable maker, whiteboard (tools.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ grade calculator
  // the boards' grade boundaries, as each subject site keeps them (data/boundaries.js, window.JBR_BOUNDARIES)
  var bounds = null;
  function boundaries() {
    if (bounds) return bounds;
    bounds = T.sites().then(function (list) {
      var all = {}, chain = Promise.resolve();
      list.forEach(function (s) {
        chain = chain.then(function () {
          window.JBR_BOUNDARIES = null;
          return T.script('/' + s.path + '/data/boundaries.js').then(function () {
            var b = window.JBR_BOUNDARIES || {};
            Object.keys(b).forEach(function (k) { if (!all[k] && b[k] && (b[k].latest || b[k].typical_pct)) all[k] = Object.assign({ subject: s.subject }, b[k]); });
          }, function () {});
        });
      });
      return chain.then(function () { if (!Object.keys(all).length) { bounds = null; throw new Error('Couldn’t load the grade boundaries. Check your connection.'); } return all; });
    });
    return bounds;
  }
  function order(g) { return Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }); }
  T.def('grade', { open: function (box) {
    box.innerHTML = '<p class="soft">Loading the boundaries…</p>';
    boundaries().then(function (all) {
      var codes = Object.keys(all).sort(function (a, b) { return (all[a].name || a).localeCompare(all[b].name || b); });
      var st = T.load('grade', { code: codes[0], marks: '' }); if (!all[st.code]) st.code = codes[0];
      box.innerHTML = '<div class="tl-form gc"><label>Qualification<select class="gc-q">' + codes.map(function (c) { return '<option value="' + esc(c) + '"' + (c === st.code ? ' selected' : '') + '>' + esc((all[c].name || c) + ' (' + c + ')') + '</option>'; }).join('') + '</select></label>' +
        '<label>Your marks<span class="gc-m"><input class="gc-v" inputmode="numeric" value="' + esc(st.marks) + '" autocomplete="off"> <span class="gc-of soft"></span></span></label></div>' +
        '<p class="gc-out" aria-live="polite"></p><p class="gc-next soft"></p><table class="tl-table gc-t"><tbody></tbody></table><p class="soft tl-note gc-src"></p>';
      var q = $('.gc-q', box), v = $('.gc-v', box);
      function draw() {
        var b = all[st.code], L = b.latest, g = L ? L.grades : b.typical_pct, max = L ? L.max : 100, keys = order(g);
        $('.gc-of', box).textContent = L ? 'out of ' + max + ' (all papers together)' : '% (out of 100)';
        var m = parseFloat(String(st.marks).replace(/[^\d.]/g, '')), out = $('.gc-out', box), next = $('.gc-next', box);
        $('.gc-t tbody', box).innerHTML = '<tr class="soft"><td>Grade</td><td>' + (L ? 'Marks' : 'Percent') + '</td>' + (L ? '<td>Percent</td>' : '') + '</tr>' + keys.map(function (k) {
          return '<tr' + (gradeOf(m) === k ? ' class="on"' : '') + '><td>' + esc(k) + '</td><td class="tl-num">' + g[k] + '</td>' + (L ? '<td class="tl-num soft">' + Math.round(g[k] / max * 100) + '%</td>' : '') + '</tr>';
        }).join('');
        $('.gc-src', box).innerHTML = L ? 'Boundaries from ' + esc(L.series) + (L.source ? ' (<a href="' + esc(L.source) + '" target="_blank" rel="noopener">the board’s list</a>)' : '') + '. Each year’s are a little different.'
          : 'Typical boundaries' + (b.from ? ', ' + esc(b.from) : '') + '. Each year’s are a little different.';
        function gradeOf(x) { if (isNaN(x)) return null; for (var i = 0; i < keys.length; i++) if (x >= g[keys[i]]) return keys[i]; return 'U'; }
        if (isNaN(m)) { out.textContent = ''; next.textContent = ''; return; }
        if (m > max) { out.textContent = 'That’s more than ' + max + '.'; next.textContent = ''; return; }
        var gr = gradeOf(m), i = keys.indexOf(gr), up = i < 0 ? keys[keys.length - 1] : keys[i - 1];
        out.innerHTML = 'Grade ' + esc(gr) + ' <span class="soft">· ' + Math.round(m / max * 100) + '%</span>';
        next.textContent = up && i !== 0 ? (g[up] - m) + ' more ' + (L ? 'marks' : 'percent') + ' for a ' + up + '.' : i === 0 ? 'The top grade.' : '';
      }
      q.addEventListener('change', function () { st.code = q.value; T.save('grade', st); draw(); });
      v.addEventListener('input', function () { st.marks = v.value; T.save('grade', st); draw(); });
      draw();
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
  } });

  // ------------------------------------------------------------------ revision timetable
  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  T.def('timetable', { open: function (box) {
    box.innerHTML = '<p class="soft">Loading…</p>';
    T.sites().then(function (list) {
      var today = new Date(), later = new Date(+today + 42 * 864e5);
      var st = T.load('tt', { subs: {}, extra: '', from: iso(today), to: iso(later), per: [2, 2, 2, 2, 2, 3, 3], len: '45', start: '17:00', wkStart: '10:00' });
      if (st.from < iso(today)) st.from = iso(today);
      var names = list.map(function (s) { return s.subject; });
      box.innerHTML = '<div class="tt">' +
        '<h2 class="g">Your subjects</h2><p class="soft">Tick them, and give more time to the ones you need it for.</p><div class="tt-subs"></div>' +
        '<label class="tt-extra">Others, with commas<input class="tt-x" value="' + esc(st.extra) + '" placeholder="Statistics, Music"></label>' +
        '<h2 class="g">When</h2><div class="tl-form"><label>From<input type="date" name="from" value="' + esc(st.from) + '"></label><label>Until<input type="date" name="to" value="' + esc(st.to) + '"></label>' +
        '<label>Each session<select name="len">' + ['30', '45', '60', '90'].map(function (m) { return '<option' + (m === st.len ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></label>' +
        '<label>Weekdays from<input type="time" name="start" value="' + esc(st.start) + '"></label><label>Weekends from<input type="time" name="wkStart" value="' + esc(st.wkStart) + '"></label></div>' +
        '<h2 class="g">Sessions a day</h2><div class="tt-per">' + DAYS.map(function (d, i) { return '<label>' + d + '<input type="number" inputmode="numeric" min="0" max="10" data-d="' + i + '" value="' + st.per[i] + '"></label>'; }).join('') + '</div>' +
        '<div class="tl-acts"><button type="button" class="tl-btn" data-a="print">Print</button><span class="soft tt-sum"></span></div><div class="tt-out"></div></div>';
      function subsHtml() {
        var all = names.concat(st.extra.split(',').map(function (s) { return s.trim(); }).filter(Boolean));
        $('.tt-subs', box).innerHTML = all.map(function (n) {
          var w = st.subs[n] || 0;
          return '<div class="tt-s"><span class="tt-n' + (w ? '' : ' soft') + '">' + esc(n) + '</span>' + T.seg('s:' + n, [['0', 'Not doing'], ['1', 'Normal'], ['2', 'More'], ['3', 'Most']], w) + '</div>';
        }).join('');
      }
      function make() {
        var subs = Object.keys(st.subs).filter(function (k) { return st.subs[k] > 0 && (names.indexOf(k) >= 0 || st.extra.split(',').map(function (s) { return s.trim(); }).indexOf(k) >= 0); });
        var out = $('.tt-out', box), sum = $('.tt-sum', box);
        if (!subs.length) { out.innerHTML = '<p class="soft">Tick at least one subject.</p>'; sum.textContent = ''; return; }
        var a = new Date(st.from + 'T00:00'), b = new Date(st.to + 'T00:00');
        if (!(a <= b)) { out.innerHTML = '<p class="soft">Pick an end date after the start.</p>'; sum.textContent = ''; return; }
        // each subject earns credit by its weight; the one with the most credit goes next (never twice in a row in a day)
        var credit = {}, count = {}, weeks = [], wk = null, total = 0;
        subs.forEach(function (s, i) { credit[s] = -i * .01; count[s] = 0; });
        for (var d = new Date(a), n = 0; d <= b && n < 400; d.setDate(d.getDate() + 1), n++) {
          var dow = (d.getDay() + 6) % 7, k = Math.max(0, Math.min(10, st.per[dow] | 0)), day = [], prev = null;
          if (!wk || dow === 0) { wk = []; weeks.push(wk); }
          var t0 = (dow >= 5 ? st.wkStart : st.start) || '17:00', mins = +t0.split(':')[0] * 60 + +t0.split(':')[1];
          for (var j = 0; j < k; j++) {
            subs.forEach(function (s) { credit[s] += st.subs[s]; });
            var pick = subs.filter(function (s) { return s !== prev || subs.length === 1; }).sort(function (x, y) { return credit[y] - credit[x]; })[0];
            credit[pick] -= subs.reduce(function (t, s) { return t + st.subs[s]; }, 0);
            count[pick]++; total++; prev = pick;
            day.push([pick, mins]); mins += +st.len + (j % 2 ? 15 : 10);
          }
          wk.push({ d: new Date(d), s: day });
        }
        function hm(m) { return ('0' + Math.floor(m / 60 % 24)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
        sum.textContent = total + ' sessions: ' + subs.map(function (s) { return s + ' ' + count[s]; }).join(', ');
        out.innerHTML = weeks.map(function (w) {
          return '<table class="tl-table tt-w"><caption>Week of ' + w[0].d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + '</caption><tbody>' + w.map(function (x) {
            return '<tr><td class="tt-d soft">' + x.d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '</td><td>' +
              (x.s.length ? x.s.map(function (p) { return '<span class="tt-p"><i class="soft">' + hm(p[1]) + '</i> ' + esc(p[0]) + '</span>'; }).join('') : '<span class="soft">Rest</span>') + '</td></tr>';
          }).join('') + '</tbody></table>';
        }).join('');
      }
      function keep() { T.save('tt', st); make(); }
      T.onSeg(box, function (k, v) { st.subs[k.slice(2)] = +v; subsHtml(); keep(); });
      box.addEventListener('input', function (e) {
        var t = e.target;
        if (t.classList.contains('tt-x')) { st.extra = t.value; subsHtml(); keep(); }
        else if (t.dataset.d != null) { st.per[+t.dataset.d] = Math.max(0, Math.min(10, +t.value || 0)); keep(); }
        else if (t.name && t.name in st) { st[t.name] = t.value; keep(); }
      });
      box.addEventListener('change', function (e) { if (e.target.name === 'len') { st.len = e.target.value; keep(); } });
      box.addEventListener('click', function (e) { if (e.target.closest('[data-a=print]')) window.print(); });
      subsHtml(); make();
    });
  } });

  // ------------------------------------------------------------------ whiteboard
  T.def('whiteboard', { open: function (box) {
    var st = T.load('board', { strokes: [], paper: 'plain' }), tool = 'pen', col = 'ink', size = 3, undone = [];
    var INK = { ink: null, red: '#d62424', blue: '#2a6fdb', green: '#1d9a55' };
    box.innerHTML = '<div class="wb-bar">' + T.seg('tool', [['pen', 'Pen'], ['marker', 'Highlighter'], ['rub', 'Rubber']], tool) +
      T.seg('col', [['ink', 'Black'], ['red', 'Red'], ['blue', 'Blue'], ['green', 'Green']], col) +
      T.seg('size', [['2', 'Thin'], ['3', 'Normal'], ['7', 'Thick']], size) +
      T.seg('paper', [['plain', 'Plain'], ['grid', 'Squared'], ['lines', 'Lined']], st.paper) +
      '<span class="wb-acts"><button type="button" class="tl-btn" data-a="undo">Undo</button><button type="button" class="tl-btn" data-a="redo">Redo</button><button type="button" class="tl-btn" data-a="save">Save picture</button><button type="button" class="tl-btn" data-a="clear">Clear</button></span></div>' +
      '<div class="wb-wrap"><canvas class="wb-c" aria-label="Whiteboard"></canvas></div>';
    var cv = $('.wb-c', box), wrap = $('.wb-wrap', box), ctx = cv.getContext('2d'), W = 0, H = 0, cur = null;
    function fg() { return getComputedStyle(box).getPropertyValue('--fg').trim() || '#000'; }
    function bg() { return getComputedStyle(box).getPropertyValue('--bg').trim() || '#fff'; }
    function size2() {
      var r = wrap.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      W = r.width; H = Math.max(360, window.innerHeight - r.top - 40);
      cv.width = W * d; cv.height = H * d; cv.style.height = H + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); redraw();
    }
    function paper(c, w, h) {
      if (st.paper === 'plain') return;
      c.save(); c.strokeStyle = getComputedStyle(box).getPropertyValue('--mid').trim(); c.globalAlpha = .28; c.lineWidth = 1; c.beginPath();
      var g = st.paper === 'grid' ? 24 : 32;
      for (var y = g; y < h; y += g) { c.moveTo(0, y + .5); c.lineTo(w, y + .5); }
      if (st.paper === 'grid') for (var x = g; x < w; x += g) { c.moveTo(x + .5, 0); c.lineTo(x + .5, h); }
      c.stroke(); c.restore();
    }
    function line(c, s) {
      if (!s.p.length) return;
      c.save();
      if (s.t === 'rub') { c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; }
      else { c.strokeStyle = INK[s.c] || fg(); if (s.t === 'marker') { c.globalAlpha = .3; } }
      c.lineCap = c.lineJoin = 'round';
      var p = s.p, base = s.t === 'rub' ? s.w * 6 : s.t === 'marker' ? s.w * 5 : s.w;
      if (p.length < 3) { c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(p[0], p[1], base / 2, 0, 7); c.fill(); }
      else if (s.t !== 'pen') { c.lineWidth = base; c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 3; i < p.length; i += 3) c.lineTo(p[i], p[i + 1]); c.stroke(); }
      else for (var j = 3; j < p.length; j += 3) {   // the pen is thicker where it's pressed harder
        c.lineWidth = base * (.5 + p[j + 2]); c.beginPath(); c.moveTo(p[j - 3], p[j - 2]); c.lineTo(p[j], p[j + 1]); c.stroke();
      }
      c.restore();
    }
    // the drawing goes on its own layer, so the rubber takes off ink but not the paper's lines
    var layer = document.createElement('canvas'), lc = layer.getContext('2d');
    function redraw() {
      var d = window.devicePixelRatio || 1; layer.width = cv.width; layer.height = cv.height; lc.setTransform(d, 0, 0, d, 0, 0);
      st.strokes.forEach(function (s) { line(lc, s); }); if (cur) line(lc, cur);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
      paper(ctx, W, H); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.restore();
    }
    var keepT = 0;
    function keep() { clearTimeout(keepT); keepT = setTimeout(function () { T.save('board', st); }, 400); }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; cv.setPointerCapture(e.pointerId);
      cur = { t: tool, c: col, w: size, p: [] }; add(e); redraw();
    });
    function add(e) {
      var pr = e.pointerType === 'pen' ? (e.pressure || .5) : .5;
      (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(function (x) { cur.p.push(Math.round(x.offsetX * 10) / 10, Math.round(x.offsetY * 10) / 10, Math.round(pr * 100) / 100); });
    }
    cv.addEventListener('pointermove', function (e) { if (!cur) return; add(e); redraw(); });
    function end() { if (!cur) return; st.strokes.push(cur); cur = null; undone = []; keep(); redraw(); }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    T.onSeg(box, function (k, v) {
      if (k === 'tool') tool = v; if (k === 'col') col = v; if (k === 'size') size = +v;
      if (k === 'paper') { st.paper = v; keep(); redraw(); }
    });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'undo' && st.strokes.length) { undone.push(st.strokes.pop()); keep(); redraw(); }
      if (a.dataset.a === 'redo' && undone.length) { st.strokes.push(undone.pop()); keep(); redraw(); }
      if (a.dataset.a === 'clear' && st.strokes.length) { undone = st.strokes.slice().reverse(); st.strokes = []; keep(); redraw(); T.toast('Cleared. Undo brings it back.'); }
      if (a.dataset.a === 'save') {
        var c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; var x = c.getContext('2d');
        x.fillStyle = bg(); x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0);
        var l = document.createElement('a'); l.download = 'whiteboard.png'; l.href = c.toDataURL('image/png'); l.click();
      }
    });
    function keys(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); $('[data-a=' + (e.shiftKey ? 'redo' : 'undo') + ']', box).click(); }
    }
    document.addEventListener('keydown', keys);
    var mo = new MutationObserver(redraw); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.addEventListener('resize', size2); size2();
    return function () { clearTimeout(keepT); T.save('board', st); document.removeEventListener('keydown', keys); window.removeEventListener('resize', size2); mo.disconnect(); };
  } });
})(window.JBR_TOOLS);
