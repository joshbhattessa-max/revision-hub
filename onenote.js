// Send to OneNote: puts a mock paper (and its mark scheme, if asked) on a new page of a OneNote section, as a printout
// (each PDF page drawn on the OneNote page, like OneNote's own Insert → File Printout).
// Used by every subject's mock ready page (study.js loads /onenote.js and calls JBR_ONENOTE.panel). Signs in to a
// Microsoft account with a popup (OAuth code + PKCE, no library); the app's id is in /onenote.json (clientId), from
// the Azure app registration whose single-page-app redirect address is <this site>/onenote-auth.
// Tokens stay in this browser (localStorage, per site account); the PDF goes straight from here to Microsoft Graph.
(function () {
  'use strict';
  var AUTH = 'https://login.microsoftonline.com/common/oauth2/v2.0/';
  var GRAPH = 'https://graph.microsoft.com/v1.0/me/onenote/';
  var SCOPE = 'Notes.ReadWrite offline_access';
  var KEY = 'jbr-onenote', REPLY = 'jbr-onenote-reply', PEND = 'jbr-onenote-pending';
  var MAX = 3.4 * 1024 * 1024;   // Graph turns down a request over 4 MB, so bigger PDFs go in pieces
  var REDIRECT = location.origin + '/onenote-auth';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function who() { var m = /(?:^|;\s*)jbr_who=([0-9a-f]+)/.exec(document.cookie); return m ? m[1] : 'none'; }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s && s.who === who() ? s : { who: who() }; } catch (e) { return { who: who() }; } }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* blocked */ } }
  var S = load();

  var cfg = null;
  function clientId() {
    if (!cfg) cfg = fetch('/onenote.json', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
      .then(function (j) { return (j && j.clientId || '').trim(); });
    return cfg;
  }

  // ---------------------------------------------------------------- signing in
  function b64url(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function random(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return b64url(a); }
  function challenge(v) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)).then(function (h) { return b64url(new Uint8Array(h)); }); }

  // must be called straight from a click: the popup is opened at once, or the browser blocks it
  function signIn() {
    var popup = null;
    try { sessionStorage.removeItem('jbr-onenote-back'); } catch (e) { /* blocked */ }
    try { popup = window.open('', 'jbr-onenote', 'width=520,height=680'); } catch (e) { /* blocked */ }
    if (popup) { try { popup.document.write('<!doctype html><title>Microsoft sign-in</title><body style="font:16px system-ui;display:grid;place-items:center;height:90vh">Opening Microsoft sign-in…</body>'); popup.document.close(); } catch (e) { /* fine */ } }
    var verifier = random(48), state = random(16);
    return clientId().then(function (id) {
      if (!id) throw new Error('setup');
      return challenge(verifier).then(function (ch) {
        var url = AUTH + 'authorize?' + new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: REDIRECT, scope: SCOPE,
          code_challenge: ch, code_challenge_method: 'S256', state: state, prompt: 'select_account' }).toString();
        try { localStorage.removeItem(REPLY); } catch (e) { /* blocked */ }
        var pend = { verifier: verifier, state: state, at: Date.now() };
        if (!popup || popup.closed) {   // no popup allowed: go there in this tab and come back (onenote-auth returns here)
          try { localStorage.setItem(PEND, JSON.stringify(pend)); sessionStorage.setItem('jbr-onenote-back', location.href); } catch (e) { /* blocked */ }
          location.href = url;
          return new Promise(function () { /* the page is leaving */ });
        }
        try { localStorage.setItem(PEND, JSON.stringify(pend)); } catch (e) { /* blocked */ }
        popup.location.href = url;
        return reply(popup).then(function (r) { return redeem(r); });
      });
    }).catch(function (e) { if (popup && !popup.closed) popup.close(); throw e; });
  }
  // the answer from onenote-auth: a message from the popup, or the copy it leaves in localStorage
  function reply(popup) {
    return new Promise(function (ok, fail) {
      var closedAt = 0, t0 = Date.now();
      function take(r) { cleanup(); ok(r); }
      function onMsg(e) { if (e.origin === location.origin && e.data && e.data.type === 'jbr-onenote') take(e.data); }
      function check() {
        var r = stored();
        if (r) return take(r);
        if (popup.closed) { if (!closedAt) closedAt = Date.now(); else if (Date.now() - closedAt > 1500) { cleanup(); fail(new Error('closed')); } }
        if (Date.now() - t0 > 10 * 60000) { cleanup(); fail(new Error('closed')); }
      }
      var every = setInterval(check, 400);
      function cleanup() { clearInterval(every); window.removeEventListener('message', onMsg); }
      window.addEventListener('message', onMsg);
    });
  }
  function stored() {
    try { var r = JSON.parse(localStorage.getItem(REPLY) || 'null'); if (r && Date.now() - r.t < 10 * 60000) return r; } catch (e) { /* blocked */ }
    return null;
  }
  function redeem(r) {
    var pend = null;
    try { pend = JSON.parse(localStorage.getItem(PEND) || 'null'); localStorage.removeItem(PEND); localStorage.removeItem(REPLY); } catch (e) { /* blocked */ }
    if (r.error) throw new Error(r.error === 'access_denied' ? 'denied' : 'signin');
    if (!pend || pend.state !== r.state) throw new Error('signin');
    return clientId().then(function (id) {
      return tokenCall({ client_id: id, grant_type: 'authorization_code', code: r.code, redirect_uri: REDIRECT, code_verifier: pend.verifier, scope: SCOPE });
    });
  }
  function tokenCall(form) {
    return fetch(AUTH + 'token', { method: 'POST', body: new URLSearchParams(form) }).then(function (res) {
      return res.json().then(function (j) {
        if (!res.ok || !j.access_token) throw new Error('signin');
        S = load(); S.at = j.access_token; S.exp = Date.now() + (j.expires_in || 3600) * 1000; if (j.refresh_token) S.rt = j.refresh_token;
        store(S); return S.at;
      });
    });
  }
  function token() {
    S = load();
    if (S.at && S.exp > Date.now() + 120000) return Promise.resolve(S.at);
    if (!S.rt) return Promise.reject(new Error('signedout'));
    return clientId().then(function (id) { return tokenCall({ client_id: id, grant_type: 'refresh_token', refresh_token: S.rt, scope: SCOPE }); })
      .catch(function () { S = load(); delete S.at; delete S.rt; store(S); throw new Error('signedout'); });
  }
  function signOut() { S = { who: who(), sec: load().sec, ms: load().ms }; store(S); }

  // ---------------------------------------------------------------- Microsoft Graph
  function api(method, url, body, type, tries) {
    tries = tries || 0;
    return token().then(function (t) {
      var h = { Authorization: 'Bearer ' + t }; if (type) h['Content-Type'] = type;
      return fetch(/^https:/.test(url) ? url : GRAPH + url, { method: method, headers: h, body: body });
    }).then(function (res) {
      if (res.status === 401 && !tries) { S = load(); delete S.at; store(S); return api(method, url, body, type, 1); }
      if ((res.status === 429 || res.status >= 500 || (res.status === 404 && method === 'PATCH')) && tries < 5) {
        return wait(Math.min(8, Number(res.headers.get('retry-after')) || 2 * (tries + 1)) * 1000).then(function () { return api(method, url, body, type, tries + 1); });
      }
      if (!res.ok) return res.text().then(function (x) { var e = new Error('graph'); e.status = res.status; e.detail = x.slice(0, 300); throw e; });
      return res.status === 204 ? null : res.json();
    });
  }
  // every section the account can write to, with its notebook (and section group) name
  function sections() {
    var out = [];
    function page(url) {
      return api('GET', url).then(function (j) {
        out = out.concat(j.value || []);
        return j['@odata.nextLink'] ? page(j['@odata.nextLink']) : out;
      });
    }
    return page('sections?$select=id,displayName&$expand=parentNotebook($select=id,displayName),parentSectionGroup($select=displayName)&$top=100').then(function (all) {
      return all.map(function (s) {
        return { id: s.id, name: s.displayName, nb: s.parentNotebook ? s.parentNotebook.displayName : 'Notebook', group: s.parentSectionGroup ? s.parentSectionGroup.displayName : '' };
      }).sort(function (a, b) { return a.nb.localeCompare(b.nb) || a.group.localeCompare(b.group) || a.name.localeCompare(b.name); });
    });
  }
  function multipart(parts) {
    var b = 'jbr' + random(12), list = [];
    parts.forEach(function (p) {
      list.push('--' + b + '\r\nContent-Disposition: form-data; name="' + p.name + '"\r\nContent-Type: ' + p.type + '\r\n\r\n', p.body, '\r\n');
    });
    list.push('--' + b + '--\r\n');
    return { body: new Blob(list), type: 'multipart/form-data; boundary=' + b };
  }
  // the PDF in pieces of at most MAX bytes (whole pages each), using pdf-lib from the hub
  var pdfLib = null;
  function pieces(blob) {
    if (blob.size <= MAX) return Promise.resolve([blob]);
    if (!pdfLib) pdfLib = new Promise(function (ok, fail) {
      if (window.PDFLib) return ok(window.PDFLib);
      var sc = document.createElement('script'); sc.src = '/vendor/pdf-lib-1.17.1.min.js';
      sc.onload = function () { ok(window.PDFLib); }; sc.onerror = function () { pdfLib = null; fail(new Error('pdflib')); };
      document.head.appendChild(sc);
    });
    return pdfLib.then(function (L) {
      return new Response(blob).arrayBuffer().then(function (buf) { return L.PDFDocument.load(buf); }).then(function (src) {
        var n = src.getPageCount(), sizes = [];
        function part(idx) {
          return L.PDFDocument.create().then(function (d) {
            return d.copyPages(src, idx).then(function (ps) { ps.forEach(function (p) { d.addPage(p); }); return d.save(); });
          });
        }
        // each page's size on its own (an over-estimate when pages share fonts), then greedy groups
        var q = Promise.resolve();
        for (var i = 0; i < n; i++) (function (i) { q = q.then(function () { return part([i]).then(function (b) { sizes[i] = b.length; }); }); })(i);
        return q.then(function () {
          var groups = [], cur = [], sum = 0;
          sizes.forEach(function (s, i) {
            if (s > MAX) throw new Error('toobig');
            if (sum + s > MAX && cur.length) { groups.push(cur); cur = []; sum = 0; }
            cur.push(i); sum += s;
          });
          if (cur.length) groups.push(cur);
          return groups.reduce(function (p, g) {
            return p.then(function (acc) { return part(g).then(function (b) { acc.push(new Blob([b], { type: 'application/pdf' })); return acc; }); });
          }, Promise.resolve([]));
        });
      });
    });
  }
  // a new page in the section, the PDF drawn on it; returns its links
  function sendPdf(secId, title, blob, say) {
    return pieces(blob).then(function (bits) {
      var html = '<!DOCTYPE html><html><head><title>' + esc(title) + '</title><meta name="created" content="' + new Date().toISOString() + '" /></head>' +
        '<body><img data-render-src="name:pdf0" alt="' + esc(title) + '" /></body></html>';
      if (bits.length > 1) say('sending part 1 of ' + bits.length);
      var first = multipart([{ name: 'Presentation', type: 'text/html', body: html }, { name: 'pdf0', type: 'application/pdf', body: bits[0] }]);
      return api('POST', 'sections/' + encodeURIComponent(secId) + '/pages', first.body, first.type).then(function (pg) {
        var links = [pg.links && pg.links.oneNoteWebUrl && pg.links.oneNoteWebUrl.href];
        // the rest added to the end of the same page; if OneNote won't take that, each on a page of its own
        return bits.slice(1).reduce(function (p, bit, i) {
          return p.then(function () {
            say('sending part ' + (i + 2) + ' of ' + bits.length);
            var nm = 'pdf' + (i + 1);
            var more = multipart([{ name: 'Commands', type: 'application/json', body: JSON.stringify([{ target: 'body', action: 'append', content: '<img data-render-src="name:' + nm + '" alt="' + esc(title) + '" />' }]) },
              { name: nm, type: 'application/pdf', body: bit }]);
            return api('PATCH', 'pages/' + encodeURIComponent(pg.id) + '/content', more.body, more.type).catch(function () {
              var own = multipart([{ name: 'Presentation', type: 'text/html', body: html.replace(/<title>[^<]*/, '<title>' + esc(title + ' (part ' + (i + 2) + ')')) }, { name: 'pdf0', type: 'application/pdf', body: bit }]);
              return api('POST', 'sections/' + encodeURIComponent(secId) + '/pages', own.body, own.type);
            });
          });
        }, Promise.resolve()).then(function () { return links[0]; });
      });
    });
  }

  // ---------------------------------------------------------------- the panel on the mock page
  var css = '.on-box{margin:.4em 0 1.2em;max-width:40em}.on-box p{margin:.5em 0}.on-pick{background:none;border:0;padding:0;margin:0 1.1em .3em 0;font:inherit;font-size:var(--s);' +
    'color:var(--mid);cursor:pointer;text-align:left;min-height:32px;transition:color .2s}.on-pick:hover,.on-pick.on{color:var(--fg)}.on-nb{color:var(--mid);font-size:var(--s);margin:.9em 0 .1em}' +
    '.on-secs{display:flex;flex-wrap:wrap}.on-box label{display:inline-flex;gap:.45em;align-items:center;font-size:var(--s);min-height:40px}.on-box .st-actions{margin-top:.2em}' +
    '.on-msg{font-size:var(--s);color:var(--mid)}.on-msg a{color:var(--fg)}';
  function addCss() { if (document.getElementById('on-css')) return; var st = document.createElement('style'); st.id = 'on-css'; st.textContent = css; document.head.appendChild(st); }
  var WHY = { setup: 'OneNote isn\'t set up on the site yet.', denied: 'Microsoft sign-in was cancelled.', closed: 'The Microsoft sign-in window was closed before it finished.',
    signin: 'Microsoft sign-in didn\'t work. Try again.', signedout: 'Signed out of Microsoft. Sign in again.', toobig: 'One page of this PDF is too big for OneNote (over 4 MB).' };
  function why(e) {
    if (WHY[e && e.message]) return WHY[e.message];
    if (e && e.status === 403) return 'Microsoft didn\'t allow it. A school account may need its IT team to allow the app.';
    if (e && e.status === 413) return 'The PDF is too big for OneNote.';
    return 'Something went wrong sending it to OneNote. Check your connection and try again.';
  }

  // box: an empty element on the page. o.make(what) → Promise of { blob, name } for 'paper' or 'ms'
  function panel(box, o) {
    addCss(); box.classList.add('on-box');
    var list = null, picking = false, busy = false, signing = false;
    // the sign-in finished after its window looked closed (some browsers hide it from this page): pick it up here
    window.addEventListener('storage', function (e) {
      if (e.key !== REPLY || signing || !box.isConnected || !stored() || !localStorage.getItem(PEND)) return;
      signing = true;
      redeem(stored()).then(function () { signing = false; picking = !load().sec; draw(); }).catch(function (er) { signing = false; draw(why(er)); });
    });
    function draw(msg) {
      S = load();
      clientId().then(function (id) {
        if (!id) { box.innerHTML = '<p class="on-msg">' + WHY.setup + '</p>'; return; }
        if (!S.rt && !S.at) {
          box.innerHTML = '<p class="on-msg">Put this paper on a new OneNote page, as a printout. Sign in with the Microsoft account your OneNote is on.</p>' +
            (msg ? '<p class="on-msg">' + esc(msg) + '</p>' : '') + '<div class="st-actions"><button type="button" class="st-sec on-in">Sign in with Microsoft</button></div>';
          box.querySelector('.on-in').addEventListener('click', function () {
            box.querySelector('.on-in').disabled = true; signing = true;
            signIn().then(function () { signing = false; picking = !load().sec; draw(); }).catch(function (e) { signing = false; draw(why(e)); });
          });
          return;
        }
        if (picking || !S.sec) return pick(msg);
        box.innerHTML = '<p class="on-msg">To <b style="color:var(--fg);font-weight:inherit">' + esc(S.sec.nb) + ' › ' + (S.sec.group ? esc(S.sec.group) + ' › ' : '') + esc(S.sec.name) + '</b></p>' +
          '<label><input type="checkbox" class="on-ms"' + (S.ms ? ' checked' : '') + '> The mark scheme too, on its own page</label>' +
          '<div class="st-actions"><button type="button" class="st-sec on-send">Send to OneNote</button><button type="button" class="st-sec on-change">Change section</button><button type="button" class="st-sec on-out">Sign out of Microsoft</button></div>' +
          '<p class="on-msg on-status" aria-live="polite">' + (msg || '') + '</p>';   // msg: html (callers escape)
        box.querySelector('.on-ms').addEventListener('change', function (e) { S = load(); S.ms = e.target.checked; store(S); });
        box.querySelector('.on-change').addEventListener('click', function () { picking = true; draw(); });
        box.querySelector('.on-out').addEventListener('click', function () { signOut(); list = null; draw(); });
        box.querySelector('.on-send').addEventListener('click', send);
      });
    }
    function pick(msg) {
      box.innerHTML = '<p class="on-msg">' + (msg ? esc(msg) : 'Loading your notebooks…') + '</p>';
      (list ? Promise.resolve(list) : sections()).then(function (all) {
        list = all;
        if (!all.length) { box.innerHTML = '<p class="on-msg">There are no sections in your OneNote yet. Make one in OneNote, then try again.</p><div class="st-actions"><button type="button" class="st-sec on-re">Look again</button></div>'; box.querySelector('.on-re').addEventListener('click', function () { list = null; draw(); }); return; }
        var h = '<p class="on-msg">Which section should the pages go in?</p>', last = null;
        all.forEach(function (s, i) {
          var head = s.nb + (s.group ? ' › ' + s.group : '');
          if (head !== last) { h += (last === null ? '' : '</div>') + '<p class="on-nb">' + esc(head) + '</p><div class="on-secs">'; last = head; }
          h += '<button type="button" class="on-pick' + (S.sec && S.sec.id === s.id ? ' on' : '') + '" data-i="' + i + '">' + esc(s.name) + '</button>';
        });
        box.innerHTML = h + '</div>' + (S.sec ? '<div class="st-actions"><button type="button" class="st-sec on-keep">Keep ' + esc(S.sec.name) + '</button></div>' : '');
        box.querySelectorAll('.on-pick').forEach(function (b) {
          b.addEventListener('click', function () { S = load(); S.sec = all[+b.dataset.i]; store(S); picking = false; draw(); });
        });
        var k = box.querySelector('.on-keep'); if (k) k.addEventListener('click', function () { picking = false; draw(); });
      }).catch(function (e) {
        if (e && e.message === 'signedout') { draw(WHY.signedout); return; }
        box.innerHTML = '<p class="on-msg">' + esc(why(e)) + '</p><div class="st-actions"><button type="button" class="st-sec on-re">Try again</button></div>';
        box.querySelector('.on-re').addEventListener('click', function () { list = null; draw(); });
      });
    }
    function send() {
      if (busy) return; busy = true;
      var st = box.querySelector('.on-status'), btns = box.querySelectorAll('button, input');
      btns.forEach(function (b) { b.disabled = true; });
      var sec = S.sec, whats = S.ms ? ['paper', 'ms'] : ['paper'], done = [];
      function say(x) { st.textContent = x; }
      whats.reduce(function (p, what) {
        return p.then(function () {
          var label = what === 'ms' ? 'the mark scheme' : 'the paper';
          say('Making ' + label + '…');
          return o.make(what).then(function (r) {
            var title = r.name.replace(/\.pdf$/i, '');
            say('Sending ' + label + ' to OneNote…');
            return sendPdf(sec.id, title, r.blob, function (x) { say('Sending ' + label + ' to OneNote: ' + x + '…'); }).then(function (url) { done.push({ what: label, url: url }); });
          });
        });
      }, Promise.resolve()).then(function () {
        busy = false;
        draw('Done. It\'s on a new page in ' + esc(sec.name) + (done.length > 1 ? ', with the mark scheme on the page after it' : '') + '. ' +
          done.filter(function (d) { return d.url; }).map(function (d) { return '<a href="' + esc(d.url) + '" target="_blank" rel="noopener">Open ' + d.what + ' in OneNote</a>'; }).join(' · '));
      }).catch(function (e) {
        if (window.console) console.warn('Send to OneNote failed:', e, e && e.detail);
        busy = false;
        if (e && e.message === 'signedout') { draw(WHY.signedout); return; }
        if (e && e.status === 404) { S = load(); delete S.sec; store(S); list = null; picking = true; draw('That section isn\'t there any more. Pick another.'); return; }
        draw((done.length ? 'The paper went in, but the mark scheme didn\'t. ' : '') + why(e));
      });
    }
    // back from signing in in this tab (no popup allowed)
    var r = stored();
    if (r && localStorage.getItem(PEND)) {
      box.innerHTML = '<p class="on-msg">Finishing Microsoft sign-in…</p>';
      redeem(r).then(function () { picking = !load().sec; draw(); }).catch(function (e) { draw(why(e)); });
    } else draw();
  }

  window.JBR_ONENOTE = { panel: panel, pending: function () { return !!stored(); } };
})();
