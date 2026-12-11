/* Admin-only games (/games): four original games on revision themes. The page is only served to the admin account
   (functions/_middleware.js). Results and streaks are kept in this browser (localStorage "jbr-games"). */
(function () {
  'use strict';
  var D = window.GM_DATA, app = document.getElementById('app');
  var FIVE = D.five.filter(function (w, i, a) { return w.length === 5 && a.indexOf(w) === i; });
  var save;
  try { save = JSON.parse(localStorage.getItem('jbr-games')) || {}; } catch (e) { save = {}; }
  function put() { try { localStorage.setItem('jbr-games', JSON.stringify(save)); } catch (e) {} }
  function rec(g) { return save[g] || (save[g] = { played: 0, won: 0, streak: 0, best: 0, daily: {} }); }
  var today = Math.floor(Date.now() / 864e5);
  function seeded(n, len) { var x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) % len; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* our own short synthesised sounds (Web Audio), with a mute switch kept in this browser */
  var ac;
  function tone(f, d, type, v, at) {
    if (save.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      var t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v || 0.12, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) {}
  }
  var sfx = {
    key: function () { tone(520, 0.05, 'triangle', 0.07); },
    del: function () { tone(330, 0.05, 'triangle', 0.06); },
    flip: function (i, kind) { tone(kind === 'ok' ? 660 + i * 40 : kind === 'near' ? 520 : 300, 0.12, kind === 'miss' ? 'sine' : 'triangle', 0.1, i * 0.28 + 0.12); },
    no: function () { tone(170, 0.16, 'sawtooth', 0.07); tone(150, 0.16, 'sawtooth', 0.07, 0.1); },
    right: function () { tone(660, 0.12, 'triangle', 0.12); tone(990, 0.2, 'triangle', 0.12, 0.09); },
    wrong: function () { tone(220, 0.22, 'square', 0.06); tone(165, 0.3, 'square', 0.06, 0.12); },
    tick: function () { tone(900, 0.03, 'square', 0.03); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.28, 'triangle', 0.12, i * 0.09); }); },
    lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.3, 'sine', 0.1, i * 0.14); }); }
  };
  function confetti() {
    var cols = ['#2E9E5B', '#D9A21B', '#D1493F', '#4C8DF6', '#9B59D0'], box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden'; document.body.appendChild(box);
    for (var i = 0; i < 70; i++) {
      var p = document.createElement('i'), x = 50 + (Math.random() - .5) * 30;
      p.style.cssText = 'position:absolute;top:40%;left:' + x + '%;width:8px;height:12px;background:' + cols[i % 5] + ';border-radius:2px';
      box.appendChild(p);
      p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + ((Math.random() - .5) * 700) + 'px,' + (Math.random() * 500 + 150) + 'px) rotate(' + (Math.random() * 900) + 'deg)', opacity: 0 }], { duration: 1200 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' });
    }
    setTimeout(function () { box.remove(); }, 2200);
  }
  function celebrate() { sfx.win(); confetti(); }
  function finish(g, won, score) {
    var r = rec(g); r.played++; if (won) { r.won++; r.streak++; } else r.streak = 0;
    if (score != null && score > (r.best || 0)) r.best = score;
    put();
  }
  function statLine(g, extra) { var r = rec(g); return '<p class="gm-stat">Played ' + r.played + ' · won ' + r.won + ' · streak ' + r.streak + (extra ? ' · ' + extra : '') + '</p>'; }
  function muteBtn() { return '<button class="gm-btn gm-mute" data-mute aria-label="Sound">' + (save.mute ? '🔇 Sound off' : '🔊 Sound on') + '</button>'; }
  function bindMute() { var b = app.querySelector('[data-mute]'); if (b) b.onclick = function () { save.mute = !save.mute; put(); b.textContent = save.mute ? '🔇 Sound off' : '🔊 Sound on'; if (!save.mute) sfx.right(); }; }
  function shell(title, sub, body) {
    app.innerHTML = '<div class="gm-top"><button class="gm-back" data-home>← All games</button>' + muteBtn() + '</div><h1>' + title + '</h1><p class="gm-sub">' + sub + '</p>' + body;
    app.querySelector('[data-home]').onclick = function () { location.hash = ''; };
    bindMute();
  }

  /* ---------- Fivefold: guess the five-letter word in six tries ---------- */
  function fivefold(daily) {
    var target = daily ? FIVE[seeded(today, FIVE.length)] : pick(FIVE), rows = [], cur = '', done = false, keys = {}, fx = {};
    var played = daily && rec('fivefold').daily[today];
    if (played) { rows = played.rows; done = true; rows.forEach(function (g) { score(g).forEach(function (s, i) { mark(g[i], s); }); }); }
    function score(g) {
      var res = ['miss', 'miss', 'miss', 'miss', 'miss'], left = {};
      for (var i = 0; i < 5; i++) { if (g[i] === target[i]) res[i] = 'ok'; else left[target[i]] = (left[target[i]] || 0) + 1; }
      for (i = 0; i < 5; i++) if (res[i] !== 'ok' && left[g[i]] > 0) { res[i] = 'near'; left[g[i]]--; }
      return res;
    }
    function mark(l, s) { var o = { miss: 1, near: 2, ok: 3 }; if (!keys[l] || o[s] > o[keys[l]]) keys[l] = s; }
    var layout = ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-'];
    function draw(msg, cls) {
      var b = '';
      for (var r = 0; r < 6; r++) {
        var g = rows[r], sc = g ? score(g) : null, t = '';
        for (var c = 0; c < 5; c++) {
          var ch = g ? g[c] : (r === rows.length ? cur[c] || '' : '');
          t += '<div class="ff-t ' + (g ? sc[c] : ch ? 'f' : '') + (fx.pop === c && r === rows.length ? ' pop' : '') + (g && fx.rev === r ? ' flip' : '') + (g && fx.dance === r ? ' dance' : '') + '" style="animation-delay:' + (g && fx.rev === r ? c * 0.28 : fx.dance === r ? c * 0.1 : 0) + 's">' + esc(ch) + '</div>';
        }
        b += '<div class="ff-row' + (fx.shake === r ? ' shake' : '') + '">' + t + '</div>';
      }
      var k = layout.map(function (row) {
        return '<div class="ff-kr">' + row.split('').map(function (l) {
          if (l === '+') return '<button class="ff-k w" data-k="Enter">Enter</button>';
          if (l === '-') return '<button class="ff-k w" data-k="Backspace">⌫</button>';
          return '<button class="ff-k ' + (keys[l] || '') + '" data-k="' + l + '">' + l + '</button>';
        }).join('') + '</div>';
      }).join('');
      shell('Fivefold', (daily ? 'Today\'s word' : 'Practice word') + ': six tries to find a five-letter revision word. Green is right, amber is in the word elsewhere, grey is not in it.',
        '<div class="gm-bar"><button class="gm-btn' + (daily ? ' on' : '') + '" data-m="d">Daily</button><button class="gm-btn' + (daily ? '' : ' on') + '" data-m="p">Practice</button></div>' +
        '<div class="ff-board">' + b + '</div><div class="gm-msg ' + (cls || '') + '">' + (msg || '') + '</div><div class="ff-keys">' + k + '</div>' + statLine('fivefold'));
      fx = {};
      app.querySelectorAll('[data-m]').forEach(function (x) { x.onclick = function () { cleanup(); fivefold(x.dataset.m === 'd'); }; });
      app.querySelectorAll('[data-k]').forEach(function (x) { x.onclick = function () { press(x.dataset.k); }; });
    }
    function press(k) {
      if (done) return;
      if (k === 'Backspace') { cur = cur.slice(0, -1); sfx.del(); }
      else if (k === 'Enter') {
        if (cur.length < 5) { sfx.no(); fx.shake = rows.length; return draw('Five letters needed.'); }
        rows.push(cur); var s = score(cur); s.forEach(function (x, i) { mark(cur[i], x); sfx.flip(i, x); });
        fx.rev = rows.length - 1;
        var won = cur === target; cur = '';
        if (won || rows.length === 6) {
          done = true; finish('fivefold', won);
          if (daily) { rec('fivefold').daily[today] = { rows: rows }; put(); }
          var last = rows.length - 1; if (won) fx.dance = last;
          draw(won ? 'Solved in ' + rows.length + '.' : 'The word was ' + target.toUpperCase() + '.', won ? 'win' : 'lose');
          setTimeout(won ? celebrate : sfx.lose, 1500);
          return;
        }
      } else if (/^[a-z]$/.test(k) && cur.length < 5) { cur += k; fx.pop = cur.length - 1; sfx.key(); }
      draw();
    }
    function onKey(e) { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Enter' || k === 'Backspace' || /^[a-z]$/.test(k)) { press(k); e.preventDefault(); } }
    document.addEventListener('keydown', onKey);
    cleanup = function () { document.removeEventListener('keydown', onKey); };
    draw(played ? 'You already played today. The word was ' + target.toUpperCase() + '. Try Practice.' : '', played ? 'lose' : '');
  }

  /* ---------- Linkup: take turns naming terms; each starts with the last letter of the one before ---------- */
  function linkup() {
    var T = D.terms, used = {}, chain = [], over = false, hints = 0;
    function last(w) { return w.slice(-1); }
    function open(l) { return T.filter(function (w) { return w[0] === l && !used[w]; }); }
    function computer(l) {
      var c = open(l); if (!c.length) return null;
      // prefers a word the player will find hard to answer
      c.sort(function (a, b) { return open(last(a)).length - open(last(b)).length; });
      return pick(c.slice(0, 3));
    }
    function add(w, by) { used[w] = 1; chain.push({ w: w, by: by }); }
    var first = pick(T); add(first, 'cpu');
    function draw(msg, cls) {
      var l = last(chain[chain.length - 1].w), mine = chain.filter(function (c) { return c.by === 'me'; }).length;
      var ch = chain.map(function (c, i) { return '<span class="lu-w ' + (c.by === 'me' ? 'me' : '') + '">' + esc(c.w) + '</span>'; }).join('');
      shell('Linkup', 'Take turns with the computer naming science, maths, geography and computing terms. Your term must start with the last letter of the one before, and no repeats.',
        '<div class="lu-chain">' + ch + '</div>' + (over ? '' : '<form class="lu-form"><input name="w" autocomplete="off" autocapitalize="off" placeholder="A term starting with “' + l.toUpperCase() + '”" aria-label="Your term"><button class="gm-btn pri">Play</button></form>' +
        '<div class="gm-bar" style="margin-top:8px"><button class="gm-btn" data-hint>Hint</button><button class="gm-btn" data-stuck>I\'m stuck</button></div>') +
        '<div class="gm-msg ' + (cls || '') + '">' + (msg || '') + '</div>' + (over ? '<button class="gm-btn pri" data-again>Play again</button>' : '') + statLine('linkup', 'best ' + (rec('linkup').best || 0)) );
      var f = app.querySelector('.lu-form');
      if (f) {
        f.w.focus();
        f.onsubmit = function (e) {
          e.preventDefault();
          var w = f.w.value.toLowerCase().replace(/[^a-z]/g, '');
          if (!w) return;
          if (w[0] !== l) { sfx.no(); return draw('It has to start with “' + l.toUpperCase() + '”.'); }
          if (used[w]) { sfx.no(); return draw('“' + esc(w) + '” was already used.'); }
          if (T.indexOf(w) < 0) { sfx.no(); return draw('That one isn\'t in the term list. Try another, or press Hint.'); }
          add(w, 'me'); sfx.right();
          var reply = computer(last(w));
          if (!reply) { over = true; finish('linkup', true, mine + 1); celebrate(); return draw('The computer is stuck. You win with ' + (mine + 1) + ' terms!', 'win'); }
          add(reply, 'cpu'); setTimeout(function () { tone(440, 0.08, 'triangle', 0.08); }, 150); draw();
        };
        app.querySelector('[data-hint]').onclick = function () { hints++; var o = open(l); draw(o.length ? 'Try something like “' + esc(pick(o).slice(0, 3)) + '…”' : 'No terms left for that letter.'); };
        app.querySelector('[data-stuck]').onclick = function () { over = true; finish('linkup', false, mine); sfx.lose(); draw('You gave in after ' + mine + ' term' + (mine === 1 ? '' : 's') + (hints ? ' and ' + hints + ' hint' + (hints === 1 ? '' : 's') : '') + '.', 'lose'); };
      }
      var a = app.querySelector('[data-again]'); if (a) a.onclick = linkup;
    }
    draw();
  }

  /* ---------- Whereabouts: find the country from distance and direction ---------- */
  function dist(a, b) {
    var R = 6371, rad = Math.PI / 180, dLat = (b[1] - a[1]) * rad, dLon = (b[2] - a[2]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    var rad = Math.PI / 180, dLon = (b[2] - a[2]) * rad, y = Math.sin(dLon) * Math.cos(b[1] * rad);
    var x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos(dLon);
    return (Math.atan2(y, x) / rad + 360) % 360;
  }
  function whereabouts(daily) {
    var C = D.countries, target = daily ? C[seeded(today + 77, C.length)] : pick(C), guesses = [], done = false;
    var played = daily && rec('whereabouts').daily[today];
    if (played) { guesses = played.g.map(function (n) { return C.filter(function (c) { return c[0] === n; })[0]; }); done = true; }
    var arrows = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
    function draw(msg, cls) {
      var rows = guesses.map(function (g) {
        var d = Math.round(dist(g, target) / 10) * 10, hit = g === target;
        return '<div class="wb-r ' + (hit ? 'hit' : '') + '"><b>' + esc(g[0]) + '</b><span>' + (hit ? '✓' : d.toLocaleString() + ' km') + '</span><span class="wb-ar">' + (hit ? '' : arrows[Math.round(bearing(g, target) / 45) % 8]) + '</span><span class="wb-pc">' + Math.max(0, Math.round(100 - dist(g, target) / 200)) + '%</span></div>';
      }).join('');
      shell('Whereabouts', (daily ? 'Today\'s' : 'Practice') + ' mystery country. Six guesses. Each shows how far away it is, which way to head, and how close you are.',
        '<div class="gm-bar"><button class="gm-btn' + (daily ? ' on' : '') + '" data-m="d">Daily</button><button class="gm-btn' + (daily ? '' : ' on') + '" data-m="p">Practice</button></div>' +
        (done ? '' : '<div class="wb-pick"><input class="gm-in" style="width:100%;box-sizing:border-box" placeholder="Type a country (' + (6 - guesses.length) + ' guesses left)" autocomplete="off" aria-label="Country"><div class="wb-sug" hidden></div></div>') +
        '<div class="wb-list">' + rows + '</div><div class="gm-msg ' + (cls || '') + '">' + (msg || '') + '</div>' + statLine('whereabouts'));
      app.querySelectorAll('[data-m]').forEach(function (x) { x.onclick = function () { whereabouts(x.dataset.m === 'd'); }; });
      var inp = app.querySelector('.gm-in'); if (!inp) return;
      var sug = app.querySelector('.wb-sug');
      function opts() { var q = inp.value.trim().toLowerCase(); return C.filter(function (c) { return q && c[0].toLowerCase().indexOf(q) >= 0 && guesses.indexOf(c) < 0; }).slice(0, 8); }
      function guess(c) {
        guesses.push(c);
        var won = c === target; if (won) {} else tone(440 + Math.max(0, 600 - dist(c, target) / 15), 0.18, 'triangle', 0.1);
        if (won || guesses.length === 6) { done = true; finish('whereabouts', won); if (daily) { rec('whereabouts').daily[today] = { g: guesses.map(function (x) { return x[0]; }) }; put(); } }
        if (done) setTimeout(won ? celebrate : sfx.lose, 300);
        draw(done ? (won ? 'Found it in ' + guesses.length + '.' : 'It was ' + target[0] + '.') : '', done ? (won ? 'win' : 'lose') : '');
      }
      inp.oninput = function () { var o = opts(); sug.hidden = !o.length; sug.innerHTML = o.map(function (c, i) { return '<button data-i="' + i + '">' + esc(c[0]) + '</button>'; }).join(''); sug.querySelectorAll('button').forEach(function (b) { b.onclick = function () { guess(o[+b.dataset.i]); }; }); };
      inp.onkeydown = function (e) { if (e.key === 'Enter') { var q = inp.value.trim().toLowerCase(), c = C.filter(function (x) { return x[0].toLowerCase() === q; })[0] || opts()[0]; if (c) guess(c); } };
      inp.focus();
    }
    draw(played ? 'You already played today. It was ' + target[0] + '. Try Practice.' : '', played ? 'lose' : '');
  }

  /* ---------- Quizzer: ten quick revision questions ---------- */
  function quizzer() {
    var qs = shuffle(D.quiz).slice(0, 10), i = 0, score = 0, streak = 0, bestStreak = 0, missed = [], timer, left, tk;
    function ask() {
      var q = qs[i], opts = shuffle(q.slice(1)); left = 15;
      shell('Quizzer', 'Ten questions, fifteen seconds each. Keep a streak going.',
        '<div class="qz-meta"><span>Question ' + (i + 1) + ' of 10</span><span>Score ' + score + ' · streak ' + streak + '</span></div><div class="qz-t"><div></div></div><div class="qz-q">' + esc(q[0]) + '</div><div class="qz-opts">' +
        opts.map(function (o) { return '<button class="qz-o" data-a="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div><div class="gm-msg"></div>');
      var bar = app.querySelector('.qz-t div'); bar.animate([{ width: '100%' }, { width: '0%' }], { duration: 15000, easing: 'linear', fill: 'forwards' });
      timer = setTimeout(function () { answer(null); }, 15000); clearInterval(tk); tk = setInterval(function () { left--; if (left > 0 && left <= 3) sfx.tick(); }, 1000);
      app.querySelectorAll('.qz-o').forEach(function (b) { b.onclick = function () { answer(b.dataset.a); }; });
    }
    function answer(a) {
      clearTimeout(timer); clearInterval(tk);
      var q = qs[i], right = a === q[1];
      if (right) { score++; streak++; bestStreak = Math.max(bestStreak, streak); sfx.right(); if (streak >= 3) tone(1319, 0.2, 'triangle', 0.1, 0.2); } else { streak = 0; missed.push(q); sfx.wrong(); }
      app.querySelectorAll('.qz-o').forEach(function (b) { b.disabled = true; if (b.dataset.a === q[1]) b.classList.add('ok'); else if (b.dataset.a === a) b.classList.add('bad'); });
      var m = app.querySelector('.gm-msg'); m.className = 'gm-msg ' + (right ? 'win' : 'lose'); m.textContent = a === null ? 'Out of time.' : right ? 'Correct.' : 'Not quite.';
      setTimeout(function () { i++; if (i < qs.length) ask(); else end(); }, 1100);
    }
    function end() {
      finish('quizzer', score >= 7, score); if (score >= 7) setTimeout(celebrate, 200); else setTimeout(sfx.lose, 200);
      shell('Quizzer', 'Round finished.', '<h2>' + score + ' / 10</h2><p class="gm-sub">Best streak this round: ' + bestStreak + '</p>' +
        (missed.length ? '<p>Worth another look:</p><ol class="qz-rev">' + missed.map(function (q) { return '<li>' + esc(q[0]) + ' <b>' + esc(q[1]) + '</b></li>'; }).join('') + '</ol>' : '<p class="gm-msg win">Flawless.</p>') +
        '<button class="gm-btn pri" data-again>New round</button>' + statLine('quizzer', 'best ' + rec('quizzer').best + '/10'));
      app.querySelector('[data-again]').onclick = quizzer;
    }
    cleanup = function () { clearTimeout(timer); clearInterval(tk); };
    ask();
  }

  /* ---------- home + routing ---------- */
  var cleanup = function () {};
  var GAMES = {
    fivefold: ['Fivefold', 'Guess the hidden five-letter revision word in six tries. A new word every day.', function () { fivefold(true); }, 'fivefold'],
    linkup: ['Linkup', 'A word chain against the computer: each term starts with the last letter of the one before.', linkup, 'linkup'],
    whereabouts: ['Whereabouts', 'Find the mystery country from how far away your guess is and which way to go.', function () { whereabouts(true); }, 'whereabouts'],
    quizzer: ['Quizzer', 'Ten timed questions across chemistry, biology, physics, maths, geography and computing.', quizzer, 'quizzer']
  };
  function home() {
    var cards = Object.keys(GAMES).map(function (k) {
      var g = GAMES[k], r = rec(g[3]);
      return '<button class="gm-card" data-g="' + k + '"><b>' + g[0] + '</b><span>' + g[1] + '</span><small>' + (r.played ? 'Played ' + r.played + ' · won ' + r.won + ' · streak ' + r.streak : 'Not played yet') + '</small></button>';
    }).join('');
    app.innerHTML = '<div class="gm-top"><a class="gm-back" href="/">← All subjects</a>' + muteBtn() + '</div><h1>Games</h1><p class="gm-sub">Only you can see this page. Four small games with revision words, places and questions.</p><div class="gm-grid">' + cards + '</div>';
    app.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { sfx.key(); location.hash = b.dataset.g; }; });
    bindMute();
  }
  function route() {
    cleanup(); cleanup = function () {};
    var k = location.hash.slice(1);
    document.title = (GAMES[k] ? GAMES[k][0] + ' · ' : '') + 'Games · JB Revision';
    if (GAMES[k]) GAMES[k][2](); else home();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  route();
})();
