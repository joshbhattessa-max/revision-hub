/* Listening practice: a short French or Spanish sentence is read out (by the browser's own voice); type what you hear.
   Spelling and accents are marked leniently first, then shown exactly. Nothing is kept except the language and speed. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$;
  // [sentence, English]
  var S = {
    fr: ['fr-FR', [
      ['Je m’appelle Sophie et j’ai quinze ans.', 'My name is Sophie and I am fifteen.'],
      ['J’habite dans une petite ville près de Lyon.', 'I live in a small town near Lyon.'],
      ['Mon frère joue au football tous les samedis.', 'My brother plays football every Saturday.'],
      ['Le week-end dernier, je suis allé au cinéma avec mes amis.', 'Last weekend I went to the cinema with my friends.'],
      ['Demain, il va pleuvoir dans le nord du pays.', 'Tomorrow it is going to rain in the north of the country.'],
      ['Ma matière préférée est l’histoire parce que c’est intéressant.', 'My favourite subject is history because it is interesting.'],
      ['Je voudrais un café et un croissant, s’il vous plaît.', 'I would like a coffee and a croissant, please.'],
      ['Pour aller à la gare, tournez à gauche puis continuez tout droit.', 'To get to the station, turn left then carry straight on.'],
      ['Nous avons passé nos vacances en Espagne l’été dernier.', 'We spent our holidays in Spain last summer.'],
      ['Ma mère travaille dans un hôpital comme infirmière.', 'My mother works in a hospital as a nurse.'],
      ['Le collège commence à huit heures vingt et finit à quinze heures trente.', 'School starts at 8:20 and finishes at 3:30.'],
      ['Je ne mange pas de viande parce que je suis végétarien.', 'I do not eat meat because I am vegetarian.'],
      ['Si j’ai le temps, je ferai du sport après les cours.', 'If I have time, I will do sport after lessons.'],
      ['Il faut protéger l’environnement et recycler le plastique.', 'We must protect the environment and recycle plastic.'],
      ['Ma chambre est grande et il y a un ordinateur sur le bureau.', 'My bedroom is big and there is a computer on the desk.'],
      ['Quand j’étais petit, j’habitais à la campagne.', 'When I was little, I lived in the countryside.'],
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
      ['El fin de semana pasado fui al cine con mis amigos.', 'Last weekend I went to the cinema with my friends.'],
      ['Mañana va a llover en el norte del país.', 'Tomorrow it is going to rain in the north of the country.'],
      ['Mi asignatura favorita es la historia porque es interesante.', 'My favourite subject is history because it is interesting.'],
      ['Quisiera un café con leche y una tostada, por favor.', 'I would like a white coffee and a piece of toast, please.'],
      ['Para ir a la estación, gire a la izquierda y siga todo recto.', 'To get to the station, turn left and carry straight on.'],
      ['Pasamos las vacaciones en Francia el verano pasado.', 'We spent our holidays in France last summer.'],
      ['Mi madre trabaja en un hospital como enfermera.', 'My mother works in a hospital as a nurse.'],
      ['Las clases empiezan a las ocho y media y terminan a las tres.', 'Lessons start at 8:30 and finish at 3.'],
      ['No como carne porque soy vegetariano.', 'I do not eat meat because I am vegetarian.'],
      ['Si tengo tiempo, haré deporte después de las clases.', 'If I have time, I will do sport after lessons.'],
      ['Es importante proteger el medio ambiente y reciclar el plástico.', 'It is important to protect the environment and recycle plastic.'],
      ['Mi dormitorio es grande y hay un ordenador en el escritorio.', 'My bedroom is big and there is a computer on the desk.'],
      ['Cuando era pequeño, vivía en el campo con mis abuelos.', 'When I was little I lived in the countryside with my grandparents.'],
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
  function plain(s) { // case, accents and punctuation ignored
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/[^a-zñ0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  }
  function words(s) { return s.replace(/[.,!?¿¡]/g, '').replace(/\s+/g, ' ').trim().split(' '); }
  function voiceFor(lang) {
    var vs = window.speechSynthesis ? speechSynthesis.getVoices() : [], p = lang.slice(0, 2);
    return vs.filter(function (v) { return v.lang === lang; })[0] || vs.filter(function (v) { return v.lang.slice(0, 2) === p; })[0] || null;
  }

  T.def('listening', { open: function (el) {
    var st = T.load('listening', { l: 'fr', slow: 0 }), cur = null, last = -1;
    if (!window.speechSynthesis) { el.innerHTML = '<p class="soft">This browser can’t read sentences aloud, so this app can’t run here. Try Chrome, Edge or Safari.</p>'; return; }
    el.innerHTML = '<div class="tl-row">' + T.seg('l', [['fr', 'French'], ['es', 'Spanish']], st.l) + T.seg('slow', [['0', 'Normal speed'], ['1', 'Slow']], String(st.slow)) + '</div>' +
      '<div class="ls-body"></div>';
    var body = $('.ls-body', el);
    function say() {
      var d = S[st.l], u = new SpeechSynthesisUtterance(cur[0]); u.lang = d[0]; u.rate = st.slow ? .6 : .9;
      var v = voiceFor(d[0]); if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
    function next() {
      var d = S[st.l][1], i; do { i = Math.floor(Math.random() * d.length); } while (i === last && d.length > 1);
      last = i; cur = d[i]; draw(); say();
    }
    function draw() {
      body.innerHTML = '<p><button class="tl-btn" data-a="play">▶ Play it again</button></p>' +
        '<form class="pk-f ls-f" autocomplete="off"><input class="pk-a ls-a" type="text" lang="' + st.l + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Type what you hear" placeholder="Type what you hear"><button type="submit" class="tl-btn">Check</button></form>' +
        '<div class="ls-res" aria-live="polite"></div>';
      var f = $('.ls-f', body), a = $('.ls-a', body);
      f.addEventListener('submit', function (e) { e.preventDefault(); if (a.value.trim()) check(a.value); });
      if (!matchMedia('(hover: none)').matches) a.focus({ preventScroll: true });
      if (speechSynthesis.getVoices().length && !voiceFor(S[st.l][0])) $('.ls-res', body).innerHTML = '<p class="soft">No ' + (st.l === 'fr' ? 'French' : 'Spanish') + ' voice is installed on this device, so it may sound off.</p>';
    }
    function check(typed) {
      var want = words(cur[0]), got = words(typed), ok = plain(typed) === plain(cur[0]), exact = typed.trim().replace(/\s+/g, ' ') === cur[0] || words(typed).join(' ') === want.join(' ');
      var marked = want.map(function (w, i) { var r = plain(got[i] || '') === plain(w); return '<span class="' + (r ? '' : 'ls-x') + '">' + esc(w) + '</span>'; }).join(' ');
      $('.ls-f', body).remove();
      $('.ls-res', body).innerHTML = '<p>' + (ok ? (exact ? 'Spot on.' : 'Right, apart from accents or capital letters.') : 'Not quite. The words you missed are underlined.') + '</p>' +
        '<p class="ls-s">' + marked + '</p><p class="soft">' + esc(cur[1]) + '</p>' +
        '<p><button class="tl-btn" data-a="play">▶ Hear it</button> <button class="tl-btn" data-a="next">Next sentence</button></p>';
      var n = $('[data-a=next]', body); if (n && !matchMedia('(hover: none)').matches) n.focus({ preventScroll: true });
    }
    body.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.getAttribute('data-a') === 'play') say(); else next();
    });
    T.onSeg(el, function (k, v) { if (k === 'l') st.l = v; else st.slow = +v; T.save('listening', st); if (k === 'l') next(); });
    if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = function () { };
    next();
  } });
})(window.JBR_TOOLS);
