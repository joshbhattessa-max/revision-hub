/* Apps for words: word counter, verb conjugator (conj.js), vocab tester, sentence translator (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;
  function bare(s) { return String(s).replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '\'').replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  // accent buttons under a typing box; on a keyboard, Alt and the letter does the same (again for the next accent)
  var ROW = { fr: 'é è ê à â ç ô î ù û ë ï œ', es: 'á é í ó ú ñ ü ¿ ¡', own: 'é è ê à â ç ô î ù û ë ï œ á í ó ú ñ ¿ ¡' };
  var ALT = { fr: { e: 'éèêë', a: 'àâ', c: 'ç', i: 'îï', o: 'ôœ', u: 'ùûü' }, es: { e: 'é', a: 'á', i: 'í', o: 'ó', u: 'úü', n: 'ñ', '/': '¿', '1': '¡' }, own: { e: 'éèêë', a: 'àáâ', c: 'ç', i: 'íîï', o: 'óôœ', u: 'úùûü', n: 'ñ', '/': '¿', '1': '¡' } };
  function accents(lang) {
    return '<p class="vb-keys" data-l="' + lang + '">' + ROW[lang].split(' ').map(function (k) { return '<button type="button" class="tl-word" tabindex="-1" data-k="' + k + '">' + k + '</button>'; }).join(' ') +
      (matchMedia('(hover: none)').matches ? '' : ' <span class="soft vb-alt">Alt + letter</span>') + '</p>';
  }
  function put(a, ch, over) { // ch at the cursor, or in place of the letter before it
    var p = a.selectionStart == null ? a.value.length : a.selectionStart, q = a.selectionEnd == null ? p : a.selectionEnd;
    if (over) p--;
    a.value = a.value.slice(0, p) + ch + a.value.slice(q); a.focus(); a.setSelectionRange(p + 1, p + 1);
    a.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function accentKeys(root, field) {
    root.addEventListener('mousedown', function (e) { if (e.target.closest('[data-k]')) e.preventDefault(); });   // the box keeps the cursor
    root.addEventListener('click', function (e) { var k = e.target.closest('[data-k]'), a = k && $(field, root); if (a) put(a, k.dataset.k); });
    root.addEventListener('keydown', function (e) {
      var a = e.target, row = $('.vb-keys[data-l]', root);
      if (!e.altKey || e.ctrlKey || e.metaKey || !row || !a.matches(field)) return;
      var m = /^(?:Key|Digit)(.)$/.exec(e.code), set = ALT[row.dataset.l][e.code === 'Slash' ? '/' : m ? m[1].toLowerCase() : ''];
      if (!set) return;
      e.preventDefault();
      var before = a.value.charAt((a.selectionStart || 0) - 1), at = set.indexOf(before.toLowerCase()), ch = set.charAt((at + 1) % set.length);
      put(a, e.shiftKey || at >= 0 && before !== before.toLowerCase() ? ch.toUpperCase() : ch, at >= 0);
    });
  }
  function hover() { return !matchMedia('(hover: none)').matches; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // ------------------------------------------------------------------ word counter
  var STOP = ('the a an and or but of to in on at for with by from as is are was were be been being it its this that these those he she they we you i his her their our your my me him them us ' +
    'not no so if then than there here which who whom whose what when where why how all any some each very can could will would shall should may might must do does did done has have had ' +
    'also into out up down over about just more most such only own same too s t').split(' ');
  T.def('words', { open: function (box) {
    var st = T.load('words', { text: '', goal: '' });
    box.innerHTML = '<div class="wc"><textarea class="wc-t" data-fill="110" rows="12" placeholder="Type or paste your writing here" aria-label="Your writing">' + esc(st.text) + '</textarea>' +
      '<div class="wc-goal"><label>Aim for<input class="wc-g" inputmode="numeric" value="' + esc(st.goal) + '" placeholder="e.g. 450"> words</label><button type="button" class="tl-btn" data-a="clear">Clear</button></div>' +
      '<table class="tl-table wc-s"><tbody></tbody></table><h2 class="g">Words you use most</h2><p class="wc-top soft"></p></div>';
    var t = $('.wc-t', box), g = $('.wc-g', box);
    function mins(n, wpm) { var m = n / wpm; return m < 1 ? Math.max(0, Math.round(m * 60)) + ' sec' : Math.round(m) + ' min'; }
    function draw() {
      var s = t.value, words = s.match(/[A-Za-zÀ-ÿŒœ0-9]+(?:(?:['’-]|[.,](?=\d))[A-Za-zÀ-ÿŒœ0-9]+)*/g) || [], n = words.length;
      var sent = s.split(/[.!?]+(?=["'’”)]?(?:\s|$))|\n\s*\n/).filter(function (x) { return /[A-Za-zÀ-ÿ0-9]/.test(x); }).length, paras = s.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length;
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
  // ------------------------------------------------------------------ sentence translator: a sentence is shown, you translate it
  // (English to or from French and Spanish), and it is marked against the model answer. Sentences: listening.js plus these.
  var MORE = {
    fr: [
      ['Je me lève à sept heures et je prends mon petit-déjeuner.', 'I get up at seven and have my breakfast.'],
      ['Il fait très chaud en été dans le sud de la France.', 'It is very hot in summer in the south of France.'],
      ['Mes parents m’ont offert un nouveau téléphone pour Noël.', 'My parents gave me a new phone for Christmas.'],
      ['Je suis fatigué parce que je me suis couché tard hier soir.', 'I am tired because I went to bed late last night.'],
      ['Nous mangeons souvent au restaurant le dimanche.', 'We often eat at a restaurant on Sundays.'],
      ['Mon meilleur ami habite à côté de l’école.', 'My best friend lives next to the school.'],
      ['Je dois faire mes devoirs avant de regarder la télé.', 'I have to do my homework before watching TV.'],
      ['L’année prochaine, je vais étudier les sciences au lycée.', 'Next year I am going to study sciences at sixth form.'],
      ['Elle porte une robe bleue et des chaussures noires.', 'She is wearing a blue dress and black shoes.'],
      ['Il y a beaucoup de touristes en ville en août.', 'There are lots of tourists in town in August.'],
      ['J’adore la musique, surtout le rock et le rap.', 'I love music, especially rock and rap.'],
      ['Où est la boulangerie la plus proche, s’il vous plaît ?', 'Where is the nearest bakery, please?'],
      ['Je me suis bien amusé à la fête hier soir.', 'I had a lot of fun at the party last night.'],
      ['Mon cousin veut devenir ingénieur ou professeur.', 'My cousin wants to become an engineer or a teacher.'],
      ['On pourrait aller à la piscine si tu veux.', 'We could go to the swimming pool if you want.'],
      ['Le professeur nous a donné beaucoup de travail cette semaine.', 'The teacher gave us a lot of work this week.']
    ],
    es: [
      ['Me levanto a las siete y desayuno en la cocina.', 'I get up at seven and have breakfast in the kitchen.'],
      ['Hace mucho calor en verano en el sur de España.', 'It is very hot in summer in the south of Spain.'],
      ['Mis padres me regalaron un móvil nuevo por Navidad.', 'My parents gave me a new phone for Christmas.'],
      ['Estoy cansado porque me acosté tarde anoche.', 'I am tired because I went to bed late last night.'],
      ['Comemos a menudo en un restaurante los domingos.', 'We often eat at a restaurant on Sundays.'],
      ['Mi mejor amigo vive al lado del instituto.', 'My best friend lives next to the school.'],
      ['Tengo que hacer los deberes antes de ver la tele.', 'I have to do my homework before watching TV.'],
      ['El año que viene voy a estudiar ciencias en el bachillerato.', 'Next year I am going to study sciences at sixth form.'],
      ['Ella lleva un vestido azul y zapatos negros.', 'She is wearing a blue dress and black shoes.'],
      ['Hay muchos turistas en la ciudad en agosto.', 'There are lots of tourists in town in August.'],
      ['Me encanta la música, sobre todo el rock y el rap.', 'I love music, especially rock and rap.'],
      ['¿Dónde está la panadería más cercana, por favor?', 'Where is the nearest bakery, please?'],
      ['Me divertí mucho en la fiesta anoche.', 'I had a lot of fun at the party last night.'],
      ['Mi primo quiere ser ingeniero o profesor.', 'My cousin wants to be an engineer or a teacher.'],
      ['Podríamos ir a la piscina si quieres.', 'We could go to the swimming pool if you want.'],
      ['El profesor nos ha puesto mucho trabajo esta semana.', 'The teacher has given us a lot of work this week.']
    ]
  };
  T.def('translate', { open: function (box) {
    var st = T.load('translate', { pair: 'en-fr' }), cur = null, picks = {}, ready = null;
    var PAIRS = [['en-fr', 'English → French'], ['fr-en', 'French → English'], ['en-es', 'English → Spanish'], ['es-en', 'Spanish → English']];
    box.innerHTML = '<div class="tl-row">' + T.seg('pair', PAIRS, st.pair) + '</div><div class="tr-drill"></div>';
    var dr = $('.tr-drill', box);
    function langs() { var p = st.pair.split('-'); return { from: p[0], to: p[1] }; }
    function drill() {
      var l = langs(), lg = l.from === 'en' ? l.to : l.from, list;
      if (!T.SENT) { dr.innerHTML = '<p class="soft">Loading…</p>'; (ready = ready || T.need('listening.js')).then(drill, function () { ready = null; dr.innerHTML = '<p class="soft">Couldn’t load the sentences. Check your connection.</p>'; }); return; }
      list = T.SENT[lg][1].concat(MORE[lg]);
      var pick = picks[st.pair] || (picks[st.pair] = T.picker(list.length)), i = pick.next();
      cur = { q: l.from === 'en' ? list[i][1] : list[i][0], a: l.from === 'en' ? list[i][0] : list[i][1], to: l.to, alts: l.from === 'en' ? list[i][2] : null };
      dr.innerHTML = '<p class="tr-out">' + esc(cur.q) + '</p><form class="pk-f tr-df" autocomplete="off"><input class="pk-a" type="text" lang="' + l.to + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your translation" placeholder="Type it in ' + ({ en: 'English', fr: 'French', es: 'Spanish' })[l.to] + '"><button type="submit" class="tl-btn">Check</button></form>' + (l.to === 'en' ? '' : accents(l.to)) + '<p><button type="button" class="tl-btn soft" data-a="dshow">Show me</button></p><div class="tr-dres" aria-live="polite"></div>';
      var a = $('.pk-a', dr);
      function done(m) {
        if (!m || !m.ok) pick.miss();
        $$('.tr-df, .vb-keys, [data-a=dshow]', dr).forEach(function (x) { x.remove(); });
        $('.tr-dres', dr).innerHTML = (m ? '<p>' + (m.ok ? (m.exact || cur.to === 'en' ? 'Yes, you got it.' : 'Right, apart from the accents.') : 'Not quite. ' + (cur.to === 'en' ? 'The main words you missed' : 'The words you missed') + ' are underlined.') + '</p>' : '') +
          '<p class="ls-s" lang="' + cur.to + '">' + (m ? m.html : esc(cur.a)) + '</p><p><button type="button" class="tl-go" data-a="dnext">Next sentence</button></p>';
        var n = $('[data-a=dnext]', dr); if (n && hover()) n.focus({ preventScroll: true });
      }
      cur.done = done;
      $('.tr-df', dr).addEventListener('submit', function (e) { e.preventDefault(); if (a.value.trim()) done(T.markAns(a.value, cur.a, cur.to, cur.alts)); });
      if (hover()) a.focus({ preventScroll: true });
    }
    accentKeys(dr, '.pk-a');
    dr.addEventListener('click', function (e) { if (e.target.closest('[data-a=dnext]')) drill(); else if (e.target.closest('[data-a=dshow]')) cur.done(null); });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('translate', st); drill(); });
    drill();
  } });

  // ---- the PDF of verb tables: each verb with its meaning, then its tenses four across, on A4
  function loadJs(src, ready) {
    if (ready()) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function verbPdf(title, verbs, want, meaning) {
    return Promise.all([
      loadJs('/vendor/pdf-lib-1.17.1.min.js', function () { return !!window.PDFLib; }),
      loadJs('/vendor/fontkit-1.1.1.min.js', function () { return !!window.fontkit; }),
      fetch('/fonts/inter-tight-500.ttf').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
    ]).then(function (got) {
      var L = window.PDFLib;
      return L.PDFDocument.create().then(function (doc) {
        doc.registerFontkit(window.fontkit); doc.setTitle(title + ': verb tables');
        return doc.embedFont(got[2], { subset: true }).then(function (font) {
          var W = 595.28, H = 841.89, M = 40, COLS = 4, GAP = 14, CW = (W - 2 * M - GAP * (COLS - 1)) / COLS, ink = L.rgb(0, 0, 0), grey = L.rgb(.42, .42, .42), rule = L.rgb(.85, .85, .85);
          var page, y;
          function newPage() { page = doc.addPage([W, H]); y = H - M; }
          function fit(t, size, width) { var s = size; while (s > 5.5 && font.widthOfTextAtSize(t, s) > width) s -= .25; return s; }
          newPage();
          if (verbs.length > 1) { page.drawText(title, { x: M, y: y - 24, size: 24, font: font, color: ink }); y -= 46; }
          verbs.forEach(function (r) {
            var ts = r.tenses.filter(function (t) { return want.indexOf(t[0]) >= 0; }), rows = Math.ceil(ts.length / COLS);
            var rowH = 14 + 6 * 11.5 + 10, h = 30 + rows * rowH + 8;
            if (y - h < M) newPage();
            var en = meaning(r.inf);
            page.drawText(r.inf, { x: M, y: y - 16, size: 16, font: font, color: ink });
            if (en) page.drawText('to ' + en, { x: M + font.widthOfTextAtSize(r.inf, 16) + 10, y: y - 16, size: 9.5, font: font, color: grey });
            var pp = 'Past participle ' + r.pp + (r.aux ? ', perfect with ' + r.aux : '');
            page.drawText(pp, { x: W - M - font.widthOfTextAtSize(pp, 8), y: y - 15, size: 8, font: font, color: grey });
            y -= 30;
            ts.forEach(function (t, i) {
              var c = i % COLS, x = M + c * (CW + GAP), yy = y - Math.floor(i / COLS) * rowH;
              page.drawText(t[0], { x: x, y: yy - 9, size: fit(t[0], 8.5, CW), font: font, color: grey });
              t[1].forEach(function (f, k) { if (f) page.drawText(f, { x: x, y: yy - 24 - k * 11.5, size: fit(f, 9, CW), font: font, color: ink }); });
            });
            y -= rows * rowH;
            page.drawLine({ start: { x: M, y: y }, end: { x: W - M, y: y }, thickness: .5, color: rule });
            y -= 14;
          });
          var n = doc.getPageCount();
          doc.getPages().forEach(function (p, i) { p.drawText((i + 1) + ' / ' + n, { x: W - M - 30, y: 22, size: 8, font: font, color: grey }); 0; });
          return doc.save();
        }).then(function (bytes) { return new Blob([bytes], { type: 'application/pdf' }); });
      });
    });
  }
  T.def('conjugator', { open: function (box) {
    var st = T.load('conj', { lang: 'fr', v: { fr: 'aller', es: 'ir' } });
    if (!st.mode) st.mode = 'look'; if (!st.tense) st.tense = 'all';
    box.innerHTML = '<p class="soft">Loading…</p>';
    Promise.all([T.script('/apps/conj.js?v=3'), T.script('/apps/verbs.js?v=2')]).then(function () {
      box.innerHTML = '<div class="tl-row">' + T.seg('lang', [['fr', 'French'], ['es', 'Spanish']], st.lang) + T.seg('mode', [['look', 'Look up'], ['test', 'Test me']], st.mode) + '<button type="button" class="tl-btn cj-print" data-a="print">Print</button></div>' +
        '<div class="cj-look"><input class="tl-search cj-in" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Verb"><p class="cj-common soft"></p><div class="cj-out" aria-live="polite"></div></div>' +
        '<div class="cj-test"><div class="tl-row tl-wrap cj-tns"></div><div class="vb cj-q"></div></div>';
      var inp = $('.cj-in', box), out = $('.cj-out', box), asTyped = null, V = window.JBR_VERBS, tn = 0;
      // every tense at once where the screen has room for them (a desktop); otherwise as many as the width holds, the names above picking which
      function per() { return window.innerWidth >= 1200 && window.innerHeight >= 800 ? 99 : window.innerWidth >= 1200 ? 4 : window.innerWidth >= 960 ? 3 : 1; }
      function tenses() {
        var ts = $$('.cj-t', out), n = per(), from = Math.floor(Math.min(tn, ts.length - 1) / n) * n;
        out.classList.toggle('all', n >= ts.length);
        ts.forEach(function (x, j) { x.classList.toggle('on', j >= from && j < from + n); });
        $$('.cj-tab', out).forEach(function (x, j) { x.setAttribute('aria-selected', String(j >= from && j < from + n)); });
      }
      out.addEventListener('click', function (ev) {
        var b = ev.target.closest('.cj-tab'); if (!b) return;
        tn = +b.dataset.tn; tenses();
      });
      window.addEventListener('resize', tenses);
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
        out.innerHTML = note + '<p class="cj-head">' + esc(r.inf) + (tos ? ' <span class="cj-mean">' + esc(tos) + '</span>' : '') + '</p><p class="cj-pp soft">Past participle ' + esc(r.pp) + (r.aux ? ', perfect with ' + r.aux : '') + '</p><div class="cj-tabs" role="tablist">' + r.tenses.map(function (t, j) { return '<button type="button" class="cj-tab" role="tab" data-tn="' + j + '" aria-selected="' + (j === tn % r.tenses.length) + '">' + esc(t[0]) + '</button>'; }).join('') +
          '</div><div class="cj-grid">' + r.tenses.map(function (t, j) {
          return '<section class="cj-t' + (j === tn % r.tenses.length ? ' on' : '') + '"><h2 class="g">' + esc(t[0]) + '</h2><ul>' + t[1].map(function (x, i) { return x ? '<li>' + esc(x) + (meaning ? '<span class="cj-en">' + esc(V.en(meaning, t[0], i, only3)) + '</span>' : '') + '</li>' : ''; }).join('') + '</ul></section>';
        }).join('') + '</div><p class="soft tl-note">' + (meaning ? '' : 'This verb isn’t in the list of meanings, so there’s no English. ') + (/^(gustar|encantar|interesar|molestar|doler|importar)$/.test(r.inf) ? 'Usually said the other way round: me ' + esc(r.tenses[0][1][2]) + ' (it), me ' + esc(r.tenses[0][1][5]) + ' (them). ' : '') + 'Worked out from the rules and a list of irregular verbs. Check unusual verbs in a dictionary.</p>';
        tenses();
      }
      // ---- Print: pick the verbs and tenses, then a PDF of their tables opens (as Equations does)
      box.addEventListener('click', function (ev) {
        if (!ev.target.closest('[data-a=print]')) return;
        var shown = $('.cj-head', out) ? inp.value.trim() : '', r0 = shown && window.JBR_CONJ(st.lang, (V.find(st.lang, shown) || {}).verb || shown);
        var names = (r0 || window.JBR_CONJ(st.lang, COMMON[st.lang][5])).tenses.map(function (t) { return t[0]; });
        var d = document.createElement('dialog'); d.className = 'eq-dlg';
        d.innerHTML = '<form method="dialog"><h2>Print verb tables</h2><p class="soft">Which verbs?</p>' +
          (r0 ? '<label class="eq-pick"><input type="radio" name="w" value="one" checked> Just ' + esc(r0.inf) + '</label>' : '') +
          '<label class="eq-pick"><input type="radio" name="w" value="common"' + (r0 ? '' : ' checked') + '> The ' + COMMON[st.lang].length + ' most used ' + (st.lang === 'fr' ? 'French' : 'Spanish') + ' verbs</label>' +
          '<p class="soft">Which tenses?</p><div class="cj-picks">' + names.map(function (n) { return '<label class="eq-pick"><input type="checkbox" name="t" value="' + esc(n) + '" checked> ' + esc(n) + '</label>'; }).join('') + '</div>' +
          '<p class="eq-dlg-b"><button type="submit" class="tl-btn" value="go">Open the PDF</button><button type="submit" class="tl-btn soft" value="">Cancel</button></p><p class="soft eq-dlg-m" aria-live="polite"></p></form>';
        document.body.appendChild(d); d.showModal();
        d.addEventListener('close', function () { d.remove(); });
        d.querySelector('form').addEventListener('submit', function (sev) {
          if (!sev.submitter || sev.submitter.value !== 'go') return;
          sev.preventDefault();
          var want = $$('input[name=t]:checked', d).map(function (i) { return i.value; }), msg = $('.eq-dlg-m', d), which = ($('input[name=w]:checked', d) || {}).value;
          if (!want.length) { msg.textContent = 'Tick at least one tense.'; return; }
          var verbs = which === 'one' && r0 ? [r0] : COMMON[st.lang].map(function (v) { return window.JBR_CONJ(st.lang, v); }).filter(Boolean);
          var phone = matchMedia('(hover: none)').matches, tab = null;
          if (!phone) try { tab = window.open('', '_blank'); if (tab) { tab.document.write('<!doctype html><meta charset="utf-8"><title>Making the PDF…</title><body style="margin:0;height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#333"><p>Making the PDF…</p></body>'); tab.document.close(); } } catch (err) { tab = null; }
          msg.textContent = 'Making the PDF…'; sev.submitter.disabled = true;
          var title = verbs.length === 1 ? verbs[0].inf : (st.lang === 'fr' ? 'French' : 'Spanish') + ' verbs';
          verbPdf(title, verbs, want, function (inf) { var f = V.find(st.lang, inf); return f && !f.fixed ? f.en : ''; }).then(function (blob) {
            return fetch('/api/print', { method: 'POST', credentials: 'same-origin', body: blob, headers: { 'content-type': 'application/pdf', 'x-name': bare(title).replace(/ /g, '-') + '-verb-tables.pdf' } })
              .then(function (r) { return r.ok ? r.json() : null; }, function () { return null; }).then(function (j) {
                var url = j && j.url ? j.url : URL.createObjectURL(blob);
                if (tab) tab.location.href = url; else location.href = url;
                d.close();
              });
          }).catch(function () { if (tab) tab.close(); msg.textContent = 'The PDF couldn’t be made. Try again.'; sev.submitter.disabled = false; });
        });
      });
      // ---- test me: ten forms of common verbs, in the tense picked (or any), typed in
      var tq = $('.cj-q', box), deck = [], at = 0, right = 0, wrong = [], tries = 0, wait = 0;
      accentKeys(tq, '.vb-a');
      var PRON = /^(je |j'|j’|tu |il\/elle\/on |il |elle |on |nous |vous |ils\/elles |ils |elles )/;
      function tenseNames() { var r = window.JBR_CONJ(st.lang, COMMON[st.lang][5]); return r ? r.tenses.map(function (t) { return t[0]; }) : []; }
      function mode() {
        $('.cj-look', box).hidden = st.mode !== 'look'; $('.cj-test', box).hidden = st.mode !== 'test';
        if (st.mode !== 'test') return;
        var names = tenseNames(); if (st.tense !== 'all' && names.indexOf(st.tense) < 0) st.tense = 'all';
        $('.cj-tns', box).innerHTML = T.seg('tense', [['all', 'Any tense']].concat(names.map(function (n) { return [n, n]; })), st.tense);
        begin();
      }
      function begin(list) {
        if (list) deck = shuffle(list.slice());
        else {
          deck = [];
          var verbs = shuffle(COMMON[st.lang].slice());
          for (var i = 0; deck.length < 10 && i < 60; i++) {
            var r = window.JBR_CONJ(st.lang, verbs[i % verbs.length]); if (!r) continue;
            var ts = r.tenses.filter(function (t) { return st.tense === 'all' || t[0] === st.tense; }); if (!ts.length) continue;
            var t = ts[Math.floor(Math.random() * ts.length)], ps = [0, 1, 2, 3, 4, 5].filter(function (j) { return t[1][j]; });
            if (/^(gustar|encantar)$/.test(r.inf)) ps = [2, 5];   // only said as me gusta, me gustan
            var j = ps[Math.floor(Math.random() * ps.length)];
            deck.push({ verb: r.inf, tense: t[0], who: r.people[j] || '', want: t[1][j] });
          }
        }
        at = 0; right = 0; wrong = []; ask();
      }
      function forms(w) {   // what counts as right: with or without the subject, allé(e)s as allé, allée, allés or allées
        var b = [w.replace(/\(e?s?\)/g, ''), w.replace(/\(e\)/g, 'e').replace(/\(es\)/g, 'es'), w.replace(/\(e\)s/g, 's').replace(/\(es\)/g, ''), w], out = [];
        b.forEach(function (x) { out.push(x); out.push(x.replace(PRON, '')); });
        return out;
      }
      function ask() {
        clearTimeout(wait); wait = 0;
        if (at >= deck.length) {
          tq.innerHTML = '<p class="vb-q">' + right + ' of ' + deck.length + ' right first time.</p>' + (wrong.length ? '<p class="soft">To practise: ' + wrong.map(function (c) { return esc(c.verb) + ', ' + esc(c.tense.toLowerCase()) + ', ' + esc(c.who) + ': <b>' + esc(c.want) + '</b>'; }).join('; ') + '</p>' : '') +
            '<div class="tl-acts">' + (wrong.length ? '<button type="button" class="tl-go" data-t="wrong">Practise those</button>' : '') + '<button type="button" class="tl-btn" data-t="again">Ten more</button></div>';
          var go = $('.tl-acts button', tq); if (go && hover()) go.focus({ preventScroll: true });
          return;
        }
        var c = deck[at]; tries = 0;
        tq.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of ' + deck.length + ' · ' + esc(c.tense) + '</p><p class="vb-q">' + esc(c.verb) + '<span class="cj-who"> · ' + esc(c.who) + '</span></p>' +
          '<form class="vb-f"><input class="vb-a" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="The form" placeholder="' + esc(c.who) + ' …"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-t="show">Show me</button></div><p class="vb-r" aria-live="polite"></p></form>' +
          accents(st.lang);
        var a = $('.vb-a', tq); if (hover()) a.focus({ preventScroll: true });
      }
      // the other place this verb has the same letters: hablo is the present, habló the preterite
      function elsewhere(c, got) {
        var r = window.JBR_CONJ(st.lang, c.verb), found = null;
        if (r) r.tenses.forEach(function (t) { t[1].forEach(function (f, j) { if (!found && f && forms(f.toLowerCase()).indexOf(got) >= 0) found = { form: f, tense: t[0], who: r.people[j] }; }); });
        return found;
      }
      function check() {
        if (wait) { ask(); return; }   // Enter again goes straight on
        var c = deck[at], a = $('.vb-a', tq), got = a.value.trim().toLowerCase().replace(/’/g, '\'').replace(/[.!]+$/, '').replace(/\s+/g, ' '), r = $('.vb-r', tq), fs = forms(c.want.toLowerCase().replace(/’/g, '\''));
        if (!got) return;
        var exact = fs.indexOf(got) >= 0, other = exact ? null : elsewhere(c, got), near = !exact && !other && fs.some(function (f) { return bare(f) === bare(got); });
        if (exact || near) {
          if (!tries) right++;
          r.innerHTML = exact ? 'Right.' : 'Right, but it’s written <b>' + esc(c.want) + '</b>.';
          at++; wait = setTimeout(ask, exact ? 700 : 1800);
        } else {
          tries++; if (wrong.indexOf(c) < 0) wrong.push(c);
          var why = other ? esc(got) + ' is the ' + esc(other.tense.toLowerCase()) + (other.who ? ' (' + esc(other.who) + ')' : '') + '. ' : '';
          r.innerHTML = why + (tries > 1 ? 'It’s <b>' + esc(c.want) + '</b>. Type it to carry on.' : 'Not quite. Try again.');
          a.select();
        }
      }
      tq.addEventListener('submit', function (e) { e.preventDefault(); check(); });
      tq.addEventListener('click', function (e) {
        var b = e.target.closest('[data-t]'); if (!b) return;
        if (b.dataset.t === 'show') { if (wait) return; var c = deck[at]; tries = 2; if (wrong.indexOf(c) < 0) wrong.push(c); $('.vb-r', tq).innerHTML = 'It’s <b>' + esc(c.want) + '</b>. Type it to carry on.'; $('.vb-a', tq).focus(); }
        if (b.dataset.t === 'again') begin();
        if (b.dataset.t === 'wrong') begin(wrong);
      });
      T.onSeg(box, function (k, v) {
        if (k === 'mode') { st.mode = v; T.save('conj', st); mode(); return; }
        if (k === 'tense') { st.tense = v; T.save('conj', st); begin(); return; }
        st.v[st.lang] = inp.value; st.lang = v; inp.value = st.v[v] || ''; T.save('conj', st); draw(); mode();
      });
      inp.addEventListener('input', function () { st.v[st.lang] = inp.value; T.save('conj', st); draw(); });
      inp.addEventListener('focus', function () { inp.select(); });   // the next verb types over the last
      box.addEventListener('click', function (e) { if (e.target.closest('[data-a="typed"]')) { asTyped = inp.value.trim(); draw(); return; } var b = e.target.closest('.cj-look .tl-word[data-v]'); if (!b) return; inp.value = b.dataset.v; st.v[st.lang] = b.dataset.v; T.save('conj', st); draw(); });
      inp.value = st.v[st.lang] || ''; draw(); mode();
      if (st.mode === 'look' && hover()) inp.focus({ preventScroll: true });
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
  } });

  // ------------------------------------------------------------------ vocab tester
  // theme: 'English = word; English = word'
  var VOCAB = {
    fr: {
      'Basics': 'hello = bonjour; goodbye = au revoir; please = s’il vous plaît; thank you = merci; yes = oui; no = non; why = pourquoi; because = parce que; but = mais; also = aussi; always = toujours; never = jamais; often = souvent; sometimes = quelquefois / parfois; today = aujourd’hui; tomorrow = demain; yesterday = hier; now = maintenant; with = avec; without = sans',
      'Family and friends': 'mother = la mère; father = le père; brother = le frère; sister = la sœur; grandmother = la grand-mère; grandfather = le grand-père; parents = les parents; friend (boy) = l’ami; friend (girl) = l’amie; uncle = l’oncle; aunt = la tante; cousin (boy) = le cousin; husband = le mari / l’époux; wife = la femme / l’épouse; to get on well = s’entendre bien; kind = gentil / gentille / sympa; funny = drôle / marrant / amusant / rigolo; annoying = énervant / énervante / agaçant; shy = timide; lazy = paresseux / paresseuse',
      'School': 'school = l’école; secondary school = le collège; subject = la matière; homework = les devoirs; teacher = le professeur / la professeure / le prof / la prof; timetable = l’emploi du temps; break = la récréation / la récré; uniform = l’uniforme; rule = la règle; exam = l’examen; to learn = apprendre; to study = étudier; science = les sciences; history = l’histoire; geography = la géographie; maths = les maths / les mathématiques; easy = facile; difficult = difficile / dur; useful = utile; boring = ennuyeux / ennuyeuse / barbant',
      'Free time': 'free time = le temps libre; hobby = le passe-temps / le loisir; to play = jouer; music = la musique; film = le film; book = le livre; reading = la lecture; sport = le sport; swimming = la natation; football = le foot / le football; mobile phone = le portable / le téléphone portable / le téléphone; video game = le jeu vidéo; social media = les réseaux sociaux; to go out = sortir; cinema = le cinéma; concert = le concert; weekend = le week-end; to watch = regarder; to listen = écouter; to dance = danser',
      'Food and drink': 'food = la nourriture; bread = le pain; cheese = le fromage; meat = la viande; chicken = le poulet; fish = le poisson; vegetables = les légumes; fruit = les fruits; apple = la pomme; water = l’eau; milk = le lait; breakfast = le petit déjeuner; lunch = le déjeuner; dinner = le dîner; healthy = sain / saine / bon pour la santé; to eat = manger; to drink = boire; sweet things = les sucreries / les bonbons; vegetarian = végétarien / végétarienne; meal = le repas',
      'Town and travel': 'town = la ville; village = le village; shop = le magasin / la boutique; market = le marché; church = l’église; station = la gare; museum = le musée; park = le parc; beach = la plage; street = la rue; car = la voiture / l’auto; train = le train; plane = l’avion; bus = le bus / l’autobus; on foot = à pied; near = près de; far from = loin de; opposite = en face de; left = à gauche / la gauche; right = à droite / la droite',
      'Holidays': 'holidays = les vacances; hotel = l’hôtel; campsite = le camping; abroad = à l’étranger; suitcase = la valise; ticket = le billet / le ticket; sea = la mer; mountain = la montagne; countryside = la campagne; sun = le soleil; weather = le temps; it’s hot = il fait chaud; it’s cold = il fait froid; it’s raining = il pleut; to travel = voyager; to stay = rester; to book = réserver; trip = le voyage / le trajet; souvenir = le souvenir; passport = le passeport',
      'The world': 'environment = l’environnement; pollution = la pollution; rubbish = les déchets / les ordures; to recycle = recycler; planet = la planète; global warming = le réchauffement climatique; energy = l’énergie; to protect = protéger; poverty = la pauvreté; homeless people = les sans-abri; volunteer = le bénévole / la bénévole; charity = l’association caritative / l’œuvre caritative / l’association; health = la santé; to smoke = fumer; future = l’avenir / le futur; job = le métier / le travail / l’emploi / le boulot; to work = travailler; university = l’université; dream = le rêve; career = la carrière'
    },
    es: {
      'Basics': 'hello = hola; goodbye = adiós; please = por favor; thank you = gracias; yes = sí; no = no; why = por qué; because = porque; but = pero; also = también; always = siempre; never = nunca; often = a menudo / muchas veces; sometimes = a veces / algunas veces; today = hoy; tomorrow = mañana; yesterday = ayer; now = ahora; with = con; without = sin',
      'Family and friends': 'mother = la madre; father = el padre; brother = el hermano; sister = la hermana; grandmother = la abuela; grandfather = el abuelo; parents = los padres; friend (boy) = el amigo; friend (girl) = la amiga; uncle = el tío; aunt = la tía; cousin (boy) = el primo; husband = el marido / el esposo; wife = la mujer / la esposa; to get on well = llevarse bien / llevarse bien con; kind = amable / simpático / simpática; funny = gracioso / graciosa / divertido / divertida; annoying = molesto / molesta / pesado / pesada / irritante; shy = tímido / tímida; lazy = perezoso / perezosa / vago / vaga',
      'School': 'school = el colegio / la escuela; secondary school = el instituto; subject = la asignatura; homework = los deberes / las tareas; teacher = el profesor / la profesora / el profe / la profe; timetable = el horario; break = el recreo; uniform = el uniforme; rule = la norma / la regla; exam = el examen; to learn = aprender; to study = estudiar; science = las ciencias; history = la historia; geography = la geografía; maths = las matemáticas / las mates; easy = fácil; difficult = difícil; useful = útil; boring = aburrido / aburrida',
      'Free time': 'free time = el tiempo libre; hobby = el pasatiempo; to play (a sport) = jugar; music = la música; film = la película; book = el libro; reading = la lectura; sport = el deporte; swimming = la natación; football = el fútbol; mobile phone = el móvil / el teléfono móvil / el teléfono; video game = el videojuego / el juego; social media = las redes sociales; to go out = salir; cinema = el cine; concert = el concierto; weekend = el fin de semana; to watch = ver / mirar; to listen = escuchar; to dance = bailar',
      'Food and drink': 'food = la comida; bread = el pan; cheese = el queso; meat = la carne; chicken = el pollo; fish = el pescado; vegetables = las verduras; fruit = la fruta; apple = la manzana; water = el agua; milk = la leche; breakfast = el desayuno; lunch = la comida; dinner = la cena; healthy = sano / sana / saludable; to eat = comer; to drink = beber; sweets = los caramelos / las chuches / los dulces; vegetarian = vegetariano / vegetariana; meal = la comida',
      'Town and travel': 'town = la ciudad; village = el pueblo; shop = la tienda; market = el mercado; church = la iglesia; station = la estación; museum = el museo; park = el parque; beach = la playa; street = la calle; car = el coche / el carro; train = el tren; plane = el avión; bus = el autobús / el bus; on foot = a pie; near = cerca de; far from = lejos de; opposite = enfrente de; left = a la izquierda; right = a la derecha',
      'Holidays': 'holidays = las vacaciones; hotel = el hotel; campsite = el camping; abroad = en el extranjero; suitcase = la maleta; ticket = el billete / el boleto / la entrada; sea = el mar; mountain = la montaña; countryside = el campo; sun = el sol; weather = el tiempo; it’s hot = hace calor; it’s cold = hace frío; it’s raining = llueve; to travel = viajar; to stay = quedarse; to book = reservar; trip = el viaje; souvenir = el recuerdo; passport = el pasaporte',
      'The world': 'environment = el medio ambiente; pollution = la contaminación; rubbish = la basura; to recycle = reciclar; planet = el planeta; global warming = el calentamiento global; energy = la energía; to protect = proteger; poverty = la pobreza; homeless people = las personas sin hogar; volunteer = el voluntario / la voluntaria; charity = la organización benéfica / la organización caritativa / la ONG; health = la salud; to smoke = fumar; future = el futuro; job = el trabajo / el empleo; to work = trabajar; university = la universidad; dream = el sueño; career = la carrera'
    }
  };
  var ART = /^(le |la |les |l'|un |une |des |el |los |las |unos |unas )/;
  // English words that will do for each other
  var SAME = ['mother|mum|mom', 'father|dad', 'film|movie', 'holidays|holiday|vacation', 'mobile phone|mobile|phone|cellphone', 'football|soccer', 'maths|math|mathematics', 'shop|store', 'rubbish|litter|waste|garbage|trash', 'job|work|occupation',
    'difficult|hard', 'boring|dull', 'funny|amusing', 'kind|nice|friendly', 'shy|timid', 'trip|journey', 'often|frequently', 'sometimes|at times', 'subject|school subject', 'teacher|professor', 'break|break time|playtime', 'exam|test|examination',
    'to get on well|to get along|to get on|to get along well', 'annoying|irritating', 'break time|recess', 'hobby|pastime', 'video game|computer game|videogame', 'social media|social networks', 'to go out|to leave', 'to watch|to look at', 'to listen|to listen to',
    'sweet things|sweets|candy', 'shop|boutique', 'village|small town', 'bus|coach', 'countryside|country', 'campsite|camp site|camping', 'abroad|overseas', 'ticket|note', 'homeless people|the homeless', 'volunteer|voluntary worker', 'charity|charitable organisation',
    'rule|regulation', 'career|profession', 'environment|surroundings', 'weather|time', 'because|as', 'goodbye|bye', 'hello|hi', 'thank you|thanks', 'homework|assignments', 'secondary school|high school', 'sea|ocean', 'sun|sunshine', 'healthy|good for you'];
  // I'm and I am, it's and it is
  function long(s) { return String(s).toLowerCase().replace(/[’‘´`]/g, '\'').replace(/\b(it|he|she|that|there)'s\b/g, '$1 is').replace(/\bi'm\b/g, 'i am').replace(/n't\b/g, ' not'); }
  function tidy(s) { return String(s).toLowerCase().replace(/[’‘´`]/g, '\'').replace(/\s+/g, ' ').replace(/[.!?¡¿]/g, '').trim(); }
  function key(s) { return bare(long(s)).replace(/[' ]/g, ''); }
  function parse(text) {
    return String(text).split(/[;\n]/).map(function (l) { var p = l.split(/\s*[=\t]\s*/); return p.length >= 2 && p[0].trim() && p[1].trim() ? [p[0].trim(), p.slice(1).join(' = ').trim()] : null; }).filter(Boolean);
  }
  function split(s) { return s.split(/\s*[\/,;]\s*|\s+or\s+/).filter(Boolean); }
  // every English answer for a word: its own, its likes, and any other English the same word stands for (la comida: food, lunch, meal)
  function english(card, all) {
    var out = split(card[0]);
    all.forEach(function (w) { if (w !== card && key(split(w[1])[0]) === key(split(card[1])[0])) out = out.concat(split(w[0])); });
    out.slice().forEach(function (o) {
      var b = o.replace(/\s*\(.*?\)/g, '');
      if (b !== o) out.push(b);
      SAME.forEach(function (g) {
        var ways = g.split('|'), t = b.toLowerCase().replace(/^to /, ''), verb = /^to /i.test(b);
        ways.forEach(function (w) { if (w.replace(/^to /, '') === t) ways.forEach(function (x) { out.push(verb && !/^to /.test(x) ? 'to ' + x : x); }); });
      });
    });
    return out;
  }
  // how a typed answer does: { ok, note, gender }
  function judge(got, wants, toEnglish) {
    var t = tidy(got), k = key(got), i, w;
    for (i = 0; i < wants.length; i++) if (tidy(wants[i]) === t) return { ok: true };
    if (toEnglish) {
      var cut = function (x) { return key(String(x).replace(/\(.*?\)/g, '').trim().replace(/^(to|the|a|an) /i, '')); };
      return { ok: wants.some(function (x) { return cut(x) === cut(got); }) };
    }
    for (i = 0; i < wants.length; i++) if (key(wants[i]) === k) return { ok: true, note: 'Right, but it’s written <b>' + esc(wants[i]) + '</b>.' };
    var mine = ART.exec(t), rest = key(t.replace(ART, ''));
    for (i = 0; i < wants.length; i++) {
      w = tidy(wants[i]);
      var theirs = ART.exec(w);
      if (!theirs || key(w.replace(ART, '')) !== rest) continue;
      if (!mine) return { ok: true, note: 'Right, but remember the article: <b>' + esc(wants[i]) + '</b>.' };
      var a = mine[1].trim(), b = theirs[1].trim(), g = { le: 'm', un: 'm', el: 'm', la: 'f', une: 'f', una: 'f', les: 'p', des: 'p', los: 'mp', unos: 'mp', las: 'fp', unas: 'fp' };
      // l' hides the gender, so un or une will both do
      if (g[a] && g[a] === g[b] || b === 'l\'' && (a === 'un' || a === 'une')) return { ok: true, note: 'Right, the list has <b>' + esc(wants[i]) + '</b>.' };
      return { ok: false, gender: 'Right word, wrong article.' };
    }
    return { ok: false };
  }
  T.def('vocab', { open: function (box) {
    var st = T.load('vocab', { lang: 'fr', theme: 'Basics', dir: 'to', own: '' });
    if (!st.miss) st.miss = {};   // words got wrong, by language: they come first next time
    var deck = [], at = 0, right = 0, total = 0, wrong = [], tries = 0, wait = 0;
    box.innerHTML = '<div class="tl-row">' + T.seg('lang', [['fr', 'French'], ['es', 'Spanish'], ['own', 'Your own list']], st.lang) + '</div><div class="tl-row tl-wrap vb-th"></div>' +
      '<div class="tl-row">' + T.seg('dir', [['to', 'English to the language'], ['from', 'The language to English']], st.dir) + '</div>' +
      '<div class="vb-own" hidden><textarea rows="6" class="vb-o" spellcheck="false" placeholder="One a line: English = the word&#10;dog = le chien&#10;cat = le chat" aria-label="Your list">' + esc(st.own) + '</textarea></div>' +
      '<div class="vb"></div>';
    var stage = $('.vb', box);
    function themes() {
      var th = $('.vb-th', box), own = st.lang === 'own';
      $('.vb-own', box).hidden = !own;
      if (own) { th.innerHTML = ''; return; }
      if (!VOCAB[st.lang][st.theme] && st.theme !== 'all') st.theme = 'Basics';
      th.innerHTML = T.seg('theme', Object.keys(VOCAB[st.lang]).map(function (k) { return [k, k]; }).concat([['all', 'Everything']]), st.theme);
    }
    function everything() { return st.lang === 'own' ? parse(st.own) : [].concat.apply([], Object.keys(VOCAB[st.lang]).map(function (k) { return parse(VOCAB[st.lang][k]); })); }
    function id(c) { return c[0] + '|' + c[1]; }
    function missed(c, is) {
      var m = st.miss[st.lang] || [], i = m.indexOf(id(c));
      if (is && i < 0) m.push(id(c)); else if (!is && i >= 0) m.splice(i, 1);
      st.miss[st.lang] = m.slice(-60); T.save('vocab', st);
    }
    function start(list) {
      var words = list || (st.lang === 'own' || st.theme === 'all' ? everything() : parse(VOCAB[st.lang][st.theme])), m = st.miss[st.lang] || [];
      deck = shuffle(words.slice());
      deck = deck.filter(function (c) { return m.indexOf(id(c)) >= 0; }).concat(deck.filter(function (c) { return m.indexOf(id(c)) < 0; }));
      at = 0; right = 0; total = deck.length; wrong = []; tries = 0; ask();
    }
    function ask() {
      clearTimeout(wait); wait = 0;
      if (!deck.length) { stage.innerHTML = '<p class="soft">' + (st.lang === 'own' ? 'Type your words above, one a line, like dog = le chien.' : 'No words.') + '</p>'; return; }
      if (at >= deck.length) {
        stage.innerHTML = '<p class="vb-q">' + right + ' of ' + total + ' right first time.</p>' + (wrong.length ? '<p class="soft">To practise: ' + wrong.map(function (w) { return esc(w[0]) + ' = ' + esc(split(w[1])[0]); }).join('; ') + '</p>' : '') +
          '<div class="tl-acts">' + (wrong.length ? '<button type="button" class="tl-go" data-a="wrong">Practise those</button>' : '') + '<button type="button" class="tl-btn" data-a="again">Start again</button></div>';
        var go = $('.tl-acts button', stage); if (go && hover() && !(document.activeElement && document.activeElement.classList.contains('vb-o'))) go.focus({ preventScroll: true });
        return;
      }
      var c = deck[at], q = st.dir === 'to' ? c[0] : split(c[1])[0];
      tries = 0;
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of ' + deck.length + '</p><p class="vb-q">' + esc(q) + '</p>' +
        '<form class="vb-f"><input class="vb-a" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your answer" placeholder="Your answer"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-a="show">Show me</button></div></form><p class="vb-r" aria-live="polite"></p>' +
        (st.dir === 'to' ? accents(st.lang) : '');
      // not while their own list is being typed
      if (hover() && !(document.activeElement && document.activeElement.classList.contains('vb-o'))) $('.vb-a', stage).focus({ preventScroll: true });
    }
    function answer() { var c = deck[at]; return st.dir === 'to' ? split(c[1])[0] : c[0]; }
    function again() {   // it comes back a few words later, and first next time
      var c = deck[at];
      if (wrong.indexOf(c) >= 0) return;
      wrong.push(c); missed(c, true);
      if (at + 3 < deck.length) deck.splice(at + 4, 0, c); else deck.push(c);
    }
    function check() {
      if (wait) { ask(); return; }   // Enter again goes straight on
      var c = deck[at], a = $('.vb-a', stage), got = a.value.trim(), r = $('.vb-r', stage);
      if (!got) return;
      var v = judge(got, st.dir === 'to' ? split(c[1]) : english(c, everything()), st.dir === 'from');
      if (v.ok) {
        if (!tries && wrong.indexOf(c) < 0) { right++; missed(c, false); }
        var others = st.dir === 'to' ? split(c[1]) : [];
        r.innerHTML = v.note || (others.length > 1 && tidy(others[0]) !== tidy(got) ? 'Right. Also <b>' + esc(others[0]) + '</b>.' : 'Right.');
        at++; wait = setTimeout(ask, v.note ? 1800 : 700);
      } else {
        tries++; again();
        r.innerHTML = (v.gender ? v.gender + ' ' : '') + (tries > 1 ? 'It’s <b>' + esc(answer()) + '</b>. Type it to carry on.' : 'Not quite. Try again.');
        a.select();
      }
    }
    accentKeys(stage, '.vb-a');
    stage.addEventListener('submit', function (e) { e.preventDefault(); check(); });
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'show' && !wait) { tries = 2; again(); $('.vb-r', stage).innerHTML = 'It’s <b>' + esc(answer()) + '</b>. Type it to carry on.'; $('.vb-a', stage).focus(); }
      if (b.dataset.a === 'again') start();
      if (b.dataset.a === 'wrong') start(wrong.slice());
    });
    T.onSeg(box, function (k, v) { st[k] = v; T.save('vocab', st); if (k !== 'dir') themes(); start(); });
    var t = 0;
    $('.vb-o', box).addEventListener('input', function (e) { st.own = e.target.value; T.save('vocab', st); clearTimeout(t); t = setTimeout(function () { start(); }, 600); });
    themes(); start();
    return function () { clearTimeout(t); clearTimeout(wait); };
  } });

})(window.JBR_TOOLS);
