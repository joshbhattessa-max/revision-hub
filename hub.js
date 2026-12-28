/* The main site: every subject by name, filling the page. Picking one clears the rest away and it moves to the side,
   beside the five parts of its site. The subjects and links come from hub.json through the hub's functions. */
(function () {
  'use strict';
  var PL = window.JBR_PLAIN, esc = PL.esc, app = document.getElementById('app'), data = null, me = null, first = true;

  function sites() { return (data.sites || []).filter(function (s) { return !s.hidden; }); }
  function links() { return (data.sections || []).filter(function (s) { return s.cards && s.cards.length; }); }
  function body(html) { return PL.el('<div class="body">' + html + '</div>'); }

  // Progress and Settings, and the admin console for an admin. Logging out is in Settings
  function siteLinks() {
    if (!me) return '<a class="step" href="/login">Sign in</a>';
    return (me.role === 'admin' ? '<a class="step" href="/admin">Admin</a>' : '') + '<a class="step" href="/apps/">Apps</a><a class="step" href="/progress">Progress</a><a class="step" href="/settings">Settings</a>';
  }
  function foot() {
    return links().map(function (s, i) { return '<a href="#/links/' + (i + 1) + '">' + esc(s.title) + '</a>'; }).join('') +
      '<a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="#" data-cookie-settings>Cookie settings</a><span>contact@jbrevision.co.uk</span>' +
      '<span>Past papers and mark schemes are © their exam boards. For personal revision.</span>';
  }
  function notice() {
    return (me && me.takedown ? '<div class="maint-bar">The site is taken down: only admins can see it. <a href="/admin#maintenance">Bring it back</a></div>' : '') +
      (me && me.maintenance ? '<div class="maint-bar">Maintenance mode is on: only admins can use the site right now. <a href="/admin#maintenance">Turn it off</a></div>' : '') + emailNudge();
  }
  // a reminder for accounts made before email addresses were asked for; "Not now" hides it for 30 days
  var LATER = 'jbr-email-later';
  function emailNudge() {
    if (!me || !me.email || me.email.verified) return '';
    try { if (Date.now() - Number(localStorage.getItem(LATER) || 0) < 30 * 864e5) return ''; } catch (e) { /* storage blocked */ }
    return '<div class="nudge" role="note"><span>Add your email address so you can reset your password if you ever forget it.</span>' +
      '<a class="u" href="/verify?next=/">Add email</a><button type="button" class="u nudge-later">Not now</button></div>';
  }

  // each subject's own colour, shown on the home names and nowhere else
  function tint(x) {
    var c = /^#[0-9a-f]{6}$/i.test(x.color || '') && parseInt(x.color.slice(1), 16);
    if (c === false) return '';
    // too dark to read on a black page: white there instead
    var deep = .299 * (c >> 16) + .587 * (c >> 8 & 255) + .114 * (c & 255) < 70;
    return ' tint' + (deep ? ' deep' : '') + '" style="--sc:' + x.color;
  }
  // as soon as something on the home page is picked, the names go back to plain
  app.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'), names = app.querySelector('.main.names');
    if (!a || !names || a.target === '_blank' || a.hasAttribute('data-cookie-settings') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    names.classList.add('picked');
  });
  window.addEventListener('pageshow', function () { var n = app.querySelector('.main.names.picked'); if (n) n.classList.remove('picked'); });

  function render() {
    var h = location.hash.replace(/^#\/?/, '').split('/'), o = { app: app, all: '#/', site: siteLinks(), foots: foot(), notice: notice() };
    var s = sites().filter(function (x) { return x.path === h[0] && x.origin; })[0], sec = h[0] === 'links' && links()[(+h[1] || 1) - 1];
    if (s) {
      document.title = s.subject + ' · ' + data.title;
      o.name = o.key = s.subject; o.mainCls = 'X list';
      o.cols = [{ name: 'Subject', crumb: { t: s.subject, href: '#/' + s.path }, rows: [{ t: s.subject, href: '#/' + s.path, on: true }] }];
      o.up = { t: 'All subjects', href: '#/' };
      o.main = [body(PL.rows(PL.sections('/' + s.path + '/')))];
      warm(s.path);
    } else if (sec) {
      document.title = sec.title + ' · ' + data.title;
      o.name = o.key = sec.title; o.mainCls = 'M list';
      o.main = [body(sec.cards.map(function (c) {
        return PL.row(c.url ? { t: c.title, href: c.url, x: 'target="_blank" rel="noopener"' } : { t: c.title });
      }).join(''))];
    } else {
      document.title = data.title || 'JB Revision';
      o.home = true; o.key = 'home'; o.mainCls = 'names list';
      var l = sites();
      // one running line: each name, then a comma, down to the last
      o.main = [PL.el('<h1 class="sr">' + esc(data.title) + '</h1>'), body(l.map(function (x, i) {
        var end = i < l.length - 1 ? ',' : '';
        return x.origin ? '<a class="row' + tint(x) + '" href="#/' + esc(x.path) + '"><span class="t" data-f="' + esc(x.subject) + '">' + esc(x.subject) + '</span>' + end + '</a>'
          : '<span class="row off" title="Not online yet"><span class="t">' + esc(x.subject) + '</span>' + end + '</span>';
      }).join(' '))];
    }
    PL.frame(o);
    var b = app.querySelector('.nudge-later');
    if (b) b.addEventListener('click', function () {
      try { localStorage.setItem(LATER, String(Date.now())); } catch (e) { /* storage blocked */ }
      b.parentNode.remove(); PL.fitNames();
    });
    if (!first) window.scrollTo(0, 0);
    if (first && o.home && me) hello();
    first = false;
  }

  // "Hello, name" once, just after signing in: the greeting shows for a moment, then the subjects take its place
  function hello() {
    var flag;
    try { flag = sessionStorage.getItem('jbr-hello'); sessionStorage.removeItem('jbr-hello'); } catch (e) { /* storage blocked */ }
    if (!flag) return;
    var o = PL.el('<div class="hello" role="status"><p>Hello, ' + esc(me.username) + '</p></div>');
    document.body.appendChild(o);
    function gone() { o.classList.add('out'); setTimeout(function () { o.remove(); }, 320); }
    o.addEventListener('click', gone); setTimeout(gone, 1100);
  }

  // Every subject's page, scripts, styles and data are fetched quietly in the background (one subject at a time, the
  // one on screen first), so opening a subject, even one not opened for a while, comes straight from this device and
  // its columns move without waiting for it to load. The browser still checks each file with the site when it's used
  // (a quick "not changed"), so an update shows at once. Each subject is fetched again after half an hour at most.
  var WARM = 'jbr-warm:', WARM_EVERY = 30 * 60000, warmQ = [], warming = false;
  function warmWanted() {
    var c = navigator.connection;
    return !(c && (c.saveData || /2g/.test(c.effectiveType || ''))) && navigator.onLine !== false;
  }
  function warmed(p, set) {
    try { if (set) localStorage.setItem(WARM + p, String(Date.now())); else return Date.now() - (+localStorage.getItem(WARM + p) || 0) < WARM_EVERY; }
    catch (e) { return false; }
  }
  function grab(u) { return fetch(u, { credentials: 'same-origin', priority: 'low' }); }
  function warmOne(p) {
    var base = location.origin + '/' + p + '/';
    return grab(base).then(function (r) { return r.ok ? r.text() : Promise.reject(new Error(r.status)); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html'), files = [];
      Array.prototype.forEach.call(doc.querySelectorAll('script[src], link[rel~="stylesheet"][href]'), function (e) {
        var u = new URL(e.getAttribute('src') || e.getAttribute('href'), base);
        if (u.origin === location.origin && files.indexOf(u.href) < 0) files.push(u.href);
      });
      return Promise.all(files.map(function (u) {
        return grab(u).then(function (r) {
          if (!r.ok || !/\.css$/.test(new URL(u).pathname)) return r.ok && r.blob();
          // a style sheet's fonts too, so the names are the right size from the first moment
          return r.text().then(function (css) {
            return Promise.all((css.match(/url\([^)]+\.woff2[^)]*\)/g) || []).map(function (m) {
              return grab(new URL(m.slice(4, -1).replace(/['"]/g, ''), u).href).then(function (f) { return f.blob(); });
            }));
          });
        }).catch(function () { /* one file can wait until the page itself asks */ });
      }));
    }).then(function () { warmed(p, true); });
  }
  function warmNext() {
    if (warming || !warmQ.length) return;
    var p = warmQ.shift();
    if (warmed(p)) return warmNext();
    warming = true;
    var go = function () { warmOne(p).catch(function () {}).then(function () { warming = false; warmNext(); }); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 200);
  }
  function warm(now) {
    if (!data || !warmWanted()) return;
    var all = sites().filter(function (x) { return x.origin; }).map(function (x) { return x.path; });
    warmQ = (now ? [now] : []).concat(warmQ, all).filter(function (p, i, l) { return l.indexOf(p) === i; });
    warmNext();
  }

  // drafts left over from the old editable version are no longer used
  try { localStorage.removeItem('hub-draft'); } catch (e) { /* storage blocked */ }

  // content and who is signed in come from the hub's functions (signed-in only)
  function get(u) {
    return fetch(u, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (r.status === 401) { location.replace('/login'); throw new Error('signed out'); }
      return r.json();
    });
  }
  Promise.all([get('/api/hub'), get('/api/me')]).then(function (r) {
    data = r[0]; me = r[1]; render();
    setTimeout(warm, 700);
    window.addEventListener('hashchange', render);
  }).catch(function (e) {
    if (e.message !== 'signed out') app.innerHTML = '<p class="ld">Could not load the page.</p>';
  });
})();
