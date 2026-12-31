/* Listening practice: a short French or Spanish sentence is read out (by the browser's own voice); type what it means in English.
   Also holds the sentences and the answer marking shared with the sentence translator's drill (T.SENT, T.markAns).
   Nothing is kept except the language and speed. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$;
  // [sentence, English]
  var S = {
    fr: ['fr-FR', [
      ['Je m’appelle Sophie et j’ai quinze ans.', 'My name is Sophie and I am fifteen.'],
      ['J’habite dans une petite ville près de Lyon.', 'I live in a small town near Lyon.'],
      ['Mon frère joue au football tous les samedis.', 'My brother plays football every Saturday.'],
      ['Le week-end dernier, je suis allé au cinéma avec mes amis.', 'Last weekend I went to the cinema with my friends.', ['Le week-end dernier, je suis allée au cinéma avec mes amis.', 'Je suis allé au cinéma avec mes amis le week-end dernier.', 'Je suis allée au cinéma avec mes amis le week-end dernier.']],
      ['Demain, il va pleuvoir dans le nord du pays.', 'Tomorrow it is going to rain in the north of the country.'],
      ['Ma matière préférée est l’histoire parce que c’est intéressant.', 'My favourite subject is history because it is interesting.', ['Ma matière préférée est l’histoire car c’est intéressant.', 'Ma matière préférée est l’histoire parce qu’elle est intéressante.']],
      ['Je voudrais un café et un croissant, s’il vous plaît.', 'I would like a coffee and a croissant, please.'],
      ['Pour aller à la gare, tournez à gauche puis continuez tout droit.', 'To get to the station, turn left then carry straight on.'],
      ['Nous avons passé nos vacances en Espagne l’été dernier.', 'We spent our holidays in Spain last summer.', ['L’été dernier, nous avons passé nos vacances en Espagne.', 'On a passé nos vacances en Espagne l’été dernier.']],
      ['Ma mère travaille dans un hôpital comme infirmière.', 'My mother works in a hospital as a nurse.'],
      ['Le collège commence à huit heures vingt et finit à quinze heures trente.', 'School starts at 8:20 and finishes at 3:30.'],
      ['Je ne mange pas de viande parce que je suis végétarien.', 'I do not eat meat because I am vegetarian.', ['Je ne mange pas de viande parce que je suis végétarienne.', 'Je ne mange pas de viande car je suis végétarien.', 'Je ne mange pas de viande car je suis végétarienne.']],
      ['Si j’ai le temps, je ferai du sport après les cours.', 'If I have time, I will do sport after lessons.'],
      ['Il faut protéger l’environnement et recycler le plastique.', 'We must protect the environment and recycle plastic.'],
      ['Ma chambre est grande et il y a un ordinateur sur le bureau.', 'My bedroom is big and there is a computer on the desk.'],
      ['Quand j’étais petit, j’habitais à la campagne.', 'When I was little, I lived in the countryside.', ['Quand j’étais petite, j’habitais à la campagne.', 'Quand j’étais jeune, j’habitais à la campagne.']],
      ['Ils ont acheté des cadeaux pour l’anniversaire de leur grand-mère.', 'They bought presents for their grandmother’s birthday.'],
      ['Après mes examens, je voudrais voyager et visiter le Canada.', 'After my exams I would like to travel and visit Canada.'],
      ['Les réseaux sociaux peuvent être dangereux pour les jeunes.', 'Social media can be dangerous for young people.'],
      ['Il y a un grand parc à côté de chez moi où je fais du vélo.', 'There is a big park next to my house where I ride my bike.'],
      ['Elle a mal à la tête et elle doit aller chez le médecin.', 'She has a headache and has to go to the doctor.'],
      ['Mon père prépare le dîner tous les soirs vers dix-neuf heures.', 'My father makes dinner every evening around 7pm.'],
      ['Le train pour Paris part du quai numéro quatre.', 'The train for Paris leaves from platform number four.'],
      ['Je trouve que le sport est important pour la santé.', 'I think that sport is important for health.']
    ]],
    es: ['es-ES', [
      ['Me llamo Pablo y tengo dieciséis años.', 'My name is Pablo and I am sixteen.'],
      ['Vivo en un piso pequeño cerca del centro de Madrid.', 'I live in a small flat near the centre of Madrid.'],
      ['Mi hermana juega al tenis todos los sábados.', 'My sister plays tennis every Saturday.'],
      ['El fin de semana pasado fui al cine con mis amigos.', 'Last weekend I went to the cinema with my friends.', ['Fui al cine con mis amigos el fin de semana pasado.']],
      ['Mañana va a llover en el norte del país.', 'Tomorrow it is going to rain in the north of the country.'],
      ['Mi asignatura favorita es la historia porque es interesante.', 'My favourite subject is history because it is interesting.'],
      ['Quisiera un café con leche y una tostada, por favor.', 'I would like a white coffee and a piece of toast, please.'],
      ['Para ir a la estación, gire a la izquierda y siga todo recto.', 'To get to the station, turn left and carry straight on.'],
      ['Pasamos las vacaciones en Francia el verano pasado.', 'We spent our holidays in France last summer.', ['El verano pasado pasamos las vacaciones en Francia.', 'Pasamos nuestras vacaciones en Francia el verano pasado.']],
      ['Mi madre trabaja en un hospital como enfermera.', 'My mother works in a hospital as a nurse.'],
      ['Las clases empiezan a las ocho y media y terminan a las tres.', 'Lessons start at 8:30 and finish at 3.'],
      ['No como carne porque soy vegetariano.', 'I do not eat meat because I am vegetarian.', ['No como carne porque soy vegetariana.']],
      ['Si tengo tiempo, haré deporte después de las clases.', 'If I have time, I will do sport after lessons.'],
      ['Es importante proteger el medio ambiente y reciclar el plástico.', 'It is important to protect the environment and recycle plastic.'],
      ['Mi dormitorio es grande y hay un ordenador en el escritorio.', 'My bedroom is big and there is a computer on the desk.'],
      ['Cuando era pequeño, vivía en el campo con mis abuelos.', 'When I was little I lived in the countryside with my grandparents.', ['Cuando era pequeña, vivía en el campo con mis abuelos.']],
      ['Compraron regalos para el cumpleaños de su abuela.', 'They bought presents for their grandmother’s birthday.'],
      ['Después de los exámenes, me gustaría viajar y visitar México.', 'After my exams I would like to travel and visit Mexico.'],
      ['Las redes sociales pueden ser peligrosas para los jóvenes.', 'Social media can be dangerous for young people.'],
      ['Hay un parque grande al lado de mi casa donde monto en bici.', 'There is a big park next to my house where I ride my bike.'],
      ['Ella tiene dolor de cabeza y tiene que ir al médico.', 'She has a headache and has to go to the doctor.'],
      ['Mi padre prepara la cena todas las noches a las nueve.', 'My father makes dinner every evening at nine.'],
      ['El tren para Barcelona sale de la vía número cuatro.', 'The train for Barcelona leaves from platform number four.'],
      ['Creo que el deporte es importante para la salud.', 'I think that sport is important for health.']
    ]]
  };
  function voiceFor(lang) {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [], p = lang.slice(0, 2);
    return vs.filter(function (v) { return v.lang === lang; })[0] || vs.filter(function (v) { return v.lang.slice(0, 2) === p; })[0] || null;
  }

  // ------------------------------------------------------------------ marking
  function plain(s) { // case, accents and punctuation ignored
    return s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘'´`-]/g, ' ').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  }
  // I'm -> I am, don't -> do not
  function long(s) {
    return String(s).toLowerCase().replace(/[’‘´`]/g, '\'').replace(/\bcan't\b|\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/\bi'?m\b/g, 'i am')
      .replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would').replace(/'s (got|been)\b/g, ' has $1').replace(/\b(it|he|she|that|there|what)'s\b/g, '$1 is');
  }
  // times and numbers written one way: half past three, 3.30 and 15:30 are all 330
  var NUM = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  function figures(s) {
    NUM.forEach(function (w, i) { s = s.replace(new RegExp('\\b' + w + '\\b(?! (?:of|day))', 'g'), i ? String(i + 1) : w); });
    return s.replace(/\bhalf past (\d+)/g, '$130').replace(/\bquarter past (\d+)/g, '$115').replace(/\b20 past (\d+)/g, '$120').replace(/\b(\d{1,2})[:. ]([0-5]0)\b/g, '$1$2')
      .replace(/\b(1[3-9]|2[0-3])([0-5]0)\b/g, function (m, h, n) { return (h - 12) + n; }).replace(/\b19(:00)?\b/g, '7').replace(/\b(\d+)\s*(pm|am|o'?clock)\b/g, '$1');
  }
  // words that mean the same
  var SAME = ['mum|mom|mother', 'dad|father', 'film|movie', 'flat|apartment', 'favourite|favorite', 'bike|bicycle|cycle|cycling', 'small|little|young', 'big|large', 'makes|make|prepares|prepare|cooks|cook', 'start|starts|begin|begins', 'finish|finishes|end|ends',
    'lessons|classes|lesson|class|school', 'presents|gifts', 'holidays|holiday|vacation|vacations', 'house|home', 'leaves|departs', 'near|close to', 'next to|beside|near', 'must|have to|has to|need to|needs to|have got to|has got to', 'name|called|named', 'has|has got', 'have|have got', 'would like|want|would love|wish', 'dinner|tea|supper|evening meal',
    'doctor|doctors|gp', 'maths|math|mathematics', 'football|soccer', 'social media|social networks', 'headache|head hurts|head ache|sore head', 'travel|go travelling', 'sport|sports|exercise', 'town|city', 'countryside|country', 'think|believe|find', 'every|each|all', 'night|evening|nights|evenings'];
  var STOP = 'the a an to of is are was were be been am do does did it its i my me we us our you your he she they them their his her and or but so in on at for with by from as that this there going'.split(' ');
  function stem(w) { return w.length > 3 ? w.replace(/(ing|ed|es|s)$/, '').replace(/e$/, '') : w; }
  function mw(s) { return plain(figures(long(s).replace(/[’']s\b/g, 's'))).split(' ').filter(Boolean); }
  function negative(w) { return w.indexOf('not') >= 0 || w.indexOf('never') >= 0; }
  // which words of want are also in got, in order (so one extra word doesn't spoil the rest)
  function inOrder(got, want) {
    var t = [], i, j, hit = [];
    for (i = got.length; i >= 0; i--) { t[i] = []; for (j = want.length; j >= 0; j--) t[i][j] = i === got.length || j === want.length ? 0 : got[i] === want[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]); }
    for (i = 0, j = 0; i < got.length && j < want.length;) { if (got[i] === want[j]) { hit[j] = 1; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return { n: t[0][0], hit: hit };
  }
  // typed against the model answer. lang 'en': enough of its main words (any wording); otherwise word by word, accents forgiven.
  // returns { ok, exact, html } where html shows the model answer with the missed words underlined
  T.markAns = function (typed, ref, lang, alts) {
    var show = ref.replace(/[.,!?¿¡]/g, '').replace(/\s+/g, ' ').trim().split(' ');
    function mark(ok, exact, missed) { return { ok: ok, exact: exact, html: show.map(function (w, i) { return '<span class="' + (missed(w, i) ? 'ls-x' : '') + '">' + esc(w) + '</span>'; }).join(' ') }; }
    if (lang !== 'en') {
      var all = [ref].concat(alts || []), tidy = function (s) { return s.toLowerCase().replace(/[’‘´`]/g, '\'').replace(/[.,!?¿¡]/g, '').replace(/\s+/g, ' ').trim(); };
      // Spanish may say the subject or leave it out
      var key = function (s) { var p = plain(s); return lang === 'es' ? p.replace(/(^| )(yo|nosotros|ellos|ellas|ella)(?= )/g, '') .trim() : p; };
      var ok = all.some(function (a) { return key(a) === key(typed); });
      var exact = all.some(function (a) { return tidy(a) === tidy(typed); });
      if (ok) return mark(true, exact, function () { return false; });
      var flat = [], of = [];
      show.forEach(function (w, i) { plain(w).split(' ').forEach(function (p) { flat.push(p); of.push(i); }); });
      var h = inOrder(plain(typed).split(' '), flat).hit, bad = {};
      of.forEach(function (i, j) { if (!h[j]) bad[i] = 1; });
      return mark(false, false, function (w, i) { return bad[i]; });
    }
    var got = mw(typed), said = ' ' + got.join(' ') + ' ', have = {};
    got.forEach(function (w) { have[stem(w)] = 1; });
    SAME.forEach(function (g) {
      var ways = g.split('|');
      if (ways.some(function (w) { return said.indexOf(' ' + w + ' ') >= 0; })) ways.forEach(function (w) { w.split(' ').forEach(function (x) { have[stem(x)] = 1; }); });
    });
    var need = 0, hit = 0, lost = false, refNeg = negative(mw(ref)), miss = show.map(function (w) {
      var parts = mw(w), main = parts.filter(function (p) { return STOP.indexOf(p) < 0; });
      if (!main.length) return false;
      var found = main.every(function (p) { return have[stem(p)]; });
      need++; if (found) hit++; else if (/\d/.test(main[0]) || main.indexOf('not') >= 0) lost = true;   // a number or a "not" can't be left out
      return !found;
    });
    if (negative(got) && !refNeg) lost = true;
    return mark(!lost && need > 0 && hit / need >= .7, plain(long(typed)) === plain(long(ref)), function (w, i) { return miss[i]; });
  };
  // sentences in a shuffled order, a missed one coming back a few turns later
  T.picker = function (n) {
    var q = [], last = -1;
    return {
      next: function () {
        if (!q.length) { for (var i = 0; i < n; i++) q.splice(Math.floor(Math.random() * (q.length + 1)), 0, i); if (n > 1 && q[0] === last) q.push(q.shift()); }
        return (last = q.shift());
      },
      miss: function () { if (last >= 0 && q.indexOf(last) !== 3) { var k = q.indexOf(last); if (k >= 0) q.splice(k, 1); q.splice(Math.min(3, q.length), 0, last); } }
    };
  };
  T.SENT = S;
  T.def('listening', { open: function (el) {
    var st = T.load('listening', { l: 'fr', slow: 0 }), cur = null, picks = {}, timer = 0, silent = false;
    if (!window.speechSynthesis) { el.innerHTML = '<p class="soft">This browser can’t read sentences aloud, so this app can’t run here. Try Chrome, Edge or Safari.</p>'; return; }
    el.innerHTML = '<div class="tl-row">' + T.seg('l', [['fr', 'French'], ['es', 'Spanish']], st.l) + T.seg('slow', [['0', 'Normal speed'], ['1', 'Slow']], String(st.slow)) + '</div>' +
      '<div class="ls-body"></div>';
    var body = $('.ls-body', el);
    function say(slow) {
      var d = S[st.l], u = new SpeechSynthesisUtterance(cur[0]); u.lang = d[0]; u.rate = slow || st.slow ? .6 : .9;
      var v = voiceFor(d[0]); if (v) u.voice = v;
      u.onerror = function (e) { if (e.error && !/interrupted|canceled|not-allowed/.test(e.error)) { silent = true; voiceNote(); } };
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
    // a device with no voice for the language can still practise by reading
    function voiceNote() {
      var n = $('.ls-voice', body); if (!n) return;
      var name = st.l === 'fr' ? 'French' : 'Spanish', none = silent || !voiceFor(S[st.l][0]);
      n.innerHTML = none ? 'This device has no ' + name + ' voice, so you may hear nothing or the wrong accent. Add one in your device’s language settings. <button type="button" class="tl-word" data-a="read">Read the sentence instead</button>' : '';
    }
    function next() {
      var d = S[st.l][1], p = picks[st.l] || (picks[st.l] = T.picker(d.length));
      cur = d[p.next()]; draw(); say();
    }
    function hover() { return !matchMedia('(hover: none)').matches; }
    function draw() {
      body.innerHTML = '<p class="tl-acts"><button type="button" class="tl-btn" data-a="play"><i class="tl-play" aria-hidden="true"></i>Play it again</button><button type="button" class="tl-btn" data-a="slow">Play slowly</button></p>' +
        '<form class="pk-f ls-f" autocomplete="off"><input class="pk-a ls-a" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type what it means in English" placeholder="Type what it means in English"><button type="submit" class="tl-btn">Check</button></form>' +
        (hover() ? '<p class="soft ls-tip">Enter on an empty box plays it again. Shift + Enter plays it slowly.</p>' : '') +
        '<p class="soft ls-voice"></p><div class="ls-res" aria-live="polite"></div>';
      var f = $('.ls-f', body), a = $('.ls-a', body);
      f.addEventListener('submit', function (e) { e.preventDefault(); if (a.value.trim()) check(a.value); else say(); });
      a.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); say(true); } });
      if (hover()) a.focus({ preventScroll: true });
      if (speechSynthesis.getVoices().length) voiceNote();
      clearTimeout(timer); timer = setTimeout(voiceNote, 1500);   // voices arrive late in some browsers
    }
    function check(typed) {
      var m = T.markAns(typed, cur[1], 'en');
      if (!m.ok) picks[st.l].miss();
      $('.ls-f', body).remove(); var tip = $('.ls-tip', body); if (tip) tip.remove();
      $('.ls-res', body).innerHTML = '<p>' + (m.ok ? 'Yes, you got it.' : 'Not quite. The main words you missed are underlined.') + '</p>' +
        '<p class="ls-s">' + m.html + '</p><p class="soft" lang="' + st.l + '">' + esc(cur[0]) + '</p>' +
        '<p><button type="button" class="tl-go" data-a="next">Next sentence</button></p>';
      var n = $('[data-a=next]', body); if (n && hover()) n.focus({ preventScroll: true });
    }
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a'), box = $('.ls-a', body);
      if (a === 'next') { next(); return; }
      if (a === 'read') { b.parentNode.innerHTML = '<span lang="' + st.l + '">' + esc(cur[0]) + '</span>'; picks[st.l].miss(); } else say(a === 'slow');
      if (box && hover()) box.focus({ preventScroll: true });
    });
    T.onSeg(el, function (k, v) {
      if (k === 'l') { st.l = v; silent = false; } else st.slow = +v;
      T.save('listening', st); if (k === 'l') next(); else { say(); var a = $('.ls-a', body); if (a && hover()) a.focus({ preventScroll: true }); }
    });
    speechSynthesis.onvoiceschanged = voiceNote;
    next();
    return function () { clearTimeout(timer); speechSynthesis.onvoiceschanged = null; speechSynthesis.cancel(); };
  } });
})(window.JBR_TOOLS);
