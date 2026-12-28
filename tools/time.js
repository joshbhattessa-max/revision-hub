/* Tools that keep time: exam timer, Pomodoro timer, countdown to exams, focus mode (tools.js) */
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

  // ------------------------------------------------------------------ exam timer
  T.def('exam-timer', { open: function (box) {
    var st = T.load('exam', { min: 90, extra: '0' });
    var LEN = [[45, '45 min'], [60, '1 h'], [75, '1 h 15'], [90, '1 h 30'], [105, '1 h 45'], [120, '2 h'], [135, '2 h 15'], [150, '2 h 30']];
    box.innerHTML = '<div class="tl-stage">' +
      '<div class="tl-row"><span class="tl-lab">Paper</span>' + T.seg('min', LEN, st.min) + '</div>' +
      '<div class="tl-row"><span class="tl-lab">Or</span><label class="tl-mini"><input type="number" inputmode="numeric" min="1" max="600" class="tl-n" value="' + st.min + '" aria-label="Minutes"> minutes</label></div>' +
      '<div class="tl-row"><span class="tl-lab">Extra time</span>' + T.seg('extra', [['0', 'None'], ['25', '25%'], ['50', '50%']], st.extra) + '</div>' +
      '<div class="tl-clock" aria-live="off"></div><p class="tl-sub soft"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="reset">Reset</button><button type="button" class="tl-btn" data-a="full">Full screen</button></div></div>';
    var clk = $('.tl-clock', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box), n = $('.tl-n', box), warned = {};
    function len() { return Math.round(st.min * (1 + (+st.extra) / 100)) * 60000; }
    function show(l) {
      clk.textContent = T.clock(l, true);
      var left = Math.ceil(l / 60000);
      sub.textContent = t.running() ? 'Ends at ' + at(l) + (st.extra !== '0' ? ' · ' + hm(st.min) + ' + ' + st.extra + '%' : '')
        : l <= 0 ? 'Time’s up. Pens down.' : hm(len() / 60000) + (st.extra !== '0' ? ' (' + hm(st.min) + ' + ' + st.extra + '% extra time)' : '');
      // a quiet sound at half time, 10 and 5 minutes to go
      [[Math.floor(len() / 120000), 'half'], [10, '10'], [5, '5']].forEach(function (w) {
        if (t.running() && left === w[0] && !warned[w[1]] && len() > w[0] * 60000 * 1.2) { warned[w[1]] = 1; T.chime(1); T.toast(w[1] === 'half' ? 'Half time' : w[1] + ' minutes left'); }
      });
    }
    var t = T.countdown(len(), show, function () { T.chime(5); go.textContent = 'Start'; T.awake(false); show(0); });
    function set() { T.save('exam', st); warned = {}; t.reset(len()); go.textContent = 'Start'; }
    T.onSeg(box, function (k, v) { st[k] = k === 'min' ? +v : v; if (k === 'min') n.value = v; set(); });
    n.addEventListener('input', function () { var v = Math.round(+n.value); if (v > 0 && v <= 600) { st.min = v; T.$$('[data-name=min] button', box).forEach(function (b) { b.setAttribute('aria-checked', String(+b.dataset.v === v)); }); set(); } });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') { if (t.running()) { t.pause(); go.textContent = 'Carry on'; T.awake(false); } else { T.audio(); if (t.left() <= 0) t.reset(len()); t.start(); go.textContent = 'Pause'; T.awake(true); } }
      if (a.dataset.a === 'reset') set();
      if (a.dataset.a === 'full') full($('.tl-stage', box));
    });
    show(len());
    return function () { t.stop(); };
  } });

  // ------------------------------------------------------------------ Pomodoro
  T.def('pomodoro', { open: function (box) {
    var st = T.load('pomo', { plan: '25' }), PLANS = { '25': [25, 5, 15], '50': [50, 10, 20], '15': [15, 3, 10] };
    var phase = 'work', round = 1, done = T.load('pomo-done', { day: '', n: 0 });
    box.innerHTML = '<div class="tl-stage">' +
      '<div class="tl-row"><span class="tl-lab">Plan</span>' + T.seg('plan', [['25', '25 work, 5 break'], ['50', '50 work, 10 break'], ['15', '15 work, 3 break']], st.plan) + '</div>' +
      '<p class="tl-phase"></p><div class="tl-clock"></div><p class="tl-sub soft"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="skip">Skip</button><button type="button" class="tl-btn" data-a="reset">Reset</button><button type="button" class="tl-btn" data-a="full">Full screen</button></div></div>';
    var clk = $('.tl-clock', box), ph = $('.tl-phase', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box);
    function today() { return new Date().toDateString(); }
    function mins() { var p = PLANS[st.plan]; return phase === 'work' ? p[0] : phase === 'long' ? p[2] : p[1]; }
    function label() { ph.textContent = phase === 'work' ? 'Work · round ' + round + ' of 4' : phase === 'long' ? 'Long break' : 'Break'; }
    function count() { if (done.day !== today()) done = { day: today(), n: 0 }; sub.textContent = (done.n ? done.n + ' finished today' : 'None finished yet today') + ' · a long break after every 4'; }
    var t = T.countdown(mins() * 60000, function (l) { clk.textContent = T.clock(l); document.title = T.clock(l) + ' · ' + (phase === 'work' ? 'Work' : 'Break'); }, next);
    function next(skipped) {
      if (phase === 'work') { if (!skipped) { if (done.day !== today()) done = { day: today(), n: 0 }; done.n++; T.save('pomo-done', done); } phase = round % 4 ? 'short' : 'long'; }
      else { phase = 'work'; round = round % 4 + 1; }
      if (!skipped) T.chime(phase === 'work' ? 2 : 3);
      label(); count(); t.reset(mins() * 60000);
      if (!skipped) t.start(); else go.textContent = 'Start';
    }
    T.onSeg(box, function (k, v) { st.plan = v; T.save('pomo', st); phase = 'work'; round = 1; label(); t.reset(mins() * 60000); go.textContent = 'Start'; });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') { if (t.running()) { t.pause(); go.textContent = 'Carry on'; T.awake(false); } else { T.audio(); t.start(); go.textContent = 'Pause'; T.awake(true); } }
      if (a.dataset.a === 'skip') next(true);
      if (a.dataset.a === 'reset') { phase = 'work'; round = 1; label(); t.reset(mins() * 60000); go.textContent = 'Start'; T.awake(false); }
      if (a.dataset.a === 'full') full($('.tl-stage', box));
    });
    label(); count(); t.reset(mins() * 60000);
    return function () { t.stop(); document.title = 'Pomodoro timer · Tools · JB Revision'; };
  } });

  // ------------------------------------------------------------------ countdown to exams
  T.def('countdown', { open: function (box) {
    var list = T.load('exams', []);
    box.innerHTML = '<form class="tl-form tl-add"><label>Exam<input name="name" placeholder="Chemistry Paper 1" maxlength="80" required></label>' +
      '<label>Date<input name="date" type="date" required></label><label>Starts<input name="time" type="time" value="09:00"></label>' +
      '<button type="submit" class="tl-btn">Add</button></form><div class="tl-list"></div>';
    var out = $('.tl-list', box);
    function when(x) { return new Date(x.date + 'T' + (x.time || '09:00')); }
    function draw() {
      var now = Date.now(), up = list.filter(function (x) { return when(x) > now - 36e5 * 3; }).sort(function (a, b) { return when(a) - when(b); });
      var past = list.filter(function (x) { return up.indexOf(x) < 0; });
      if (!list.length) { out.innerHTML = '<p class="soft">Add each of your exams and you’ll see how many days are left until it.</p>'; return; }
      var first = up[0];
      out.innerHTML = (first ? '<p class="tl-next">' + days(when(first) - now) + ' until ' + esc(first.name) + '</p>' : '') +
        '<table class="tl-table"><tbody>' + up.map(function (x) { return line(x, when(x) - now); }).join('') + '</tbody></table>' +
        (past.length ? '<h2 class="g">Done</h2><table class="tl-table"><tbody>' + past.map(function (x) { return line(x, null); }).join('') + '</tbody></table>' : '');
    }
    function days(ms) {
      if (ms <= 0) return 'Now';
      var d = Math.floor(ms / 864e5);
      if (d >= 2) return d + ' days';
      var h = Math.floor(ms / 36e5); return h >= 1 ? h + ' hour' + (h === 1 ? '' : 's') : Math.ceil(ms / 6e4) + ' min';
    }
    function line(x, ms) {
      var d = when(x), i = list.indexOf(x);
      return '<tr><td>' + esc(x.name) + '</td><td class="soft">' + d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + esc(x.time || '09:00') + '</td>' +
        '<td class="tl-num">' + (ms == null ? '' : days(ms)) + '</td><td><button type="button" class="tl-btn soft" data-del="' + i + '">Remove</button></td></tr>';
    }
    $('form', box).addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target;
      list.push({ name: f.name.value.trim(), date: f.date.value, time: f.time.value || '09:00' }); T.save('exams', list);
      f.name.value = ''; f.name.focus(); draw();
    });
    out.addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (!b) return; list.splice(+b.dataset.del, 1); T.save('exams', list); draw(); });
    draw();
    var iv = setInterval(draw, 60000);
    return function () { clearInterval(iv); };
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
      timers.push(setInterval(function () {
        while (next < a.currentTime + .3) {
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
      '<div class="tl-row"><span class="tl-lab">Timer</span>' + T.seg('min', [['25', '25 min'], ['45', '45 min'], ['60', '1 h'], ['90', '1 h 30'], ['0', 'No timer']], st.min) + '</div>' +
      '<div class="tl-clock"></div><p class="tl-sub soft"></p>' +
      '<div class="tl-acts"><button type="button" class="tl-go" data-a="go">Start</button><button type="button" class="tl-btn" data-a="full">Full screen</button></div></div>';
    var clk = $('.tl-clock', box), sub = $('.tl-sub', box), go = $('[data-a=go]', box), vol = $('.tl-range', box), began = 0, iv = 0;
    function level() { if (gain) gain.gain.setTargetAtTime(Math.pow(st.vol / 100, 2) * .9, gain.context.currentTime, .1); }
    function startSound() {
      stopSound(); if (st.kind === 'none') return;
      var a = T.audio(); if (!a) return;
      gain = a.createGain(); gain.gain.value = 0; gain.connect(a.destination); level(); play = sound(st.kind, gain);
    }
    function stopSound() { if (play) { play.stop(); play = null; } if (gain) { gain.disconnect(); gain = null; } }
    function show(l) { clk.textContent = +st.min ? T.clock(l) : T.clock(began ? Date.now() - began : 0); }
    var t = T.countdown(+st.min * 60000, show, function () { stopSound(); T.chime(3); go.textContent = 'Start'; T.awake(false); sub.textContent = 'Done. Take a break.'; });
    function running() { return +st.min ? t.running() : !!iv; }
    function start() {
      startSound(); T.awake(true); go.textContent = 'Stop'; sub.textContent = '';
      if (+st.min) { if (t.left() <= 0) t.reset(+st.min * 60000); t.start(); } else { began = Date.now(); iv = setInterval(function () { show(0); }, 500); }
    }
    function halt() { stopSound(); t.pause(); clearInterval(iv); iv = 0; go.textContent = 'Start'; T.awake(false); }
    T.onSeg(box, function (k, v) {
      st[k] = v; T.save('focus', st);
      if (k === 'kind' && running()) startSound();
      if (k === 'min') { halt(); began = 0; t.reset(+v * 60000); show(+v * 60000); }
    });
    vol.addEventListener('input', function () { st.vol = +vol.value; T.save('focus', st); level(); });
    box.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'go') { if (running()) halt(); else start(); }
      if (a.dataset.a === 'full') full($('.tl-stage', box));
    });
    show(+st.min * 60000);
    return function () { halt(); };
  } });
})(window.JBR_TOOLS);
