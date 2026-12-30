/* To-do list (apps.js). The list lives in this browser and works with no account. Connected to Google Tasks, it mirrors
   one of the person's Google lists: changes go up as they're made, and Google's come down when the app opens, comes back
   into view, and once a minute. Sign-in is apps-site/functions/api/gtasks; the Tasks API is called from here. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, API = 'https://tasks.googleapis.com/tasks/v1', AUTH = '/api/gtasks/', KEY = 'todo', UNDO = 6000;

  // {tasks: [task], list: Google list id ('' = not connected), lists: [[id, title]], done: is Done open}
  // task: {id, gid (Google's id), up (Google's id of the task it's under), t, due 'YYYY-MM-DD', done, notes,
  //        ch: {t, due, done: 1} changes Google hasn't had yet, del: when it was deleted, clr: cleared from Done}
  var S;
  function read() { S = T.load(KEY, null) || {}; S.tasks = S.tasks || []; S.lists = S.lists || []; S.list = S.list || ''; }
  function keep() { T.save(KEY, S); }
  function find(id) { return S.tasks.filter(function (x) { return x.id === id; })[0]; }
  function drop(f) { S.tasks = S.tasks.filter(function (x) { return !f(x); }); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // ------------------------------------------------------------------ days
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function day(s) {
    var d = new Date(s + 'T12:00:00'), now = new Date(), n = Math.round((d - new Date(iso(now) + 'T12:00:00')) / 864e5);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    if (n > 1 && n < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' });
    return d.toLocaleDateString('en-GB', d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // ------------------------------------------------------------------ Google
  var tok = null;   // {v, until}
  function err(kind) { var e = new Error(kind); e.kind = kind; return e; }
  function token(fresh) {
    if (!fresh && tok && tok.until > Date.now()) return Promise.resolve(tok.v);
    return fetch(AUTH + 'token', { method: 'POST' }).then(function (r) {
      if (r.status === 401) throw err('signedout');
      if (!r.ok) throw err('down');
      return r.json();
    }).then(function (j) { tok = { v: j.token, until: Date.now() + (j.seconds - 120) * 1000 }; return tok.v; });
  }
  // gives the answer, or null when the thing isn't there any more
  function call(method, path, body, again) {
    return token(again).then(function (t) {
      return fetch(API + path, { method: method, headers: Object.assign({ authorization: 'Bearer ' + t }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    }).then(function (r) {
      if (r.status === 401 && !again) return call(method, path, body, true);
      if (r.status === 404 || r.status === 410) return null;
      if (r.status === 403) throw err('refused');
      if (!r.ok) throw err('down');
      return r.status === 204 ? {} : r.json();
    });
  }
  function pages(path) {
    var all = [];
    function next(p) {
      return call('GET', path + (p ? '&pageToken=' + encodeURIComponent(p) : '')).then(function (j) {
        if (!j) return null;
        all = all.concat(j.items || []);
        return j.nextPageToken ? next(j.nextPageToken) : all;
      });
    }
    return next('');
  }
  function fields(x, ch) {
    var b = {};
    if (ch.t) b.title = x.t;
    if (ch.due) b.due = x.due ? x.due + 'T00:00:00.000Z' : null;
    if (ch.done) { b.status = x.done ? 'completed' : 'needsAction'; if (!x.done) b.completed = null; }
    return b;
  }
  // The changes made here go up one at a time. S can change under us (typing, another tab), so tasks are looked up
  // again by id after every answer.
  function push(list) {
    var base = '/lists/' + encodeURIComponent(list) + '/tasks', later = Date.now() - UNDO, tried = {};
    function step() {
      if (S.list !== list) return;
      // oldest first, as Google puts each new one at the top
      var x = S.tasks.slice().reverse().filter(function (y) { return !tried[y.id] && (y.del ? y.del <= later : !y.gid || y.ch); })[0];
      if (!x) return;
      var id = x.id; tried[id] = 1;
      if (x.del) {
        if (!x.gid) { drop(function (y) { return y.id === id; }); keep(); return step(); }
        return call('DELETE', base + '/' + encodeURIComponent(x.gid)).then(function () { drop(function (y) { return y.id === id; }); keep(); return step(); });
      }
      var sent = x.gid ? x.ch : { t: 1, due: 1, done: 1 }, was = { t: x.t, due: x.due, done: x.done }, b = fields(x, sent);
      if (!x.gid) { if (!b.due) delete b.due; delete b.completed; if (x.notes) b.notes = x.notes; }
      return call(x.gid ? 'PATCH' : 'POST', x.gid ? base + '/' + encodeURIComponent(x.gid) : base, b).then(function (g) {
        var y = find(id); if (!y) return step();
        if (!g) {
          if (!y.gid) throw err('down');   // the list itself has gone; the next look at the lists sorts it out
          drop(function (z) { return z.id === id; }); keep(); return step();
        }
        y.gid = g.id;
        var left = {}, n = 0;
        Object.keys(y.ch || {}).concat(Object.keys(sent)).forEach(function (k) { if (y[k] !== was[k]) { left[k] = 1; n++; } });
        if (n) y.ch = left; else delete y.ch;
        keep(); return step();
      });
    }
    return Promise.resolve(step()).then(function () {
      var cl = S.tasks.filter(function (y) { return y.clr && y.gid && !y.ch; }).map(function (y) { return y.id; });
      if (S.list !== list || !cl.length) return;
      return call('POST', '/lists/' + encodeURIComponent(list) + '/clear').then(function () { drop(function (y) { return y.clr && cl.indexOf(y.id) >= 0; }); keep(); });
    });
  }
  function pull(list) {
    // what was already on Google when we asked: only these can turn out to have gone
    var had = {}; S.tasks.forEach(function (x) { if (x.gid) had[x.gid] = 1; });
    return pages('/lists/' + encodeURIComponent(list) + '/tasks?maxResults=100&showCompleted=true&showHidden=false').then(function (items) {
      if (!items || S.list !== list) return;
      var mine = {}, seen = {}; S.tasks.forEach(function (x) { if (x.gid) mine[x.gid] = x; });
      items.sort(function (a, b) { return a.position < b.position ? -1 : a.position > b.position ? 1 : 0; });
      var got = items.filter(function (g) { return !g.deleted && ((g.title || '').trim() || mine[g.id]); }).map(function (g) {
        seen[g.id] = 1;
        var x = mine[g.id] || { id: newId(), gid: g.id }, ch = x.ch || {};
        if (!ch.t) x.t = g.title || '';
        if (!ch.due) x.due = g.due ? g.due.slice(0, 10) : '';
        if (!ch.done) x.done = g.status === 'completed';
        x.up = g.parent || ''; x.notes = g.notes || '';
        return x;
      });
      var rest = S.tasks.filter(function (x) {
        if (x.gid && seen[x.gid]) return false;
        // Google hides ticked tasks, so one ticked here stays in Done; anything else that's missing was ticked or deleted there
        return !x.gid || x.done || x.ch || !had[x.gid];
      });
      S.tasks = rest.concat(got); keep();
    });
  }
  function lists() {
    return pages('/users/@me/lists?maxResults=100').then(function (ls) {
      if (!ls || !ls.length) throw err('down');
      S.lists = ls.map(function (l) { return [l.id, l.title]; });
      var here = ls.some(function (l) { return l.id === S.list; });
      if (!here) {   // just connected, or that list has gone: what Google never had goes to the first list
        if (S.list) drop(function (x) { return x.gid; });
        S.list = ls[0].id;
      }
      keep();
    });
  }

  // ------------------------------------------------------------------ the app
  T.def('todo', { open: function (root, on) {
    read();
    var state = { on: false, connected: false, busy: false, bad: '', ready: false }, dead = false, again = false, t1 = 0, t2 = 0, gone = null, editing = null, said = '';
    var came = location.hash.split('/')[2] || '';
    if (came) history.replaceState(null, '', '#/todo');
    if (came === 'cancelled') said = 'Not connected to Google Tasks.';
    if (came === 'failed') said = 'Google didn’t let us connect. Try again.';
    if (came === 'noaccess') said = 'To connect, tick the box that lets this app see and edit your tasks.';

    root.innerHTML = '<div class="td"><form class="td-add" autocomplete="off"><input class="td-new" type="text" maxlength="1000" enterkeyhint="done" aria-label="New task" placeholder="Add a task">' +
      '<label class="td-when"><span>Due</span><input class="td-due" type="date" aria-label="Due date"></label><button type="submit" class="tl-btn">Add</button></form>' +
      '<div class="td-box" data-fill="180"></div><div class="td-foot"><p class="td-undo" role="status"></p><div class="td-sync"></div></div></div>';
    var box = $('.td-box', root), foot = $('.td-sync', root), undo = $('.td-undo', root), add = $('.td-new', root), due = $('.td-due', root);

    function row(x, under) {
      if (editing === x.id) return '<li class="td-r' + (under ? ' td-under' : '') + '" data-id="' + x.id + '"><form class="td-edit" autocomplete="off"><input class="td-et" type="text" maxlength="1000" aria-label="Task" value="' + esc(x.t) + '"><input class="td-ed" type="date" aria-label="Due date" value="' + esc(x.due || '') + '"><button type="submit" class="tl-btn">Save</button><button type="button" class="tl-btn soft" data-a="cancel">Cancel</button></form></li>';
      return '<li class="td-r' + (x.done ? ' td-done' : '') + (under ? ' td-under' : '') + '" data-id="' + x.id + '"><input type="checkbox" class="td-c" aria-label="' + esc(x.t) + '"' + (x.done ? ' checked' : '') + '>' +
        '<button type="button" class="td-t" data-a="edit" title="Edit"><span>' + esc(x.t) + '</span>' + (x.notes ? '<small>' + esc(x.notes) + '</small>' : '') + '</button>' +
        (x.due ? '<span class="td-d' + (!x.done && x.due < iso(new Date()) ? ' td-late' : '') + '">' + esc(day(x.due)) + '</span>' : '') +
        '<button type="button" class="td-x" data-a="del" aria-label="Delete ' + esc(x.t) + '">×</button></li>';
    }
    function draw() {
      if (dead) return;
      var ed = editing && $('.td-edit', box);
      if (ed && ed.parentNode.getAttribute('data-id') === editing) return;   // don't redraw under someone's typing
      var live = S.tasks.filter(function (x) { return !x.del && !x.clr; }), todo = live.filter(function (x) { return !x.done; }), done = live.filter(function (x) { return x.done; });
      var tops = {}, kids = {}; todo.forEach(function (x) { if (x.gid && !x.up) tops[x.gid] = 1; });
      todo.forEach(function (x) { if (x.up && tops[x.up]) (kids[x.up] = kids[x.up] || []).push(x); });
      var top = box.scrollTop;
      box.innerHTML = (todo.length ? '<ul class="td-l">' + todo.filter(function (x) { return !(x.up && tops[x.up]); }).map(function (x) {
        return row(x) + (kids[x.gid] || []).map(function (k) { return row(k, true); }).join('');
      }).join('') + '</ul>' : '<p class="soft td-none">' + (done.length ? 'All done.' : 'Nothing to do yet.') + '</p>') +
        (done.length ? '<div class="td-dh"><button type="button" class="tl-word" data-a="done" aria-expanded="' + !!S.done + '">' + (S.done ? 'Hide done' : 'Done') + ' (' + done.length + ')</button>' + (S.done ? '<button type="button" class="tl-word" data-a="clear">Clear</button>' : '') + '</div>' + (S.done ? '<ul class="td-l">' + done.map(function (x) { return row(x); }).join('') + '</ul>' : '') : '');
      box.scrollTop = top;
      bar();
    }
    function bar() {
      if (dead) return;
      var h = '';
      if (state.connected) {
        h = (S.lists.length > 1 ? '<label class="td-pick"><span class="soft">Google list</span> <select aria-label="Google Tasks list">' + S.lists.map(function (l) { return '<option value="' + esc(l[0]) + '"' + (l[0] === S.list ? ' selected' : '') + '>' + esc(l[1]) + '</option>'; }).join('') + '</select></label>' : '') +
          '<span class="soft td-st" role="status">' + esc(state.bad || (state.busy || !state.ready ? 'Syncing…' : 'Synced with Google Tasks')) + '</span>' +
          '<button type="button" class="tl-btn soft" data-a="sync">Sync now</button><button type="button" class="tl-btn soft" data-a="off">Disconnect</button>';
      } else if (state.on) {
        h = '<a class="tl-btn" href="' + AUTH + 'start">' + (S.list ? 'Sign in to Google again' : 'Sync with Google Tasks') + '</a>' + (S.list ? '<span class="soft td-st">Changes are kept here until you do.</span>' : '');
      }
      if (said) h += '<span class="soft td-st" role="status">' + esc(said) + '</span>';
      if (foot.innerHTML !== h && !(foot.contains(document.activeElement) && document.activeElement.tagName === 'SELECT' && state.busy)) foot.innerHTML = h;
    }

    // one sync at a time, across tabs too
    function sync() {
      clearTimeout(t1);
      if (!state.connected || dead) return Promise.resolve();
      if (state.busy) { again = true; return Promise.resolve(); }
      state.busy = true; again = false; bar();
      function work() {
        read();
        return lists().then(function () { var l = S.list; return push(l).then(function () { return pull(l); }); });
      }
      return (navigator.locks ? navigator.locks.request('jbr-todo', work) : work()).then(function () { state.bad = ''; state.ready = true; }, function (e) {
        if (e.kind === 'signedout') state.connected = false;
        else if (e.kind === 'refused') state.bad = 'Google Tasks refused that. Try again later.';
        else state.bad = navigator.onLine === false ? 'Offline. Your changes will sync later.' : 'Couldn’t reach Google Tasks. Trying again soon.';
      }).then(function () { state.busy = false; draw(); if (again) soon(300); });
    }
    function soon(ms) { clearTimeout(t1); t1 = setTimeout(sync, ms || 900); }
    function changed(x, k) {
      if (x && k && x.gid) { x.ch = x.ch || {}; x.ch[k] = 1; }
      keep(); draw(); soon();
    }
    function tellUndo(x) {
      clearTimeout(t2); gone = x.id;
      undo.innerHTML = '<span class="soft">Deleted “' + esc(x.t.length > 40 ? x.t.slice(0, 40) + '…' : x.t) + '”</span> <button type="button" class="tl-btn" data-a="undo">Undo</button>';
      t2 = setTimeout(function () { undo.innerHTML = ''; if (!state.connected && !S.list) { drop(function (y) { return y.del; }); keep(); } sync(); }, UNDO + 200);
    }

    $('.td-add', root).addEventListener('submit', function (e) {
      e.preventDefault(); var t = add.value.trim(); if (!t) { add.focus(); return; }
      S.tasks.unshift({ id: newId(), t: t, due: due.value || '', done: false });
      add.value = ''; due.value = ''; box.scrollTop = 0; changed(); add.focus();
    });
    root.addEventListener('submit', function (e) {
      if (!e.target.classList.contains('td-edit')) return;
      e.preventDefault(); var x = find(editing), t = $('.td-et', e.target).value.trim(), d = $('.td-ed', e.target).value || '';
      editing = null; document.activeElement.blur();
      if (!x) return draw();
      if (t && t !== x.t) { x.t = t; if (x.gid) (x.ch = x.ch || {}).t = 1; }
      if (d !== (x.due || '')) { x.due = d; if (x.gid) (x.ch = x.ch || {}).due = 1; }
      changed();
    });
    root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && editing) { editing = null; document.activeElement.blur(); draw(); } });
    root.addEventListener('change', function (e) {
      if (e.target.classList.contains('td-c')) {
        var x = find(e.target.closest('li').getAttribute('data-id')); if (!x) return;
        x.done = e.target.checked; changed(x, 'done');
      } else if (e.target.closest('.td-pick')) {
        // finish sending this list's changes first, so none are lost
        var to = e.target.value; state.ready = false; e.target.blur();
        sync().then(function wait() {
          if (dead) return;
          if (state.busy) return setTimeout(wait, 300);
          if (state.bad || !state.connected) { draw(); return T.toast('Couldn’t change list. Try again.'); }
          var waiting = S.tasks.filter(function (y) { return y.del || !y.gid || y.ch; });
          if (waiting.length) { waiting.forEach(function (y) { if (y.del) y.del = 1; }); keep(); return sync().then(wait); }
          S.list = to; S.tasks = []; undo.innerHTML = ''; keep(); draw(); sync();
        });
      }
    });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a'), li = b.closest('li'), x = li && find(li.getAttribute('data-id'));
      if (a === 'edit' && x) { editing = null; if (document.activeElement) document.activeElement.blur(); editing = x.id; draw(); var i = $('.td-et', box); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
      if (a === 'cancel') { editing = null; b.blur(); draw(); }
      if (a === 'del' && x) { x.del = Date.now(); changed(); tellUndo(x); }
      if (a === 'undo') { var y = find(gone); if (y) { delete y.del; changed(); } clearTimeout(t2); undo.innerHTML = ''; }
      if (a === 'done') { S.done = !S.done; keep(); draw(); }
      if (a === 'clear') { if (S.list) S.tasks.forEach(function (z) { if (z.done) z.clr = 1; }); else drop(function (z) { return z.done; }); changed(); }
      if (a === 'sync') { said = ''; sync(); }
      if (a === 'off') {
        if (!confirm('Disconnect Google Tasks? Your tasks stay in Google Tasks and are removed from here.')) return;
        S.tasks.forEach(function (z) { if (z.del) z.del = 1; }); keep();
        sync().then(function wait() {
          if (state.busy) return setTimeout(wait, 300);
          if (state.bad && S.tasks.some(function (z) { return z.del || !z.gid || z.ch; }) && !confirm('Some changes haven’t reached Google Tasks and will be lost. Disconnect anyway?')) return;
          return fetch(AUTH + 'off', { method: 'POST' }).then(function (r) {
            if (!r.ok) throw err('down');
            state.connected = false; tok = null; S = { tasks: [], lists: [], list: '', done: S.done }; keep(); said = 'Disconnected.'; draw();
          }).catch(function () { T.toast('Couldn’t disconnect. Try again.'); });
        });
      }
    });

    function seen() { if (!document.hidden) { if (!editing) draw(); sync(); } }
    function other(e) { if (e.key && /^jbr-tools:todo/.test(e.key)) { read(); draw(); } }
    document.addEventListener('visibilitychange', seen); window.addEventListener('online', seen); window.addEventListener('storage', other);
    var iv = setInterval(function () { if (!document.hidden) sync(); }, 60000);
    // deleted tasks left from last time: too late to undo
    if (!S.list) { drop(function (x) { return x.del; }); keep(); }
    draw();
    if (!matchMedia('(hover: none)').matches) add.focus({ preventScroll: true });
    fetch(AUTH + 'status').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return S.list ? { on: true, connected: true } : {}; }).then(function (j) {
      state.on = !!j.on; state.connected = !!j.connected; draw(); sync();
    });
    return function () {
      dead = true; clearTimeout(t1); clearTimeout(t2); clearInterval(iv);
      document.removeEventListener('visibilitychange', seen); window.removeEventListener('online', seen); window.removeEventListener('storage', other);
    };
  } });
})(window.JBR_TOOLS);
