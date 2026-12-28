/* Admin console: edit the home page, see who is signed in, manage accounts. Talks to /api/admin/*. */
(function () {
  'use strict';
  var notice = document.querySelector('.notice');
  // the status line under the tabs: the result of the last thing you did. It's scrolled into view when it changes, so a
  // result is never missed at the bottom of a long list
  function say(msg, bad) {
    notice.innerHTML = '<samp>' + (msg ? '[' + iso(Date.now()) + '] ' + (bad ? '<b>ERR</b> ' : 'OK  ') + esc(msg) : 'status: ready') + '</samp>';
    notice.className = 'notice' + (bad ? ' err' : '');
    if (msg && notice.getBoundingClientRect().top < 0) notice.scrollIntoView({ block: 'start' });
  }
  // timestamps are ISO 8601 in UTC everywhere in the console
  function iso(t) { return t ? new Date(t).toISOString().replace(/\.\d{3}Z$/, 'Z') : '-'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function api(method, path, body, raw) {
    var opt = { method: method, credentials: 'same-origin', headers: {} };
    if (raw) { opt.body = raw; opt.headers['content-type'] = raw.type; }
    else if (body !== undefined) { opt.body = JSON.stringify(body); opt.headers['content-type'] = 'application/json'; }
    var t0 = performance.now(), rid = Math.random().toString(16).slice(2, 10);
    opt.headers['x-request-id'] = rid;
    return fetch('/api/admin/' + path, opt).then(function (r) {
      logReq(method, path, r.status, t0, r.headers.get('cf-ray') || rid, r.headers.get('content-length'));
      if (r.status === 401) { location.replace('/login?next=/admin'); throw new Error('401 Unauthorized: session expired'); }
      return r.json().then(function (d) { if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (d.error || 'internal error') + ' (req ' + (r.headers.get('cf-ray') || rid) + ')'); return d; });
    }, function (e) { logReq(method, path, 'ERR', t0, rid); throw new Error('network: ' + e.message + ' (req ' + rid + ')'); });
  }
  // every call this tab makes, newest first, in the footer
  var reqlog = document.getElementById('reqlog'), reqs = [];
  function logReq(method, path, status, t0, rid, bytes) {
    reqs.unshift(iso(Date.now()) + '  ' + (method + '      ').slice(0, 7) + String(status) + '  ' + ('     ' + Math.round(performance.now() - t0)).slice(-5) + 'ms  ' +
      ('       ' + (bytes || '-')).slice(-7) + 'B  ray=' + rid + '  /api/admin/' + path);
    reqs.length = Math.min(reqs.length, 200);
    reqlog.textContent = reqs.join('\n');
  }
  // small question box instead of the browser's prompt()
  var dlg = document.querySelector('.ask');
  function ask(question, value, type, okText, hint) {
    return new Promise(function (resolve) {
      dlg.querySelector('.ask-q').textContent = question;
      dlg.querySelector('.ask-ok').textContent = okText || 'ok';
      dlg.querySelector('.ask-hint').textContent = hint || '';
      var inp = dlg.querySelector('.ask-in');
      inp.type = type || 'text'; inp.value = value || '';
      dlg.onclose = function () { resolve(dlg.returnValue === 'ok' ? inp.value : null); };
      dlg.returnValue = ''; dlg.showModal(); inp.focus();
    });
  }
  // the message box for Accounts → Send message: a title, the JBR logo or not, and the message with simple formatting
  var mdlg = document.querySelector('.msgdlg'), med = mdlg.querySelector('.msg-ed');
  Array.prototype.forEach.call(mdlg.querySelectorAll('.msg-tools button'), function (b) {
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });  // keep the selection in the message
    b.addEventListener('click', function () {
      var cmd = b.getAttribute('data-cmd'), arg = b.getAttribute('data-arg');
      if (cmd === 'createLink') { arg = prompt('Link address (https://…):', 'https://'); if (!arg || arg === 'https://') return; }
      med.focus();
      document.execCommand(cmd, false, arg ? (cmd === 'formatBlock' ? '<' + arg + '>' : arg) : null);
    });
  });
  var mcolor = mdlg.querySelector('.msg-color input'), msel = null;
  med.addEventListener('blur', function () { var s = getSelection(); msel = s.rangeCount ? s.getRangeAt(0) : null; });
  mcolor.addEventListener('input', function () {
    med.focus();
    if (msel) { var s = getSelection(); s.removeAllRanges(); s.addRange(msel); }
    document.execCommand('foreColor', false, mcolor.value);
  });
  mdlg.querySelector('.msg-title').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); med.focus(); } });
  function writeMessage(question, n) {
    return new Promise(function (resolve) {
      mdlg.querySelector('.ask-q').textContent = question;
      mdlg.querySelector('.msg-title').value = (n && n.title) || '';
      mdlg.querySelector('.msg-logo input').checked = !!(n && n.logo);
      mdlg.querySelector('.msg-ask input').checked = !!(n && n.ask);
      med.innerHTML = (n && (n.html || esc(n.text || '').replace(/\n/g, '<br>'))) || '<p><br></p>';  // never empty, or it has no height to click
      mdlg.onclose = function () {
        resolve(mdlg.returnValue === 'ok' ? { title: mdlg.querySelector('.msg-title').value.trim(), logo: mdlg.querySelector('.msg-logo input').checked, ask: mdlg.querySelector('.msg-ask input').checked, html: med.innerHTML } : null);
      };
      mdlg.returnValue = ''; mdlg.showModal(); med.focus();
    });
  }
  function when(t) { return iso(t); }
  function left(t) {
    var s = Math.max(0, Math.round((t - Date.now()) / 1000));
    return 'ttl=' + s + 's';
  }
  function device(ua) {
    ua = ua || '';
    var b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
    var o = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : '';
    return b.toLowerCase() + '/' + (o || 'unknown').toLowerCase();
  }

  // ------------------------------------------------------------------ build and runtime details (header and footer)
  var sysSkew = 0;
  api('GET', 'sys').then(function (x) {
    sysSkew = x.now - Date.now();
    document.getElementById('sys-build').textContent = x.commit ? x.commit.slice(0, 12) : 'local';
    document.getElementById('sys-branch').textContent = x.branch || '-';
    document.getElementById('sys-colo').textContent = [x.colo, x.http, x.tls].filter(Boolean).join('/') || '-';
    document.getElementById('sys-op').textContent = x.operator;
    document.getElementById('sys-bind').textContent = 'bindings: ' + Object.keys(x.bindings).map(function (k) { return k + '=' + (x.bindings[k] ? 'ok' : 'unset'); }).join(' ');
  }).catch(function () {});
  (function tick() { document.getElementById('sys-utc').textContent = iso(Date.now() + sysSkew); setTimeout(tick, 1000); })();

  // ------------------------------------------------------------------ sections, in the frame of the whole site (plain.js)
  // Every list of choices is a column, and each choice opens the next one to its right, as on the rest of the site:
  // /admin lists the sections; #accounts lists the accounts; #accounts/<id> lists what can be done to one;
  // #accounts/<id>/<action> does it. What was chosen on the way stands small at the left, or in the path at the top.
  // The parts of the page are kept in #keep between frames, so what is wired to them stays.
  var PL = window.JBR_PLAIN, app = document.getElementById('app'), keep = document.getElementById('keep');
  var TABS = ['accounts', 'replies', 'activity', 'sessions', 'content', 'updates', 'maintenance', 'usage'], current = null, route = [];
  var LABEL = { accounts: 'Accounts', replies: 'Replies', activity: 'Activity', sessions: 'Sessions', content: 'Home page', updates: 'Update notes', maintenance: 'Site status', usage: 'Visitors' };
  var KEEP = ['.notice', '.top-actions', '.help', '.reqlog'].map(function (s) { return keep.querySelector(s); }), replyN = 0;
  // a section that goes deeper: VIEWS[section](the rest of the address) -> { name, cls, cols, fill(its element) }
  var VIEWS = {};
  function hash(parts) { return '#' + parts.map(encodeURIComponent).join('/'); }
  function parse() {
    return location.hash.slice(1).split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  }
  function loading(name, what) { return { name: name, fill: function (s) { s.innerHTML = '<p class="muted">GET /api/admin/' + esc(what) + ' …</p>'; } }; }
  function list(rows) { return rows.length ? '<div class="body">' + PL.rows(rows) + '</div>' : ''; }
  // unsaved edits on hub.json or the update list: ask before leaving them
  function unsaved() { return current === 'content' ? dirty : current === 'updates' ? upDirty : false; }
  function draw() {
    var name = current;
    KEEP.concat(TABS.map(function (n) { var t = document.getElementById('tab-' + n); t.hidden = true; return t; })).forEach(function (e) { keep.appendChild(e); });
    var rows = TABS.map(function (n, i) { return { t: LABEL[n], v: n === 'replies' && replyN ? replyN : null, href: '#' + n, on: n === name, x: 'title="key ' + (i + 1) + '"' }; });
    var help = KEEP[2], notice = KEEP[0], v = null, sec = null;
    var o = { app: app, site: ' ', foots: ' ', root: { t: 'Admin', href: '#' }, key: 'admin:' + route.join('/') };
    if (!name) { o.name = 'Admin'; o.mainCls = 'X list'; o.main = [PL.el(list(rows)), notice, help]; }
    else {
      sec = document.getElementById('tab-' + name); sec.hidden = false;
      o.cols = [{ name: 'Admin', rows: rows, crumb: { t: LABEL[name], href: '#' + name } }];
      v = VIEWS[name] ? VIEWS[name](route.slice(1)) : null;
      if (v) { o.name = v.name; o.mainCls = v.cls || ''; o.cols = o.cols.concat(v.cols || []); } else o.ownTitle = true;
      o.main = [notice, sec];
    }
    var pg = PL.frame(o);
    pg.querySelector('#site').appendChild(KEEP[1]);
    pg.querySelector('.pl-foot').replaceWith(KEEP[3]);
    document.title = (v && v.name ? v.name + ' · ' : name ? LABEL[name] + ' · ' : '') + 'Admin · JB Revision';
    if (v && v.fill) v.fill(sec);
  }
  function show() {
    var r = parse(), name = TABS.indexOf(r[0]) >= 0 ? r[0] : null;
    if (!name) r = [];
    if (name !== current && unsaved() && !confirm('You have changes on this tab that are not saved yet. Leave without saving?')) {
      history.replaceState(null, '', route.length ? hash(route) : location.pathname); return;
    }
    var was = current, same = r.join('/') === route.join('/');
    current = name; route = r;
    if (name === 'content' && was !== 'content') loadContent();
    if (name !== was) say('');
    draw();
    if (!same) window.scrollTo(0, 0);
    if (name === was) return;
    if (name === 'sessions') loadSessions();
    if (name === 'activity') loadActivity(); else stopActivity();
    if (name === 'accounts') loadAccounts();
    if (name === 'replies') drawReplies();
    if (name === 'updates') loadUpdates();
    if (name === 'maintenance') loadMaintenance();
    if (name === 'usage') loadUsage();
  }
  // go to a page from code (after something is done): the address changes and the page follows it
  function open(parts) { var h = hash(parts); if (location.hash === h) show(); else location.hash = h; }
  window.addEventListener('hashchange', show);
  // the count of new replies beside its section
  function replyCount(n) {
    replyN = n;
    var r = app.querySelector('.row[href="#replies"]'); if (!r) return;
    var v = r.querySelector('.v'); if (!v) { v = document.createElement('span'); v.className = 'v'; r.appendChild(document.createTextNode(' ')); r.appendChild(v); }
    v.textContent = n || ''; v.hidden = !n;
  }

  // Site status: its three switches, one to a page
  var MT = [['break', 'Short break', 'maint-box'], ['takedown', 'Take the site down', 'takedown-box'], ['papers', 'Past paper files', 'papers-box']];
  VIEWS.maintenance = function (r) {
    var part = MT.filter(function (m) { return m[0] === r[0]; })[0];
    var rows = MT.map(function (m) { return { t: m[1], href: hash(['maintenance', m[0]]), on: part === m }; });
    function only(s, box) {
      var l = s.querySelector('.mt-list'); if (!l) { l = document.createElement('div'); l.className = 'mt-list'; s.appendChild(l); }
      Array.prototype.forEach.call(s.children, function (e) { e.hidden = box ? e.id !== box : /-box$/.test(e.id) || e.tagName === 'H2'; });
      l.innerHTML = box ? '' : list(rows);
    }
    if (!part) return { name: 'Site status', cls: 'M list', fill: function (s) { only(s, null); } };
    return { name: part[1], cols: [{ name: 'Site status', rows: rows, crumb: { t: part[1], href: hash(['maintenance', part[0]]) } }], fill: function (s) { only(s, part[2]); } };
  };

  // keys 1-8 switch tab, unless you're typing in a box
  document.addEventListener('keydown', function (e) {
    var t = e.target, typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (typing || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    var n = +e.key; if (n >= 1 && n <= TABS.length) open([TABS[n - 1]]);
  });

  // on a phone each table row becomes a card, with the column name before each value
  function labelTables() {
    Array.prototype.forEach.call(document.querySelectorAll('.admin table:not([data-labelled])'), function (t) {
      var heads = Array.prototype.map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent; });
      Array.prototype.forEach.call(t.querySelectorAll('tbody tr'), function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) { if (heads[i]) td.setAttribute('data-label', heads[i]); });
      });
      t.setAttribute('data-labelled', '');
    });
  }
  new MutationObserver(labelTables).observe(document.querySelector('.admin'), { childList: true, subtree: true });

  // ------------------------------------------------------------------ activity
  // what each account opens and when (activity.js on every signed-in page -> /api/activity, kept in the ACTIVITY_DB
  // database); the list refreshes itself every 30 seconds while this tab is open
  var adays = 7, atimer = null, asites = {};
  function ago(t) {
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 86400) return 't-' + s + 's';
    return when(t);
  }
  function hhmm(t) { return new Date(t).toISOString().slice(11, 19) + 'Z'; }
  function subjectName(k) { return asites[k] || { chemq: 'Chemistry' }[k] || k || ''; }
  // "ChemQ: GCSE Chemistry - AQA June 2023 - Paper 1 - 01.2" on /chemistry/ -> "Chemistry · GCSE Chemistry - AQA ..."
  function pageLabel(x) {
    var t = String(x.title || '').trim();
    if (!x.site && /^JB Revision( · .*)?$/.test(t)) t = 'Home page';
    t = t.replace(/ · JB Revision$/, '').trim();
    var name = x.site ? subjectName(x.site) : '';
    if (name && t.indexOf(name + ':') === 0) t = t.slice(name.length + 1);
    t = t.replace(/^[A-Za-z]{2,12}Q\s*[:\-]\s*/, '').trim() || x.page || '';  // pages seen before the rename
    return name ? name + ' · ' + t : t;
  }
  function stopActivity() { clearInterval(atimer); atimer = null; }
  var actData = null, actPeople = {};
  function loadActivity() {
    drawActivity();
    stopActivity();
    atimer = setInterval(function () { if (!document.hidden) drawActivity(); }, 30000);
  }
  // the list of people stays current; a page further in isn't redrawn under you
  function drawActivity() {
    api('GET', 'activity').then(function (a) {
      var first = !actData; actData = a; asites = a.sites || {};
      if (!a.setup) stopActivity();
      if (current === 'activity' && (first || route.length < 2)) draw();
    }).catch(function (e) { say(e.message, true); });
  }
  var ACT_SETUP = '<p><b>E_NO_BINDING: ACTIVITY_DB</b></p><p>It\'s kept in a free Cloudflare D1 database. Once:</p><ol>' +
    '<li>In the Cloudflare dashboard go to <i>Storage &amp; Databases</i> → <i>D1 SQL database</i> → <i>Create</i>, and name it <code>hub-activity</code>.</li>' +
    '<li>In the hub\'s Pages project go to <i>Settings</i> → <i>Bindings</i> → <i>Add</i> → <i>D1 database</i>. Name it <code>ACTIVITY_DB</code> and pick <code>hub-activity</code>.</li>' +
    '<li>Go to <i>Deployments</i> and press <i>Retry deployment</i> on the latest one.</li></ol><p class="muted">The tables are made by themselves the first time someone opens a page.</p>';
  function live(p) { return p.t && Date.now() - p.t < 3 * 60000; }
  // #activity: everyone; #activity/<account>: what there is about them; #activity/<account>/<part>: that part
  VIEWS.activity = function (r) {
    if (!actData) return loading('Activity', 'activity');
    if (!actData.setup) return { name: 'Activity', fill: function (s) { s.innerHTML = ACT_SETUP; } };
    var people = actData.people;
    var rows = people.map(function (p) {
      return { t: p.username + (p.role === 'admin' ? ' [admin]' : p.role === 'key' ? ' [key]' : p.role === 'gone' ? ' [deleted]' : ''),
        v: p.t ? (live(p) ? 'LIVE · ' + pageLabel(p) : ago(p.t)) : 'null', href: hash(['activity', p.account]), on: r[0] === p.account };
    });
    if (!r[0]) return { name: 'Activity', cls: 'M list', fill: function (s) {
      s.innerHTML = '<p class="muted">rows=' + people.length + ' active_3m=' + people.filter(live).length + ' retention=' + actData.keepDays + 'd poll=30s source=D1:ACTIVITY_DB</p>' + list(rows);
    } };
    var id = r[0], p = people.filter(function (x) { return x.account === id; })[0], nm = p ? p.username : id;
    var cols = [{ name: 'People', rows: rows, crumb: { t: nm, href: hash(['activity', id]) } }];
    var d = actPeople[id];
    if (!d || d.days !== adays) {
      api('GET', 'activity/' + encodeURIComponent(id) + '?days=' + adays).then(function (a) {
        actPeople[id] = { days: adays, a: a };
        if (current === 'activity' && route[1] === id) draw();
      }).catch(function (e) { say(e.message, true); });
      var l = loading(nm, 'activity/' + id); l.cols = cols; return l;
    }
    var a = d.a, subs = Object.keys(a.marked);
    var PARTS = [['pages', 'Pages opened', a.events.length], ['papers', 'Papers', a.papers.length], ['mocks', 'Mocks handed in', a.mocks.length],
      ['marked', 'Questions marked', subs.reduce(function (n, s) { return n + a.marked[s].n; }, 0)]];
    var part = PARTS.filter(function (x) { return x[0] === r[1]; })[0];
    var prow = PARTS.map(function (x) { return { t: x[1], v: x[2], href: hash(['activity', id, x[0]]), on: part === x }; });
    if (!part) return { name: nm, cls: 'M list', cols: cols, fill: function (s) {
      s.innerHTML = '<p class="muted">uid=' + esc(id) + (p && p.t ? ' last_seen=' + esc(iso(p.t)) : '') + (p && p.device ? ' ua=' + esc(device(p.device)) : '') + (p && p.today ? ' hits_24h=' + p.today : '') + '</p>' +
        list(prow) + '<p><label class="muted">window <select class="act-days">' +
        [1, 7, 30, 90].map(function (n) { return '<option value="' + n + '"' + (n === adays ? ' selected' : '') + '>' + n + 'd</option>'; }).join('') + '</select></label></p>';
      s.querySelector('.act-days').addEventListener('change', function (e) { adays = +e.target.value; draw(); });
    } };
    cols.push({ name: nm, rows: prow, crumb: { t: part[1], href: hash(['activity', id, part[0]]) } });
    return { name: part[1], cols: cols, fill: function (s) { s.innerHTML = '<p class="muted">' + esc(nm) + ', last ' + adays + 'd</p>' + activityPart(part[0], a); } };
  };
  function activityPart(k, a) {
    if (k === 'papers') return a.papers.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>paper</th><th>site</th><th class="num">q_opened</th><th>first_seen</th><th>last_seen</th></tr></thead><tbody>' +
      a.papers.map(function (p) { return '<tr><td>' + esc(p.paper) + '</td><td>' + esc(p.site) + '</td><td class="num">' + p.questions + '</td><td>' + esc(when(p.first)) + '</td><td>' + esc(when(p.last)) + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : '<p class="muted">0 rows</p>';
    if (k === 'mocks') return a.mocks.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>ts</th><th>site</th><th>board</th><th class="num">score</th><th class="num">pct</th><th>grade</th><th class="num">t_used</th></tr></thead><tbody>' +
      a.mocks.map(function (m) { return '<tr><td>' + esc(when(m.t)) + '</td><td>' + esc(m.s) + '</td><td>' + esc(m.board) + '</td><td class="num">' + esc(m.got) + '/' + esc(m.max) + '</td><td class="num">' + (m.pct != null ? esc(m.pct) : '-') + '</td><td>' + esc(m.grade || '-') + '</td><td class="num">' + (m.used != null ? esc(m.used) + (m.minutes ? '/' + esc(m.minutes) : '') + 'min' : '-') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : '<p class="muted">0 rows</p>';
    if (k === 'marked') {
      var subs = Object.keys(a.marked);
      return subs.length ? '<p class="mono">' + subs.map(function (s) { return esc(s) + '=' + a.marked[s].n + (a.marked[s].last ? ' (last ' + esc(iso(a.marked[s].last)) + ')' : ''); }).join('<br>') + '</p>' : '<p class="muted">0 rows</p>';
    }
    // the pages, a day at a time, newest first
    var byDay = [], cur = null;
    a.events.forEach(function (e) {
      var d = new Date(e.t).toDateString();
      if (!cur || cur.d !== d) byDay.push(cur = { d: d, t: e.t, list: [] });
      cur.list.push(e);
    });
    return byDay.length ? byDay.map(function (g) {
      return '<h4>' + esc(new Date(g.t).toISOString().slice(0, 10)) + ' <span class="muted">n=' + g.list.length + '</span></h4>' +
        '<ol class="act-tl">' + g.list.map(function (e) { return '<li><time>' + esc(hhmm(e.t)) + '</time><a href="' + esc(e.page) + '" target="_blank" rel="noopener">' + esc(e.page) + '</a> <span class="muted">' + esc(pageLabel(e)) + '</span></li>'; }).join('') + '</ol>';
    }).join('') + (a.events.length >= 1000 ? '<p class="muted">truncated: limit=1000</p>' : '') : '<p class="muted">0 rows</p>';
  }

  // ------------------------------------------------------------------ usage statistics
  // only visitors who pressed "Accept all" in the cookie popup are counted, under a random number, never an account
  var ubox = document.getElementById('tab-usage'), udays = 30;
  function pageName(p) {
    var parts = p.split(':'), subj = { chemistry: 'Chemistry', biology: 'Biology', physics: 'Physics', maths: 'Maths', geography: 'Geography', 'computer-science': 'Computer Science', spanish: 'Spanish', 'english-language': 'English Language', 'english-literature': 'English Literature', history: 'History', 'religious-studies': 'Religion and Philosophy', pe: 'Sports Science', 'design-technology': 'Design and Technology', french: 'French' };
    var hub = { home: 'Home page', planner: 'Revision planner', progress: 'Your progress', admin: 'Admin console', privacy: 'Privacy Policy', terms: 'Terms and Conditions', login: 'Sign in' };
    var route = { home: 'question list', questions: 'question list', question: 'a question', topics: 'My topics', mock: 'mock paper', review: 'Review', practise: 'practising a topic', about: 'About' };
    return parts.length > 1 ? (subj[parts[0]] || parts[0]) + ' · ' + (route[parts[1]] || parts[1]) : (hub[p] || p);
  }
  function loadUsage() {
    ubox.innerHTML = '<p class="muted">GET /api/admin/usage?days=' + udays + ' …</p>';
    api('GET', 'usage?days=' + udays).then(function (u) {
      var days = Object.keys(u.byDay).sort().reverse(), views = days.reduce(function (a, d) { return a + u.byDay[d].views; }, 0);
      var maxV = Math.max.apply(null, days.map(function (d) { return u.byDay[d].views; }).concat([1]));
      var devTotal = u.devices.phone + u.devices.tablet + u.devices.computer || 1;
      var pct = function (n) { return Math.round(n / devTotal * 100) + '%'; };
      var pages = Object.keys(u.pages).sort(function (a, b) { return u.pages[b] - u.pages[a]; }).slice(0, 25);
      ubox.innerHTML = '<h2>telemetry</h2><p>Visitor numbers. Only people who pressed "Accept all" on the cookie popup are counted, and never linked to an account.</p>' +
        '<div class="arow"><span class="muted grow">scope=consented_visitors (anonymous, not joined to accounts) retention=90d</span> ' +
        '<label class="muted">window <select class="udays">' + [7, 30, 90].map(function (n) { return '<option value="' + n + '"' + (n === udays ? ' selected' : '') + '>' + n + 'd</option>'; }).join('') + '</select></label></div>' +
        '<div class="u-tiles"><div><b>' + u.visitors + '</b>uniq_visitors</div><div><b>' + views + '</b>pageviews</div>' +
        '<div><b>' + u.devices.phone + '</b>ua.phone (' + pct(u.devices.phone) + ')</div><div><b>' + u.devices.tablet + '</b>ua.tablet (' + pct(u.devices.tablet) + ')</div><div><b>' + u.devices.computer + '</b>ua.desktop (' + pct(u.devices.computer) + ')</div></div>' +
        '<h2>by_day [' + days.length + ']</h2>' + (days.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>date</th><th class="num">uniq</th><th>pageviews</th></tr></thead><tbody>' +
          days.map(function (d) { var x = u.byDay[d]; return '<tr><td>' + esc(d) + '</td><td class="num">' + x.visitors + '</td><td><progress max="100" value="' + Math.round(x.views / maxV * 100) + '"></progress> ' + x.views + '</td></tr>'; }).join('') +
          '</tbody></table></div>' : '<p class="muted">0 rows</p>') +
        '<h2>top_routes [' + pages.length + ']</h2>' + (pages.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>route_key</th><th>resolved</th><th class="num">hits</th></tr></thead><tbody>' +
          pages.map(function (p) { return '<tr><td><code>' + esc(p) + '</code></td><td>' + esc(pageName(p)) + '</td><td class="num">' + u.pages[p] + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted">0 rows</p>') +
        '<h2>consent</h2><p class="mono">stats=' + u.consent.stats + ' essential_only=' + u.consent.essential +
        ' <span class="muted">(unanswered excluded)</span></p>';
      ubox.querySelector('.udays').addEventListener('change', function (e) { udays = +e.target.value; loadUsage(); });
    }).catch(function (e) { ubox.innerHTML = ''; say(e.message, true); });
  }

  // ------------------------------------------------------------------ content
  var content = null, dirty = false, sitesOpen = false;
  var box = document.getElementById('tab-content');
  function markDirty() {
    dirty = true;
    Array.prototype.forEach.call(box.querySelectorAll('.save, .undo'), function (b) { b.disabled = false; });
    Array.prototype.forEach.call(box.querySelectorAll('.savebar .state'), function (st) { st.textContent = 'state=dirty (not live yet) kv_key=hub'; });
  }
  window.addEventListener('beforeunload', function (e) { if (dirty || upDirty) { e.preventDefault(); e.returnValue = ''; } });

  function loadContent() {
    api('GET', 'hub').then(function (c) { content = c; dirty = false; drawContent(); }).catch(function (e) { say(e.message, true); });
  }
  function imageField(value, onSet) {
    var wrap = document.createElement('p');
    wrap.innerHTML = (value ? '<img class="thumb" width="64" height="40" alt="" src="' + esc(value) + '"> ' : '') +
      '<label>picture url <input type="url" size="36" placeholder="https://" value="' + esc(value) + '"></label> ' +
      '<label>or upload <input type="file" accept="image/*"></label>';
    wrap.querySelector('input[type=url]').addEventListener('input', function (e) { onSet(e.target.value.trim()); markDirty(); });
    wrap.querySelector('input[type=file]').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      say('POST /api/admin/media ' + f.name + ' (' + f.size + ' B, ' + f.type + ') …');
      api('POST', 'media', undefined, f).then(function (d) { onSet(d.url); markDirty(); drawContent(); say('201 stored ' + d.url + '; not live yet, press commit.'); })
        .catch(function (err) { say(err.message, true); });
    });
    return wrap;
  }
  function drawContent() {
    var c = content;
    box.innerHTML = '<h2>hub.json (home page)</h2><p>Edit below, then press <b>commit</b> to put it live. ' +
      'Until then nothing on the site changes, and <i>revert</i> throws your edits away.</p>';
    // the save buttons, at the top and again at the bottom so they're never a long scroll away
    function saveBar() {
      var bar = document.createElement('p'); bar.className = 'savebar';
      bar.innerHTML = '<button type="button" class="save"' + (dirty ? '' : ' disabled') + '>PUT /api/admin/hub: commit (go live)</button> ' +
        '<button type="button" class="undo"' + (dirty ? '' : ' disabled') + '>revert: throw away edits</button> ' +
        '<samp class="state">state=' + (dirty ? 'dirty (not live yet)' : 'clean') + ' kv_key=hub</samp>';
      bar.querySelector('.save').addEventListener('click', save);
      bar.querySelector('.undo').addEventListener('click', function () { if (confirm('Throw away your edits on this tab?')) loadContent(); });
      return bar;
    }
    box.appendChild(saveBar());

    var top = document.createElement('fieldset');
    top.innerHTML = '<legend>title</legend><label>page title <input type="text" class="title" size="40" value="' + esc(c.title) + '"></label>';
    top.querySelector('.title').addEventListener('input', function (e) { c.title = e.target.value; markDirty(); });
    box.appendChild(top);

    var sites = document.createElement('details');
    sites.innerHTML = '<summary>sites[' + (c.sites || []).length + ']: subject cards (name, colour, picture, hide)</summary>';
    sites.open = sitesOpen;
    sites.addEventListener('toggle', function () { sitesOpen = sites.open; });
    (c.sites || []).forEach(function (s) {
      var row = document.createElement('fieldset');
      row.innerHTML = '<legend><code>' + esc(s.path) + '</code> ' + esc(s.subject) + (s.hidden ? ' [hidden]' : '') + '</legend>' +
        '<label><input type="checkbox" class="hid"' + (s.hidden ? ' checked' : '') + '> hidden (not shown on the home page)</label><br>' +
        '<label>subject <input type="text" class="subj" value="' + esc(s.subject) + '"></label> ' +
        '<label>color <input type="text" class="col" size="9" value="' + esc(s.color) + '" placeholder="#17A398"></label>';
      row.querySelector('.hid').addEventListener('change', function (e) { s.hidden = e.target.checked; markDirty(); });
      row.querySelector('.subj').addEventListener('input', function (e) { s.subject = e.target.value; markDirty(); });
      row.querySelector('.col').addEventListener('input', function (e) { s.color = e.target.value.trim(); markDirty(); });
      row.appendChild(imageField(s.image, function (v) { s.image = v; }));
      sites.appendChild(row);
    });
    box.appendChild(sites);

    var h = document.createElement('h3'); h.textContent = 'sections[' + (c.sections || []).length + ']: your own links, in groups'; box.appendChild(h);
    (c.sections || []).forEach(function (sec, si) {
      var fs = document.createElement('fieldset');
      fs.innerHTML = '<legend><code>sections[' + si + ']</code> ' + esc(sec.title) + '</legend>' +
        '<p><label>section title <input type="text" class="sec-title" size="30" value="' + esc(sec.title) + '"></label> ' +
        '<button type="button" class="up"' + (si ? '' : ' disabled') + '>↑ move up</button> <button type="button" class="down"' + (si < c.sections.length - 1 ? '' : ' disabled') + '>↓ move down</button> ' +
        '<button type="button" class="del">rm: remove section</button></p>';
      fs.querySelector('.sec-title').addEventListener('input', function (e) { sec.title = e.target.value; markDirty(); });
      fs.querySelector('.up').addEventListener('click', function () { move(c.sections, si, -1); });
      fs.querySelector('.down').addEventListener('click', function () { move(c.sections, si, 1); });
      fs.querySelector('.del').addEventListener('click', function () {
        if (confirm('Remove section "' + sec.title + '" and its ' + (sec.cards || []).length + ' link(s)? (Not live until you commit.)')) { c.sections.splice(si, 1); markDirty(); drawContent(); }
      });
      sec.cards = sec.cards || [];
      sec.cards.forEach(function (card, ci) {
        var row = document.createElement('fieldset');
        row.innerHTML = '<legend><code>cards[' + ci + ']</code> ' + esc(card.title || '(untitled)') + '</legend>' +
          '<label>title <input type="text" class="ct" value="' + esc(card.title) + '"></label> ' +
          '<label>url <input type="url" class="cu" size="36" value="' + esc(card.url) + '" placeholder="https://"></label>' +
          '<div class="img"></div><p><button type="button" class="up"' + (ci ? '' : ' disabled') + '>↑</button> <button type="button" class="down"' + (ci < sec.cards.length - 1 ? '' : ' disabled') + '>↓</button> ' +
          '<button type="button" class="del">rm: remove link</button></p>';
        row.querySelector('.ct').addEventListener('input', function (e) { card.title = e.target.value; markDirty(); });
        row.querySelector('.cu').addEventListener('input', function (e) { card.url = e.target.value.trim(); markDirty(); });
        row.querySelector('.img').appendChild(imageField(card.image, function (v) { card.image = v; }));
        row.querySelector('.up').addEventListener('click', function () { move(sec.cards, ci, -1); });
        row.querySelector('.down').addEventListener('click', function () { move(sec.cards, ci, 1); });
        row.querySelector('.del').addEventListener('click', function () {
          if (!card.title && !card.url || confirm('Remove link "' + (card.title || card.url) + '"? (Not live until you commit.)')) { sec.cards.splice(ci, 1); markDirty(); drawContent(); }
        });
        fs.appendChild(row);
      });
      var add = document.createElement('button'); add.type = 'button'; add.textContent = 'cards.push(): add a link to this section';
      add.addEventListener('click', function () { sec.cards.push({ title: '', url: '' }); markDirty(); drawContent(); });
      fs.appendChild(add);
      box.appendChild(fs);
    });
    var addSec = document.createElement('p');
    addSec.innerHTML = '<button type="button">sections.push(): add a section</button>';
    addSec.firstChild.addEventListener('click', function () { c.sections.push({ title: 'New section', cards: [] }); markDirty(); drawContent(); });
    box.appendChild(addSec);

    box.appendChild(document.createElement('hr'));
    box.appendChild(saveBar());
    var reset = document.createElement('details');
    reset.innerHTML = '<summary>advanced: restore the built-in hub.json</summary><p>Deletes every edit made here (all titles, links, pictures) and goes back to the version in the repository. ' +
      '<button type="button" class="reset">DELETE override (restore hub.json)</button></p>';
    reset.querySelector('.reset').addEventListener('click', function () {
      if (!confirm('DELETE kv:hub and go back to hub.json?\nEvery edit ever made on this tab is lost. This can\'t be undone.')) return;
      api('DELETE', 'hub').then(function () { say('kv:hub deleted; serving hub.json.'); loadContent(); }).catch(function (e) { say(e.message, true); });
    });
    box.appendChild(reset);
  }
  function move(list, i, d) {
    var j = i + d; if (j < 0 || j >= list.length) return;
    var t = list[i]; list[i] = list[j]; list[j] = t; markDirty(); drawContent();
  }
  function save() {
    // drop links left completely empty
    content.sections.forEach(function (s) { s.cards = (s.cards || []).filter(function (c) { return c.title || c.url || c.image; }); });
    var bad = [];
    content.sites.forEach(function (s) { s.subject = (s.subject || '').trim(); s.name = s.subject; if (!s.subject) bad.push(s.path); });
    if (bad.length) { say('422 validation: sites[].subject required (path ' + bad[0] + ')', true); return; }
    content.sections.forEach(function (s) { s.cards.forEach(function (c) { if (!c.title) bad.push(c.url || 'a link'); }); });
    if (bad.length) { say('422 validation: cards[].title required (' + bad[0] + ')', true); return; }
    api('PUT', 'hub', { content: content }).then(function () { dirty = false; drawContent(); say('200 committed kv:hub; live on the home page now.'); })
      .catch(function (e) { say(e.message, true); });
  }

  // ------------------------------------------------------------------ sessions
  var timer = null, autoLeft = 20, sessList = null;
  // a session is named in the address by the start of its id only (the whole id is a sign-in)
  function sid(s) { return String(s.id).slice(0, 10); }
  function loadSessions(auto) {
    clearTimeout(timer);
    if (auto !== true) autoLeft = 20;
    return api('GET', 'sessions').then(function (l) {
      var first = !sessList; sessList = l;
      if (current === 'sessions' && (first || route.length < 2)) draw();
      // keep the list current while it's on screen (a limited number of times: Cloudflare's free plan allows 1,000 lookups a day)
      timer = setTimeout(function () {
        if (current === 'sessions' && !document.hidden && autoLeft-- > 0) loadSessions(true);
      }, 60000);
    }).catch(function (e) { say(e.message, true); });
  }
  // #sessions: every signed-in browser; #sessions/<id>: one, and signing it out
  VIEWS.sessions = function (r) {
    if (!sessList) return loading('Sessions', 'sessions');
    var rows = sessList.map(function (s) { return { t: s.account + (s.current ? ' (this browser)' : ''), v: device(s.device) + (s.country ? ' · ' + s.country : ''), href: hash(['sessions', sid(s)]), on: r[0] === sid(s) }; });
    rows.push({ g: 'All' }, { t: 'Sign everyone else out', href: hash(['sessions', '~all']), on: r[0] === '~all' });
    if (!r[0]) return { name: 'Sessions', cls: 'M list', fill: function (s) {
      s.innerHTML = '<p class="muted">active_sessions=' + sessList.length + ' max_ttl=21600s store=kv auto_refresh=60s (' + autoLeft + ' left)</p>' + list(rows);
    } };
    var x = sessList.filter(function (s) { return sid(s) === r[0]; })[0], all = r[0] === '~all';
    var cols = [{ name: 'Sessions', rows: rows, crumb: { t: all ? 'Sign everyone else out' : x ? x.account : r[0], href: hash(['sessions', r[0]]) } }];
    if (all) return { name: 'Sign everyone else out', cols: cols, fill: function (s) {
      s.innerHTML = '<p>Signs out every browser but this one (' + (sessList.length - 1) + '). They can sign back in.</p><p><button type="button" class="save del go"' + (sessList.length > 1 ? '' : ' disabled') + '>revoke --all --except-self</button></p>';
      s.querySelector('.go').addEventListener('click', function () {
        api('POST', 'sessions/end', { everyoneElse: true }).then(function (d) { say('revoked=' + d.ended); return loadSessions(); }).then(function () { open(['sessions']); }).catch(function (e) { say(e.message, true); });
      });
    } };
    if (!x) return { name: 'Signed out', cols: cols, fill: function (s) { s.innerHTML = '<p class="muted">This session has ended.</p>'; } };
    return { name: x.account, cols: cols, fill: function (s) {
      s.innerHTML = '<div class="tablewrap"><table><tbody>' + [['sid', '<code>' + esc(sid(x)) + '…</code>'], ['account', esc(x.account)], ['iat', when(x.created)], ['exp', left(x.expires)],
        ['ua', esc(x.device)], ['geo', esc(x.country || '-')], ['ip', '<code>' + esc(x.ip || '-') + '</code>']].map(function (k) { return '<tr><th>' + k[0] + '</th><td>' + k[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        (x.current ? '<p class="muted">This is you, here.</p>' : '<p><button type="button" class="save del go">revoke: sign this browser out</button></p>');
      var b = s.querySelector('.go');
      if (b) b.addEventListener('click', function () {
        api('POST', 'sessions/end', { id: x.id }).then(function () { say('revoked=1 account=' + x.account); return loadSessions(); }).then(function () { open(['sessions']); }).catch(function (e) { say(e.message, true); });
      });
    } };
  };

  // ------------------------------------------------------------------ maintenance
  var mtab = document.getElementById('tab-maintenance'), mbox = document.getElementById('maint-box');
  function loadMaintenance() {
    api('GET', 'maintenance').then(drawMaintenance).catch(function (e) { say(e.message, true); });
    api('GET', 'takedown').then(drawTakedown).catch(function (e) { say(e.message, true); });
    api('GET', 'papers').then(drawPapers).catch(function (e) { say(e.message, true); });
  }

  // takedown: a plain "This site has been taken down" page for everyone but admins, until it's turned off here
  var tbox = document.getElementById('takedown-box');
  function drawTakedown(t) {
    tbox.innerHTML = '<fieldset><legend>takedown: whole site off (strongest)</legend>' +
      '<p><b><samp>TAKEDOWN = ' + (t.on ? '1 (ACTIVE: the site is down for everyone but admins)' : '0 (off, site is up)') + '</samp></b></p>' +
      '<p><button type="button" class="tflip">' + (t.on ? 'set takedown=0: bring the site back' : 'set takedown=1: take the whole site down') + '</button></p>' +
      '<p class="muted">effect: all routes (hub, /api/*, every subject proxy) return 503 with a bare page "This site has been taken down."; non-admin sessions are locked out. ' +
      'No TTL; persists until cleared here.</p>' +
      '<p class="muted">admin bypass: click the <b>w</b> in "down" to reveal the sign-in form (role=admin only).</p>' +
      (t.on && t.since ? '<p class="muted">since=' + iso(t.since) + (t.by ? ' by=' + esc(t.by) : '') + '</p>' : '') +
      '</fieldset>';
    tbox.querySelector('.tflip').addEventListener('click', function () {
      if (!t.on && !confirm('TAKE THE WHOLE SITE DOWN?\n\nEveryone except admins sees only "This site has been taken down." on every page, and is signed out, until you turn it off here.')) return;
      if (t.on && !confirm('Bring the site back for everyone?')) return;
      api('PUT', 'takedown', { on: !t.on }).then(function (s) {
        drawTakedown(s);
        say(s.on ? 'takedown=1; serving 503 to non-admins.' : 'takedown=0; site restored.');
      }).catch(function (e) { say(e.message, true); });
    });
  }
  // one-click switch in the header, on every tab (admins keep using the site while it's on)
  var quick = document.querySelector('.quick-maint');
  function drawQuick(m) {
    quick.hidden = false;
    quick.classList.toggle('on', m.on);
    quick.disabled = m.byUpdate && !m.byAdmin;
    quick.textContent = m.on ? 'MAINT=1' + (m.byAdmin && m.until ? ' until ' + iso(m.until) : '') + (quick.disabled ? ' (deploying)' : ' · click to turn off') : 'MAINT=0 · click for maintenance page';
    clearTimeout(quick.t);
    if (m.byAdmin && m.until) quick.t = setTimeout(function () { api('GET', 'maintenance').then(function (s) { drawQuick(s); if (!mtab.hidden) drawMaintenance(s); }); }, Math.max(1000, m.until - Date.now() + 1500));
    quick.title = quick.disabled ? 'Switched on by an update being deployed; it turns off when the update is finished'
      : m.on ? 'Click to open the site to everyone again' : 'Click to show everyone except admins the maintenance page';
    quick.onclick = function () {
      if (!m.byAdmin && !confirm('Turn maintenance on? Everyone except admins sees the "Down for maintenance" page until you turn it off.')) return;
      api('PUT', 'maintenance', { on: !m.byAdmin, message: m.message || '' }).then(function (s) {
        drawQuick(s); if (!mtab.hidden) drawMaintenance(s);
        say(s.on ? 'maintenance=1' : 'maintenance=0');
      }).catch(function (e) { say(e.message, true); });
    };
  }
  api('GET', 'maintenance').then(drawQuick).catch(function () {});

  function drawMaintenance(m) {
    drawQuick(m);
    mbox.innerHTML = '<fieldset><legend>maintenance: friendly "back soon" page</legend>' +
      '<p><b><samp>MAINTENANCE = ' + (m.on ? '1 (ON)' : '0 (off)') + '</samp></b> <span class="muted">src=' + (m.byAdmin ? 'admin' : m.byUpdate ? 'deploy' : 'none') + '</span></p>' +
      '<p><button type="button" class="flip">' + (m.byAdmin ? 'set maintenance=0: open the site again' : 'set maintenance=1: show the maintenance page') + '</button></p>' +
      '<p class="muted">effect: non-admins get the maintenance page (auto-reloads on recovery). Admin bypass via /login?admin.</p>' +
      (m.byUpdate ? '<p class="muted">LOCK held by deploy pipeline; released on deploy completion.</p>' : '') +
      '<p><label>message shown on the page (optional, max 300)<br><input type="text" class="msg" size="60" maxlength="300" value="' + esc(m.message || '') + '"></label></p>' +
      (m.byAdmin && m.until ? '<p class="muted">auto_clear_at=' + iso(m.until) + '</p>' : '') +
      '<p><label>ttl_minutes: turn itself off after this many minutes (blank or 0 = stay on)<br><input type="number" min="0" class="mins" placeholder="0" value="' +
      (m.until && m.until > Date.now() ? Math.ceil((m.until - Date.now()) / 60000) : '') + '"></label></p>' +
      '<p><button type="button" class="savemsg">PUT message+ttl: save message and timer</button> ' +
      '<a href="/" target="_blank" rel="noopener">[open / in new tab]</a></p></fieldset>';
    var msg = mbox.querySelector('.msg');
    function put(on) {
      return api('PUT', 'maintenance', { on: on, message: msg.value, minutes: parseInt(mbox.querySelector('.mins').value, 10) || 0 }).then(function (s) { drawMaintenance(s); say('maintenance=' + (s.on ? 1 : 0) + (s.until ? ' until=' + iso(s.until) : '')); })
        .catch(function (e) { say(e.message, true); });
    }
    mbox.querySelector('.flip').addEventListener('click', function () {
      if (!m.byAdmin && !confirm('Turn maintenance on? Everyone except admins sees the "Down for maintenance" page' + (parseInt(mbox.querySelector('.mins').value, 10) > 0 ? ' for ' + parseInt(mbox.querySelector('.mins').value, 10) + ' min.' : ' until you turn it off.'))) return;
      put(!m.byAdmin);
    });
    mbox.querySelector('.savemsg').addEventListener('click', function () { put(m.byAdmin); });
  }

  // ------------------------------------------------------------------ past papers (functions/_lib/papers.js)
  // where the PDFs behind every Papers tab and "Original paper" link come from: this site's R2 bucket (PAPERS), or a
  // redirect to where they were found (Physics & Maths Tutor, the exam boards)
  var pbox = document.getElementById('papers-box'), pCopying = false;
  var PAPER_HOSTS = ['pmt.physicsandmathstutor.com', 'qualifications.pearson.com', 'cdn.sanity.io', 'www.ocr.org.uk', 'filestore.aqa.org.uk', 'www.aqa.org.uk', 'cdn.savemyexams.com'];
  function paperPath(u) { var m = /^https?:\/\/([^/]+)(\/.*)$/.exec(u || ''); return m && PAPER_HOSTS.indexOf(m[1].toLowerCase()) >= 0 ? '/papers/' + m[1].toLowerCase() + m[2].split('#')[0] : null; }
  function mb(n) { return (n / 1048576).toFixed(n > 1073741824 ? 0 : 1) + ' MB'; }
  function drawPapers(p) {
    pbox.innerHTML = '<fieldset><legend>papers: where past paper PDFs come from</legend>' +
      '<p><b><samp>PAPERS_BUCKET = ' + (p.bucket ? 'bound' : 'not bound') + ' · MODE = ' + esc(p.mode) + '</samp></b></p>' +
      (p.bucket ? '<p>' + p.count.toLocaleString('en-GB') + ' PDFs copied to the site, ' + mb(p.bytes) + '.</p>'
        : '<p class="muted">No R2 bucket bound as PAPERS, so every paper link goes to where it was found (Physics &amp; Maths Tutor, the boards). ' +
          'To host them here: Cloudflare → R2 → create bucket <code>jbr-papers</code>; then Pages project → Settings → Bindings → add R2 bucket, variable name <code>PAPERS</code>; redeploy.</p>') +
      '<p><button type="button" class="pmode">' + (p.mode === 'link' ? 'set mode=host: serve papers from this site' : 'set mode=link: send people to the source instead') + '</button></p>' +
      '<p class="muted">host: a paper not copied yet is copied the first time anyone opens it. link: every paper redirects to its source (use this if a board asks for its papers to be taken down).</p>' +
      (p.bucket ? '<p><button type="button" class="pcopy"' + (pCopying ? ' disabled' : '') + '>POST copy: copy every paper of every subject now</button> <span class="pprog muted"></span></p>' : '') +
      '</fieldset>';
    pbox.querySelector('.pmode').addEventListener('click', function () {
      api('PUT', 'papers', { mode: p.mode === 'link' ? 'host' : 'link' }).then(function (s) { drawPapers(s); say('papers mode=' + s.mode); }).catch(function (e) { say(e.message, true); });
    });
    var cb = pbox.querySelector('.pcopy');
    if (cb) cb.addEventListener('click', function () {
      if (!confirm('Copy every past paper (about 12,000 PDFs, roughly 7 GB) into the bucket now? Keep this tab open; it takes a while.')) return;
      copyAllPapers(pbox.querySelector('.pprog'));
    });
  }
  // every subject's paper list (its data/questions.js), then 10 at a time through /api/admin/papers/copy
  function copyAllPapers(prog) {
    pCopying = true;
    var urls = [], seen = {}, failed = 0, done = 0;
    prog.textContent = 'reading the subjects…';
    fetch('/hub.json', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (hub) {
      return (hub.sites || []).reduce(function (chain, site) {
        return chain.then(function () {
          prog.textContent = 'reading ' + site.name + '…';
          return fetch('/' + site.path + '/data/questions.js', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (t) {
            var d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
            (d.papers || []).forEach(function (p) {
              [p[6], p[7], p[8]].forEach(function (u) {
                var x = u && paperPath(/^https?:/.test(u) ? u : d.urlBase + u);
                if (x && !seen[x]) { seen[x] = 1; urls.push(x); }
              });
            });
          }).catch(function () { /* a subject that won't load is skipped */ });
        });
      }, Promise.resolve());
    }).then(function () {
      var i = 0;
      function next() {
        if (i >= urls.length) return Promise.resolve();
        var batch = urls.slice(i, i + 10); i += 10;
        return api('POST', 'papers/copy', { urls: batch }).then(function (r) {
          (r.done || []).forEach(function (x) { if (x.ok) done++; else failed++; });
        }, function () { failed += batch.length; }).then(function () {
          prog.textContent = (done + failed).toLocaleString('en-GB') + ' of ' + urls.length.toLocaleString('en-GB') + ' · ' + failed + ' failed';
          return next();
        });
      }
      // four batches at a time
      return Promise.all([next(), next(), next(), next()]);
    }).then(function () {
      pCopying = false;
      say('papers copied: ' + done + ', failed: ' + failed);
      api('GET', 'papers').then(drawPapers);
    }, function (e) { pCopying = false; say(e.message, true); });
  }

  // ------------------------------------------------------------------ update notes
  // a line or two about each update for the accounts on the list (functions/_lib/updates.js); it pops up on their next
  // page, and anything they haven't read yet comes with it, under its own dates
  var upbox = document.getElementById('tab-updates'), upSubs = {}, upDirty = false;
  function upSite(site) { var m = /\(([^)]+)\)/.exec(site || ''); return m ? m[1] + ': ' : ''; }
  function loadUpdates() {
    api('GET', 'updates').then(drawUpdates).catch(function (e) { say(e.message, true); });
  }
  function drawUpdates(d) {
    upSubs = {}; upDirty = false;
    d.subs.forEach(function (id) { upSubs[id] = 1; });
    var byId = {};
    d.accounts.forEach(function (a) { byId[a.id] = a; });
    var onList = d.accounts.filter(function (a) { return upSubs[a.id]; }), reach = onList.filter(function (a) { return !a.banned; }).length;
    var deps = d.since.deploys;
    upbox.innerHTML = '<h2>update_notes</h2><p>A short "what\'s new" popup for the accounts on the list. ' +
      'It is written and sent by itself after each update (AUTO_WRITE), or you can write one yourself below.</p>' +
      '<p class="muted">list=' + onList.length + '/' + d.accounts.length + ' reachable=' + reach + ' notes_sent=' + d.log.length +
      ' store=kv:updates:subs,updates:log,upd:&lt;uid&gt; delivery=popup on next page load; unread notes stack newest-first under date headings</p>' +
      '<fieldset><legend>1. automatic notes</legend><p><b><samp>AUTO_WRITE = ' + (d.auto.off ? '0 (off)' : '1 (on)') + '</samp></b> ' +
      '<button type="button" class="up-auto">' + (d.auto.off ? 'set auto=1: turn on' : 'set auto=0: turn off') + '</button></p>' +
      '<p class="muted">' + (d.auto.off ? 'off: notes are only sent from compose below.' :
        'on: after each update (once nothing new has deployed for 15 min) the bullets are written from the PR titles and sent to the list; admin-only changes are skipped. ' +
        'checked ≤ every 10 min. since=' + (d.auto.since ? iso(d.auto.since) : 'first check') + ' last_check=' + (d.auto.ran ? iso(d.auto.ran) : '-')) + '</p>' +
      (!d.auto.off && d.draft.length ? '<p class="muted">next auto note (so far): ' + d.draft.map(function (b) { return '- ' + esc(b); }).join(' ') + '</p>' : '') + '</fieldset>' +
      '<fieldset><legend>2. write one yourself (optional)</legend>' +
      [0, 1].map(function (i) {
        return '<p><label>bullet[' + i + ']' + (i ? ' (optional)' : '') + '<br><input type="text" class="up-bul" size="60" data-i="' + i + '" maxlength="' + d.maxLen + '" autocomplete="off"></label></p>';
      }).join('') +
      '<div class="up-prev"><div class="muted">preview (newest block of the popup):</div><h4>Latest update · ' + esc(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })) + '</h4><ul class="up-prev-ul"></ul></div>' +
      '<p><button type="button" class="up-draft"' + (d.draft.length ? '' : ' disabled') + '>draft from deploys: fill in from recent updates</button> ' +
      '<button type="button" class="up-send">POST /updates: send to ' + reach + ' account(s)</button> <samp class="up-why"></samp></p>' +
      '<h3>deploys since ' + (d.since.last ? 'last note (' + iso(d.since.last) + ')' : 'ever (last 10)') + ' [' + deps.length + ']</h3>' +
      (deps.length ? '<ul class="up-src mono">' + deps.map(function (x, di) {
        return '<li>' + esc(iso(x.at)) + ' ' + esc(x.site) + (x.titles.length ? '<ul>' + x.titles.map(function (t, ti) {
          return '<li>' + esc(t) + ' <button type="button" class="up-use" data-d="' + di + '" data-t="' + ti + '">use as bullet</button></li>';
        }).join('') + '</ul>' : ' <span class="muted">(no titles)</span>') + '</li>';
      }).join('') + '</ul>' : '<p class="muted">0 rows (nothing deployed since the last note, or the deploy log is empty)</p>') + '</fieldset>' +
      '<fieldset><legend>3. who gets them: list[' + onList.length + ']</legend><p>Tick accounts, then press <b>PUT list</b> to save.</p>' +
      '<p><label>filter <input type="search" class="up-find" placeholder="username" autocomplete="off"></label> ' +
      'tick: <button type="button" class="up-q" data-q="all">* all shown</button> <button type="button" class="up-q" data-q="user">role=user</button> ' +
      '<button type="button" class="up-q" data-q="none">none</button></p>' +
      '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>on_list</th><th>uid</th><th>username</th><th>role</th><th>last_note</th></tr></thead><tbody>' +
      d.accounts.map(function (a) {
        var u = a.upd;
        return '<tr data-id="' + esc(a.id) + '"><td><input type="checkbox" class="up-cb"' + (upSubs[a.id] ? ' checked' : '') + ' aria-label="' + esc(a.username) + ' on the update list"></td>' +
          '<td><code>' + esc(a.id) + '</code></td><td>' + esc(a.username) + (a.banned ? ' <span class="ban-tag">BANNED (skipped)</span>' : '') + '</td><td>' + esc(a.role) + '</td><td class="muted">' +
          (u ? (u.seen ? 'read=' + when(u.seen) : 'unread=' + (u.n || 0) + ' since ' + when(u.t)) : '-') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="savebar"><button type="button" class="up-save" disabled>PUT list: save who gets notes</button> <samp class="up-state">state=clean kv_key=updates:subs</samp></p></fieldset>' +
      '<h3>sent_log[' + d.log.length + ']</h3>' + (d.log.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>ts</th><th>by</th><th class="num">sent</th><th class="num">skipped</th><th>bullets</th></tr></thead><tbody>' +
        d.log.map(function (l) {
          return '<tr><td>' + esc(iso(l.t)) + '</td><td>' + esc(l.by) + '</td><td class="num">' + l.sent + '</td><td class="num">' + l.skipped + '</td><td>' + l.bullets.map(function (b) { return '- ' + esc(b); }).join('<br>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<p class="muted">0 rows</p>');

    var buls = upbox.querySelectorAll('.up-bul'), prev = upbox.querySelector('.up-prev-ul'), send = upbox.querySelector('.up-send');
    function bullets() { return Array.prototype.map.call(buls, function (b) { return b.value.trim(); }).filter(Boolean); }
    function preview() {
      prev.innerHTML = bullets().map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') || '<li class="muted">(empty)</li>';
      send.disabled = !bullets().length || !reach || upDirty;
      send.title = upDirty ? 'PUT the list first' : !reach ? 'Nobody on the list' : '';
      upbox.querySelector('.up-why').textContent = !bullets().length ? '(write a bullet first)' : upDirty ? '(save the list in 3 first)' : !reach ? '(nobody on the list yet)' : '';
    }
    Array.prototype.forEach.call(buls, function (b) { b.addEventListener('input', preview); });
    function put(text) {
      var empty = Array.prototype.filter.call(buls, function (b) { return !b.value.trim(); })[0];
      if (!empty) { say('both bullets are full; clear one first', true); return; }
      empty.value = text; preview();
    }
    Array.prototype.forEach.call(upbox.querySelectorAll('.up-use'), function (b) {
      b.addEventListener('click', function () { var x = deps[+b.getAttribute('data-d')]; put(upSite(x.site) + x.titles[+b.getAttribute('data-t')]); });
    });
    upbox.querySelector('.up-draft').addEventListener('click', function () {
      Array.prototype.forEach.call(buls, function (b, i) { b.value = d.draft[i] || ''; });
      preview(); say('drafted from ' + deps.length + ' deploys; edit the wording before sending');
    });
    upbox.querySelector('.up-auto').addEventListener('click', function () {
      api('PUT', 'updates/auto', { on: !!d.auto.off }).then(function (a) { say('auto_write=' + (a.off ? 0 : 1)); loadUpdates(); }).catch(function (e) { say(e.message, true); });
    });
    send.addEventListener('click', function () {
      var b = bullets();
      if (!confirm('Send this update note to ' + reach + ' account(s)? It pops up on their next page.\n\n' + b.map(function (x) { return '- ' + x; }).join('\n'))) return;
      api('POST', 'updates', { bullets: b }).then(function (r) { say('update note queued sent=' + r.sent + ' skipped=' + r.skipped); loadUpdates(); }).catch(function (e) { say(e.message, true); });
    });

    var rows = Array.prototype.map.call(upbox.querySelectorAll('tr[data-id]'), function (tr) {
      return { tr: tr, cb: tr.querySelector('.up-cb'), a: byId[tr.getAttribute('data-id')] };
    });
    function upMark() {
      upDirty = true;
      upbox.querySelector('.up-save').disabled = false;
      upbox.querySelector('.up-state').textContent = 'state=dirty (not saved) list=' + Object.keys(upSubs).length + ' kv_key=updates:subs';
      preview();
    }
    rows.forEach(function (r) {
      r.cb.addEventListener('change', function () { if (r.cb.checked) upSubs[r.a.id] = 1; else delete upSubs[r.a.id]; upMark(); });
    });
    upbox.querySelector('.up-find').addEventListener('input', function (e) {
      var q = e.target.value.trim().toLowerCase();
      rows.forEach(function (r) { r.tr.hidden = !!q && r.a.username.toLowerCase().indexOf(q) < 0; });
    });
    Array.prototype.forEach.call(upbox.querySelectorAll('.up-q'), function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q');
        rows.forEach(function (r) {
          if (r.tr.hidden) return;
          var on = q === 'all' || (q === 'user' && r.a.role === 'user');
          r.cb.checked = on; if (on) upSubs[r.a.id] = 1; else delete upSubs[r.a.id];
        });
        upMark();
      });
    });
    upbox.querySelector('.up-save').addEventListener('click', function () {
      api('PUT', 'updates/subs', { ids: Object.keys(upSubs) }).then(function (r) { say('200 committed updates:subs list=' + r.subs.length); loadUpdates(); }).catch(function (e) { say(e.message, true); });
    });
    preview();
  }

  // ------------------------------------------------------------------ accounts
  var abox = document.getElementById('tab-accounts');
  // an account's email address: checked (typed in the code emailed to it), not checked yet, or none
  function emailCell(a) {
    if (!a.email) return '<span class="muted">null' + (a.mustVerify ? ' (required)' : '') + '</span>';
    return esc(a.email) + ' <span class="' + (a.emailVerified ? 'em-ok' : 'muted') + '">' + (a.emailVerified ? 'verified=1' : 'verified=0') + '</span>';
  }
  // replies to messages that asked for one, newest first (each was also emailed to the owner)
  var replyList = null;
  function drawReplies() {
    return api('GET', 'replies').then(function (rs) {
      replyList = rs; replyCount(rs.length);
      if (current === 'replies') draw();
    }).catch(function (e) { say(e.message, true); });
  }
  VIEWS.replies = function (r) {
    if (!replyList) return loading('Replies', 'replies');
    if (!replyList.length) return { name: 'Replies', fill: function (s) { s.innerHTML = '<p class="muted">No replies yet. Tick "ask for a reply" when you write a message to someone and their answer will show up here.</p>'; } };
    var rows = replyList.map(function (x) { return { t: x.username, v: when(x.t), href: hash(['replies', x.key]), on: r[0] === x.key }; });
    if (!r[0]) return { name: 'Replies', cls: 'M list', fill: function (s) { s.innerHTML = '<p class="muted">Newest first. Each one was also emailed to you.</p>' + list(rows); } };
    var x = replyList.filter(function (y) { return y.key === r[0]; })[0];
    var cols = [{ name: 'Replies', rows: rows, crumb: { t: x ? x.username : r[0], href: hash(['replies', r[0]]) } }];
    if (!x) return { name: 'Deleted', cols: cols, fill: function (s) { s.innerHTML = '<p class="muted">This reply is no longer in the list.</p>'; } };
    return { name: x.username, cols: cols, fill: function (s) {
      s.innerHTML = '<p class="muted">' + when(x.t) + ' · emailed=' + (x.mailed ? 'yes' : 'no') + '</p><h3>Your message</h3><p>' + esc(x.title || '-') + '</p>' +
        '<h3>Their reply</h3><p class="reply-text">' + esc(x.text) + '</p><p><button type="button" class="del go">delete from the list</button></p><p class="muted">The email stays in your inbox.</p>';
      s.querySelector('.go').addEventListener('click', function () {
        api('DELETE', 'replies/' + encodeURIComponent(x.key)).then(function () { say('reply deleted'); return drawReplies(); }).then(function () { open(['replies']); }).catch(function (e) { say(e.message, true); });
      });
    } };
  };

  // #accounts: everyone; #accounts/<id>: what can be done to one account; #accounts/<id>/<action>: doing it;
  // #accounts/<id>/mocks/<mock>: one of their handed-in mocks. #accounts/~<page>: the pages for several accounts.
  var accList = null, accMocks = {};
  function loadAccounts(to) {
    return api('GET', 'accounts').then(function (l) {
      accList = l;
      if (current !== 'accounts') return;
      if (to) open(to); else draw();
    }).catch(function (e) { say(e.message, true); });
  }
  var MORE = [['several', 'Message several'], ['new', 'New account'], ['keys', 'Agent keys'], ['bans', 'Bans']];
  function acctTag(a) {
    return [a.role === 'admin' ? 'admin' : '', a.you ? 'you' : '', a.banned ? 'BANNED' : '', a.signedIn ? 'sess=' + a.signedIn : '', a.note && !a.note.seen ? 'msg.pending' : ''].filter(Boolean).join(' · ');
  }
  function actsOf(a) {
    var l = [{ g: 'Sign-in', k: 'password', t: 'New password' }, { g: 'Sign-in', k: 'rename', t: 'Rename' },
      { g: 'Sign-in', k: 'role', t: 'Role', v: a.role }, { g: 'Sign-in', k: 'signout', t: 'Sign out everywhere', v: (a.signedIn || 0) + ' signed in' }];
    if (a.mustVerify) l.push({ g: 'Sign-in', k: 'verify', t: 'Let in without checking email' });
    if (a.email) l.push({ g: 'Sign-in', k: 'email', t: 'Remove email address' });
    l.push({ g: 'Progress', k: 'mocks', t: 'Handed-in mocks' }, { g: 'Progress', k: 'progress', t: 'Clear progress' });
    if (!a.banned) l.push({ g: 'Message', k: 'message', t: a.note && !a.note.seen ? 'Change waiting message' : 'Write a message' });
    if (a.note) l.push({ g: 'Message', k: 'unmessage', t: a.note.seen ? 'Forget read message' : 'Take back unread message' });
    if (!a.you) l.push({ g: 'Danger', k: a.banned ? 'unban' : 'ban', t: a.banned ? 'Unban' : 'Ban' }, { g: 'Danger', k: 'delete', t: 'Delete account' });
    return l;
  }
  VIEWS.accounts = function (r) {
    if (!accList) return loading('Accounts', 'accounts');
    var rows = accList.map(function (x) { return { t: x.username, v: acctTag(x), href: hash(['accounts', x.id]), on: r[0] === x.id }; })
      .concat([{ g: 'Several accounts' }], MORE.map(function (m) { return { t: m[1], href: hash(['accounts', '~' + m[0]]), on: r[0] === '~' + m[0] }; }));
    if (!r[0]) return { name: 'Accounts', cls: 'M list', fill: function (s) {
      s.innerHTML = '<p class="muted">rows=' + accList.length + ' admins=' + accList.filter(function (a) { return a.role === 'admin'; }).length +
        ' banned=' + accList.filter(function (a) { return a.banned; }).length + ' sessions=' + accList.reduce(function (n, a) { return n + (a.signedIn || 0); }, 0) + ' store=kv:accounts</p>' + list(rows);
    } };
    var more = MORE.filter(function (m) { return '~' + m[0] === r[0]; })[0], a = accList.filter(function (x) { return x.id === r[0]; })[0];
    var cols = [{ name: 'Accounts', rows: rows, crumb: { t: more ? more[1] : a ? a.username : r[0], href: hash(['accounts', r[0]]) } }];
    if (more) return { name: more[1], cols: cols, fill: function (s) { severalPage(more[0], s); } };
    if (!a) return { name: 'No such account', cols: cols, fill: function (s) { s.innerHTML = '<p class="muted">uid ' + esc(r[0]) + ' is not in the list (deleted?).</p>'; } };
    var acts = actsOf(a), act = acts.filter(function (x) { return x.k === r[1]; })[0], g = null, arows = [];
    acts.forEach(function (x) {
      if (x.g !== g) arows.push({ g: g = x.g });
      arows.push({ t: x.t, v: x.v, href: hash(['accounts', a.id, x.k]), on: x === act, c: x.g === 'Danger' ? 'danger' : '' });
    });
    if (!act || act.k !== 'mocks') delete accMocks[a.id];
    if (!act) return { name: a.username, cls: 'M list', cols: cols, fill: function (s) {
      s.innerHTML = '<p class="muted">uid=' + esc(a.id) + ' role=' + esc(a.role) + ' sess=' + (a.signedIn || 0) + '<br>email: ' + emailCell(a) +
        (a.banned ? '<br><b class="ban-tag">BANNED ' + when(a.banned) + '</b>' : '') +
        (a.note ? '<br>' + (a.note.seen ? 'msg.read=' + when(a.note.seen) : 'msg.pending since ' + when(a.note.t)) + (a.note.ask ? ' ask=true' : '') : '') + '</p>' + list(arows);
    } };
    cols.push({ name: a.username, rows: arows, crumb: { t: act.t, href: hash(['accounts', a.id, act.k]) } });
    if (act.k === 'mocks') return mocksView(a, r[2], cols);
    return { name: act.t, cols: cols, fill: function (s) { actionPage(a, act.k, s); } };
  };
  // one thing done to one account; afterwards, back to its list of actions (or the accounts, once it's gone)
  function actionPage(a, k, s) {
    var id = a.id;
    function done(msg, to) { say(msg); loadAccounts(to || ['accounts', id]); }
    function fail(e) { say(e.message, true); }
    function patch(body, msg) { api('PATCH', 'accounts/' + id, body).then(function () { done(msg); }, fail); }
    function form(html, go) {
      s.innerHTML = '<form class="act-form">' + html + '</form>';
      var f = s.querySelector('form'), i = f.querySelector('input');
      f.addEventListener('submit', function (e) { e.preventDefault(); go(f); });
      if (i) i.focus();
    }
    function one(text, label, go, red) {
      s.innerHTML = text + '<p><button type="button" class="save go' + (red ? ' del' : '') + '">' + label + '</button></p>';
      s.querySelector('.go').addEventListener('click', go);
    }
    if (k === 'password') form('<p>' + (a.you ? 'At least 6 characters.' : 'At least 6 characters. They will be signed out everywhere.') + '</p>' +
      '<label>new password <input type="password" class="v" minlength="6" required autocomplete="new-password"></label> <button type="submit" class="save">passwd: set password</button>',
      function (f) { patch({ password: f.querySelector('.v').value }, 'password updated uid=' + id + (a.you ? '' : '; sessions revoked')); });
    else if (k === 'rename') form('<label>new username <input type="text" class="v" required autocomplete="off" value="' + esc(a.username) + '"></label> <button type="submit" class="save">mv: rename</button>',
      function (f) { var v = f.querySelector('.v').value.trim(); if (v && v !== a.username) patch({ username: v }, 'username=' + v + ' uid=' + id); });
    else if (k === 'role') {
      if (a.you) { s.innerHTML = '<p>role=' + esc(a.role) + '</p><p class="muted">You can\'t change your own role.</p>'; return; }
      var to = a.role === 'admin' ? 'user' : 'admin';
      one('<p>role=' + esc(a.role) + (a.role === 'admin' ? ' (can open this console)' : ' (normal)') + '</p><p class="muted">Changing it signs them out everywhere.</p>',
        to === 'admin' ? 'make admin (+ this console)' : 'make a normal user (no console)', function () { patch({ role: to }, 'role=' + to + ' uid=' + id + '; sessions revoked'); });
    }
    else if (k === 'signout') one('<p>Signed in on ' + (a.signedIn || 0) + ' browser(s). They can sign straight back in.</p>', 'revoke_sessions: sign out everywhere', function () {
      api('POST', 'sessions/end', { accountId: id }).then(function (d) { done('revoked=' + d.ended + ' uid=' + id); }, fail);
    });
    else if (k === 'verify') one('<p>Lets this account use the site without checking its email address.</p>', 'skip_verify', function () { patch({ excuse: true }, 'verify_required=0 uid=' + id); });
    else if (k === 'email') one('<p>' + emailCell(a) + '</p><p class="muted">They can add one again from their account menu.</p>', 'email.unset: remove email address', function () { patch({ email: '' }, 'email=null uid=' + id); }, true);
    else if (k === 'progress') one('<p>Clears, for good:</p><ul><li>every question they marked, in every subject</li><li>every mock paper, handed in or in progress (share codes stop working)</li>' +
      '<li>on every device, the next time they open a page</li></ul><p class="muted">Their account, email and messages stay.</p>', 'clear_progress', function () {
      if (!confirm('CLEAR ALL PROGRESS for ' + a.label + ' (uid ' + id + ')? This can\'t be undone.')) return;
      api('POST', 'accounts/' + encodeURIComponent(id) + '/clear-progress').then(function (d) { done('progress cleared uid=' + id + ' questions=' + d.questions + ' mocks=' + d.mocks); }, fail);
    }, true);
    else if (k === 'message') one('<p>Shown once, as a popup on their next page (straight away if they\'re signed in now).</p>', a.note && !a.note.seen ? 'msg.edit: change the waiting message' : 'msg.send: write the message', function () {
      (a.note && !a.note.seen ? api('GET', 'accounts/' + id + '/note') : Promise.resolve(null)).then(function (n) {
        return writeMessage('Message to ' + a.username + ' (uid ' + id + '). Shown once, as a popup on their next page:', n);
      }).then(function (m) { if (m) api('PUT', 'accounts/' + id + '/note', m).then(function () { done('msg queued uid=' + id); }, fail); });
    });
    else if (k === 'unmessage') one('<p>' + (a.note.seen ? 'They read it ' + when(a.note.seen) + '. This forgets it.' : 'Waiting since ' + when(a.note.t) + '. They will never see it.') + '</p>',
      a.note.seen ? 'msg.clear' : 'msg.cancel: take it back', function () {
      api('DELETE', 'accounts/' + id + '/note').then(function () { done('msg deleted uid=' + id); }, fail);
    });
    else if (k === 'ban') one('<ul><li>signed out everywhere now</li><li>can\'t sign in again</li><li>can\'t make a new account with the same email or browser</li>' +
      '<li>if they try, new sign-ups from that internet address are blocked for 30 days (existing accounts there still work)</li></ul><p class="muted">You can unban later.</p>', 'ban: block account', function () {
      if (!confirm('BAN ' + a.label + ' (uid ' + id + ')?')) return;
      api('POST', 'accounts/' + id + '/ban').then(function (d) { done('banned uid=' + id + ' revoked=' + (d.ended || 0)); }, fail);
    }, true);
    else if (k === 'unban') one('<p>Banned ' + when(a.banned) + '. They can sign in again.</p>', 'unban: let back in', function () {
      api('DELETE', 'accounts/' + id + '/ban').then(function () { done('unbanned uid=' + id); }, fail);
    });
    else if (k === 'delete') form('<p>For good: their progress and activity go too, and they are signed out everywhere. This can\'t be undone.</p>' +
      '<label>type the username "' + esc(a.username) + '" <input type="text" class="v" required autocomplete="off"></label> <button type="submit" class="save del">DELETE account</button>', function (f) {
      if (f.querySelector('.v').value.trim() !== a.username) { say('not deleted: typed name did not match "' + a.username + '"', true); return; }
      api('DELETE', 'accounts/' + id).then(function () { done('deleted uid=' + id + ' (' + a.username + ')', ['accounts']); }, fail);
    });
  }
  // the pages about several accounts at once (the tick list, adding one, agent keys, bans)
  function severalPage(k, s) {
    s.innerHTML = '';
    if (k === 'several') {
      s.innerHTML = '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>Username</th><th>Role</th><th>Email</th><th class="num">Signed in</th></tr></thead><tbody>' +
        accList.map(function (a) {
          return '<tr data-id="' + esc(a.id) + '"><td>' + esc(a.username) + (a.you ? ' <span class="muted">[self]</span>' : '') + (a.banned ? ' <b class="ban-tag">BANNED</b>' : '') +
            '</td><td>' + esc(a.role) + '</td><td>' + emailCell(a) + '</td><td class="num">' + (a.signedIn || 0) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      addPicker(accList);
    } else if (k === 'new') {
      s.innerHTML = '<form class="addform"><label>username <input type="text" class="nu" required autocomplete="off"></label> ' +
        '<label>password <input type="password" class="np" required minlength="6" autocomplete="new-password"></label> ' +
        '<label>role <select class="nr"><option value="user">user (normal)</option><option value="admin">admin (+ this console)</option></select></label> ' +
        '<button type="submit" class="add">POST: create account</button>' +
        '<p class="muted">role=user: full site access. role=admin: + /admin. Password min 6 chars.</p></form>';
      s.querySelector('.addform').addEventListener('submit', function (e) {
        e.preventDefault();
        var u = s.querySelector('.nu').value.trim(), p = s.querySelector('.np').value, r = s.querySelector('.nr').value;
        api('POST', 'accounts', { username: u, password: p, role: r }).then(function () {
          say('201 created username=' + u + ' role=' + r);
          return api('GET', 'accounts');
        }).then(function (l) {
          accList = l; var n = l.filter(function (a) { return a.username === u; })[0];
          open(n ? ['accounts', n.id] : ['accounts']);
        }).catch(function (e) { say(e.message, true); });
      });
    } else if (k === 'keys') loadKeys();
    else if (k === 'bans') loadBans();
  }
  // their handed-in mocks (functions/_lib/mockfix.js): one to a row, then one opened to correct the marks or remove it
  function day(t) { return t ? new Date(t).toISOString().slice(0, 10) : '-'; }
  function mocksView(a, mid, cols) {
    var id = a.id, d = accMocks[id];
    if (!d) {
      api('GET', 'accounts/' + encodeURIComponent(id) + '/mocks').then(function (x) {
        accMocks[id] = x;
        if (current === 'accounts' && route[1] === id) draw();
      }).catch(function (e) { say(e.message, true); });
      var l = loading('Handed-in mocks', 'accounts/' + id + '/mocks'); l.cols = cols; return l;
    }
    var rows = d.mocks.map(function (m) { return { t: m.s + ' · ' + day(m.t), v: m.got + '/' + m.max + (m.grade ? ' · ' + m.grade : '') + (m.fixed ? ' · edited' : ''), href: hash(['accounts', id, 'mocks', m.id]), on: m.id === mid }; });
    var m = d.mocks.filter(function (x) { return x.id === mid; })[0];
    if (!m) return { name: 'Handed-in mocks', cls: 'M list', cols: cols, fill: function (s) {
      s.innerHTML = '<p class="muted">rows=' + d.mocks.length + ' removed_by_admin=' + d.removed + ' store=kv:prog:' + esc(id) + '</p>' + (rows.length ? list(rows) : '<p>No handed-in mocks.</p>');
    } };
    cols.push({ name: 'Mocks', rows: rows, crumb: { t: m.s + ' · ' + day(m.t), href: hash(['accounts', id, 'mocks', m.id]) } });
    return { name: m.s + ' · ' + day(m.t), cols: cols, fill: function (s) { mockPage(a, m, s); } };
  }
  function mockPage(a, m, s) {
    var id = a.id, path = 'accounts/' + encodeURIComponent(id) + '/mocks/' + encodeURIComponent(m.id), what = m.s + ' mock from ' + iso(m.t) + ' (' + m.got + '/' + m.max + ')';
    s.innerHTML = '<p class="muted">handed_in=' + esc(iso(m.t)) + ' mid=' + esc(m.id) + (m.board ? ' board=' + esc(m.board) : '') + (m.used != null ? ' time=' + esc(m.used) + (m.minutes ? '/' + esc(m.minutes) : '') + 'min' : '') + (m.fixed ? ' [edited by admin]' : '') + '</p>' +
      '<form class="act-form"><label>marks <input type="text" inputmode="decimal" class="mk-got" size="4" value="' + esc(m.got) + '"></label> ' +
      '<label>out of <input type="text" inputmode="decimal" class="mk-max" size="4" value="' + esc(m.max) + '"></label> ' +
      '<label>grade <input type="text" class="mk-grade" size="3" maxlength="4" value="' + esc(m.grade) + '" placeholder="-"></label> ' +
      '<button type="submit" class="save">PATCH: save marks</button></form>' +
      '<p class="muted">This changes the score, percentage and grade they see. The marks for each question inside stay as they were.</p>' +
      '<p><button type="button" class="mk-del">DELETE: remove mock</button></p><div class="mk-qs"><p class="muted">Loading the paper…</p></div>';
    s.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var got = s.querySelector('.mk-got').value.trim(), max = s.querySelector('.mk-max').value.trim(), grade = s.querySelector('.mk-grade').value.trim();
      if (!confirm('Change ' + a.username + '\'s ' + what + ' to ' + got + '/' + max + (grade ? ', grade ' + grade : ', no grade') + '?')) return;
      api('PATCH', path, { got: +got, max: +max, grade: grade }).then(function () { say('mock updated uid=' + id + ' mid=' + m.id); delete accMocks[id]; draw(); }).catch(function (e) { say(e.message, true); });
    });
    s.querySelector('.mk-del').addEventListener('click', function () {
      if (!confirm('Remove ' + a.username + '\'s ' + what + '?\n\nIt goes from their past mocks and progress on every device' + (m.share ? ', and its share code ' + m.share + ' stops working' : '') + '. This can\'t be undone.')) return;
      api('DELETE', path).then(function () { say('mock removed uid=' + id + ' mid=' + m.id); delete accMocks[id]; open(['accounts', id, 'mocks']); }).catch(function (e) { say(e.message, true); });
    });
    // every question on the paper and the marks they got
    var qs = s.querySelector('.mk-qs');
    api('GET', path).then(function (d) {
      var wrong = d.items.filter(function (x) { return x.max != null && x.got < x.max; }), zero = d.items.filter(function (x) { return x.marked && x.got === 0; }), skipped = d.items.filter(function (x) { return !x.marked; });
      function row(x, i) {
        var st = !x.marked ? 'not marked' : x.max != null && x.got >= x.max ? 'full marks' : x.got === 0 ? 'wrong (0)' : 'partly';
        var cls = !x.marked ? 'muted' : st === 'full marks' ? 'ok-tag' : 'ban-tag';
        var parts = Object.keys(x.byPart).filter(function (k) { return k; }).map(function (k) { return esc(k) + '=' + esc(x.byPart[k]); }).join(' ');
        return '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(x.q) + '</td><td class="num">' + (x.marked ? x.got : '-') + ' / ' + (x.max == null ? '?' : x.max) + '</td><td class="' + cls + '">' + st + '</td><td class="muted">' + parts + '</td></tr>';
      }
      qs.innerHTML = '<h3>Questions</h3>' + (d.items.length ? '<p>' + wrong.length + ' of ' + d.items.length + ' questions lost marks' + (zero.length ? ' (' + zero.length + ' got none)' : '') + (skipped.length ? ', ' + skipped.length + ' not marked' : '') + '.</p>' +
        '<div class="tablewrap"><table><thead><tr><th class="num">#</th><th>Question</th><th class="num">Marks</th><th>Result</th><th>By part</th></tr></thead><tbody>' + d.items.map(row).join('') + '</tbody></table></div>'
        : '<p>This mock was handed in before papers were kept, so only the score is stored.</p>');
      siteLink(d.s, d.id, id).then(function (href) {
        if (href) qs.insertAdjacentHTML('afterbegin', '<p><a href="' + esc(href) + '" target="_blank" rel="noopener">Open the paper as they saw it</a> <span class="muted">(the subject site: every question picture, their marks, the mark scheme)</span></p>');
      });
    }).catch(function (e) { qs.innerHTML = '<p><b>ERR</b> ' + esc(e.message) + '</p>'; });
  }

  // where a subject's site lives on the hub (hub.json): a mock's subject key (chemistry, chemq...) -> /chemistry/
  var siteBase = null;
  function siteLink(s, mid, uid) {
    var go = function (sites) {
      var k = String(s || '').toLowerCase(), f = sites.filter(function (x) { return [x.path, String(x.name || '').toLowerCase(), String(x.name || '').toLowerCase().replace(/q$/, '')].indexOf(k) >= 0; })[0];
      return f ? '/' + f.path + '/#/mock/past/' + encodeURIComponent(mid) + '/' + encodeURIComponent(uid) : '';
    };
    return siteBase ? Promise.resolve(go(siteBase)) : fetch('/hub.json', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (h) { siteBase = h.sites || []; return go(siteBase); }).catch(function () { return ''; });
  }

  // pick several accounts (tick boxes, or the quick picks) and send them all one message, or cancel theirs
  var picked = {};
  function addPicker(list) {
    var table = abox.querySelector('table'), rows = abox.querySelectorAll('tr[data-id]'), byId = {};
    list.forEach(function (a) { byId[a.id] = a; });
    Object.keys(picked).forEach(function (id) { if (!byId[id] || byId[id].banned) delete picked[id]; });
    var bar = document.createElement('fieldset');
    bar.className = 'pickbar';
    bar.innerHTML = '<legend>find / tick several accounts</legend>' +
      '<p><label>filter <input type="search" class="pick-find" size="30" placeholder="username or email" autocomplete="off"></label></p>' +
      '<p>tick: <button type="button" class="pick-q" data-q="all">* all shown</button> <button type="button" class="pick-q" data-q="user">role=user</button> ' +
      '<button type="button" class="pick-q" data-q="on">sess&gt;0 (signed in)</button> <button type="button" class="pick-q" data-q="unread">msg.pending (unread message)</button> ' +
      '<button type="button" class="pick-q" data-q="none">none</button></p>' +
      '<p><samp class="pick-n"></samp> &rarr; <button type="button" class="pick-send">msg.send: message the ticked accounts</button> ' +
      '<button type="button" class="pick-clear">msg.clear: take back their messages</button></p>';
    table.parentNode.parentNode.insertBefore(bar, table.parentNode);
    var head = document.createElement('th'), all = document.createElement('input');
    all.type = 'checkbox'; all.setAttribute('aria-label', 'Tick every account shown');
    head.appendChild(all); table.querySelector('thead tr').insertBefore(head, table.querySelector('thead th'));
    var boxes = [];
    Array.prototype.forEach.call(rows, function (tr) {
      var id = tr.getAttribute('data-id'), a = byId[id], td = document.createElement('td'), cb = document.createElement('input');
      cb.type = 'checkbox'; cb.className = 'pick'; cb.checked = !!picked[id]; cb.disabled = !!a.banned;
      cb.setAttribute('aria-label', 'Tick ' + a.username); if (a.banned) cb.title = 'Banned accounts don\'t get messages';
      cb.addEventListener('change', function () { if (cb.checked) picked[id] = 1; else delete picked[id]; count(); });
      td.appendChild(cb); tr.insertBefore(td, tr.firstChild);
      boxes.push({ tr: tr, cb: cb, a: a });
    });
    function shown() { return boxes.filter(function (b) { return !b.tr.hidden && !b.cb.disabled; }); }
    function count() {
      var n = Object.keys(picked).length, s = shown();
      bar.querySelector('.pick-n').textContent = 'ticked=' + n + ' shown=' + s.length;
      bar.querySelector('.pick-send').disabled = bar.querySelector('.pick-clear').disabled = !n;
      all.checked = s.length > 0 && s.every(function (b) { return b.cb.checked; });
    }
    function set(b, on) { b.cb.checked = on; if (on) picked[b.a.id] = 1; else delete picked[b.a.id]; }
    all.addEventListener('change', function () { shown().forEach(function (b) { set(b, all.checked); }); count(); });
    bar.querySelector('.pick-find').addEventListener('input', function (e) {
      var q = e.target.value.trim().toLowerCase();
      boxes.forEach(function (b) { b.tr.hidden = !!q && (b.a.username + ' ' + (b.a.email || '')).toLowerCase().indexOf(q) < 0; });
      count();
    });
    Array.prototype.forEach.call(bar.querySelectorAll('.pick-q'), function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-q');
        shown().forEach(function (b) {
          set(b, q === 'all' || (q === 'user' && b.a.role === 'user') || (q === 'on' && b.a.signedIn > 0) || (q === 'unread' && !!b.a.note && !b.a.note.seen));
        });
        count();
      });
    });
    function names(ids) {
      var n = ids.map(function (id) { return byId[id].username; });
      return n.length > 3 ? n.slice(0, 3).join(', ') + ' and ' + (n.length - 3) + ' more' : n.join(', ');
    }
    bar.querySelector('.pick-send').addEventListener('click', function () {
      var ids = Object.keys(picked);
      writeMessage('Message to ' + ids.length + ' account(s): ' + names(ids) + '. Shown once, as a popup on their next page' +
        (ids.some(function (id) { return byId[id].note && !byId[id].note.seen; }) ? ' (replaces any message still waiting for them)' : '') + ':', null).then(function (m) {
        if (!m) return;
        m.ids = ids;
        api('POST', 'notes', m).then(function (d) {
          picked = {};
          say('msg queued count=' + d.count + ' skipped=' + (d.skipped || 0));
          loadAccounts();
        }).catch(function (e) { say(e.message, true); });
      });
    });
    bar.querySelector('.pick-clear').addEventListener('click', function () {
      var ids = Object.keys(picked);
      if (confirm('Take back the messages for ' + ids.length + ' account(s): ' + names(ids) + '?'))
        api('POST', 'notes/clear', { ids: ids }).then(function (d) { picked = {}; say('msg cleared count=' + d.count); loadAccounts(); })
          .catch(function (e) { say(e.message, true); });
    });
    count();
  }

  // bans: banned accounts (deleted ones too, whose ban still stands), their attempts since, and internet addresses that
  // can't make new accounts for now because a banned person tried to make one there
  function loadBans() {
    var bbox = document.createElement('div');
    abox.appendChild(bbox);
    api('GET', 'bans').then(function (b) {
      if (!b.accounts.length && !b.ips.length) return;
      var tries = function (r) {
        if (!r.tries.length) return '<span class="muted">0</span>';
        var up = r.tries.filter(function (x) { return x.what === 'signup'; }).length;
        return 'signup=' + up + ' login=' + (r.tries.length - up) + '<br><span class="muted">last=' + when(r.tries[0].t) + '</span>';
      };
      bbox.innerHTML = '<h2>bans [' + b.accounts.length + ']</h2>' +
        '<p class="muted">match: email | jbr_dev cookie. signup attempt → ip signup block, ttl=30d (sign-in unaffected).</p>' +
        '<p>Banned accounts and what they have tried since. <i>unban</i> lets one back in; <i>lift</i> lets an internet address make new accounts again.</p>' +
        (b.accounts.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>uid</th><th>username</th><th>banned_at</th><th>attempts</th><th></th></tr></thead><tbody>' +
          b.accounts.map(function (r) {
            return '<tr><td><code>' + esc(r.id) + '</code></td><td>' + esc(r.username) + (r.gone ? ' <span class="muted">[deleted]</span>' : '') + (r.email ? '<br><span class="muted">' + esc(r.email) + '</span>' : '') +
              '</td><td>' + when(r.t) + '</td><td>' + tries(r) + '</td><td><button type="button" class="bunban" data-id="' + esc(r.id) + '" data-name="' + esc(r.username) + '">unban: let back in</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '') +
        (b.ips.length ? '<h3>ip_signup_blocks [' + b.ips.length + ']</h3><div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>ip</th><th>trigger</th><th>expires</th><th></th></tr></thead><tbody>' +
          b.ips.map(function (x) {
            return '<tr><td><code>' + esc(x.ip) + '</code></td><td>' + esc(x.username) + ' @ ' + when(x.t) + '</td><td>' +
              iso(x.until) + '</td><td><button type="button" class="lift" data-ip="' + esc(x.ip) + '">lift: allow sign-ups again</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '');
      Array.prototype.forEach.call(bbox.querySelectorAll('.bunban'), function (el) {
        el.addEventListener('click', function () {
          if (!confirm('Unban ' + el.getAttribute('data-name') + '? They can sign in (or sign up) again.')) return;
          api('DELETE', 'accounts/' + el.getAttribute('data-id') + '/ban').then(function () { say('unbanned uid=' + el.getAttribute('data-id')); loadAccounts(); }).catch(function (e) { say(e.message, true); });
        });
      });
      Array.prototype.forEach.call(bbox.querySelectorAll('.lift'), function (el) {
        el.addEventListener('click', function () {
          if (!confirm('Let ' + el.getAttribute('data-ip') + ' make new accounts again?')) return;
          api('DELETE', 'bans/ip/' + encodeURIComponent(el.getAttribute('data-ip'))).then(function () { say('ip block lifted ' + el.getAttribute('data-ip')); loadAccounts(); }).catch(function (e) { say(e.message, true); });
        });
      });
    }).catch(function (e) { say(e.message, true); });
  }

  // access keys: let an agent (e.g. a Claude agent) use the site as a standard account without the login form
  var pendingKey = null;
  function showKey(nb, key) {
    var link = location.origin + '/?key=' + key;
    nb.innerHTML = '<p><b>WARNING: secret shown once. Store it now.</b></p>' +
      '<p class="muted">browser agents: entry url</p><input type="text" class="grow keyout" size="80" readonly value="' + esc(link) + '">' +
      '<p class="muted">http clients: <code>?key=' + esc(key) + '</code> or header <code>Authorization: Bearer ' + esc(key) + '</code></p>' +
      '<button type="button" class="copy">copy link</button>';
    nb.querySelector('.copy').addEventListener('click', function () {
      nb.querySelector('.keyout').select();
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { say('copied to clipboard'); }, function () { document.execCommand('copy'); say('copied to clipboard'); });
    });
  }
  function loadKeys() {
    var kbox = document.createElement('div');
    abox.appendChild(kbox);
    api('GET', 'keys').then(function (list) {
      var day = function (t) { return t ? iso(t) : 'null'; };
      kbox.innerHTML = '<h2>api_keys [' + list.length + ']</h2>' +
        '<p class="muted">bearer tokens for agents/scripts. scope=role:user (never admin). stored as sha256; revoke to invalidate.</p>' +
        '<p>A key lets an AI agent or script use the site like a normal account, without the login form.</p>' +
        (list.length ? '<div class="tablewrap"><table border="1" cellpadding="3"><thead><tr><th>kid</th><th>label</th><th>created</th><th>last_used</th><th></th></tr></thead><tbody>' +
          list.map(function (k) {
            return '<tr><td><code>' + esc(k.id) + '</code></td><td>' + esc(k.label) + '</td><td>' + day(k.created) + '</td><td>' + day(k.lastUsed) + '</td>' +
              '<td><button type="button" class="revoke" data-id="' + esc(k.id) + '">revoke: stop this key</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '') +
        '<form class="mkform"><fieldset><legend>make a key</legend><label>label (who it is for) <input type="text" class="kl" placeholder="Claude agent" maxlength="40" autocomplete="off"></label> ' +
        '<button type="submit" class="mk">POST /keys: make key</button><div class="newkey"></div></fieldset></form>';
      if (pendingKey) showKey(kbox.querySelector('.newkey'), pendingKey);
      pendingKey = null;
      kbox.querySelector('.mkform').addEventListener('submit', function (e) {
        e.preventDefault();
        api('POST', 'keys', { label: kbox.querySelector('.kl').value.trim() || 'Claude agent' }).then(function (d) {
          pendingKey = d.key;  // shown once, in the refreshed list
          loadAccounts();
        }).catch(function (e) { say(e.message, true); });
      });
      Array.prototype.forEach.call(kbox.querySelectorAll('.revoke'), function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Revoke key ' + b.getAttribute('data-id') + '? Anything using it is cut off immediately (401). This can\'t be undone.')) return;
          api('DELETE', 'keys/' + b.getAttribute('data-id')).then(function () { say('key revoked kid=' + b.getAttribute('data-id')); loadAccounts(); }).catch(function (e) { say(e.message, true); });
        });
      });
    }).catch(function (e) { say(e.message, true); });
  }

  // opens on the section in the address (#accounts, #maintenance from the banner on the home page, …), else on the list of them
  drawReplies();  // fills the Replies tab and its count badge
  show();
})();
