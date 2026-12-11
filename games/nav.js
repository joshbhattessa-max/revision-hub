/* A "Games" link for the admin account only (the middleware adds this script for admin sessions): in the home page's top
   links and in each subject site's study bar, like the MTS Resources link. */
(function () {
  'use strict';
  function place() {
    Array.prototype.forEach.call(document.querySelectorAll('.study-nav, .top-links'), function (n) {
      if (n.querySelector('.games-link')) return;
      var a = document.createElement('a');
      a.href = '/games/';
      a.className = (n.classList.contains('study-nav') ? 'spec-btn' : 'btn-quiet') + ' games-link';
      a.textContent = 'Games';
      n.appendChild(a);
    });
  }
  function start() { place(); new MutationObserver(place).observe(document.body, { childList: true, subtree: true }); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
