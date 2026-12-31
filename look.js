// What every page of the site shares: your settings (light or dark, the programming language) follow your account.
(function () {
  var root = document.documentElement;
  // Light to dark (or back) is one smooth fade of the whole page, however it was changed: the Settings page, the device,
  // or another device of yours. The page's colours all come from a few names on :root (plain.css), so those are moved
  // from the old value to the new one together, frame by frame. Elements' own colour transitions are off meanwhile, or
  // text would trail behind the page. Set just before a frame is painted, so anything that reads the colours when the
  // theme changes (the graphs in the apps) still gets the new ones.
  var NAMES = ['--bg', '--fg', '--mid', '--faded', '--red'], FADE = 600, was = null, run = 0;
  function rgb(c) {
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c), h = m && (m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]);
    return h ? [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }) : null;
  }
  function colours() { var s = getComputedStyle(root); return NAMES.map(function (n) { return rgb(s.getPropertyValue(n).trim()); }); }
  function clear() { NAMES.forEach(function (n) { root.style.removeProperty(n); }); }
  function fade() {
    if (!was) return;
    var from = was, id = ++run, t0 = 0;
    clear();
    var to = colours();
    if (String(to) === String(from)) { root.classList.remove('fading'); return; }
    root.classList.add('fading');
    requestAnimationFrame(function step(now) {
      if (id !== run) return;
      t0 = t0 || now;
      var t = Math.min(1, (now - t0) / FADE), e = (1 - Math.cos(Math.PI * t)) / 2;
      if (t === 1) {
        clear(); was = to;
        // the colours are where they end up before the elements' own transitions come back
        requestAnimationFrame(function () { if (id === run) root.classList.remove('fading'); });
        return;
      }
      was = to.map(function (c, i) {
        var f = from[i];
        if (!c || !f) return c;
        var v = c.map(function (x, k) { return Math.round(f[k] + (x - f[k]) * e); });
        root.style.setProperty(NAMES[i], '#' + v.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''));
        return v;
      });
      requestAnimationFrame(step);
    });
  }
  try {
    var css = document.createElement('style');
    css.textContent = 'html.fading *,html.fading *::before,html.fading *::after{transition:none!important}';
    document.head.appendChild(css);
    was = colours();
    new MutationObserver(fade).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fade);
  } catch (e) {}
  // Your settings (/settings) are kept with your account, so they follow you to every subject site and device: the
  // saved ones are copied into this browser on each page (at most once a minute), and a change made here with the
  // light/dark setting is saved back. Only while signed in (the jbr_who cookie).
  var KEYS = { theme: 'hub-theme', csLang: 'jbr-cs-lang', darkQuestions: 'jbr-dark-questions' }, saved = null, timer = 0;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function here() { return { theme: root.getAttribute('data-theme') || 'device' }; }
  function apply(p) {
    if (p.theme) { set(KEYS.theme, p.theme === 'device' ? null : p.theme); if (p.theme === 'device') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', p.theme); }
    if (p.csLang) set(KEYS.csLang, p.csLang);
    // a question's own page is drawn dark (the subject sites' darkq.js, which reads this browser's copy)
    if (p.darkQuestions && p.darkQuestions !== (get(KEYS.darkQuestions) || 'off')) { set(KEYS.darkQuestions, p.darkQuestions === 'on' ? 'on' : null); window.dispatchEvent(new Event('jbr-dark-questions')); }
  }
  function save(p) {
    return fetch('/api/prefs', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { saved = j; keep(j); } return j; });
  }
  function keep(p) { try { sessionStorage.setItem('jbr-prefs-at', String(Date.now())); sessionStorage.setItem('jbr-prefs', JSON.stringify(p)); } catch (e) {} }
  function changed() {
    if (!saved) return;
    var now = here(), p = {};
    if (now.theme !== (saved.theme || 'device')) p.theme = now.theme;
    if (!p.theme) return;
    clearTimeout(timer); timer = setTimeout(function () { save(p); }, 400);
  }
  function sync() {
    if (!/(^|;\s*)jbr_who=/.test(document.cookie)) return;
    var last = 0; try { last = Number(sessionStorage.getItem('jbr-prefs-at')) || 0; saved = JSON.parse(sessionStorage.getItem('jbr-prefs') || 'null'); } catch (e) {}
    new MutationObserver(changed).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    // the programming language is picked on the computer science site, which saves it only in this browser
    var lang = get(KEYS.csLang), langMoved = saved && lang && lang !== saved.csLang;
    if (saved && Date.now() - last < 60000) { if (langMoved) save({ csLang: lang }); return; }
    fetch('/api/prefs', { credentials: 'same-origin', cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
      if (!p) return;
      keep(p);
      // nothing saved yet: this browser's choices become the account's
      if (!p.t) { saved = p; var first = { theme: get(KEYS.theme) || 'device' }; if (lang) first.csLang = lang; if (get(KEYS.darkQuestions)) first.darkQuestions = 'on'; save(first); return; }
      if (langMoved) { p.csLang = lang; save({ csLang: lang }); }
      if (!p.darkQuestions) p.darkQuestions = 'off';   // never another account's choice
      saved = p; apply(p);
    }).catch(function () {});
  }
  window.JBR_PREFS = { apply: apply, save: function (p) { apply(p); return save(p); }, keys: KEYS };
  sync();
})();
