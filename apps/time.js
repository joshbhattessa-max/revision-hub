/* Apps that keep time: exam timer, Pomodoro timer, focus mode (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$;

  function hm(min) { var h = Math.floor(min / 60), m = Math.round(min % 60); return (h ? h + ' h' + (m ? ' ' : '') : '') + (m || !h ? m + ' min' : ''); }
  function at(ms) { var d = new Date(Date.now() + ms); return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  function full(elm) {
    var d = document;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else if (elm.requestFullscreen) elm.requestFullscreen().catch(function () {});
    else if (elm.webkitRequestFullscreen) elm.webkitRequestFullscreen();
  }

  // ------------------------------------------------------------------ shared by the three timers
  var away = {};   // a timer left running while another app is open still rings
  function canFull() { return !!(document.fullscreenEnabled || document.webkitFullscreenEnabled); }
  function fullButton() { return canFull() ? '<button type="button" class="tl-btn" data-a="full">Full screen</button>' : ''; }
  // space presses Start / Pause, the sound still works in a sleeping or reloaded tab, the screen stays on
  // returns {arm: set after starting, off: undo it all}
  function keep(box, id, t, press, finish) {
    var end = 0, clk = $('.tl-clock', box);
    clearTimeout(away[id]);
    function key(e) {
      if (e.key !== ' ' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input:not([type=range]), select, textarea, button, a'))) return;
      e.preventDefault(); press();
    }
    function unlock() { if (t.running()) T.audio(); }
    function seen() { if (!document.hidden && t.running()) { T.awake(false); T.awake(true); } }
    // the window was fitted to the small screen: full screen has its own sizes
    function whole() { if (document.fullscreenElement || document.webkitFullscreenElement) { clk.style.fontSize = ''; box.style.zoom = ''; } }
    var on = [['keydown', key], ['keydown', unlock], ['pointerdown', unlock], ['visibilitychange', seen], ['fullscreenchange', whole], ['webkitfullscreenchange', whole]];
    on.forEach(function (x) { document.addEventListener(x[0], x[1]); });
    // a button clicked with the mouse lets go, so space means Pause and not that button again
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && e.detail) b.blur(); });
    return {
      // one plain timeout for the end: hidden tabs slow repeating timers down to once a minute
      arm: function () { clearTimeout(end); if (t.running() && finish) end = setTimeout(function () { if (t.running() && t.left() <= 50) { t.pause(); finish(); } }, t.left() + 20); },
      off: function (msg) {
        on.forEach(function (x) { document.removeEventListener(x[0], x[1]); });
        clearTimeout(end);
        if (msg && t.running()) away[id] = setTimeout(function () { T.chime(4); T.toast(msg); }, t.left());
        t.stop();
      }
    };
  }
  var OLDEST = 12 * 3600000;   // a timer left longer ago than this is forgotten

  // ------------------------------------------------------------------ exam timer
  // papers for summer 2027: times from the boards' timetables, marks from their June 2026 lists
  var PAPERS = [
    ['AQA GCSE', [['Maths paper', 90, 80], ['Biology, Chemistry or Physics paper', 105, 100], ['Combined Science paper', 75, 70], ['English Language paper', 105, 80], ['English Literature paper 1', 105, 64], ['English Literature paper 2', 135, 96], ['History paper', 120, 84], ['Geography paper 1 or 2', 90, 88], ['Geography paper 3', 90, 76], ['Computer Science paper 1', 120, 90], ['Computer Science paper 2', 105, 90], ['Business paper', 105, 90], ['Economics paper', 105, 80], ['Psychology paper', 105, 100]]],
    ['Edexcel GCSE', [['Maths paper', 90, 80], ['Biology, Chemistry or Physics paper', 105, 100], ['Combined Science paper', 70, 60], ['English Language paper 1', 105, 64], ['English Language paper 2', 125, 96], ['English Literature paper 1', 105, 80], ['English Literature paper 2', 135, 80], ['History paper 1', 80, 52], ['History paper 2', 110, 64], ['History paper 3', 90, 52], ['Computer Science paper 1', 90, 75], ['Computer Science paper 2', 120, 75], ['Business paper', 105, 90]]],
    ['Edexcel International GCSE', [['Maths A paper', 120, 100], ['Biology, Chemistry or Physics paper 1', 120, 110], ['Biology, Chemistry or Physics paper 2', 75, 70]]],
    ['OCR GCSE', [['Maths paper', 90, 100], ['Gateway Biology, Chemistry or Physics paper', 105, 90], ['Computer Science paper', 90, 80]]]
  ];
  function paper(id) {   // "board|name"
    var k = String(id).split('|'), hit = null;
    PAPERS.forEach(function (g) { if (g[0] === k[0]) g[1].forEach(function (p) { if (p[0] === k[1]) hit = { board: g[0], name: p[0], min: p[1], marks: p[2] }; }); });
    return hit;
  }
  T.def('exam-timer', { open: function (box) {
    var st = T.load('exam', { min: 90, extra: '0' });
    var LEN = [[45, '45 min'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30'], [105, '1 h 45'], [120, '2 h'], [135, '2 h 15'], [150, '2 h 30']];
    if (!paper(st.paper)) st.paper = '';
    box.innerHTML = '<div class="tl-stage">' +
      '<div class="tl-row tl-set"><span class="tl-lab">Paper</span><select class="ex-paper" aria-label="Paper"><option value="">Any paper</option>' + PAPERS.map(function (g) {
        return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (p) { var id = g[0] + '|' + p[0]; return '<option value="' + esc(id) + '"' + (id === st.paper ? ' selected' : '') + '>' + esc(p[0] + ', ' + hm(p[1])) + '</option>'; }).join('') + '</optgroup>';
      }).join('') + '</select></div>' +
      '<div class="tl-row tl-set"><span class="tl-lab">Length</span>' + T.seg('min', LEN, st.min) + '<label class="tl-mini"><input type="number" inputmode="numeric" min="1" max="600" class="tl-n" value="' + st.min + '" aria-label="Minutes"> minutes</label></div>' +
      '<div class="tl-row tl-set"><span class="tl-lab">Extra time</span>' + T.seg('extra', [['0', 'None'], ['25', '25%'], ['50', '50%']], st.extra) + '</div>' +
      '<div class="tl-clock" aria-live="off"></div><p class="tl-sub soft" aria-live="polite"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="reset">Reset</button>' + fullButton() + '</div></div>';
    var stage = $('.tl-stage', box), clk = $('.tl-clock', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box), n = $('.tl-n', box), sel = $('.ex-paper', box), warned = {}, note = '', noteFor = 0, begun = false;
    function len() { return Math.round(st.min * (1 + (+st.extra) / 100)) * 60000; }
    function what() {
      var p = paper(st.paper);
      return (p ? p.board + ' ' + p.name + ', ' + p.marks + ' marks, ' + +(len() / 60000 / p.marks).toFixed(1) + ' min a mark' : hm(len() / 60000)) + (st.extra !== '0' ? ' (' + hm(st.min) + ' + ' + st.extra + '% extra time)' : '');
    }
    function show(l) {
      clk.textContent = T.clock(l, true);
      var left = Math.ceil(l / 60000), on = t.running();
      // a quiet sound at half time, 10 and 5 minutes to go (said on the page too: full screen hides pop-ups)
      [[Math.floor(len() / 120000), 'Half time'], [10, '10 minutes left'], [5, '5 minutes left']].forEach(function (w, i) {
        if (on && left === w[0] && !warned[i] && len() > w[0] * 60000 * 1.2) { warned[i] = 1; T.chime(1); note = w[1]; noteFor = Date.now() + 30000; }
      });
      sub.textContent = l <= 0 ? 'Time’s up. Pens down.' : (on && Date.now() < noteFor ? note + ' · ' : '') + (on ? 'Ends at ' + at(l) + ' · ' : begun ? 'Paused · ' : '') + what();
      if (begun) document.title = l <= 0 ? 'Time’s up · Exam timer' : T.clock(l, true) + (on ? '' : ' paused') + ' · Exam';
    }
    function ui() {
      stage.classList.toggle('going', begun);
      go.textContent = t.running() ? 'Pause' : begun && t.left() > 0 ? 'Carry on' : 'Start';
    }
    function done() { T.chime(5); T.awake(false); begun = false; T.save('exam-run', null); ui(); show(0); document.title = 'Time’s up · Exam timer'; }
    var t = T.countdown(len(), show, done);
    var k = keep(box, 'exam', t, press, done);
    function store() { T.save('exam-run', t.running() ? { end: Date.now() + t.left() } : { left: t.left(), at: Date.now() }); }
    function press() {
      if (t.running()) { t.pause(); T.awake(false); }
      else { T.audio(); if (t.left() <= 0 || !begun) t.reset(len()); begun = true; t.start(); T.awake(true); k.arm(); }
      store(); ui(); show(t.left());
    }
    function set() { T.save('exam', st); T.save('exam-run', null); warned = {}; noteFor = 0; begun = false; t.reset(len()); ui(); T.awake(false); document.title = 'Exam timer · Apps'; }
    function mark() { n.value = st.min; T.$$('[data-name=min] button', box).forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.v === st.min)); }); }
    T.onSeg(box, function (name, v) { st[name] = name === 'min' ? +v : v; if (name === 'min') { st.paper = ''; sel.value = ''; mark(); } set(); });
    sel.addEventListener('change', function () { var p = paper(sel.value); st.paper = p ? sel.value : ''; if (p) { st.min = p.min; mark(); } set(); });
    n.addEventListener('input', function () { var v = Math.round(+n.value); if (v > 0 && v <= 600) { st.min = v; st.paper = ''; sel.value = ''; T.$$('[data-name=min] button', box).forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.v === v)); }); set(); } });
    n.addEventListener('keydown', function (e) { if (e.key === 'Enter') { n.blur(); press(); } });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') press();
      if (a.dataset.a === 'reset') set();
      if (a.dataset.a === 'full') full(stage);
    });
    // carry on where it was after a reload or a look at another app
    var run = T.load('exam-run', null);
    if (run && run.end && run.end > Date.now() - OLDEST) {
      var l = run.end - Date.now(); begun = true; t.reset(Math.max(0, l));
      if (l > 0) {
        [Math.floor(len() / 120000), 10, 5].forEach(function (m, i) { if (Math.ceil(l / 60000) < m) warned[i] = 1; });
        t.start(); T.awake(true); k.arm();
      } else { begun = false; T.save('exam-run', null); }
      ui(); show(Math.max(0, l));
    } else if (run && run.left > 0 && run.at > Date.now() - OLDEST) { begun = true; t.reset(run.left); ui(); show(run.left); }
    else show(len());
    return function () { k.off('Exam timer: time’s up'); };
  } });

  // ------------------------------------------------------------------ Pomodoro
  T.def('pomodoro', { open: function (box) {
    var st = T.load('pomo', { plan: '25' }), PLANS = { '25': [25, 5, 15], '50': [50, 10, 20], '15': [15, 3, 10] };
    if (!PLANS[st.plan]) st.plan = '25';
    var phase = 'work', round = 1, done = T.load('pomo-done', { day: '', n: 0 }), begun = false;
    box.innerHTML = '<div class="tl-stage">' +
      '<div class="tl-row tl-set"><span class="tl-lab">Plan</span>' + T.seg('plan', [['25', '25 work, 5 break'], ['50', '50 work, 10 break'], ['15', '15 work, 3 break']], st.plan) + '</div>' +
      '<p class="tl-phase"></p><div class="tl-clock"></div><p class="tl-sub soft"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="skip">Skip</button><button type="button" class="tl-btn" data-a="reset">Reset</button>' + fullButton() + '</div></div>';
    var stage = $('.tl-stage', box), clk = $('.tl-clock', box), ph = $('.tl-phase', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box);
    function today() { return new Date().toDateString(); }
    function mins() { var p = PLANS[st.plan]; return phase === 'work' ? p[0] : phase === 'long' ? p[2] : p[1]; }
    function label() { ph.textContent = phase === 'work' ? 'Work · round ' + round + ' of 4' : phase === 'long' ? 'Long break' : 'Break'; }
    function count() { if (done.day !== today()) done = { day: today(), n: 0 }; sub.textContent = (done.n ? done.n + ' finished today' : 'None finished yet today') + ' · a long break after every 4'; }
    function title(l) { document.title = begun ? T.clock(l) + (t.running() ? '' : ' paused') + ' · ' + (phase === 'work' ? 'Work' : 'Break') : 'Pomodoro timer · Apps'; }
    var t = T.countdown(mins() * 60000, function (l) { clk.textContent = T.clock(l); if (t) title(l); }, function () { next(); });
    var k = keep(box, 'pomo', t, press, function () { next(); });
    function ui() { stage.classList.toggle('going', begun); go.textContent = t.running() ? 'Pause' : begun ? 'Carry on' : 'Start'; title(t.left()); label(); count(); }
    function store() {
      T.save('pomo-run', begun || phase !== 'work' || round > 1 ? { plan: st.plan, phase: phase, round: round, end: t.running() ? Date.now() + t.left() : 0, left: begun && !t.running() ? t.left() : 0, at: Date.now() } : null);
    }
    function advance(finished) {   // on to the next part
      if (phase === 'work') { if (finished) { if (done.day !== today()) done = { day: today(), n: 0 }; done.n++; T.save('pomo-done', done); } phase = round % 4 ? 'short' : 'long'; }
      else { phase = 'work'; round = round % 4 + 1; }
    }
    function run(ms) { begun = true; t.reset(ms); t.start(); T.awake(true); k.arm(); }
    function next(skipped) {
      advance(!skipped);
      if (!skipped) { T.chime(phase === 'work' ? 2 : 3); T.toast(phase === 'work' ? 'Back to work' : 'Time for a break'); run(mins() * 60000); }
      else { begun = false; t.reset(mins() * 60000); T.awake(false); }
      store(); ui();
    }
    function press() {
      if (t.running()) { t.pause(); T.awake(false); }
      else { T.audio(); begun = true; t.start(); T.awake(true); k.arm(); }
      store(); ui();
    }
    function fresh() { phase = 'work'; round = 1; begun = false; t.reset(mins() * 60000); T.awake(false); store(); ui(); }
    T.onSeg(box, function (name, v) { st.plan = v; T.save('pomo', st); fresh(); });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') press();
      if (a.dataset.a === 'skip') next(true);
      if (a.dataset.a === 'reset') fresh();
      if (a.dataset.a === 'full') full(stage);
    });
    t.reset(mins() * 60000);
    // carry on where it was after a reload or a look at another app
    var was = T.load('pomo-run', null);
    if (was && was.plan === st.plan && was.at > Date.now() - OLDEST) {
      phase = was.phase; round = was.round;
      if (was.end > Date.now()) run(was.end - Date.now());
      else if (was.end) {   // it ended while away: the next part has been running since then
        advance(true);
        var rest = was.end + mins() * 60000 - Date.now();
        if (rest > 0) run(rest); else t.reset(mins() * 60000);
      } else if (was.left > 0) { begun = true; t.reset(was.left); }
      else t.reset(mins() * 60000);
      store();
    }
    ui();
    return function () { k.off(phase === 'work' ? 'Pomodoro: time for a break' : 'Pomodoro: break over'); };
  } });

  // ------------------------------------------------------------------ focus mode: a sound and a timer
  function noise(a, kind) {
    var len = a.sampleRate * 4, buf = a.createBuffer(2, len, a.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c), b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
      for (var i = 0; i < len; i++) {
        var w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w * .35;
        else if (kind === 'pink') {
          b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856;
          b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .09; b6 = w * .115926;
        } else { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; }
      }
    }
    var s = a.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  }
  function sound(kind, out) {
    var a = T.audio(), nodes = [], timers = [];
    if (!a) return { stop: function () {} };
    function keep(n) { nodes.push(n); return n; }
    if (kind === 'white' || kind === 'pink' || kind === 'brown') { var s = keep(noise(a, kind)); s.connect(out); s.start(); }
    if (kind === 'rain') {
      var r = keep(noise(a, 'pink')), hp = keep(a.createBiquadFilter()), g = keep(a.createGain());
      hp.type = 'highpass'; hp.frequency.value = 400; g.gain.value = .9; r.connect(hp).connect(g).connect(out); r.start();
      var low = keep(noise(a, 'brown')), lg = keep(a.createGain()); lg.gain.value = .5; low.connect(lg).connect(out); low.start();
      // drops on a roof: little bright ticks at random
      timers.push(setInterval(function () {
        for (var i = 0; i < 6; i++) {
          var t = a.currentTime + Math.random() * .25, o = a.createOscillator(), e = a.createGain();
          o.frequency.value = 2000 + Math.random() * 3000; e.gain.setValueAtTime(.025 * Math.random(), t); e.gain.exponentialRampToValueAtTime(.0001, t + .03);
          o.connect(e).connect(out); o.start(t); o.stop(t + .04);
        }
      }, 250));
    }
    if (kind === 'lofi') {
      // a slow loop of soft seventh chords, a light beat and record crackle, made here (nothing is downloaded)
      var bus = keep(a.createBiquadFilter()); bus.type = 'lowpass'; bus.frequency.value = 1500; bus.connect(out);
      var CH = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], beat = 60 / 72, next = a.currentTime + .1, step = 0;
      function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
      function chord(t, notes) {
        notes.forEach(function (m, i) {
          var o = a.createOscillator(), e = a.createGain(); o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(m); o.detune.value = Math.random() * 8 - 4;
          e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.05, t + .08); e.gain.setTargetAtTime(.0001, t + beat * 3.4, .4);
          o.connect(e).connect(bus); o.start(t); o.stop(t + beat * 4.5);
        });
        var b = a.createOscillator(), be = a.createGain(); b.frequency.value = hz(notes[0] - 24); be.gain.setValueAtTime(.12, t); be.gain.setTargetAtTime(.0001, t + beat * 1.6, .3);
        b.connect(be).connect(bus); b.start(t); b.stop(t + beat * 3);
      }
      function kick(t) { var o = a.createOscillator(), e = a.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .15); e.gain.setValueAtTime(.3, t); e.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(e).connect(out); o.start(t); o.stop(t + .32); }
      var hatBuf = noise(a, 'white').buffer;
      function hat(t, v) { var s = a.createBufferSource(), f = a.createBiquadFilter(), e = a.createGain(); s.buffer = hatBuf; f.type = 'highpass'; f.frequency.value = 7000; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.0001, t + .05); s.connect(f).connect(e).connect(out); s.start(t, Math.random()); s.stop(t + .06); }
      // planned well ahead, as a hidden tab may only wake once a second
      timers.push(setInterval(function () {
        if (next < a.currentTime) next = a.currentTime + .05;
        while (next < a.currentTime + 1.5) {
          var bar = Math.floor(step / 8), s8 = step % 8;
          if (s8 === 0) chord(next, CH[bar % 4]);
          if (s8 === 0 || s8 === 5) kick(next);
          if (s8 === 4) hat(next, .05);
          hat(next + beat / 2 * .12, .015);
          next += beat / 2; step++;
        }
      }, 100));
      var cr = keep(noise(a, 'white')), cf = keep(a.createBiquadFilter()), cg = keep(a.createGain()); cf.type = 'bandpass'; cf.frequency.value = 3000; cg.gain.value = .04; cr.connect(cf).connect(cg).connect(out); cr.start();
    }
    return { stop: function () { timers.forEach(clearInterval); nodes.forEach(function (n) { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); } };
  }
  T.def('focus', { open: function (box) {
    var st = T.load('focus', { kind: 'rain', vol: 50, min: '25' }), play = null, gain = null;
    box.innerHTML = '<div class="tl-stage tl-focus">' +
      '<div class="tl-row"><span class="tl-lab">Sound</span>' + T.seg('kind', [['rain', 'Rain'], ['lofi', 'Lo-fi'], ['white', 'White noise'], ['pink', 'Pink noise'], ['brown', 'Brown noise'], ['none', 'Silence']], st.kind) + '</div>' +
      '<div class="tl-row"><span class="tl-lab">Volume</span><input type="range" min="0" max="100" value="' + st.vol + '" class="tl-range" aria-label="Volume"></div>' +
      '<div class="tl-row"><span class="tl-lab">Timer</span><label class="tl-mini"><input type="number" inputmode="numeric" min="1" max="600" class="tl-n fo-min" value="' + (+st.min || '') + '" placeholder="–" aria-label="Minutes"> minutes</label><span class="soft tl-mini">Leave it empty to count up</span></div>' +
      '<div class="tl-clock"></div><p class="tl-sub soft"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="reset">Reset</button>' + fullButton() + '</div></div>';
    var stage = $('.tl-stage', box), clk = $('.tl-clock', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box), vol = $('.tl-range', box), min = $('.fo-min', box);
    var began = 0, sofar = 0, iv = 0, begun = false;   // began, sofar: for counting up
    function level() { if (gain) gain.gain.setTargetAtTime(Math.pow(st.vol / 100, 2) * .9, gain.context.currentTime, .1); }
    function startSound() {
      stopSound(); if (st.kind === 'none') return;
      var a = T.audio(); if (!a) return;
      gain = a.createGain(); gain.gain.value = 0; gain.connect(a.destination); level(); play = sound(st.kind, gain);
    }
    function stopSound() { if (play) { play.stop(); play = null; } if (gain) { gain.disconnect(); gain = null; } }
    function up() { return sofar + (began ? Date.now() - began : 0); }
    function running() { return +st.min ? t.running() : !!iv; }
    function show(l) {
      var time = T.clock(+st.min ? l : Math.floor(up() / 1000) * 1000);
      clk.textContent = time;
      if (begun) document.title = time + (running() || iv ? '' : ' paused') + ' · Focus';
    }
    function ui() {
      go.textContent = running() ? 'Pause' : begun ? 'Carry on' : 'Start';
      if (!begun) document.title = 'Focus mode · Apps';
    }
    function done() { stopSound(); T.chime(3); begun = false; T.awake(false); T.save('focus-run', null); ui(); sub.textContent = 'Done. Take a break.'; document.title = 'Done · Focus'; }
    var t = T.countdown(+st.min * 60000, function (l) { show(l); }, done);
    // the timer for counting down; counting up has its own below
    var k = keep(box, 'focus', t, press, done);
    function store() {
      T.save('focus-run', !begun ? null : +st.min ? (t.running() ? { end: Date.now() + t.left() } : { left: t.left(), at: Date.now() }) : (iv ? { from: Date.now() - up() } : { up: sofar, at: Date.now() }));
    }
    function start() {
      startSound(); T.awake(true); sub.textContent = ''; begun = true;
      if (+st.min) { if (t.left() <= 0) t.reset(+st.min * 60000); t.start(); k.arm(); } else { began = Date.now(); iv = setInterval(function () { show(0); }, 500); }
      store(); ui(); show(t.left());
    }
    function pause() {
      stopSound(); t.pause(); sofar = up(); began = 0; clearInterval(iv); iv = 0; T.awake(false);
      store(); ui(); show(t.left());
    }
    function reset() {
      pause(); begun = false; sofar = 0; sub.textContent = ''; T.save('focus-run', null);
      t.reset(+st.min * 60000); ui(); show(+st.min * 60000);
    }
    function press() { if (running()) pause(); else start(); }
    T.onSeg(box, function (name, v) {
      st[name] = v; T.save('focus', st);
      if (name === 'kind' && running()) startSound();
    });
    // the time is only ever typed: minutes, or nothing to count up from zero
    min.addEventListener('input', function () {
      var v = Math.round(+min.value); st.min = v > 0 ? String(Math.min(v, 600)) : '0'; T.save('focus', st); reset();
    });
    min.addEventListener('keydown', function (e) { if (e.key === 'Enter') { min.blur(); start(); } });
    vol.addEventListener('input', function () { st.vol = +vol.value; T.save('focus', st); level(); });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') press();
      if (a.dataset.a === 'reset') reset();
      if (a.dataset.a === 'full') full(stage);
    });
    // carry on where it was after a reload (the sound comes back with the first click or key)
    var was = T.load('focus-run', null);
    if (was && +st.min && was.end > Date.now()) { t.reset(was.end - Date.now()); start(); }
    else if (was && +st.min && was.left > 0 && was.at > Date.now() - OLDEST) { begun = true; t.reset(was.left); ui(); }
    else if (was && !+st.min && was.from > Date.now() - OLDEST) { sofar = Date.now() - was.from; start(); }
    else if (was && !+st.min && was.up && was.at > Date.now() - OLDEST) { begun = true; sofar = was.up; ui(); show(0); }
    else { T.save('focus-run', null); show(+st.min * 60000); }
    return function () {
      var left = +st.min && t.running();
      stopSound(); clearInterval(iv); k.off(left ? 'Focus: time’s up' : ''); T.awake(false);
    };
  } });
})(window.JBR_TOOLS);
