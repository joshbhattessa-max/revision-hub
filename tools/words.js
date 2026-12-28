/* Tools for words: word counter, verb conjugator (conj.js), vocab tester, quote bank (tools.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;
  function bare(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '\'').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ------------------------------------------------------------------ word counter
  var STOP = ('the a an and or but of to in on at for with by from as is are was were be been being it its this that these those he she they we you i his her their our your my me him them us ' +
    'not no so if then than there here which who whom whose what when where why how all any some each very can could will would shall should may might must do does did done has have had ' +
    'also into out up down over about just more most such only own same too s t').split(' ');
  T.def('words', { open: function (box) {
    var st = T.load('words', { text: '', goal: '' });
    box.innerHTML = '<div class="wc"><textarea class="wc-t" rows="12" placeholder="Type or paste your writing here" aria-label="Your writing">' + esc(st.text) + '</textarea>' +
      '<div class="wc-goal"><label>Aim for<input class="wc-g" inputmode="numeric" value="' + esc(st.goal) + '" placeholder="e.g. 450"> words</label><button type="button" class="tl-btn" data-a="clear">Clear</button></div>' +
      '<table class="tl-table wc-s"><tbody></tbody></table><h2 class="g">Words you use most</h2><p class="wc-top soft"></p></div>';
    var t = $('.wc-t', box), g = $('.wc-g', box);
    function mins(n, wpm) { var m = n / wpm; return m < 1 ? Math.max(0, Math.round(m * 60)) + ' sec' : Math.round(m) + ' min'; }
    function draw() {
      var s = t.value, words = s.match(/[A-Za-zÀ-ÿ0-9]+(?:['’-][A-Za-zÀ-ÿ0-9]+)*/g) || [], n = words.length;
      var sent = (s.match(/[^.!?]+[.!?]+(\s|$)/g) || []).length || (s.trim() ? 1 : 0), paras = s.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length;
      var goal = parseInt(st.goal, 10), rows = [
        ['Words', n + (goal > 0 ? ' <span class="soft">of ' + goal + (n >= goal ? ', done' : ', ' + (goal - n) + ' to go') + '</span>' : '')],
        ['Characters', s.length + ' <span class="soft">(' + s.replace(/\s/g, '').length + ' without spaces)</span>'],
        ['Sentences', sent], ['Paragraphs', paras],
        ['Words in a sentence', sent ? (n / sent).toFixed(1) + ' <span class="soft">on average</span>' : '–'],
        ['Reading time', mins(n, 238)], ['Read aloud', mins(n, 140)], ['Handwritten in an exam', mins(n, 22) + ' <span class="soft">at about 22 words a minute</span>']
      ];
      $('.wc-s tbody', box).innerHTML = rows.map(function (r) { return '<tr><td class="soft">' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('');
      var c = {}; words.forEach(function (w) { w = w.toLowerCase(); if (w.length > 2 && STOP.indexOf(w) < 0 && !/^\d+$/.test(w)) c[w] = (c[w] || 0) + 1; });
      var top = Object.keys(c).filter(function (w) { return c[w] > 1; }).sort(function (a, b) { return c[b] - c[a]; }).slice(0, 12);
      $('.wc-top', box).innerHTML = top.length ? top.map(function (w) { return esc(w) + ' ' + c[w]; }).join(' · ') : 'None repeated yet.';
    }
    var k = 0;
    t.addEventListener('input', function () { st.text = t.value; draw(); clearTimeout(k); k = setTimeout(function () { T.save('words', st); }, 400); });
    g.addEventListener('input', function () { st.goal = g.value; T.save('words', st); draw(); });
    box.addEventListener('click', function (e) { if (e.target.closest('[data-a=clear]') && t.value && confirm('Clear your writing?')) { t.value = st.text = ''; T.save('words', st); draw(); } });
    draw();
    return function () { clearTimeout(k); T.save('words', st); };
  } });

  // ------------------------------------------------------------------ verb conjugator
  var COMMON = {
    fr: ['être', 'avoir', 'aller', 'faire', 'parler', 'finir', 'vendre', 'pouvoir', 'vouloir', 'devoir', 'venir', 'prendre', 'voir', 'dire', 'mettre', 'sortir', 'se lever', 'manger', 'acheter', 'boire'],
    es: ['ser', 'estar', 'tener', 'ir', 'hacer', 'hablar', 'comer', 'vivir', 'poder', 'querer', 'decir', 'jugar', 'salir', 'venir', 'ver', 'dormir', 'pedir', 'levantarse', 'gustar', 'llevar']
  };
  T.def('conjugator', { open: function (box) {
    var st = T.load('conj', { lang: 'fr', v: { fr: 'aller', es: 'ir' } });
    box.innerHTML = '<p class="soft">Loading…</p>';
    Promise.all([T.script('/tools/conj.js?v=2'), T.script('/tools/verbs.js?v=1')]).then(function () {
      box.innerHTML = '<div class="tl-row">' + T.seg('lang', [['fr', 'French'], ['es', 'Spanish']], st.lang) + '</div>' +
        '<input class="tl-search cj-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Verb"><p class="cj-common soft"></p><div class="cj-out" aria-live="polite"></div>';
      var inp = $('.cj-in', box), out = $('.cj-out', box), asTyped = null, V = window.JBR_VERBS;
      function draw() {
        inp.placeholder = st.lang === 'fr' ? 'A French verb, e.g. finir or se laver' : 'A Spanish verb, e.g. comer or levantarse';
        $('.cj-common', box).innerHTML = COMMON[st.lang].map(function (v) { return '<button type="button" class="tl-word" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join(' ');
        var v = inp.value.trim();
        if (!v) { out.innerHTML = ''; return; }
        // what was meant: a slip ('parlr'), missing accents ('etre') or the English ('speak') all find the verb
        var f = asTyped === v ? null : V.find(st.lang, v), use = f ? f.verb : v, r = window.JBR_CONJ(st.lang, use), note = '';
        if (f && !r) { f = null; use = v; r = window.JBR_CONJ(st.lang, v); }
        if (!r) { out.innerHTML = '<p class="soft">' + (st.lang === 'fr' ? 'No French verb looks like that. Type the infinitive: it ends in -er, -ir or -re (or starts with se for a reflexive verb).' : 'No Spanish verb looks like that. Type the infinitive: it ends in -ar, -er or -ir (or -se for a reflexive verb).') + '</p>'; return; }
        if (f && f.fixed) {
          note = '<p class="cj-fix soft">' + (f.english ? 'The ' + (st.lang === 'fr' ? 'French' : 'Spanish') + ' for “' + esc(v) + '”.' : 'Showing ' + esc(f.verb) + '. You typed “' + esc(v) + '”.') +
            (f.guess && window.JBR_CONJ(st.lang, v) ? ' <button type="button" class="tl-word" data-a="typed">Show ' + esc(v) + ' instead</button>' : '') + '</p>';
        }
        var meaning = f ? f.en : V.find(st.lang, use) && !V.find(st.lang, use).fixed ? V.find(st.lang, use).en : '';
        var only3 = !r.people[0] && !!r.people[2];
        var tos = meaning ? meaning.split(/,\s*(?![^()]*\))/).map(function (m) { return /^(can|must)\b/.test(m) ? m : 'to ' + m; }).join(', ') : '';
        out.innerHTML = note + '<p class="cj-head">' + esc(r.inf) + (tos ? ' <span class="cj-mean">' + esc(tos) + '</span>' : '') + '</p><p class="cj-pp soft">Past participle ' + esc(r.pp) + (r.aux ? ', perfect with ' + r.aux : '') + '</p><div class="cj-grid">' + r.tenses.map(function (t) {
          return '<section class="cj-t"><h2 class="g">' + esc(t[0]) + '</h2><ul>' + t[1].map(function (x, i) { return x ? '<li>' + esc(x) + (meaning ? '<span class="cj-en">' + esc(V.en(meaning, t[0], i, only3)) + '</span>' : '') + '</li>' : ''; }).join('') + '</ul></section>';
        }).join('') + '</div><p class="soft tl-note">' + (meaning ? '' : 'This verb isn’t in the list of meanings, so there’s no English. ') + 'Worked out from the rules and a list of irregular verbs. Check unusual verbs in a dictionary.</p>';
      }
      T.onSeg(box, function (k, v) { st.v[st.lang] = inp.value; st.lang = v; inp.value = st.v[v] || ''; T.save('conj', st); draw(); });
      inp.addEventListener('input', function () { st.v[st.lang] = inp.value; T.save('conj', st); draw(); });
      box.addEventListener('click', function (e) { if (e.target.closest('[data-a="typed"]')) { asTyped = inp.value.trim(); draw(); return; } var b = e.target.closest('[data-v]'); if (!b) return; inp.value = b.dataset.v; st.v[st.lang] = b.dataset.v; T.save('conj', st); draw(); });
      inp.value = st.v[st.lang] || ''; draw();
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
  } });

  // ------------------------------------------------------------------ vocab tester
  // theme: 'English = word; English = word'
  var VOCAB = {
    fr: {
      'Basics': 'hello = bonjour; goodbye = au revoir; please = s’il vous plaît; thank you = merci; yes = oui; no = non; why = pourquoi; because = parce que; but = mais; also = aussi; always = toujours; never = jamais; often = souvent; sometimes = quelquefois; today = aujourd’hui; tomorrow = demain; yesterday = hier; now = maintenant; with = avec; without = sans',
      'Family and friends': 'mother = la mère; father = le père; brother = le frère; sister = la sœur; grandmother = la grand-mère; grandfather = le grand-père; parents = les parents; friend (boy) = l’ami; friend (girl) = l’amie; uncle = l’oncle; aunt = la tante; cousin (boy) = le cousin; husband = le mari; wife = la femme; to get on well = s’entendre bien; kind = gentil; funny = drôle; annoying = énervant; shy = timide; lazy = paresseux',
      'School': 'school = l’école; secondary school = le collège; subject = la matière; homework = les devoirs; teacher = le professeur; timetable = l’emploi du temps; break = la récréation; uniform = l’uniforme; rule = la règle; exam = l’examen; to learn = apprendre; to study = étudier; science = les sciences; history = l’histoire; geography = la géographie; maths = les maths; easy = facile; difficult = difficile; useful = utile; boring = ennuyeux',
      'Free time': 'free time = le temps libre; hobby = le passe-temps; to play = jouer; music = la musique; film = le film; book = le livre; reading = la lecture; sport = le sport; swimming = la natation; football = le foot; mobile phone = le portable; video game = le jeu vidéo; social media = les réseaux sociaux; to go out = sortir; cinema = le cinéma; concert = le concert; weekend = le week-end; to watch = regarder; to listen = écouter; to dance = danser',
      'Food and drink': 'food = la nourriture; bread = le pain; cheese = le fromage; meat = la viande; chicken = le poulet; fish = le poisson; vegetables = les légumes; fruit = les fruits; apple = la pomme; water = l’eau; milk = le lait; breakfast = le petit déjeuner; lunch = le déjeuner; dinner = le dîner; healthy = sain; to eat = manger; to drink = boire; sweet things = les sucreries; vegetarian = végétarien; meal = le repas',
      'Town and travel': 'town = la ville; village = le village; shop = le magasin; market = le marché; church = l’église; station = la gare; museum = le musée; park = le parc; beach = la plage; street = la rue; car = la voiture; train = le train; plane = l’avion; bus = le bus; on foot = à pied; near = près de; far from = loin de; opposite = en face de; left = à gauche; right = à droite',
      'Holidays': 'holidays = les vacances; hotel = l’hôtel; campsite = le camping; abroad = à l’étranger; suitcase = la valise; ticket = le billet; sea = la mer; mountain = la montagne; countryside = la campagne; sun = le soleil; weather = le temps; it’s hot = il fait chaud; it’s cold = il fait froid; it’s raining = il pleut; to travel = voyager; to stay = rester; to book = réserver; trip = le voyage; souvenir = le souvenir; passport = le passeport',
      'The world': 'environment = l’environnement; pollution = la pollution; rubbish = les déchets; to recycle = recycler; planet = la planète; global warming = le réchauffement climatique; energy = l’énergie; to protect = protéger; poverty = la pauvreté; homeless people = les sans-abri; volunteer = le bénévole; charity = l’association caritative; health = la santé; to smoke = fumer; future = l’avenir; job = le métier; to work = travailler; university = l’université; dream = le rêve; career = la carrière'
    },
    es: {
      'Basics': 'hello = hola; goodbye = adiós; please = por favor; thank you = gracias; yes = sí; no = no; why = por qué; because = porque; but = pero; also = también; always = siempre; never = nunca; often = a menudo; sometimes = a veces; today = hoy; tomorrow = mañana; yesterday = ayer; now = ahora; with = con; without = sin',
      'Family and friends': 'mother = la madre; father = el padre; brother = el hermano; sister = la hermana; grandmother = la abuela; grandfather = el abuelo; parents = los padres; friend (boy) = el amigo; friend (girl) = la amiga; uncle = el tío; aunt = la tía; cousin (boy) = el primo; husband = el marido; wife = la mujer; to get on well = llevarse bien; kind = amable; funny = gracioso; annoying = molesto; shy = tímido; lazy = perezoso',
      'School': 'school = el colegio; secondary school = el instituto; subject = la asignatura; homework = los deberes; teacher = el profesor; timetable = el horario; break = el recreo; uniform = el uniforme; rule = la norma; exam = el examen; to learn = aprender; to study = estudiar; science = las ciencias; history = la historia; geography = la geografía; maths = las matemáticas; easy = fácil; difficult = difícil; useful = útil; boring = aburrido',
      'Free time': 'free time = el tiempo libre; hobby = el pasatiempo; to play (a sport) = jugar; music = la música; film = la película; book = el libro; reading = la lectura; sport = el deporte; swimming = la natación; football = el fútbol; mobile phone = el móvil; video game = el videojuego; social media = las redes sociales; to go out = salir; cinema = el cine; concert = el concierto; weekend = el fin de semana; to watch = ver; to listen = escuchar; to dance = bailar',
      'Food and drink': 'food = la comida; bread = el pan; cheese = el queso; meat = la carne; chicken = el pollo; fish = el pescado; vegetables = las verduras; fruit = la fruta; apple = la manzana; water = el agua; milk = la leche; breakfast = el desayuno; lunch = la comida; dinner = la cena; healthy = sano; to eat = comer; to drink = beber; sweets = los caramelos; vegetarian = vegetariano; meal = la comida',
      'Town and travel': 'town = la ciudad; village = el pueblo; shop = la tienda; market = el mercado; church = la iglesia; station = la estación; museum = el museo; park = el parque; beach = la playa; street = la calle; car = el coche; train = el tren; plane = el avión; bus = el autobús; on foot = a pie; near = cerca de; far from = lejos de; opposite = enfrente de; left = a la izquierda; right = a la derecha',
      'Holidays': 'holidays = las vacaciones; hotel = el hotel; campsite = el camping; abroad = en el extranjero; suitcase = la maleta; ticket = el billete; sea = el mar; mountain = la montaña; countryside = el campo; sun = el sol; weather = el tiempo; it’s hot = hace calor; it’s cold = hace frío; it’s raining = llueve; to travel = viajar; to stay = quedarse; to book = reservar; trip = el viaje; souvenir = el recuerdo; passport = el pasaporte',
      'The world': 'environment = el medio ambiente; pollution = la contaminación; rubbish = la basura; to recycle = reciclar; planet = el planeta; global warming = el calentamiento global; energy = la energía; to protect = proteger; poverty = la pobreza; homeless people = las personas sin hogar; volunteer = el voluntario; charity = la organización benéfica; health = la salud; to smoke = fumar; future = el futuro; job = el trabajo; to work = trabajar; university = la universidad; dream = el sueño; career = la carrera'
    }
  };
  var ART = /^(le |la |les |l'|un |une |des |el |los |las |un |una |unos |unas )/;
  function parse(text) {
    return String(text).split(/[;\n]/).map(function (l) { var p = l.split(/\s*[=\t]\s*/); return p.length >= 2 && p[0].trim() && p[1].trim() ? [p[0].trim(), p.slice(1).join(' = ').trim()] : null; }).filter(Boolean);
  }
  T.def('vocab', { open: function (box) {
    var st = T.load('vocab', { lang: 'fr', theme: 'Basics', dir: 'to', own: '' });
    var deck = [], at = 0, right = 0, wrong = [], tries = 0;
    box.innerHTML = '<div class="tl-row">' + T.seg('lang', [['fr', 'French'], ['es', 'Spanish'], ['own', 'Your own list']], st.lang) + '</div><div class="tl-row tl-wrap vb-th"></div>' +
      '<div class="tl-row">' + T.seg('dir', [['to', 'English to the language'], ['from', 'The language to English']], st.dir) + '</div>' +
      '<div class="vb-own" hidden><textarea rows="6" class="vb-o" placeholder="One a line: English = the word&#10;dog = le chien&#10;cat = le chat" aria-label="Your list">' + esc(st.own) + '</textarea></div>' +
      '<div class="vb"></div>';
    var stage = $('.vb', box);
    function themes() {
      var th = $('.vb-th', box), own = st.lang === 'own';
      $('.vb-own', box).hidden = !own;
      if (own) { th.innerHTML = ''; return; }
      if (!VOCAB[st.lang][st.theme] && st.theme !== 'all') st.theme = 'Basics';
      th.innerHTML = T.seg('theme', Object.keys(VOCAB[st.lang]).map(function (k) { return [k, k]; }).concat([['all', 'Everything']]), st.theme);
    }
    function start(list) {
      deck = shuffle((list || (st.lang === 'own' ? parse(st.own) : st.theme === 'all'
        ? [].concat.apply([], Object.keys(VOCAB[st.lang]).map(function (k) { return parse(VOCAB[st.lang][k]); }))
        : parse(VOCAB[st.lang][st.theme]))).slice());
      at = 0; right = 0; wrong = []; tries = 0; ask();
    }
    function ask() {
      if (!deck.length) { stage.innerHTML = '<p class="soft">' + (st.lang === 'own' ? 'Type your words above, one a line, like dog = le chien.' : 'No words.') + '</p>'; return; }
      if (at >= deck.length) {
        stage.innerHTML = '<p class="vb-q">' + right + ' of ' + deck.length + ' right first time.</p>' + (wrong.length ? '<p class="soft">To practise: ' + wrong.map(function (w) { return esc(w[0]) + ' = ' + esc(w[1]); }).join('; ') + '</p>' : '') +
          '<div class="tl-acts">' + (wrong.length ? '<button type="button" class="tl-go" data-a="wrong">Practise those</button>' : '') + '<button type="button" class="tl-btn" data-a="again">Start again</button></div>';
        return;
      }
      var c = deck[at], q = st.dir === 'to' ? c[0] : c[1];
      tries = 0;
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of ' + deck.length + '</p><p class="vb-q">' + esc(q) + '</p>' +
        '<form class="vb-f"><input class="vb-a" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" placeholder="Your answer"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-a="show">Show me</button></div></form><p class="vb-r" aria-live="polite"></p>' +
        (st.lang !== 'own' && st.dir === 'to' ? '<p class="vb-keys">' + (st.lang === 'fr' ? 'é è ê à â ç ô î ù û ë ï œ' : 'á é í ó ú ñ ü ¿ ¡').split(' ').map(function (k) { return '<button type="button" class="tl-word" data-k="' + k + '">' + k + '</button>'; }).join('') + '</p>' : '');
      var a = $('.vb-a', stage); if (!matchMedia('(hover: none)').matches) a.focus();
    }
    function check() {
      var c = deck[at], want = st.dir === 'to' ? c[1] : c[0], a = $('.vb-a', stage), got = a.value, r = $('.vb-r', stage);
      var opts = want.split(/\s*[\/,]\s*|\s+or\s+/).concat([want]);
      var exact = opts.some(function (o) { return o.trim().toLowerCase().replace(/’/g, '\'') === got.trim().toLowerCase().replace(/’/g, '\''); });
      var near = opts.some(function (o) { return bare(o) === bare(got) || bare(o).replace(ART, '') === bare(got).replace(ART, '') || bare(o).replace(/\s*\(.*?\)\s*/g, '') === bare(got); });
      if (exact || near) {
        if (!tries) right++; else if (!wrong.some(function (w) { return w === c; })) wrong.push(c);
        r.innerHTML = exact ? 'Right.' : 'Right, but it’s written <b>' + esc(want) + '</b>.';
        at++; setTimeout(ask, exact ? 700 : 1800);
      } else {
        tries++; if (!wrong.some(function (w) { return w === c; })) wrong.push(c);
        r.innerHTML = tries > 1 ? 'It’s <b>' + esc(want) + '</b>. Type it to carry on.' : 'Not quite. Try again.';
        a.select();
      }
    }
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(); });
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a],[data-k]'); if (!b) return;
      if (b.dataset.k) { var a = $('.vb-a', stage), p = a.selectionStart || a.value.length; a.value = a.value.slice(0, p) + b.dataset.k + a.value.slice(a.selectionEnd || p); a.focus(); a.setSelectionRange(p + 1, p + 1); return; }
      if (b.dataset.a === 'show') { var c = deck[at]; tries = 2; if (!wrong.some(function (w) { return w === c; })) wrong.push(c); $('.vb-r', stage).innerHTML = 'It’s <b>' + esc(st.dir === 'to' ? c[1] : c[0]) + '</b>. Type it to carry on.'; $('.vb-a', stage).focus(); }
      if (b.dataset.a === 'again') start();
      if (b.dataset.a === 'wrong') start(wrong.slice());
    });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('vocab', st); if (k !== 'dir') themes(); start(); });
    var t = 0;
    $('.vb-o', box).addEventListener('input', function (e) { st.own = e.target.value; T.save('vocab', st); clearTimeout(t); t = setTimeout(function () { start(); }, 600); });
    themes(); start();
  } });

  // ------------------------------------------------------------------ quote bank
  // text: [[quote, who and where, themes]]
  var QUOTES = {
    'Macbeth': [
      ['Fair is foul, and foul is fair', 'The witches, Act 1 Scene 1', 'appearance and reality, the supernatural'],
      ['Brave Macbeth (well he deserves that name)', 'The Captain, Act 1 Scene 2', 'loyalty, violence'],
      ['Stars, hide your fires; Let not light see my black and deep desires', 'Macbeth, Act 1 Scene 4', 'ambition, guilt, light and dark'],
      ['Yet do I fear thy nature; It is too full o’ th’ milk of human kindness', 'Lady Macbeth, Act 1 Scene 5', 'ambition, masculinity'],
      ['Come, you spirits That tend on mortal thoughts, unsex me here', 'Lady Macbeth, Act 1 Scene 5', 'the supernatural, gender'],
      ['Look like th’ innocent flower, But be the serpent under ’t', 'Lady Macbeth, Act 1 Scene 5', 'appearance and reality'],
      ['I have no spur To prick the sides of my intent, but only Vaulting ambition', 'Macbeth, Act 1 Scene 7', 'ambition'],
      ['Is this a dagger which I see before me', 'Macbeth, Act 2 Scene 1', 'guilt, the supernatural'],
      ['Will all great Neptune’s ocean wash this blood Clean from my hand?', 'Macbeth, Act 2 Scene 2', 'guilt, blood'],
      ['A little water clears us of this deed', 'Lady Macbeth, Act 2 Scene 2', 'guilt, blood'],
      ['There’s daggers in men’s smiles', 'Donalbain, Act 2 Scene 3', 'appearance and reality, violence'],
      ['O, full of scorpions is my mind, dear wife!', 'Macbeth, Act 3 Scene 2', 'guilt, madness'],
      ['I am in blood Stepp’d in so far that, should I wade no more, Returning were as tedious as go o’er', 'Macbeth, Act 3 Scene 4', 'guilt, violence'],
      ['Double, double toil and trouble; Fire burn and cauldron bubble', 'The witches, Act 4 Scene 1', 'the supernatural'],
      ['By the pricking of my thumbs, Something wicked this way comes', 'Second Witch, Act 4 Scene 1', 'the supernatural, evil'],
      ['Out, damned spot! out, I say!', 'Lady Macbeth, Act 5 Scene 1', 'guilt, madness'],
      ['Here’s the smell of the blood still: all the perfumes of Arabia will not sweeten this little hand', 'Lady Macbeth, Act 5 Scene 1', 'guilt, blood'],
      ['Life’s but a walking shadow, a poor player That struts and frets his hour upon the stage', 'Macbeth, Act 5 Scene 5', 'fate, despair'],
      ['this dead butcher and his fiend-like queen', 'Malcolm, the end of the play', 'evil, kingship']
    ],
    'Romeo and Juliet': [
      ['From forth the fatal loins of these two foes A pair of star-cross’d lovers take their life', 'The Prologue', 'fate, conflict'],
      ['What, drawn, and talk of peace! I hate the word, As I hate hell, all Montagues, and thee', 'Tybalt, Act 1 Scene 1', 'conflict, hate'],
      ['O brawling love! O loving hate!', 'Romeo, Act 1 Scene 1', 'love, conflict'],
      ['Did my heart love till now? forswear it, sight! For I ne’er saw true beauty till this night', 'Romeo, Act 1 Scene 5', 'love'],
      ['My only love sprung from my only hate!', 'Juliet, Act 1 Scene 5', 'love, conflict'],
      ['But, soft! what light through yonder window breaks? It is the east, and Juliet is the sun', 'Romeo, Act 2 Scene 2', 'love, light and dark'],
      ['O Romeo, Romeo! wherefore art thou Romeo?', 'Juliet, Act 2 Scene 2', 'love, family'],
      ['Wisely and slow; they stumble that run fast', 'Friar Laurence, Act 2 Scene 3', 'time, haste'],
      ['These violent delights have violent ends', 'Friar Laurence, Act 2 Scene 6', 'love, fate, violence'],
      ['A plague o’ both your houses!', 'Mercutio, Act 3 Scene 1', 'conflict, family'],
      ['O, I am fortune’s fool!', 'Romeo, Act 3 Scene 1', 'fate'],
      ['Hang thee, young baggage! disobedient wretch!', 'Capulet, Act 3 Scene 5', 'family, gender'],
      ['Then I defy you, stars!', 'Romeo, Act 5 Scene 1', 'fate'],
      ['Thus with a kiss I die', 'Romeo, Act 5 Scene 3', 'love, death'],
      ['For never was a story of more woe Than this of Juliet and her Romeo', 'The Prince, Act 5 Scene 3', 'fate, death']
    ],
    'A Christmas Carol': [
      ['a squeezing, wrenching, grasping, scraping, clutching, covetous, old sinner!', 'The narrator on Scrooge, Stave 1', 'greed'],
      ['secret, and self-contained, and solitary as an oyster', 'The narrator on Scrooge, Stave 1', 'isolation'],
      ['External heat and cold had little influence on Scrooge', 'The narrator, Stave 1', 'isolation'],
      ['“Bah!” said Scrooge, “Humbug!”', 'Scrooge, Stave 1', 'Christmas'],
      ['Are there no prisons?', 'Scrooge, Stave 1', 'poverty, social responsibility'],
      ['If they would rather die, they had better do it, and decrease the surplus population', 'Scrooge, Stave 1', 'poverty, social responsibility'],
      ['I wear the chain I forged in life', 'Marley’s ghost, Stave 1', 'redemption'],
      ['Mankind was my business. The common welfare was my business', 'Marley’s ghost, Stave 1', 'social responsibility'],
      ['Another idol has displaced me', 'Belle, Stave 2 (the idol is “a golden one”: money)', 'greed, love'],
      ['God bless us every one!', 'Tiny Tim, Stave 3', 'family, Christmas'],
      ['This boy is Ignorance. This girl is Want. Beware them both', 'The Ghost of Christmas Present, Stave 3', 'poverty, social responsibility'],
      ['I will honour Christmas in my heart, and try to keep it all the year', 'Scrooge, Stave 4', 'redemption, Christmas'],
      ['I am as light as a feather, I am as happy as an angel, I am as merry as a school-boy', 'Scrooge, Stave 5', 'redemption'],
      ['He became as good a friend, as good a master, and as good a man, as the good old city knew', 'The narrator, Stave 5', 'redemption']
    ],
    'Jekyll and Hyde': [
      ['I incline to Cain’s heresy… I let my brother go to the devil in his own way', 'Utterson, Chapter 1', 'reputation, friendship'],
      ['like some damned Juggernaut', 'Enfield on Hyde, Chapter 1', 'violence, evil'],
      ['something displeasing, something downright detestable', 'Enfield on Hyde, Chapter 1', 'appearance, evil'],
      ['If he be Mr. Hyde… I shall be Mr. Seek', 'Utterson, Chapter 2', 'secrecy'],
      ['Something troglodytic, shall we say?', 'Utterson on Hyde, Chapter 2', 'science, evolution'],
      ['if ever I read Satan’s signature upon a face, it is on that of your new friend', 'Utterson, Chapter 2', 'evil, religion'],
      ['Henry Jekyll became too fanciful for me', 'Lanyon, Chapter 2', 'science'],
      ['with ape-like fury', 'The maid on Hyde, Chapter 4', 'violence, evolution'],
      ['man is not truly one, but truly two', 'Jekyll, Chapter 10', 'duality'],
      ['My devil had been long caged, he came out roaring', 'Jekyll, Chapter 10', 'duality, evil'],
      ['I was slowly losing hold of my original and better self, and becoming slowly incorporated with my second and worse', 'Jekyll, Chapter 10', 'duality']
    ]
  };
  T.def('quotes', { open: function (box) {
    var st = T.load('quotes', { text: 'Macbeth', own: [] }), q = '', test = false, hide = {};
    function all() { var o = {}; Object.keys(QUOTES).forEach(function (k) { o[k] = QUOTES[k]; }); st.own.forEach(function (x) { (o[x[3]] = o[x[3]] || []).push(x); }); return o; }
    box.innerHTML = '<div class="tl-row tl-wrap qb-texts"></div><div class="tl-row"><input class="tl-search qb-s" type="search" placeholder="Find a word or theme, e.g. guilt" aria-label="Find a quotation" autocomplete="off">' +
      '<button type="button" class="tl-btn" data-a="test">Test me</button></div><div class="qb"></div>' +
      '<h2 class="g">Add your own</h2><form class="tl-form qb-add"><label>Text<input name="text" placeholder="An Inspector Calls" required maxlength="80"></label><label class="qb-wide">Quotation<input name="q" required maxlength="400"></label>' +
      '<label>Who and where<input name="who" maxlength="80" placeholder="Mr Birling, Act 1"></label><label>Themes<input name="th" maxlength="80" placeholder="responsibility, class"></label><button type="submit" class="tl-btn">Add</button></form>';
    var out = $('.qb', box);
    function texts() { var A = all(); if (!A[st.text]) st.text = 'Macbeth'; $('.qb-texts', box).innerHTML = T.seg('text', Object.keys(A).map(function (k) { return [k, k]; }), st.text); }
    function blank(s, i) {
      // test: one longer word of each quotation is hidden, the same one until the text changes
      var w = s.split(/(\s+)/), idx = w.map(function (x, j) { return /[A-Za-z]{5,}/.test(x) ? j : -1; }).filter(function (j) { return j >= 0; });
      if (!idx.length) return esc(s);
      var j = hide[i] != null ? hide[i] : (hide[i] = idx[Math.floor(Math.random() * idx.length)]);
      return w.map(function (x, k) { return k === j ? '<button type="button" class="qb-gap" data-g="' + esc(x) + '">' + x.replace(/[A-Za-z]/g, '_') + '</button>' : esc(x); }).join('');
    }
    function draw() {
      var list = all()[st.text] || [], s = q.toLowerCase();
      var rows = list.map(function (x, i) { return [x, i]; }).filter(function (p) { return !s || (p[0][0] + ' ' + p[0][1] + ' ' + p[0][2]).toLowerCase().indexOf(s) >= 0; });
      out.innerHTML = rows.length ? rows.map(function (p) {
        var x = p[0], own = st.own.indexOf(x);
        return '<blockquote class="qb-q"><p class="qb-t">' + (test ? blank(x[0], st.text + p[1]) : esc(x[0])) + '</p><p class="soft">' + esc(x[1]) + (x[2] ? ' · ' + esc(x[2]) : '') +
          (own >= 0 ? ' · <button type="button" class="tl-btn soft" data-del="' + own + '">Remove</button>' : ' · <button type="button" class="tl-btn soft" data-copy="' + p[1] + '">Copy</button>') + '</p></blockquote>';
      }).join('') : '<p class="soft">No quotation matches that.</p>';
      $('[data-a=test]', box).textContent = test ? 'Show them all' : 'Test me';
    }
    T.onSeg(box, function (k, v) { st.text = v; hide = {}; T.save('quotes', st); draw(); });
    $('.qb-s', box).addEventListener('input', function (e) { q = e.target.value.trim(); draw(); });
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a],[data-g],[data-del],[data-copy]'); if (!b) return;
      if (b.dataset.a === 'test') { test = !test; hide = {}; draw(); }
      if (b.dataset.g != null) b.outerHTML = '<b>' + esc(b.dataset.g) + '</b>';
      if (b.dataset.del != null) { st.own.splice(+b.dataset.del, 1); T.save('quotes', st); texts(); draw(); }
      if (b.dataset.copy != null) { var x = all()[st.text][+b.dataset.copy]; T.copy('“' + x[0] + '” (' + x[1] + ')'); }
    });
    $('.qb-add', box).addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, t = f.text.value.trim();
      st.own.push([f.q.value.trim(), f.who.value.trim(), f.th.value.trim(), t]); st.text = t; T.save('quotes', st);
      f.q.value = f.who.value = f.th.value = ''; texts(); draw(); T.toast('Added to ' + t);
    });
    texts(); draw();
  } });
})(window.JBR_TOOLS);
