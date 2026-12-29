/* Mark scheme glossary: what the short words, letters and symbols in a mark scheme mean (ORA, ECF, OWTTE, M1, A1, B1...).
   Search them, or pick an exam board to see only the ones that board uses. Nothing is kept except the last board chosen. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$;
  var B = ['AQA', 'Edexcel', 'OCR', 'Eduqas / WJEC', 'Cambridge'];
  var ALL = [0, 1, 2, 3, 4];
  // [term, what it means, boards (indexes into B), how it is written elsewhere]
  var G = [
    ['Allowing and refusing', [
      ['allow', 'Accept this answer too, even though it is not the one given first.', ALL],
      ['accept', 'The same as allow: this answer gets the mark.', ALL],
      ['reject', 'This answer does not get the mark, even if the rest of the answer is right.', ALL],
      ['ignore', 'Do not mark this part: it neither gains nor loses a mark.', ALL],
      ['DNA, do not allow, do not accept', 'This answer does not get the mark.', [0, 1, 2, 3]],
      ['condone', 'A small slip (spelling, units, notation) that is not penalised.', [1, 3, 4]],
      ['tolerate', 'A near miss that still gets the mark. A little weaker than allow.', [1, 3]],
      ['credit', 'Give a mark for this. “Do not credit” means no mark.', [3, 4]],
      ['neutral', 'Not wrong, but not worth a mark either, and it does not cancel a correct answer.', [2, 3]],
      ['AVP, any valid point', 'Any other correct point not listed in the scheme can get the mark.', [0, 2, 4]],
      ['TV, too vague', 'The answer is not specific enough to get the mark.', [1, 2, 3]],
      ['NE, not enough', 'The answer is correct as far as it goes, but does not say enough.', [2, 4]],
      ['I, R, A (single letters)', 'I is ignore, R is reject and A is allow, written next to an answer.', [4]]
    ]],
    ['Wording', [
      ['OWTTE', 'Or words to that effect: different words that mean the same thing get the mark.', [0, 2, 4]],
      ['AW, or any other wording', 'Alternative wording: the idea matters, not the exact words.', [0, 2]],
      ['oe, or equivalent', 'Any equivalent answer or form (for example a different but equal fraction) is accepted.', [1, 2]],
      ['ORA', 'Or reverse argument: the same point made the other way round also gets the mark (for example “the bigger the force the bigger the acceleration” for “the smaller the force…”).', [0, 2, 4]],
      ['/ (an oblique)', 'Alternative answers, and any one of them gets the mark.', ALL],
      ['// (a double oblique)', 'Alternative wordings or answers for the same point.', [0]],
      [';', 'Separates marking points. Each is worth a mark in its own right.', [0]],
      ['( ) brackets', 'The words in brackets are not needed to get the mark.', ALL],
      ['underlined words', 'These exact words, or a very close version of them, have to be in your answer.', ALL],
      ['_ (a line of dashes)', 'Where an answer must include the missing part. The scheme tells you what.', [3]]
    ]],
    ['Following your working through', [
      ['ECF, error carried forward', 'If you made a mistake earlier, you can still get the marks for later working that is right from your wrong number.', [0, 2, 4]],
      ['ft, follow through', 'The same as ECF: marks for working that follows correctly from an earlier mistake.', [0, 1, 3]],
      ['TE, transcription error', 'You copied a number wrongly. You lose the mark for that, but not the ones after.', [1, 2]],
      ['ISW, ignore subsequent working', 'Anything written after a correct answer is ignored, so extra working does not lose the mark.', [0, 1, 3]],
      ['CAO, correct answer only', 'The mark needs the exact final answer. Working does not make up for a wrong one.', [0, 1, 2, 3]],
      ['cso, correct solution only', 'The answer must come from correct working all the way through, not from luck or a wrong method.', [1]],
      ['NMS, no method shown', 'Only a correct final answer is given. The scheme says how many marks that is worth.', [0, 1, 2]],
      ['BOD, benefit of the doubt', 'The answer is not quite clear, but the examiner gives the mark.', [2, 4]],
      ['SC, special case', 'A mark given for a common wrong answer that is partly right. The scheme says exactly what.', [0, 1, 2, 3]]
    ]],
    ['Numbers and units', [
      ['awrt', 'Anything which rounds to: any answer that rounds to this value gets the mark (for example awrt 3.14).', [0, 1]],
      ['sf, significant figures', 'The answer must be to this many significant figures. Too many or too few can lose the mark.', ALL],
      ['dp, decimal places', 'The answer must be to this many decimal places.', ALL],
      ['unit penalty', 'A mark is lost if a unit is missing or wrong. It can usually only be lost once in a question.', [2, 4]],
      ['e.g.', 'Examples of answers that are accepted. They are not the only ones.', ALL]
    ]],
    ['Maths marks', [
      ['M1, M2', 'Method marks: for showing a right method, even if the answer is wrong. The number is how many marks.', ALL],
      ['A1', 'Accuracy mark: for a correct answer. It can only be given if the method mark before it was earned.', [0, 1, 2, 3, 4]],
      ['B1', 'An independent mark: for a correct fact, statement or value, not tied to a method.', ALL],
      ['dM1, M1dep', 'A method mark that depends on the one before it. No earlier mark means no mark for this.', [1, 2]],
      ['P1', 'Process mark (AQA): for setting up or working through a process to solve a problem.', [0]],
      ['C1', 'Communication mark (AQA): for a clear, correct explanation or reason.', [0]],
      ['Q1', 'Quality of written communication (AQA): for setting out working or an answer clearly and logically.', [0]],
      ['M0, A0, B0', 'No mark given for that method, accuracy or independent mark.', ALL]
    ]],
    ['Longer answers', [
      ['level of response, levels', 'A long answer is marked as a whole and put in a level (1, 2 or 3) by how well it fits, then a mark within that level.', [0, 1, 2, 3, 4]],
      ['indicative content', 'Examples of points a good answer might make. You do not need all of them, and other valid points count.', [0, 1, 2, 3]],
      ['QWC, SPaG', 'Marks for quality of written communication, or spelling, punctuation, grammar and terminology (only on some papers).', [1, 2, 3]],
      ['AO1, AO2, AO3', 'Assessment objectives. Roughly: AO1 is knowing, AO2 is applying and AO3 is analysing or evaluating. The exact meaning depends on the subject.', ALL],
      ['mp, MP1', 'Marking point: one idea that earns a mark.', [4]]
    ]],
    ['On the paper', [
      ['NR, no response', 'Nothing was written in the answer space.', [1, 2]],
      ['BP, blank page', 'A page with nothing on it, so no marks.', [1, 2]],
      ['tick, “seen”', 'The examiner has seen the working or answer that earns the mark.', [1, 2]],
      ['cross', 'The answer, or a part of it, is wrong and gets no mark.', ALL],
      ['bracketed number, such as (2)', 'The marks for that part, or the marks in the scheme for that point.', ALL]
    ]]
  ];

  T.def('glossary', { open: function (el) {
    var st = T.load('glossary', { b: -1 });
    var segs = [['-1', 'All boards']].concat(B.map(function (n, i) { return [String(i), n]; }));
    el.innerHTML = '<div class="tl-row">' + T.seg('b', segs, String(st.b)) + '</div>' +
      '<div class="gl-find"><input type="search" class="gl-q" placeholder="Search, e.g. ECF" aria-label="Search the glossary" autocomplete="off" spellcheck="false"></div>' +
      '<div class="gl-list" data-fill="200"></div>';
    var q = $('.gl-q', el), list = $('.gl-list', el);
    function draw() {
      var s = q.value.trim().toLowerCase(), html = '', n = 0;
      G.forEach(function (g) {
        var rows = g[1].filter(function (r) {
          return (st.b < 0 || r[2].indexOf(st.b) >= 0) && (!s || r[0].toLowerCase().indexOf(s) >= 0 || r[1].toLowerCase().indexOf(s) >= 0);
        });
        if (!rows.length) return;
        n += rows.length;
        html += '<h2 class="g gl-h">' + esc(g[0]) + '</h2><dl class="gl-dl">' + rows.map(function (r) {
          return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + (st.b < 0 && r[2].length < ALL.length ? ' <span class="soft">' + r[2].map(function (i) { return B[i]; }).join(', ') + '</span>' : '') + '</dd>';
        }).join('') + '</dl>';
      });
      list.innerHTML = n ? html : '<p class="soft">Nothing matches. Try a shorter search, or all boards.</p>';
    }
    q.addEventListener('input', draw);
    T.onSeg(el, function (k, v) { st.b = +v; T.save('glossary', st); draw(); });
    draw();
  } });
})(window.JBR_TOOLS);
