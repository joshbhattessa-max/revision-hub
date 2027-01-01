/* Plain index: the frame every page of JB Revision stands in (the main site and each subject site use the same file).
   Black on white, one typeface. The large column is the one you are choosing in; what you chose on the way stands small
   at its left, and whatever no longer fits becomes the path at the top. Styles: plain.css. */
window.JBR_PLAIN = (function () {
  'use strict';
  var root = document.documentElement;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function phone() { return window.innerWidth < 760; }
  function calm() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function plural(n, w) { return Number(n).toLocaleString('en-GB') + ' ' + w + (n === 1 ? '' : 's'); }

  // JB Revision logo (heavy JBR running past a ring that breaks where the letters cross it); colours come from plain.css
  var LOGO = '<svg class="jbr" viewBox="0 0 248 248" aria-hidden="true"><defs><mask id="jbr-ring-gap" maskUnits="userSpaceOnUse" x="0" y="0" width="248" height="248"><rect width="248" height="248" fill="#fff"/><g transform="translate(26.00 164.25) scale(0.05402 -0.05402)" fill="#000" stroke="#000" stroke-width="222" stroke-linejoin="round"><path transform="translate(-45 0)" d="M573 -24Q319 -24 182.0 105.0Q45 234 45 474V592H429V470Q429 398 464.37254901960785 359.0Q499.7450980392157 320 566 320Q631.6929133858267 320 667.3464566929133 359.0Q703 398 703 470V1490H1119V462.3348982785603Q1119 228 977.5 102.0Q836 -24 573 -24Z"/><path transform="translate(1034 0)" d="M80 0V1490H726Q896 1490 1012.0 1442.0Q1128 1394 1187.0 1310.5Q1246 1227 1246 1118Q1246 1032 1210.0 962.5Q1174 893 1109.5 847.5Q1045 802 958 785V783Q1054 780 1130.5 733.5Q1207 687 1251.5 607.0Q1296 527 1296 422Q1296 300 1235.0 204.5Q1174 109 1059.0 54.5Q944 0 782 0ZM484 312H704Q780 312 825.0 352.0Q870 392 870 459Q870 504 849.5 537.0Q829 570 792.0 588.0Q755 606 704 606H484ZM484 900H679Q725 900 759.0 917.0Q793 934 811.5 965.5Q830 997 830 1039Q830 1102 789.0 1140.0Q748 1178 679 1178H484Z"/><path transform="translate(2290 0)" d="M80 0V1490H713Q891 1490 1021.0 1426.5Q1151 1363 1221.5 1246.5Q1292 1130 1292 970Q1292 815 1218.5 702.0Q1145 589 1010.5 527.5Q876 466 691 466H336V788H682Q745 788 790.5 811.0Q836 834 861.0 875.0Q886 916 886 970Q886 1025 861.0 1065.5Q836 1106 790.5 1129.0Q745 1152 682 1152H496V0ZM905 0 581 676H1006L1338 0Z"/></g></mask></defs><circle cx="124" cy="124" r="92" fill="none" stroke-width="6.5" mask="url(#jbr-ring-gap)" class="jbr-ring"/><g class="jbr-ink"><g transform="translate(26.00 164.25) scale(0.05402 -0.05402)"><path transform="translate(-45 0)" d="M573 -24Q319 -24 182.0 105.0Q45 234 45 474V592H429V470Q429 398 464.37254901960785 359.0Q499.7450980392157 320 566 320Q631.6929133858267 320 667.3464566929133 359.0Q703 398 703 470V1490H1119V462.3348982785603Q1119 228 977.5 102.0Q836 -24 573 -24Z"/><path transform="translate(1034 0)" d="M80 0V1490H726Q896 1490 1012.0 1442.0Q1128 1394 1187.0 1310.5Q1246 1227 1246 1118Q1246 1032 1210.0 962.5Q1174 893 1109.5 847.5Q1045 802 958 785V783Q1054 780 1130.5 733.5Q1207 687 1251.5 607.0Q1296 527 1296 422Q1296 300 1235.0 204.5Q1174 109 1059.0 54.5Q944 0 782 0ZM484 312H704Q780 312 825.0 352.0Q870 392 870 459Q870 504 849.5 537.0Q829 570 792.0 588.0Q755 606 704 606H484ZM484 900H679Q725 900 759.0 917.0Q793 934 811.5 965.5Q830 997 830 1039Q830 1102 789.0 1140.0Q748 1178 679 1178H484Z"/><path transform="translate(2290 0)" d="M80 0V1490H713Q891 1490 1021.0 1426.5Q1151 1363 1221.5 1246.5Q1292 1130 1292 970Q1292 815 1218.5 702.0Q1145 589 1010.5 527.5Q876 466 691 466H336V788H682Q745 788 790.5 811.0Q836 834 861.0 875.0Q886 916 886 970Q886 1025 861.0 1065.5Q836 1106 790.5 1129.0Q745 1152 682 1152H496V0ZM905 0 581 676H1006L1338 0Z"/></g></g></svg>';

  // ------------------------------------------------------------------ what a column is made of
  // one entry: {t: text, v: small note after it, href, on, x: more attributes}; {g: heading}
  function row(r) {
    if (r.g != null) return '<h2 class="g">' + esc(r.g) + '</h2>';
    var inner = '<span class="t" data-f="' + esc(r.f || r.t) + '">' + esc(r.t) + '</span>' + (r.v != null && r.v !== '' ? ' <span class="v">' + esc(r.v) + '</span>' : '');
    var x = ' class="row' + (r.c ? ' ' + r.c : '') + (r.href ? '' : ' flat') + '"' + (r.on ? ' aria-current="true"' : '') + (r.st ? ' style="' + r.st + '"' : '') + (r.x ? ' ' + r.x : '');
    return r.href ? '<a' + x + ' href="' + esc(r.href) + '">' + inner + '</a>' : '<div' + x + '>' + inner + '</div>';
  }
  function rows(l) { return l.map(row).join(''); }

  var SECTIONS = [['questions', 'Questions', 'questions'], ['mock', 'Mock papers', 'mock'], ['papers', 'Past papers', 'papers'],
    ['spec', 'Specification', 'spec'], ['analysis', 'What comes up', 'analysis']];
  // the five parts of a subject; base is '' on the subject's own site and '/chemistry/' from the main one
  function sections(base, on) { return SECTIONS.map(function (s) { return { t: s[1], href: (base || '') + '#/' + s[2], on: s[0] === on }; }); }

  // ------------------------------------------------------------------ the frame
  /* o.app     where the page goes
     o.cols    small columns, left to right: [{rows, name, crumb}], one for each level chosen on the way; the ones that
               don't fit fold up into the path (fold)
     o.path    [{t, href}] shown whatever the width; the last one is the way back on a phone
     o.main    elements of the large column; o.mainCls its size
     o.side    an element at its right
     o.foot    an element fixed at the bottom
     o.work    true for a page that takes the whole width (a question, a paper)
     o.tool    html after the page's name in the path (a question's Open on phone)
     o.site    html at the right of the header, o.foots the footer's html
     o.root    the first step of the path, {t, href} (All subjects unless said) */
  // a page that has just opened under a resting pointer lights nothing up until the pointer moves
  var ROOT = document.documentElement;
  document.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) ROOT.classList.remove('still'); }, true);
  if (window.matchMedia && matchMedia('(hover: none)').matches) ROOT.classList.add('still');
  function frame(o) {
    ROOT.classList.add('still');
    var cols = o.work ? [] : o.cols || [], path = o.path || [], n = cols.length;
    var mv = moving(o), old = mv ? snap() : carry || carried(), ghost = mv ? lift() : null;
    carry = mv ? null : old;
    var crumbs = (o.home ? '' : crumb(o.root || { t: 'All subjects', href: o.all || '/' }, 'x-all')) +
      cols.map(function (c, i) { return c.crumb ? crumb(c.crumb, 'xs" data-c="' + i) : ''; }).join('') + path.map(function (p) { return crumb(p, 'x-keep'); }).join('');
    var up = path[path.length - 1] || (cols.length && cols[n - 1].crumb) || (o.home ? null : o.root || { t: 'All subjects', href: o.all || '/' });
    if (o.up) up = o.up;
    var pg = el('<div class="pl' + (o.home ? ' pl-home' : '') + (o.work ? ' pl-work' : '') + (o.foot ? ' has-foot' : '') + '">' +
      '<header id="top"><a id="logo" href="/" aria-label="JB Revision: all subjects">' + LOGO + '</a>' +
      '<nav id="path" class="n' + n + '" aria-label="Where you are">' + crumbs +
      (up ? '<a class="step x-up" href="' + esc(up.href) + '"><i aria-hidden="true">←</i><span class="t">' + esc(up.t) + '</span></a>' : '') +
      (o.work && o.name ? '<span class="step x-now" aria-current="page"><span class="t">' + esc(o.name) + '</span></span>' : '') + (o.tool || '') + '</nav>' +
      '<nav id="site" aria-label="Your study">' + (o.site || SITE_LINKS) + '</nav></header>' +
      (o.notice || '') +
      '<div id="page" class="cols n' + n + '" tabindex="-1"></div>' +
      '<footer class="pl-foot">' + (o.foots === ' ' ? '' : PHONE) + (o.foots || FOOT) + '</footer></div>');
    var page = $('#page', pg);
    cols.forEach(function (c, i) {
      page.appendChild(el('<nav class="col sm c' + i + (c.cls ? ' ' + c.cls : '') + '" aria-label="' + esc(c.name || '') + '">' + rows(c.rows) + '</nav>'));
    });
    var main = document.createElement('main');
    main.className = 'col main ' + (o.mainCls || '');
    if (o.name && !o.home && !o.work && !o.ownTitle) main.appendChild(el('<h1 class="now">' + esc(o.name) + '</h1>'));
    (o.main || []).forEach(function (e) { if (e) main.appendChild(e); });
    page.appendChild(main);
    if (o.side) { o.side.classList.add('col', 'side'); page.appendChild(o.side); }
    if (o.foot) { o.foot.id = 'foot'; pg.appendChild(o.foot); }
    o.app.innerHTML = '';
    o.app.appendChild(pg);
    fold(pg);
    $$('.sm', page).forEach(function (c) {   // a long small column opens on the entry you are in
      var r = $('.row[aria-current]', c);
      if (r && c.scrollHeight > c.clientHeight + 1) c.scrollTop = Math.max(0, r.offsetTop - c.clientHeight / 3);
    });
    fitNames();
    // the app scrolls to where the new page should be before anything is painted, so the move is worked out after that
    if (old) Promise.resolve().then(function () { play(old, ghost, pg); });
    return pg;
  }
  /* as many small columns as the width holds stand at the left of the large one; the oldest ones fold up into the path,
     where each is the name you chose in it. The last column's name is the large column's own title, so it isn't repeated. */
  function holds() { var w = window.innerWidth; return w < 960 ? 0 : w < 1240 ? 1 : w < 1700 ? 2 : w < 2200 ? 3 : 4; }
  function fold(pg) {
    pg = pg || $('.pl'); if (!pg) return;
    var cs = $$('#page > .sm', pg), n = cs.length, k = Math.min(n, holds()), titled = !!$('.main > h1.now', pg);
    cs.forEach(function (c, i) { c.classList.toggle('fold', i < n - k); });
    $$('#path .xs', pg).forEach(function (x) {
      var i = +x.getAttribute('data-c');
      x.classList.toggle('unfold', i < n - k && !(i === n - 1 && titled));
    });
    var path = $('#path', pg); if (path) path.scrollLeft = path.scrollWidth;   // a long path on a phone shows its end
  }
  var refit = 0;
  window.addEventListener('resize', function () { cancelAnimationFrame(refit); refit = requestAnimationFrame(function () { fold(); }); });
  function crumb(c, cls) { return '<a class="step ' + cls + '" href="' + esc(c.href) + '"><span class="t" data-f="' + esc(c.t) + '">' + esc(c.t) + '</span></a>'; }
  var SITE_LINKS = '<a class="step" href="/progress">Progress</a><a class="step" href="/settings">Settings</a>';
  var FOOT = '<a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="#" data-cookie-settings>Cookie settings</a>';

  // the page you're on, as a QR code for your phone's camera: the main site's phone.js, fetched when it's first pressed.
  // plain.css hides the word on phones and tablets
  var PHONE = '<button type="button" data-phone="page">Open on phone</button>', phoning = null;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-phone]');
    if (!b) return;
    phoning = phoning || new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = '/phone.js?v=1'; s.onload = ok; s.onerror = function () { s.remove(); phoning = null; fail(); };
      document.head.appendChild(s);
    });
    phoning.then(function () { window.JBR_PHONE.open(b.getAttribute('data-phone')); }, function () {
      b.textContent = 'Couldn\'t load, try again';
      setTimeout(function () { b.textContent = 'Open on phone'; }, 3000);
    });
  });

  // ------------------------------------------------------------------ the move
  // a name keeps its identity as it shrinks, grows or goes up into the path; everything else fades
  var EASE = 'cubic-bezier(.45,0,.1,1)', TIME = 460, last = null;
  function moving(o) { var key = o.key || '', was = last; last = key; return was !== null && was !== key && !calm() && !!document.body.animate; }
  function where(e) {
    var r = e.getClientRects();
    return r.length ? { x: r[0].left, y: r[0].top, h: r[0].height, b: r[r.length - 1].bottom, lines: r.length, ls: (parseFloat(getComputedStyle(e).letterSpacing) || 0) / parseFloat(getComputedStyle(e).fontSize) } : null;
  }
  function snap() {
    var m = {};
    $$('.pl [data-f]').forEach(function (e) { var w = where(e), k = e.getAttribute('data-f'); if (w && !m[k] && w.b > 0 && w.y < innerHeight) m[k] = w; });
    return m;
  }
  function lift() {
    var p = $('.pl:not(.pl-work) #page'); if (!p) return null;
    var g = document.createElement('div'), b = p.getBoundingClientRect(), c = p.cloneNode(true);
    g.className = 'pl-ghost'; g.setAttribute('aria-hidden', 'true'); g.inert = true;
    $$('[id]', c).concat([c]).forEach(function (x) { x.removeAttribute('id'); });
    c.classList.add('pg'); c.style.cssText = 'position:absolute;left:' + b.left + 'px;top:' + b.top + 'px;width:' + b.width + 'px';
    var from = $$('.sm', p); $$('.sm', c).forEach(function (s, i) { s.dataset.st = from[i].scrollTop; });
    g.appendChild(c);
    return g;
  }
  // a page that has to draw itself again just after it opened (its saved work arrived) waits until the move is over,
  // so the move isn't cut short halfway
  var still = 0;
  function settled(fn) { var w = still - performance.now(); if (w > 0) setTimeout(fn, w); else fn(); }
  function play(old, ghost, pg) {
    if (!pg.isConnected) return;
    if (old === carry) carry = null;
    still = performance.now() + TIME + 250;
    var flown = {};
    $$('[data-f]', pg).map(function (e) { return { e: e, w: where(e), k: e.getAttribute('data-f') }; }).forEach(function (x) {
      var o = old[x.k], w = x.w, e = x.e;
      if (!w || !o || flown[x.k] || w.b < 0 || w.y > innerHeight) return;
      flown[x.k] = 1;
      var s = o.h / w.h, dx = o.x - w.x, dy = o.y - w.y;
      if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(s - 1) < .01) return;
      if (o.lines !== w.lines) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 150, fill: 'backwards' }); return; }
      var col = e.closest('.sm'); if (col) { col.classList.add('fly'); setTimeout(function () { col.classList.remove('fly'); }, TIME + 20); }
      e.style.display = 'inline-block'; e.style.transformOrigin = '0 0';
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')', letterSpacing: o.ls + 'em' }, { transform: 'none', letterSpacing: w.ls + 'em' }], { duration: TIME, easing: EASE })
        .onfinish = function () { e.style.display = e.style.transformOrigin = ''; };
    });
    $$('.main > *, .side, #foot > *, .sm .row, #path .step', pg).forEach(function (e) {
      if ($$('[data-f]', e).some(function (f) { return flown[f.getAttribute('data-f')]; })) {
        // rows that are new beside ones that moved still fade in
        $$('.row, .g', e).forEach(function (r) { var f = $('[data-f]', r); if (!f || !flown[f.getAttribute('data-f')]) fade(r); });
        return;
      }
      if (e.getBoundingClientRect().top < innerHeight) fade(e);
    });
    function fade(e) { e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: 170, fill: 'backwards' }); }
    if (!ghost) return;
    $$('[data-f]', ghost).forEach(function (e) { if (flown[e.getAttribute('data-f')]) e.style.visibility = 'hidden'; });
    document.body.appendChild(ghost);
    $$('.sm', ghost).forEach(function (s) { s.scrollTop = +s.dataset.st; });
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).onfinish = function () { ghost.remove(); };
  }

  // across a page change (the main site into a subject's site, or back): where the names stood is kept for a moment,
  // and the new page's first view moves them on from there, as it would within one page
  // (kept until a view is actually shown with it: a page often draws itself twice as it opens)
  var CARRY = 'jbr-move', carry = null;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname && u.search === location.search) return;
    try { sessionStorage.setItem(CARRY, JSON.stringify({ t: Date.now(), to: u.pathname, m: snap() })); } catch (x) { /* storage blocked */ }
  });
  function carried() {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem(CARRY)); sessionStorage.removeItem(CARRY); } catch (x) { /* storage blocked */ }
    function bare(p) { return String(p).replace(/(\/index)?(\.html)?\/?$/, ''); }
    if (!c || !c.m || Date.now() - c.t > 5000 || bare(c.to) !== bare(location.pathname) || calm() || !document.body.animate) return null;
    return c.m;
  }

  // a page the browser built ahead of the click: the names move on from where they stood when it's shown
  if (document.prerendering) document.addEventListener('prerenderingchange', function () {
    var pg = $('.pl'), old = pg && carried();   // (clicked before it had drawn: its first view does this itself)
    if (old) play(old, null, pg);
  }, { once: true });

  // ------------------------------------------------------------------ home: the names in one running paragraph
  // a little smaller than the largest that would fit the window
  function fitNames() {
    var p = $('.main.names .body'); if (!p) return;
    // the names, the header and the footer all have to be in view at once, so the page never scrolls
    var ft = $('.pl-foot'), H = window.innerHeight - p.getBoundingClientRect().top - window.scrollY - (ft ? ft.offsetHeight : 0) - (phone() ? 6 : 16), ls = $$('.row', p), a = 12, b = 260;
    p.style.lineHeight = '';
    for (var i = 0; i < 12; i++) {
      var m = (a + b) / 2; p.style.fontSize = m + 'px';
      if (p.offsetHeight <= H && ls.every(function (x) { return x.offsetWidth <= p.clientWidth + 1; })) a = m; else b = m;
    }
    a = Math.floor(a * (phone() ? .72 : .66) * 2) / 2; p.style.fontSize = a + 'px';
    var lines = Math.round(p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight));
    p.style.lineHeight = Math.floor(Math.min(Math.max(phone() ? 44 : 0, a * 1.2), H / lines) * 2) / 2 + 'px';
  }
  window.addEventListener('resize', fitNames);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitNames);

  // ------------------------------------------------------------------ the mark scheme at the side of the question
  // o.q the question, o.ms its mark scheme, o.aside the marks. Beside each other on a computer; on a phone they are two
  // pages of a strip you swipe across
  function duo(o) {
    var box = el('<div class="part"><div class="duo"></div></div>'), strip = box.firstChild, open = false;
    o.q.classList.add('q'); o.ms.classList.add('ms'); o.ms.hidden = true;
    strip.appendChild(o.q); strip.appendChild(o.ms);
    if (o.aside) box.appendChild(o.aside);
    function fit() {
      if (!phone() || !open) { strip.style.height = ''; return; }
      var at = strip.scrollLeft > strip.clientWidth / 2 ? o.ms : o.q;
      strip.style.height = at.offsetHeight + 'px';
      if (o.onside) o.onside(at === o.ms);
    }
    var t = 0;
    strip.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(fit, 80); }, { passive: true });
    if (window.ResizeObserver) { var ro = new ResizeObserver(fit); ro.observe(o.q); ro.observe(o.ms); }
    box.show = function (on, quick) {
      open = on; o.ms.hidden = !on; box.classList.toggle('split', on);
      if (on) $$('img[loading="lazy"]', o.ms).forEach(function (i) { i.loading = 'eager'; });
      if (phone()) { strip.scrollTo({ left: on ? strip.clientWidth : 0, behavior: quick || calm() ? 'auto' : 'smooth' }); }
      fit();
    };
    box.showing = function () { return open && (!phone() || strip.scrollLeft > strip.clientWidth / 2); };
    return box;
  }

  // ------------------------------------------------------------------ the specification, in a window over the page
  // Drag it by its title, pull its corner. Choosing nothing means the whole subject.
  /* o.title, o.all (what "nothing chosen" covers), o.unit; o.areas [{id, name, topics: [{id, name, pts: [i]}]}]; o.points [[code, text]];
     o.counts; o.sel {i: true}, changed in place; o.lists {get, save(name), del(n), use(n)}; o.tell() after every change */
  var W = { at: null };
  function specWindow(o) {
    if ($('#win')) { $('#win').shut(); return; }
    var open = {}, q = '', full = false, note = '', by = {};
    o.areas.forEach(function (a) { by['a:' + a.id] = [].concat.apply([], a.topics.map(function (t) { by['t:' + t.id] = t.pts; return t.pts; })); });
    function real(l) { return l.filter(function (i) { return o.counts[i]; }); }
    function chosen(l) { return l.filter(function (i) { return o.sel[i]; }).length; }
    function state(l) { var r = real(l), k = chosen(r); return !k ? 'false' : k === r.length ? 'true' : 'mixed'; }
    function branch(v, name, lv, ids, inside, on) {
      var r = ids ? real(ids) : [], k = chosen(r);
      return '<div class="wn lv' + lv + '"><button type="button" class="wo" data-a="open" data-v="' + esc(v) + '" aria-expanded="' + !!on + '"><i class="wa" aria-hidden="true"></i><span>' + esc(name) + '</span></button>' +
        (k ? '<b>' + k + ' of ' + r.length + '</b>' : '') + (!ids ? '' : r.length ? '<button type="button" class="wt" role="checkbox" data-a="tick" data-v="' + esc(v) + '" aria-checked="' + state(ids) + '" aria-label="All of ' + esc(name) + '"><i class="box"></i></button>' : '<span class="soft">No questions yet</span>') +
        '</div>' + (on ? '<div class="wi">' + inside() + '</div>' : '');
    }
    // the points inside a spec point stand below it as a list of their own
    function words(s) {
      var l = String(s).split(/\s*•\s*/).filter(Boolean);
      return l.length < 2 || /^\s*•/.test(s) ? esc(s) : esc(l[0]) + '<span class="wu">' + l.slice(1).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</span>';
    }
    function point(i, text) {
      var p = o.points[i];
      return '<button type="button" class="wk" role="checkbox" data-a="tick" data-v="p:' + i + '" aria-checked="' + !!o.sel[i] + '"' + (o.counts[i] ? '' : ' disabled') + '>' + (p[0] ? '<span class="wc">' + esc(p[0]) + '</span>' : '') +
        '<span class="wp">' + words(text || p[1]) + (o.counts[i] ? '' : '<span class="none">No questions yet</span>') + '</span><i class="box"></i></button>';
    }
    function lists() {
      return (o.lists.get().map(function (x, n) {
        return '<p class="line"><button type="button" class="u" data-a="use" data-v="' + n + '">' + esc(x.name) + '</button><button type="button" class="u" data-a="del" data-v="' + n + '" aria-label="Delete the list ' + esc(x.name) + '">Delete</button></p>';
      }).join('') || '<p class="soft">None saved yet.</p>') +
        '<form class="keep"><label for="wln">Save this choice as</label><p class="line"><input id="wln" maxlength="40" autocomplete="off"><button class="u">Save</button></p><p role="alert">' + esc(note) + '</p></form>';
    }
    function tree() {
      var s = q.trim().toLowerCase(), any = false;
      function hit(t) { return String(t).toLowerCase().indexOf(s) >= 0; }
      var out = o.areas.map(function (a) {
        var ts = a.topics.map(function (t) { return [t, !s || hit(t.name) ? t.pts : t.pts.filter(function (i) { return hit(o.points[i][0] + ' ' + o.points[i][1]); })]; }).filter(function (x) { return x[1].length; });
        if (!ts.length) return '';
        any = true;
        return branch('a:' + a.id, a.name, 1, by['a:' + a.id], function () {
          return ts.map(function (x) {
            var t = x[0];
            // a topic that is one point of its own has nothing to open
            if (t.pts.length === 1 && !o.points[t.pts[0]][0]) return point(t.pts[0], t.name);
            return branch('t:' + t.id, t.name, 2, t.pts, function () { return x[1].map(function (i) { return point(i); }).join(''); }, s || open['t:' + t.id]);
          }).join('');
        }, s || open['a:' + a.id]);
      }).join('');
      return any ? out + (s ? '' : branch('lists', 'Saved lists', 1, null, lists, open.lists)) : '<p class="wz">Nothing matches that.</p>';
    }
    var w = el('<section id="win" role="dialog" aria-label="' + esc(o.title) + '"><header><h2>' + esc(o.title) + '</h2><button type="button" class="u pc" data-a="full"></button>' +
      '<button type="button" class="wx" data-a="close" aria-label="Close the specification"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="2"/></svg></button></header>' +
      '<div class="wf"><label class="sr" for="wq">Find a spec point</label><input id="wq" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(o.find) + '"><button type="button" class="u" data-a="all"></button></div>' +
      '<div class="wb"></div><footer><p class="ws" role="status"></p><button type="button" class="u" data-a="clear">Clear</button><button type="button" class="wd" data-a="close">Done</button></footer></section>');
    var wb = $('.wb', w);
    function draw(top) {
      var a = document.activeElement, f = a && w.contains(a) && a.dataset.a ? '[data-a="' + a.dataset.a + '"][data-v="' + CSS.escape(a.dataset.v || '') + '"]' : '', y = wb.scrollTop;
      wb.innerHTML = tree(); w.classList.toggle('full', full); wb.scrollTop = top ? 0 : y;
      var some = Object.keys(open).some(function (k) { return open[k]; }), all = $('[data-a=all]', w), n = chosen(o.points.map(function (p, i) { return i; }).filter(function (i) { return o.counts[i]; }));
      all.textContent = some ? 'Close all' : 'Open all'; all.hidden = !!q.trim();
      $('.ws', w).textContent = n ? plural(n, o.unit) + ' chosen' : 'Nothing chosen, so it covers ' + o.all;
      $('[data-a=clear]', w).disabled = !n; $('[data-a=full]', w).textContent = full ? 'Smaller' : 'Full size';
      if (f) { var e = $(f, w); if (e) e.focus({ preventScroll: true }); }
      var k = $('.keep', w);
      if (k) k.onsubmit = function (e) {
        e.preventDefault(); var name = $('#wln').value.trim();
        note = !name ? 'Give the list a name.' : !n ? 'Choose some first.' : 'Saved.';
        if (name && n) o.lists.save(name);
        draw(); note = '';
      };
    }
    function did() { draw(); o.tell(); }
    var acts = {
      tick: function (v) {
        var ids = v.charAt(0) === 'p' ? [+v.slice(2)] : by[v], all = real(ids).every(function (i) { return o.sel[i]; });
        ids.forEach(function (i) { if (all) delete o.sel[i]; else o.sel[i] = true; }); did();
      },
      open: function (v) { if (q.trim()) return; open[v] = !open[v]; draw(); },
      all: function () { if (Object.keys(open).some(function (k) { return open[k]; })) open = {}; else Object.keys(by).forEach(function (k) { open[k] = true; }); draw(true); },
      clear: function () { Object.keys(o.sel).forEach(function (i) { delete o.sel[i]; }); did(); },
      use: function (n) { o.lists.use(+n); did(); },
      del: function (n) { o.lists.del(+n); draw(); },
      full: function () { full = !full; draw(); },
      close: function () { w.shut(); }
    };
    w.shut = function () { w.remove(); page(false); if (o.shut) o.shut(); };
    function page(off) { var p = $('.pl'); if (p) p.inert = off; }
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (b) acts[b.dataset.a](b.dataset.v); });
    function place(x, y) {   // keep the title bar where it can be reached
      var r = w.getBoundingClientRect();
      x = Math.max(80 - r.width, Math.min(innerWidth - 80, x)); y = Math.max(0, Math.min(innerHeight - 48, y));
      w.style.left = x + 'px'; w.style.top = y + 'px'; W.at = [x, y];
    }
    w.place = function () { if (!phone() && W.at) place(W.at[0], W.at[1]); };
    document.body.appendChild(w); draw(true);
    if (phone()) { page(true); $('[data-a=close]', w).focus({ preventScroll: true }); }
    else { var at = W.at || [innerWidth - w.offsetWidth - 36, Math.max(70, (innerHeight - w.offsetHeight) / 2)]; place(at[0], at[1]); $('#wq').focus({ preventScroll: true }); }
    $('#wq').oninput = function (e) { q = e.target.value; draw(true); };
    // up and down move, right opens, left closes, Escape shuts it
    w.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.target.id === 'wq' && e.target.value) { e.target.value = ''; q = ''; draw(true); } else w.shut(); return; }
      if (!wb.contains(e.target) || e.target.tagName === 'INPUT') return;
      var l = $$('.wo,.wk:not(:disabled)', w), b = e.target.closest('.wn') ? $('.wo', e.target.closest('.wn')) : e.target.closest('.wk'), n = l.indexOf(b);
      if (n < 0) return;
      var ex = b.getAttribute('aria-expanded'), to = null;
      if (e.key === 'ArrowDown') to = l[n + 1]; else if (e.key === 'ArrowUp') to = l[n - 1];
      else if ((e.key === 'ArrowRight' && ex === 'false') || (e.key === 'ArrowLeft' && ex === 'true')) b.click(); else return;
      if (to) { to.focus(); to.scrollIntoView({ block: 'nearest' }); }
      e.preventDefault(); e.stopPropagation();
    });
    var h = $('header', w), d = null;
    h.onpointerdown = function (e) { if (e.target.closest('button') || phone() || full) return; var r = w.getBoundingClientRect(); d = [e.clientX - r.left, e.clientY - r.top]; h.setPointerCapture(e.pointerId); e.preventDefault(); };
    h.onpointermove = function (e) { if (d) place(e.clientX - d[0], e.clientY - d[1]); };
    h.onpointerup = h.onpointercancel = function () { d = null; };
    h.ondblclick = function (e) { if (!e.target.closest('button') && !phone()) acts.full(); };
  }
  window.addEventListener('resize', function () { var w = $('#win'); if (w) w.place(); });
  window.addEventListener('hashchange', function () { var w = $('#win'); if (w) w.shut(); });

  // ------------------------------------------------------------------ keys: up and down move through the large list
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !/^Arrow(Up|Down)$/.test(e.key) || $('#win')) return;
    var r = e.target.closest && e.target.closest('.main .row, .sm .row');
    if (!r) return;
    var l = $$('.row:not(.flat)', r.closest('.col')).filter(function (x) { return x.offsetParent; }), to = l[l.indexOf(r) + (e.key === 'ArrowDown' ? 1 : -1)];
    if (to) { e.preventDefault(); to.focus(); }
  });

  return { frame: frame, row: row, rows: rows, sections: sections, duo: duo, specWindow: specWindow, esc: esc, el: el, plural: plural, phone: phone, LOGO: LOGO, fitNames: fitNames, settled: settled };
})();
