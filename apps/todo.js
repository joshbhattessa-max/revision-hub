/* To-do lists (apps.js): several lists side by side, or everything by date. They live in this browser and work with no
   account. Connected to Google Tasks, they mirror the person's Google lists: changes go up as they're made, and Google's
   come down when the app opens, comes back into view, and once a minute. Sign-in is apps-site/functions/api/gtasks; the
   Tasks API is called from here. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$, API = 'https://tasks.googleapis.com/tasks/v1', AUTH = '/api/gtasks/', KEY = 'todo', UNDO = 6000;

  // ------------------------------------------------------------------ what's kept
  // S: {v: 2, conn: mirrors Google, view: 'lists' or 'date', lists: [list], tasks: [task]}, both in the order shown
  // list: {id, gid (Google's id), t, base: the one everybody starts with, hide, open: Done is open, sort: by date,
  //        ch: renamed and Google hasn't heard, del}
  // task: {id, gid, gl (the Google list it's in now), l: list id, up: id of the task it's under, t, due 'YYYY-MM-DD',
  //        done, notes, ch: {t, due, done, notes: 1} changes Google hasn't had yet, mv: a move it hasn't had yet,
  //        del: when it was deleted, clr: cleared from Done}
  var S;
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function fresh() { return { v: 2, conn: false, view: 'lists', lists: [{ id: newId(), t: 'My tasks', base: 1 }], tasks: [] }; }
  function read() {
    var o = T.load(KEY, null);
    if (o && o.v === 2 && o.lists.length) { S = o; return; }
    S = fresh();
    if (o && o.tasks) {   // the first version had one list
      var ids = {};
      if (o.list) {
        S.conn = true;
        S.lists = (o.lists.length ? o.lists : [[o.list, 'My Tasks']]).map(function (l) { return { id: newId(), gid: l[0], t: l[1] }; });
      }
      var home = S.lists.filter(function (l) { return l.gid === o.list; })[0] || S.lists[0];
      o.tasks.forEach(function (x) { if (x.gid) ids[x.gid] = x.id; });
      S.tasks = o.tasks.map(function (x) { x.l = home.id; if (x.gid) x.gl = o.list; x.up = ids[x.up] || ''; return x; });
      keep();
    }
  }
  function keep() { T.save(KEY, S); }
  function find(id) { return S.tasks.filter(function (x) { return x.id === id; })[0]; }
  function list(id) { return S.lists.filter(function (x) { return x.id === id; })[0]; }
  function drop(f) { S.tasks = S.tasks.filter(function (x) { return !f(x); }); }
  function live(x) { return !x.del && !x.clr; }
  function kids(id) { return S.tasks.filter(function (x) { return x.up === id && live(x); }); }
  function under(x) { return x.up && find(x.up) ? 1 : 0; }

  // ------------------------------------------------------------------ days
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); }
  function away(s) { return Math.round((new Date(s + 'T12:00:00') - new Date(plus(0) + 'T12:00:00')) / 864e5); }
  function day(s) {
    var d = new Date(s + 'T12:00:00'), n = away(s);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    if (n > 1 && n < 7) return d.toLocaleDateString('en-GB', { weekday: 'long' });
    return d.toLocaleDateString('en-GB', d.getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }
  // a date typed at the end of a new task: "Essay friday", "Mock 12 jan", "Quiz 5/1", "Read tomorrow" -> [text, date]
  var DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'], MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  function dated(s) {
    var m = /^(.*?\S)\s+(?:(?:on|by|due)\s+)?(today|tonight|tomorrow|tmrw|(?:next\s+)?(?:mon|tues?|wed|thurs?|fri|(?:sun|mon|tues|wednes|thurs|fri|satur)day)|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*|\d{1,2}\/\d{1,2})$/i.exec(s.trim());
    if (!m) return null;
    var w = m[2].toLowerCase(), n, d, p;
    if (/^to(day|night)$/.test(w)) return [m[1], plus(0)];
    if (/^t(omorrow|mrw)$/.test(w)) return [m[1], plus(1)];
    if (/^\d/.test(w)) {
      p = /^(\d+)\D*?(?:\/(\d+)|\s+([a-z]{3})[a-z]*)$/.exec(w); if (!p) return null;
      n = p[2] ? +p[2] - 1 : MON.indexOf(p[3]); d = new Date(new Date().getFullYear(), n, +p[1], 12);
      if (n < 0 || n > 11 || d.getMonth() !== n || d.getDate() !== +p[1]) return null;
      if (away(iso(d)) < 0) d = new Date(d.getFullYear() + 1, n, +p[1], 12);
      return [m[1], iso(d)];
    }
    p = w.replace(/^next\s+/, ''); n = 0; DAYS.forEach(function (x, i) { if (x.indexOf(p.slice(0, 3)) === 0) n = i; });
    n = (n - new Date().getDay() + 7) % 7 || 7;
    return [m[1], plus(n)];
  }

  // ------------------------------------------------------------------ Google
  var tok = null;   // {v, until}
  function err(kind) { var e = new Error(kind); e.kind = kind; return e; }
  async function token(anew) {
    if (!anew && tok && tok.until > Date.now()) return tok.v;
    var r = await fetch(AUTH + 'token', { method: 'POST' });
    if (r.status === 401) throw err('signedout');
    if (!r.ok) throw err('down');
    var j = await r.json(); tok = { v: j.token, until: Date.now() + (j.seconds - 120) * 1000 };
    return tok.v;
  }
  // the answer; null when the thing isn't there any more; false when Google won't have that change
  async function call(method, path, body, again) {
    var t = await token(again), r = await fetch(API + path, { method: method, headers: Object.assign({ authorization: 'Bearer ' + t }, body ? { 'content-type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401 && !again) return call(method, path, body, true);
    if (r.status === 404 || r.status === 410) return null;
    if (r.status === 400) return false;
    if (r.status === 403) throw err('refused');
    if (!r.ok) throw err('down');
    return r.status === 204 ? {} : r.json();
  }
  async function pages(path) {
    var all = [], p = '';
    do {
      var j = await call('GET', path + (p ? '&pageToken=' + encodeURIComponent(p) : ''));
      if (!j) return null;
      all = all.concat(j.items || []); p = j.nextPageToken;
    } while (p);
    return all;
  }
  function at(gl, gid, more) { return '/lists/' + encodeURIComponent(gl) + '/tasks' + (gid ? '/' + encodeURIComponent(gid) : '') + (more || ''); }
  function query(o) { var q = Object.keys(o).filter(function (k) { return o[k]; }).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); return q ? '?' + q : ''; }
  function fields(x, ch) {
    var b = {};
    if (ch.t) b.title = x.t;
    if (ch.notes) b.notes = x.notes || '';
    if (ch.due) b.due = x.due ? x.due + 'T00:00:00.000Z' : null;
    if (ch.done) { b.status = x.done ? 'completed' : 'needsAction'; if (!x.done) b.completed = null; }
    return b;
  }
  // where a task goes on Google: under which task, after which one. Only tasks Google can see there already count.
  function place(x, gl) {
    var up = under(x) ? find(x.up) : null, prev = '';
    for (var i = 0; i < S.tasks.length; i++) {
      var y = S.tasks[i]; if (y.id === x.id) break;
      if (y.l === x.l && (under(y) ? y.up : '') === (up ? up.id : '') && y.gid && y.gl === gl && !y.mv && !y.done && live(y)) prev = y.gid;
    }
    return { parent: up && up.gid && up.gl === gl ? up.gid : '', previous: prev };
  }

  // S can change while an answer is on its way (typing, another tab), so lists and tasks are looked up again by id
  async function syncLists() {
    var ls = await pages('/users/@me/lists?maxResults=100'), l, i;
    if (!ls || !ls.length) throw err('down');
    var there = {}, held = {}; ls.forEach(function (g) { there[g.id] = g; });
    S.lists.slice().forEach(function (x) {   // lists that have gone from Google; what Google never had moves to the first list
      if (!x.gid || there[x.gid]) { if (x.gid) held[x.gid] = x; return; }
      S.lists = S.lists.filter(function (y) { return y !== x; });
      drop(function (y) { return y.l === x.id && y.gid; });
      S.tasks.forEach(function (y) { if (y.l === x.id) { y.l = ''; y.up = ''; } });
    });
    if (!S.conn) {   // just connected: lists with the same name join up, and My tasks is Google's first list
      S.lists.slice().forEach(function (x) {
        if (x.gid) return;
        var g = ls.filter(function (y) { return y.title.trim().toLowerCase() === x.t.trim().toLowerCase(); })[0] || (x.base ? ls[0] : null);
        if (!g) return;
        if (held[g.id]) {
          S.tasks.forEach(function (y) { if (y.l === x.id) y.l = held[g.id].id; });
          S.lists = S.lists.filter(function (y) { return y !== x; });
        } else { x.gid = g.id; x.t = g.title; held[g.id] = x; }
      });
      S.conn = true;
    }
    ls.forEach(function (g) {
      var x = held[g.id];
      if (!x) S.lists.push({ id: newId(), gid: g.id, t: g.title });
      else if (!x.ch) x.t = g.title;
    });
    S.tasks.forEach(function (y) { if (!list(y.l)) y.l = S.lists.filter(function (z) { return z.gid && !z.del; })[0].id; });
    keep();

    var ids = S.lists.map(function (x) { return x.id; });
    for (i = 0; i < ids.length; i++) {
      l = list(ids[i]); if (!l) continue;
      var was = l.t, r;
      if (l.del) {
        r = await call('DELETE', '/users/@me/lists/' + encodeURIComponent(l.gid)); l = list(ids[i]); if (!l) continue;
        if (r === false) { delete l.del; T.toast('Google won’t delete “' + l.t + '”'); }
        else { S.lists = S.lists.filter(function (y) { return y.id !== ids[i]; }); drop(function (y) { return y.l === ids[i]; }); }
      } else if (!l.gid) {
        r = await call('POST', '/users/@me/lists', { title: l.t }); if (!r) throw err('down');
        l = list(ids[i]); if (l) { l.gid = r.id; if (l.t !== was) l.ch = 1; else delete l.ch; }
      } else if (l.ch) {
        await call('PATCH', '/users/@me/lists/' + encodeURIComponent(l.gid), { title: l.t });
        l = list(ids[i]); if (l && l.t === was) delete l.ch;
      }
      keep();
    }
  }

  function goal(x) { var l = list(x.l); return l && !l.del ? l.gid : ''; }   // the Google list it belongs in
  async function create(id) {
    var x = find(id), gl = x && goal(x); if (!x || x.del || x.gid || !gl) return;
    var p = place(x, gl); if (under(x) && !p.parent) return;
    var was = { t: x.t, due: x.due, done: x.done, notes: x.notes }, b = fields(x, { t: 1, due: 1, done: 1, notes: 1 }), l = x.l, up = x.up;
    if (!b.due) delete b.due; if (!b.notes) delete b.notes; delete b.completed;
    var g = await call('POST', at(gl) + query(p), b);
    if (!g && p.previous) g = await call('POST', at(gl) + query({ parent: p.parent }), b);   // the one before it has just gone
    if (!g) return;
    x = find(id); if (!x) return;
    x.gid = g.id; x.gl = gl; delete x.ch;
    Object.keys(was).forEach(function (k) { if ((x[k] || '') !== (was[k] || '')) (x.ch = x.ch || {})[k] = 1; });
    if (x.l === l && x.up === up) delete x.mv; else x.mv = newId();
    keep();
  }
  async function move(id, loose) {   // loose: just get it into its new list for now
    var x = find(id), gl = x && goal(x); if (!x || !x.mv || x.del || !gl) return;
    var stamp = x.mv, p = loose || x.done ? {} : place(x, gl); if (!loose && under(x) && !p.parent && !x.done) return;
    var to = x.gl !== gl ? gl : '';
    if (x.done && !to) { delete x.mv; keep(); return; }
    var g = await call('POST', at(x.gl, x.gid, '/move') + query({ parent: p.parent, previous: p.previous, destinationTasklist: to }));
    if (!g && p.previous) g = await call('POST', at(x.gl, x.gid, '/move') + query({ parent: p.parent, destinationTasklist: to }));
    x = find(id); if (!x) return;
    if (g) { x.gid = g.id || x.gid; x.gl = gl; }
    else if (g === false) T.toast('Google won’t let “' + x.t.slice(0, 30) + '” go there');
    if (x.mv === stamp && !(loose && g)) delete x.mv;
    keep();
  }
  async function patch(id) {
    var x = find(id); if (!x || !x.ch || !x.gid || x.del) return;
    var sent = x.ch, was = { t: x.t, due: x.due, done: x.done, notes: x.notes };
    var g = await call('PATCH', at(x.gl, x.gid), fields(x, sent));
    x = find(id); if (!x) return;
    if (g === null) drop(function (y) { return y.id === id; });
    else {
      var left = {}, n = 0;
      Object.keys(was).forEach(function (k) { if (x[k] !== was[k]) { left[k] = 1; n++; } });
      if (n) x.ch = left; else delete x.ch;
    }
    keep();
  }
  async function push() {
    var later = Date.now() - UNDO, i, q;
    function ids(f) { return S.tasks.filter(f).map(function (x) { return x.id; }); }
    async function each(a, f) { for (var k = 0; k < a.length; k++) await f(a[k]); }
    // a task's subtasks go to the new list first, on their own, so none depend on what Google does with them
    await each(ids(function (x) { return x.gid && x.mv && under(x) && !x.del && x.gl !== goal(x); }), function (id) { return move(id, true); });
    for (i = 0; i < 2; i++) {   // tasks, then the ones under them
      q = function (x) { return under(x) === i && !x.del; };
      await each(ids(function (x) { return !x.gid && q(x); }).reverse(), create);   // Google puts each new one at the top
      await each(ids(function (x) { return x.gid && x.mv && q(x); }), move);
    }
    await each(ids(function (x) { return x.gid && x.ch && !x.del; }), patch);
    var cl = {}; S.tasks.forEach(function (x) { if (x.clr && x.gid && !x.ch && !x.mv) (cl[x.gl] = cl[x.gl] || []).push(x.id); });
    await each(Object.keys(cl), async function (gl) {
      await call('POST', '/lists/' + encodeURIComponent(gl) + '/clear'); drop(function (y) { return y.clr && cl[gl].indexOf(y.id) >= 0; }); keep();
    });
    await each(ids(function (x) { return x.del && x.del <= later; }).sort(function (a, b) { return under(find(b)) - under(find(a)); }), async function (id) {
      var x = find(id); if (!x || !x.del) return;
      if (x.gid) await call('DELETE', at(x.gl, x.gid));
      drop(function (y) { return y.id === id; }); keep();
    });
  }
  async function pull() {
    // what was already on Google when we asked: only these can turn out to have gone
    var had = {}, ls = S.lists.filter(function (l) { return l.gid && !l.hide && !l.del; }).map(function (l) { return [l.id, l.gid]; });
    S.tasks.forEach(function (x) { if (x.gid) had[x.gid] = 1; });
    var got = await Promise.all(ls.map(function (l) { return pages('/lists/' + encodeURIComponent(l[1]) + '/tasks?maxResults=100&showCompleted=true&showHidden=false'); }));
    ls.forEach(function (l, n) {
      if (!got[n] || !list(l[0])) return;
      var by = {}, seen = {}, id = l[0], gl = l[1]; S.tasks.forEach(function (x) { if (x.gid) by[x.gid] = x; });
      var items = got[n].filter(function (g) { return !g.deleted && ((g.title || '').trim() || g.notes || by[g.id]); });
      items.sort(function (a, b) { return a.position < b.position ? -1 : a.position > b.position ? 1 : 0; });
      items.forEach(function (g) { seen[g.id] = 1; if (!by[g.id]) by[g.id] = { id: newId(), gid: g.id }; });
      items = items.map(function (g) {
        var x = by[g.id], ch = x.ch || {};
        if (!ch.t) x.t = g.title || 'Untitled';
        if (!ch.due) x.due = g.due ? g.due.slice(0, 10) : '';
        if (!ch.done) x.done = g.status === 'completed';
        if (!ch.notes) x.notes = g.notes || '';
        if (!x.mv) { x.l = id; x.gl = gl; x.up = g.parent && by[g.parent] ? by[g.parent].id : ''; }
        return x;
      });
      // Google hides ticked tasks, so one ticked here stays in Done; anything else missing was ticked, moved or deleted there
      drop(function (x) { return x.gid && x.gl === gl && !seen[x.gid] && !x.done && !x.ch && !x.mv && had[x.gid]; });
      var busy = S.tasks.some(function (x) { return x.l === id && (!x.gid || x.mv); }), mine = items.filter(function (x) { return !x.mv; });
      if (busy) S.tasks = S.tasks.concat(mine.filter(function (x) { return S.tasks.indexOf(x) < 0; }));
      else S.tasks = S.tasks.filter(function (x) { return mine.indexOf(x) < 0; }).concat(mine);
    });
    keep();
  }

  // ------------------------------------------------------------------ the app
  T.def('todo', { open: function (root) {
    read();
    var state = { on: false, connected: false, busy: false, bad: '', ready: false }, dead = false, again = false, t1 = 0, t2 = 0;
    var gone = [], open = null, menu = null, naming = null, said = '', look = '', cols = {}, drag = null, dragged = 0;
    var came = location.hash.split('/')[2] || '';
    if (came) history.replaceState(null, '', '#/todo');
    if (came === 'cancelled') said = 'Not connected to Google Tasks.';
    if (came === 'failed') said = 'Google didn’t let us connect. Try again.';
    if (came === 'noaccess') said = 'To connect, tick the box that lets this app see and edit your tasks.';

    root.innerHTML = '<div class="td"><div class="td-top">' + T.seg('view', [['lists', 'Lists'], ['date', 'By date']], S.view) +
      '<input class="td-find" type="search" aria-label="Find a task" placeholder="Find"></div>' +
      '<div class="td-box" data-fill="220"><div class="td-cols"></div></div>' +
      '<div class="td-foot"><div class="td-sync"></div><p class="td-undo" role="status"></p></div></div>';
    var wrap = $('.td-cols', root), box = $('.td-box', root), foot = $('.td-sync', root), undo = $('.td-undo', root);
    var last = T.el('<section class="td-col td-last"><form class="td-addl" autocomplete="off"><input class="td-newl" type="text" maxlength="200" enterkeyhint="done" aria-label="New list" placeholder="New list"></form><p class="td-hid"></p></section>');

    // ---------------------------------------------------------------- drawing
    function shown() { return S.lists.filter(function (l) { return !l.del && !l.hide; }); }
    function match(x) { return !look || (x.t + ' ' + (x.notes || '')).toLowerCase().indexOf(look) >= 0; }
    function edit(x) {
      var top = !under(x);
      return '<li class="td-open" data-id="' + x.id + '"><input class="td-et" type="text" maxlength="1000" enterkeyhint="done" aria-label="Task" value="' + esc(x.t) + '">' +
        '<div class="td-er"><label><span>Due</span><input class="td-ed" type="date" value="' + esc(x.due || '') + '"></label>' +
        [['Today', plus(0)], ['Tomorrow', plus(1)], ['No date', '']].map(function (d) { return '<button type="button" class="tl-word" data-a="due" data-v="' + d[1] + '">' + d[0] + '</button>'; }).join('') + '</div>' +
        '<textarea class="td-en" rows="2" maxlength="8000" aria-label="Notes" placeholder="Notes">' + esc(x.notes || '') + '</textarea>' +
        (top ? '<form class="td-adds" autocomplete="off"><input class="td-sub" type="text" maxlength="1000" enterkeyhint="done" aria-label="New subtask" placeholder="Add a subtask"></form>' : '') +
        '<div class="td-er">' + (top && S.lists.filter(function (l) { return !l.del; }).length > 1 ? '<label><span>List</span><select class="td-el">' + S.lists.filter(function (l) { return !l.del; }).map(function (l) { return '<option value="' + l.id + '"' + (l.id === x.l ? ' selected' : '') + '>' + esc(l.t) + '</option>'; }).join('') + '</select></label>' : '') +
        '<button type="button" class="tl-word" data-a="del">Delete</button><button type="button" class="tl-btn" data-a="close">Close</button></div></li>';
    }
    function row(x, o) {
      if (open === x.id) return edit(x);
      var from = o.from && list(x.l), sub = (from ? from.t : '') + (from && x.notes ? ' · ' : '') + (x.notes || '');
      return '<li class="td-r' + (x.done ? ' td-done' : '') + (o.under ? ' td-under' : '') + '" data-id="' + x.id + '"><input type="checkbox" class="td-c" aria-label="' + esc(x.t) + '"' + (x.done ? ' checked' : '') + '>' +
        '<button type="button" class="td-t" data-a="open"><span>' + esc(x.t) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>' +
        (x.due && !o.nodate ? '<span class="td-d' + (!x.done && away(x.due) < 0 ? ' td-late' : '') + '">' + esc(day(x.due)) + '</span>' : '') +
        '<button type="button" class="td-x" data-a="del" aria-label="Delete ' + esc(x.t) + '">' + T.icon.x + '</button></li>';
    }
    function byDue(a, b) { return (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : 0; }
    // the columns: {id, t, todo: [[task, is under one]], done: [task], add, drop}
    function columns() {
      if (S.view === 'date') {
        var ok = {}; shown().forEach(function (l) { ok[l.id] = 1; });
        var all = S.tasks.filter(function (x) { return live(x) && !x.done && ok[x.l] && match(x); }).sort(byDue);
        return [['late', 'Overdue', function (n) { return n < 0; }], ['today', 'Today', function (n) { return n === 0; }, plus(0)], ['tom', 'Tomorrow', function (n) { return n === 1; }, plus(1)],
          ['week', 'Next 7 days', function (n) { return n > 1 && n < 8; }], ['later', 'Later', function (n) { return n > 7; }], ['none', 'No date', null, '']].map(function (g) {
          return { id: g[0], t: g[1], set: g[3], todo: all.filter(function (x) { return x.due ? g[2] && g[2](away(x.due)) : !g[2]; }).map(function (x) { return [x, 0]; }), done: [], date: 1 };
        }).filter(function (c) { return c.set !== undefined || c.todo.length; });
      }
      return shown().map(function (l) {
        var mine = S.tasks.filter(function (x) { return x.l === l.id && live(x); }), todo = mine.filter(function (x) { return !x.done; }), out = [], ids = {};
        todo.forEach(function (x) { ids[x.id] = 1; });
        var tops = todo.filter(function (x) { return !ids[x.up]; }); if (l.sort) tops = tops.slice().sort(byDue);
        tops.forEach(function (x) {
          var k = todo.filter(function (y) { return y.up === x.id; }), hit = match(x), kk = hit ? k : k.filter(match);
          if (hit || kk.length) out.push([x, 0]);
          kk.forEach(function (y) { out.push([y, 1]); });
        });
        return { id: l.id, t: l.t, list: l, todo: out, done: mine.filter(function (x) { return x.done && match(x); }), set: '' };
      });
    }
    function head(c) {
      var l = c.list, late = 0;
      if (naming === c.id) return '<form class="td-name" autocomplete="off"><input class="td-ln" type="text" maxlength="200" enterkeyhint="done" aria-label="List name" value="' + esc(c.t) + '"></form>';
      return '<h2>' + (l ? '<button type="button" class="td-lt" data-a="menu" aria-expanded="' + (menu === c.id) + '" title="List options">' + esc(c.t) + '</button>' : esc(c.t)) + (c.todo.length ? ' <span class="soft">' + c.todo.length + '</span>' : '') + '</h2>' +
        (l && menu === c.id ? '<div class="td-menu">' + [['rename', 'Rename'], ['sort', l.sort ? 'My order' : 'Sort by date'], ['left', 'Move left'], ['right', 'Move right'], ['hide', 'Hide'], ['dell', 'Delete']].filter(function (m) {
          var s = shown(), i = s.indexOf(l);
          return m[0] === 'left' ? i > 0 : m[0] === 'right' ? i < s.length - 1 : m[0] === 'hide' || m[0] === 'dell' ? s.length > 1 : true;
        }).map(function (m) { return '<button type="button" class="tl-word" data-a="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>' : '');
    }
    function put(node, html) { if (node.sent !== html) { node.innerHTML = html; node.sent = html; } }
    function draw(force) {
      if (dead || drag) return;
      var cs = columns(), on = {};
      if (open && !cs.some(function (c) { return c.todo.some(function (p) { return p[0].id === open; }) || (c.list && c.list.open && c.done.some(function (x) { return x.id === open; })); })) open = null;
      cs.forEach(function (c, i) {
        var n = cols[c.id]; on[c.id] = 1;
        if (!n) {
          n = cols[c.id] = T.el('<section class="td-col" data-col="' + c.id + '"><header></header>' + (c.set !== undefined ? '<form class="td-add" autocomplete="off"><input class="td-new" type="text" maxlength="1000" enterkeyhint="done" placeholder="Add a task"><p class="td-hint" aria-live="polite"></p></form>' : '') + '<div class="td-body"></div></section>');
        }
        var a = $('.td-new', n); if (a) a.setAttribute('aria-label', 'New task in ' + c.t);
        if (wrap.children[i] !== n) wrap.insertBefore(n, wrap.children[i] || null);
        var h = n.firstElementChild, b = n.lastElementChild, ed = $('.td-open', b);
        if (!(naming === c.id && $('.td-ln', h))) put(h, head(c));
        if (ed && ed.getAttribute('data-id') === open && !force) return;   // don't redraw under someone's typing
        var l = c.list, sc = b.scrollTop;
        put(b, '<ul class="td-l">' + c.todo.map(function (p) { return row(p[0], { under: p[1], from: c.date, nodate: c.date && c.set !== undefined }); }).join('') + '</ul>' +
          (!c.todo.length ? '<p class="soft td-none">' + (look ? 'Nothing found.' : c.done.length ? 'All done.' : 'Nothing here yet.') + '</p>' : '') +
          (c.done.length ? '<div class="td-dh"><button type="button" class="tl-word" data-a="done" aria-expanded="' + !!l.open + '">' + (l.open ? 'Hide done' : 'Done') + ' (' + c.done.length + ')</button>' + (l.open && !look ? '<button type="button" class="tl-word" data-a="clear">Clear</button>' : '') + '</div>' + (l.open ? '<ul class="td-l td-dl">' + c.done.map(function (x) { return row(x, {}); }).join('') + '</ul>' : '') : ''));
        b.scrollTop = sc;
      });
      Object.keys(cols).forEach(function (k) { if (!on[k]) { cols[k].remove(); delete cols[k]; } });
      if (S.view === 'lists') {
        if (wrap.lastElementChild !== last) wrap.appendChild(last);
        var hid = S.lists.filter(function (l) { return l.hide && !l.del; });
        put($('.td-hid', last), hid.length ? '<span class="soft">Hidden</span> ' + hid.map(function (l) { return '<button type="button" class="tl-word" data-a="show" data-v="' + l.id + '" title="Show this list">' + esc(l.t) + '</button>'; }).join('') : '');
      } else last.remove();
      bar();
    }
    function bar() {
      if (dead) return;
      var h = '';
      if (state.connected) {
        h = '<span class="soft td-st" role="status">' + esc(state.bad || (state.busy || !state.ready ? 'Syncing…' : 'Synced with Google Tasks')) + '</span>' +
          '<button type="button" class="tl-btn soft" data-a="sync">Sync now</button><button type="button" class="tl-btn soft" data-a="off">Disconnect</button>';
      } else if (state.on) {
        h = '<a class="tl-btn" href="' + AUTH + 'start">' + (S.conn ? 'Sign in to Google again' : 'Sync with Google Tasks') + '</a>' + (S.conn ? '<span class="soft td-st">Changes are kept here until you do.</span>' : '');
      }
      if (said) h += '<span class="soft td-st" role="status">' + esc(said) + '</span>';
      put(foot, h);
    }

    // ---------------------------------------------------------------- syncing: one at a time, across tabs too
    async function work() { read(); await syncLists(); await push(); await pull(); }
    async function sync() {
      clearTimeout(t1);
      if (!state.connected || dead) return;
      if (state.busy || drag) { again = true; return; }
      state.busy = true; again = false; bar();
      try {
        await (navigator.locks ? navigator.locks.request('jbr-todo', work) : work());
        state.bad = ''; state.ready = true;
      } catch (e) {
        if (e.kind === 'signedout') state.connected = false;
        else state.bad = navigator.onLine === false ? 'Offline. Your changes will sync later.' : e.kind === 'refused' ? 'Google Tasks refused that. Trying again soon.' : 'Couldn’t reach Google Tasks. Trying again soon.';
      }
      state.busy = false; draw(); if (again) soon(300);
    }
    function soon(ms) { clearTimeout(t1); t1 = setTimeout(sync, ms || 900); }
    function changed(force) { keep(); draw(force); soon(); }
    function set(x, k, v) { if ((x[k] || '') === (v || '')) return false; x[k] = v; if (x.gid) (x.ch = x.ch || {})[k] = 1; return true; }
    function add(l, t, due, up) {
      var x = { id: newId(), l: l, t: t, due: due || '', done: false, up: up || '' };
      if (up) S.tasks.push(x); else S.tasks.unshift(x);
      return x;
    }
    // to another list, or another place in this one; its subtasks go with it
    function shift(x, l, up, before) {
      var fam = [x].concat(S.tasks.filter(function (y) { return y.up === x.id; })), stamp = newId();
      if (l !== x.l) fam.forEach(function (y) { y.l = l; y.mv = stamp; });
      x.up = up || ''; x.mv = stamp;
      S.tasks = S.tasks.filter(function (y) { return fam.indexOf(y) < 0; });
      var i = before ? S.tasks.indexOf(find(before)) : -1;
      S.tasks.splice.apply(S.tasks, [i < 0 ? S.tasks.length : i, 0].concat(fam));
      fam.forEach(function (y) { if (!y.gid) delete y.mv; });
    }
    function remove(x) {
      var now = Date.now(); gone = [x].concat(kids(x.id)).map(function (y) { y.del = now; return y.id; });
      clearTimeout(t2);
      undo.innerHTML = '<span class="soft">Deleted “' + esc(x.t.length > 40 ? x.t.slice(0, 40) + '…' : x.t) + '”</span> <button type="button" class="tl-btn" data-a="undo">Undo</button>';
      t2 = setTimeout(function () { undo.innerHTML = ''; if (!S.conn) { drop(function (y) { return y.del; }); keep(); } sync(); }, UNDO + 200);
    }
    function shut() {   // close the open task; leaving a box saves it
      if (!open) return;
      if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
      open = null;
    }
    function colOf(n) { var c = n.closest('.td-col'); return c && c.getAttribute('data-col'); }
    function openTask(id, focus) {
      shut(); open = id; draw(true); var i = $(focus || '.td-et', wrap); if (!i) return;
      i.closest('.td-open').scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (focus || !matchMedia('(hover: none)').matches) { i.focus({ preventScroll: true }); if (i.setSelectionRange) i.setSelectionRange(i.value.length, i.value.length); }
    }

    // ---------------------------------------------------------------- typing and pressing
    function hint(i) { var d = !i.noDate && dated(i.value); put(i.parentNode.querySelector('.td-hint'), d ? 'Due ' + esc(day(d[1])) + ' <button type="button" class="tl-word" data-a="nodate">Not a date</button>' : ''); return d; }
    function addFrom(i, lines) {
      var c = colOf(i), day0 = S.view === 'date' ? (c === 'today' ? plus(0) : c === 'tom' ? plus(1) : '') : '', l = S.view === 'date' ? shown()[0].id : c;
      (lines || [i.value]).map(function (t) { return t.trim(); }).filter(Boolean).reverse().forEach(function (t) {
        var d = !i.noDate && dated(t); add(l, (d ? d[0] : t).slice(0, 1000), d ? d[1] : day0);
      });
      i.value = ''; i.noDate = false; hint(i); cols[c].lastElementChild.scrollTop = 0; changed();
    }
    root.addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target, i = f.querySelector('input'), v = i.value.trim();
      if (f.classList.contains('td-add')) { if (v) addFrom(i); }
      if (f.classList.contains('td-addl') && v) { S.lists.push({ id: newId(), t: v }); i.value = ''; changed(); last.scrollIntoView({ block: 'nearest', inline: 'end' }); }
      if (f.classList.contains('td-adds') && v) { var x = find(open), d = dated(v); if (x) { add(x.l, d ? d[0] : v, d ? d[1] : '', x.id); keep(); openTask(x.id, '.td-sub'); soon(); } }
      if (f.classList.contains('td-name')) i.blur();
    });
    root.addEventListener('paste', function (e) {   // several lines are several tasks
      if (!e.target.classList.contains('td-new')) return;
      var ls = ((e.clipboardData && e.clipboardData.getData('text')) || '').split(/\r?\n/).map(function (s) { return s.replace(/^\s*(?:[-*•]|\d+[.)]|\[[ x]?\])\s+/i, '').trim(); }).filter(Boolean);
      if (ls.length < 2) return;
      e.preventDefault(); addFrom(e.target, ls.slice(0, 200));
    });
    root.addEventListener('input', function (e) {
      if (e.target.classList.contains('td-find')) { look = e.target.value.trim().toLowerCase(); draw(); }
      if (e.target.classList.contains('td-new')) { if (!e.target.value) e.target.noDate = false; hint(e.target); }
    });
    root.addEventListener('focusout', function (e) {
      if (!e.target.classList.contains('td-ln')) return;
      var l = list(naming), v = e.target.value.trim(); naming = null;
      if (l && v && v !== l.t) { l.t = v; if (l.gid) l.ch = 1; delete l.base; }
      changed();
    });
    root.addEventListener('keydown', function (e) {
      var c = e.target.classList;
      if (e.key === 'Escape') {
        if (c.contains('td-ln')) { var l = list(naming); if (l) e.target.value = l.t; e.target.blur(); }
        else if (open) { shut(); draw(); }
        else if (menu) { menu = null; draw(); }
      }
      if (e.key === 'Enter' && c.contains('td-et')) { e.preventDefault(); shut(); draw(); }
    });
    T.onSeg(root, function (n, v) { shut(); S.view = v; menu = null; keep(); draw(); box.scrollLeft = 0; });
    root.addEventListener('change', function (e) {
      var c = e.target.classList, li = e.target.closest('li'), x = li && find(li.getAttribute('data-id')); if (!x) return;
      if (c.contains('td-c')) {
        var was = kids(x.id);
        set(x, 'done', e.target.checked); if (x.done) was.forEach(function (y) { set(y, 'done', true); });
        return changed();
      }
      if (c.contains('td-et') && e.target.value.trim()) set(x, 't', e.target.value.trim());
      if (c.contains('td-ed')) set(x, 'due', e.target.value);
      if (c.contains('td-en')) set(x, 'notes', e.target.value.trim());
      if (c.contains('td-el')) { var to = S.tasks.filter(function (y) { return y.l === e.target.value; })[0]; shift(x, e.target.value, '', to && to.id); open = null; }
      changed();
    });
    root.addEventListener('click', function (e) {
      if (Date.now() - dragged < 300) { e.preventDefault(); return; }
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.getAttribute('data-a'), li = b.closest('li'), x = li && find(li.getAttribute('data-id')), l = !li && list(colOf(b) || ''), s, i, j;
      if (a === 'open' && x) openTask(x.id);
      if (a === 'close') { shut(); draw(); }
      if (a === 'due' && x) { $('.td-ed', li).value = b.getAttribute('data-v'); set(x, 'due', b.getAttribute('data-v')); changed(); }
      if (a === 'del' && x) { open = null; remove(x); changed(); }
      if (a === 'undo') { S.tasks.forEach(function (y) { if (gone.indexOf(y.id) >= 0) delete y.del; }); clearTimeout(t2); undo.innerHTML = ''; changed(); }
      if (a === 'nodate') { i = $('.td-new', b.closest('form')); i.noDate = true; hint(i); i.focus(); }
      if (a === 'show') { l = list(b.getAttribute('data-v')); if (l) delete l.hide; changed(); }
      if (a === 'sync') { said = ''; sync(); }
      if (a === 'off') disconnect();
      if (!l) return;
      if (a === 'menu') { menu = menu === l.id ? null : l.id; draw(); }
      if (a === 'done') { l.open = !l.open; keep(); draw(); }
      if (a === 'clear') { if (S.conn) S.tasks.forEach(function (z) { if (z.l === l.id && z.done) z.clr = 1; }); else drop(function (z) { return z.l === l.id && z.done; }); changed(); }
      if (a === 'rename') { naming = l.id; menu = null; draw(); i = $('.td-ln', wrap); i.focus(); i.select(); }
      if (a === 'sort') { l.sort = !l.sort; menu = null; keep(); draw(); }
      if (a === 'hide') { l.hide = 1; menu = null; keep(); draw(); }
      if (a === 'left' || a === 'right') {
        s = shown(); i = S.lists.indexOf(l); j = S.lists.indexOf(s[s.indexOf(l) + (a === 'left' ? -1 : 1)]);
        if (j >= 0) { S.lists[i] = S.lists[j]; S.lists[j] = l; keep(); draw(); cols[l.id].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
      }
      if (a === 'dell') {
        j = S.tasks.filter(function (z) { return z.l === l.id && live(z); }).length;
        if (!confirm('Delete “' + l.t + '”' + (j ? ' and the ' + (j === 1 ? 'task' : j + ' tasks') + ' in it' : '') + '?' + (l.gid ? ' It’s deleted from Google Tasks too.' : ''))) return;
        menu = null;
        if (l.gid) l.del = 1; else { S.lists = S.lists.filter(function (z) { return z !== l; }); drop(function (z) { return z.l === l.id; }); }
        changed();
      }
    });
    async function disconnect() {
      if (!confirm('Disconnect Google Tasks? Your tasks stay in Google Tasks and are removed from here.')) return;
      S.tasks.forEach(function (z) { if (z.del) z.del = 1; }); keep();
      await sync(); while (state.busy) await new Promise(function (r) { setTimeout(r, 300); });
      if (state.bad && S.tasks.some(function (z) { return z.del || !z.gid || z.ch || z.mv; }) && !confirm('Some changes haven’t reached Google Tasks and will be lost. Disconnect anyway?')) return;
      try { if (!(await fetch(AUTH + 'off', { method: 'POST' })).ok) throw err('down'); } catch (e) { T.toast('Couldn’t disconnect. Try again.'); return; }
      state.connected = false; tok = null; S = fresh(); keep(); said = 'Disconnected.'; draw();
    }

    // ---------------------------------------------------------------- dragging: a mouse straight away, a finger after a hold
    var press = null;
    function over(px, py) {
      drag.ghost.style.transform = 'translate(' + (px - drag.dx) + 'px,' + (py - drag.dy) + 'px)';
      $$('.td-over', wrap).forEach(function (n) { n.classList.remove('td-over'); });
      drag.mark.remove(); drag.to = null;
      var n = document.elementFromPoint(px, py), c = n && n.closest('.td-col[data-col]'); if (!c || !wrap.contains(c)) return;
      var id = c.getAttribute('data-col'), ul = $('.td-l:not(.td-dl)', c), l = list(id);
      if (S.view === 'date') { if (id === 'today' || id === 'tom' || id === 'none') { c.classList.add('td-over'); drag.to = { due: id === 'today' ? plus(0) : id === 'tom' ? plus(1) : '' }; } return; }
      if (l.sort) { c.classList.add('td-over'); drag.to = { l: id, up: '', before: '' }; return; }
      var rows = $$('li', ul).filter(function (r) { return !r.classList.contains('td-lift'); }), i = 0;
      while (i < rows.length) { var r = rows[i].getBoundingClientRect(); if (py < r.top + r.height / 2) break; i++; }
      var next = rows[i] && find(rows[i].getAttribute('data-id')), prev = rows[i - 1] && find(rows[i - 1].getAttribute('data-id')), up = '';
      if (next && under(next) && !drag.kids) up = next.up;                                  // among another task's subtasks
      else if (!next || !under(next)) { if (prev && drag.x.up && prev.id !== drag.x.up && prev.up === drag.x.up) up = drag.x.up; }   // still last of its own
      else { while (next && under(next)) next = rows[++i] && find(rows[i].getAttribute('data-id')); }
      drag.mark.classList.toggle('td-under', !!up); ul.insertBefore(drag.mark, rows[i] || null);
      drag.to = { l: id, up: up, before: next ? next.id : '' };
    }
    function lift() {
      var p = press, r = p.li.getBoundingClientRect(); clearTimeout(p.t); shut();
      drag = { id: p.id, x: find(p.id), kids: kids(p.id).length, dx: p.x - r.left, dy: p.y - r.top, ghost: p.li.cloneNode(true), mark: T.el('<li class="td-mark" aria-hidden="true"></li>'), px: p.x, py: p.y };
      if (!drag.x) { drag = null; press = null; return; }
      drag.ghost.className += ' td-ghost'; drag.ghost.style.width = r.width + 'px'; root.appendChild(drag.ghost);
      p.li.classList.add('td-lift'); kids(p.id).forEach(function (k) { var n = $('li[data-id="' + k.id + '"]', wrap); if (n) n.classList.add('td-lift'); });
      document.documentElement.classList.add('td-dragging');
      drag.iv = setInterval(function () {   // near an edge, scroll
        var b = box.getBoundingClientRect(), n = document.elementFromPoint(drag.px, drag.py), body = n && n.closest('.td-body'), m = 0;
        if (drag.px > b.right - 40) { box.scrollLeft += 12; m = 1; } else if (drag.px < b.left + 40) { box.scrollLeft -= 12; m = 1; }
        [box, body].forEach(function (s) { if (!s) return; var q = s.getBoundingClientRect(); if (drag.py > q.bottom - 36) { s.scrollTop += 9; m = 1; } else if (drag.py < q.top + 36) { s.scrollTop -= 9; m = 1; } });
        if (m) over(drag.px, drag.py);
      }, 16);
      over(p.x, p.y);
    }
    function let_go(ok) {
      clearTimeout(press && press.t); press = null; if (!drag) return;
      var d = drag, x = find(d.id), to = d.to; clearInterval(d.iv); d.ghost.remove(); d.mark.remove(); drag = null; dragged = Date.now();
      document.documentElement.classList.remove('td-dragging');
      $$('.td-over, .td-lift', wrap).forEach(function (n) { n.classList.remove('td-over', 'td-lift'); });
      if (ok && to && x) {
        if (to.due !== undefined) set(x, 'due', to.due);
        else if (list(to.l) && !(list(to.l).sort && to.l === x.l)) {
          var sib = S.tasks.filter(function (y) { return y.l === x.l && live(y) && !y.done && (y.up || '') === (x.up || ''); }), nx = sib[sib.indexOf(x) + 1];
          if (to.l !== x.l || to.up !== (x.up || '') || (to.before || '') !== (nx ? nx.id : '')) shift(x, to.l, to.up, to.before);
        }
        changed();
      } else draw();
      if (again) soon(300);
    }
    function down(e) {
      var li = e.target.closest('.td-r'); if (e.button || press || drag || !li || li.classList.contains('td-done') || e.target.closest('.td-c, .td-x')) return;
      press = { li: li, id: li.getAttribute('data-id'), x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', p: e.pointerId };
      if (press.touch) press.t = setTimeout(lift, 350);
    }
    function moved(e) {
      if (!press || e.pointerId !== press.p) return;
      if (!drag) {
        var far = Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y);
        if (press.touch) { if (far > 10) { clearTimeout(press.t); press = null; } return; }
        if (far < 6) return; if (!press.li.isConnected) { press = null; return; } lift(); if (!drag) return;
      }
      drag.px = e.clientX; drag.py = e.clientY; over(e.clientX, e.clientY);
    }
    function up() { let_go(true); } function cancel() { let_go(false); }
    function hold(e) { if (drag) e.preventDefault(); }
    function esckey(e) { if (e.key === 'Escape' && drag) { e.stopPropagation(); let_go(false); } }
    wrap.addEventListener('pointerdown', down); wrap.addEventListener('dragstart', function (e) { e.preventDefault(); });
    wrap.addEventListener('touchmove', hold, { passive: false }); wrap.addEventListener('contextmenu', function (e) { if (drag || (press && press.touch)) e.preventDefault(); });
    window.addEventListener('pointermove', moved); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel); window.addEventListener('keydown', esckey, true);

    // ---------------------------------------------------------------- coming and going
    function seen() { if (!document.hidden) { draw(); sync(); } }
    function other(e) { if (e.key && /^jbr-tools:todo/.test(e.key) && !drag) { read(); draw(); } }
    document.addEventListener('visibilitychange', seen); window.addEventListener('online', seen); window.addEventListener('storage', other);
    var iv = setInterval(function () { if (!document.hidden) sync(); }, 60000);
    if (!S.conn) { drop(function (x) { return x.del; }); keep(); }   // deleted last time: too late to undo
    draw();
    if (!matchMedia('(hover: none)').matches) { var first = $('.td-new', wrap); if (first) first.focus({ preventScroll: true }); }
    fetch(AUTH + 'status').then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return S.conn ? { on: true, connected: true } : {}; }).then(function (j) {
      state.on = !!j.on; state.connected = !!j.connected; draw(); sync();
    });
    return function () {
      let_go(false); dead = true; clearTimeout(t1); clearTimeout(t2); clearInterval(iv);
      document.removeEventListener('visibilitychange', seen); window.removeEventListener('online', seen); window.removeEventListener('storage', other);
      window.removeEventListener('pointermove', moved); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('keydown', esckey, true);
    };
  } });
})(window.JBR_TOOLS);
