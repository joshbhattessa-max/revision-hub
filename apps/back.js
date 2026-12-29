/* Typing "takemeback" anywhere on the Apps site (not in a box) goes to the main site. Nothing is shown. */
(function () {
  'use strict';
  var WORD = 'takemeback', typed = '', last = 0;
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || (window.JBR_KEYS && window.JBR_KEYS.on)) return;
    var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var now = Date.now(); if (now - last > 3000) typed = ''; last = now;
    typed = (typed + e.key.toLowerCase()).slice(-WORD.length);
    if (typed === WORD) { typed = ''; location.href = 'https://jbrevision.co.uk/'; }
  });
})();
