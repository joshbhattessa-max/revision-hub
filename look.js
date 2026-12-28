// What every page of the site shares: your settings (light or dark, the programming language) follow your account.
(function () {
  var root = document.documentElement;
  // On phones and tablets the light/dark circle animation (a view transition) can stick halfway in Safari and leave the
  // page stuck between themes, so there the theme just switches; the pages fall back to that when this is missing.
  try { if (document.startViewTransition && matchMedia('(pointer: coarse)').matches) document.startViewTransition = null; } catch (e) {}
  // Your settings (/settings) are kept with your account, so they follow you to every subject site and device: the
  // saved ones are copied into this browser on each page (at most once a minute), and a change made here with the
  // light/dark setting is saved back. Only while signed in (the jbr_who cookie).
  var KEYS = { theme: 'hub-theme', csLang: 'jbr-cs-lang' }, saved = null, timer = 0;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function here() { return { theme: root.getAttribute('data-theme') || 'device' }; }
  function apply(p) {
    if (p.theme) { set(KEYS.theme, p.theme === 'device' ? null : p.theme); if (p.theme === 'device') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', p.theme); }
    if (p.csLang) set(KEYS.csLang, p.csLang);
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
      if (!p.t) { saved = p; var first = { theme: get(KEYS.theme) || 'device' }; if (lang) first.csLang = lang; save(first); return; }
      if (langMoved) { p.csLang = lang; save({ csLang: lang }); }
      saved = p; apply(p);
    }).catch(function () {});
  }
  window.JBR_PREFS = { apply: apply, save: function (p) { apply(p); return save(p); }, keys: KEYS };
  sync();
})();
