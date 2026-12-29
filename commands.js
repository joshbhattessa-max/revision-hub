/* Typed commands on the home page: type "takemeto" and a place (takemetochemistrymocks, takemetoprogress, takemetoapps...)
   with nothing focused and it goes there. Nothing is shown. "takemetocommands" makes a PDF of every command.
   Names are matched loosely (chem, chemistry; mocks, mock; englit...). */
(function () {
  'use strict';
  var APPS = 'https://tools-bir.pages.dev/apps/';
  var SUBJECTS = [
    ['chemistry', 'Chemistry', ['chemistry', 'chem']], ['biology', 'Biology', ['biology', 'bio']], ['physics', 'Physics', ['physics', 'phys']],
    ['maths', 'Maths', ['maths', 'math', 'mathematics']], ['geography', 'Geography', ['geography', 'geo']],
    ['computer-science', 'Computer Science', ['computerscience', 'computing', 'cs']], ['spanish', 'Spanish', ['spanish']],
    ['english-language', 'English Language', ['englishlanguage', 'englang', 'lang']], ['english-literature', 'English Literature', ['englishliterature', 'englit', 'lit']],
    ['history', 'History', ['history']], ['religious-studies', 'Religion and Philosophy', ['religiousstudies', 'religion', 'rs', 'rp']],
    ['pe', 'Sports Science', ['sportsscience', 'sport', 'sports', 'pe']], ['design-technology', 'Design and Technology', ['designandtechnology', 'designtechnology', 'dt', 'design']],
    ['french', 'French', ['french']]
  ];
  var PAGES = [
    ['', 'its home', ['']], ['#/questions', 'questions', ['questions', 'question']], ['#/mock', 'mocks', ['mocks', 'mock', 'mockpapers', 'mockpaper']],
    ['#/papers', 'past papers', ['papers', 'pastpapers', 'paper']], ['#/spec', 'specification', ['specification', 'spec']], ['#/analysis', 'exam analysis', ['analysis', 'examanalysis']]
  ];
  var HUB = [
    ['/', 'The home page', ['home']], ['/progress', 'Your progress', ['progress']], ['/settings', 'Settings', ['settings']],
    ['/admin', 'Admin console (admins only)', ['admin']], ['/stats', 'Stats page (admins only)', ['stats']], [APPS, 'The Apps site', ['apps']],
    ['#pdf', 'This list, as a PDF', ['commands', 'command']]
  ];
  var MAP = {};
  HUB.forEach(function (h) { h[2].forEach(function (n) { MAP[n] = h[0]; }); });
  SUBJECTS.forEach(function (s) { s[2].forEach(function (n) { PAGES.forEach(function (p) { p[2].forEach(function (q) {
    var k = n + q; if (!MAP[k]) MAP[k] = '/' + s[0] + '/' + p[0];
  }); }); }); });
  var KEYS = Object.keys(MAP);

  function pdf() {
    var lines = [['T', 'JB Revision: typed commands'], ['', 'On the home page, with nothing selected, type "takemeto" and a place. Nothing shows on screen.'], ['', 'It goes there once you stop typing for a moment. Example: takemetochemistrymocks'], ['', '']];
    lines.push(['H', 'Pages'], ['', '']);
    HUB.forEach(function (h) { lines.push(['', 'takemeto' + h[2][0] + '   -   ' + h[1]]); });
    lines.push(['', ''], ['H', 'Subjects'], ['', 'Type takemeto + the subject + (nothing, or one of the pages below).'], ['', '']);
    SUBJECTS.forEach(function (s) { lines.push(['', s[1] + ':   ' + s[2].join(', ')]); });
    lines.push(['', ''], ['H', 'Pages of a subject'], ['', '']);
    PAGES.forEach(function (p) { lines.push(['', (p[2][0] || '(nothing)') + '   -   ' + p[1] + (p[2].length > 1 ? '   (also: ' + p[2].slice(1).join(', ') + ')' : '')]); });
    lines.push(['', ''], ['', 'Examples: takemetochemistry, takemetomathsmocks, takemetoenglitspec, takemetofrenchpapers, takemetoprogress']);
    var load = window.PDFLib ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '/vendor/pdf-lib-1.17.1.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    return load.then(function () {
      var P = window.PDFLib;
      return P.PDFDocument.create().then(function (doc) {
        return Promise.all([doc.embedFont(P.StandardFonts.Helvetica), doc.embedFont(P.StandardFonts.HelveticaBold)]).then(function (f) {
          var W = 595, H = 842, M = 54, y = 0, page = null;
          function np() { page = doc.addPage([W, H]); y = H - M; }
          np();
          lines.forEach(function (l) {
            var size = l[0] === 'T' ? 20 : l[0] === 'H' ? 14 : 10.5, font = l[0] ? f[1] : f[0], gap = size * 1.5;
            if (y - gap < M) np();
            y -= gap; if (l[1]) page.drawText(l[1], { x: M, y: y, size: size, font: font });
          });
          return doc.save();
        });
      });
    }).then(function (bytes) { location.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); });
  }

  function go(target) {
    if (target === '#pdf') { pdf().catch(function () {}); return; }
    location.href = target;
  }

  var typed = '', last = 0, timer = 0;
  function check(now) {
    clearTimeout(timer);
    var i = typed.lastIndexOf('takemeto'); if (i < 0) return;
    var rest = typed.slice(i + 8);
    if (MAP[rest]) timer = setTimeout(function () { typed = ''; go(MAP[rest]); }, 700);
  }
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || (window.JBR_KEYS && window.JBR_KEYS.on)) return;
    var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var now = Date.now(); if (now - last > 4000) typed = ''; last = now;
    if (e.key === 'Backspace') typed = typed.slice(0, -1);
    else if (e.key === 'Enter') { var i = typed.lastIndexOf('takemeto'), rest = i < 0 ? '' : typed.slice(i + 8); if (MAP[rest]) { clearTimeout(timer); typed = ''; go(MAP[rest]); } return; }
    else if (/^[a-z0-9]$/i.test(e.key)) typed = (typed + e.key.toLowerCase()).slice(-60);
    else return;
    check(now);
  });
})();
