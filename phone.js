/* "Open on phone" on every page of the main site and the subject sites (the word itself is in plain.js, and on a
   question's own page in app.js). This file is only fetched when it's pressed: it draws a QR code of the page you're on,
   in a small box, for your phone's camera. The code is made here in the browser, so the address goes nowhere else, and
   it holds the address only: the phone signs in for itself (login.js then carries on to the same page). */
window.JBR_PHONE = (function () {
  'use strict';

  // ---- the QR code: bytes, error correction level M (up to 15% can be hidden), versions 1 to 20 (666 letters)
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26],
    BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
  function raw(v) {   // how many bits version v has room for
    var n = (16 * v + 128) * v + 64;
    if (v > 1) { var a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; }
    return n;
  }
  function room(v) { return Math.floor(raw(v) / 8) - ECC[v] * BLOCKS[v]; }
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> i & 1) * x; } return z; }
  function divisor(n) {
    var r = [], root = 1, i, j;
    for (i = 0; i < n; i++) r.push(i === n - 1 ? 1 : 0);
    for (i = 0; i < n; i++) { for (j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); }
    return r;
  }
  function remainder(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= mul(c, f); }); });
    return r;
  }
  // the squares of the code, true for black; null if the text is too long
  function qr(text) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), v = 1, i, j, k;
    while (v <= 20 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > room(v) * 8) v++;
    if (v > 20) return null;
    var bits = [], cap = room(v) * 8;
    function put(val, len) { for (var b = len - 1; b >= 0; b--) bits.push(val >>> b & 1); }
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, cap - bits.length)); put(0, (8 - bits.length % 8) % 8);
    for (k = 0xEC; bits.length < cap; k ^= 0xEC ^ 0x11) put(k, 8);
    var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // split into blocks, each with its own correction bytes, then dealt out in turn
    var nb = BLOCKS[v], ec = ECC[v], total = Math.floor(raw(v) / 8), short = nb - total % nb, len = Math.floor(total / nb), div = divisor(ec), blocks = [], at = 0, all = [];
    for (i = 0; i < nb; i++) { var d = data.slice(at, at += len - ec + (i < short ? 0 : 1)); blocks.push([d, remainder(d, div)]); }
    for (i = 0; i <= len - ec; i++) blocks.forEach(function (b) { if (i < b[0].length) all.push(b[0][i]); });
    for (i = 0; i < ec; i++) blocks.forEach(function (b) { all.push(b[1][i]); });
    // the fixed marks
    var n = v * 4 + 17, m = [], fixed = [];
    for (i = 0; i < n; i++) { m.push(new Array(n).fill(false)); fixed.push(new Array(n).fill(false)); }
    function set(x, y, on) { m[y][x] = !!on; fixed[y][x] = true; }
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) {
      for (var y = -4; y <= 4; y++) for (var x = -4; x <= 4; x++) {
        var r = Math.max(Math.abs(x), Math.abs(y)), X = c[0] + x, Y = c[1] + y;
        if (X >= 0 && X < n && Y >= 0 && Y < n) set(X, Y, r !== 2 && r !== 4);
      }
    });
    if (v > 1) {
      var na = Math.floor(v / 7) + 2, step = Math.floor((v * 8 + na * 3 + 5) / (na * 4 - 4)) * 2, pos = [6];
      for (i = 0, k = n - 7; i < na - 1; i++, k -= step) pos.splice(1, 0, k);
      for (i = 0; i < na; i++) for (j = 0; j < na; j++) {
        if (i === 0 && j === 0 || i === 0 && j === na - 1 || i === na - 1 && j === 0) continue;
        for (var y = -2; y <= 2; y++) for (var x = -2; x <= 2; x++) set(pos[i] + x, pos[j] + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
      }
    }
    if (v > 6) {
      var rv = v; for (i = 0; i < 12; i++) rv = rv << 1 ^ (rv >>> 11) * 0x1F25;
      rv = v << 12 | rv;
      for (i = 0; i < 18; i++) { var a = n - 11 + i % 3, b = Math.floor(i / 3); set(a, b, rv >>> i & 1); set(b, a, rv >>> i & 1); }
    }
    function format(mask) {   // level M is 0 in the format bits
      var f = mask; for (var i = 0; i < 10; i++) f = f << 1 ^ (f >>> 9) * 0x537;
      f = (mask << 10 | f) ^ 0x5412;
      function bit(i) { return f >>> i & 1; }
      for (i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
      for (i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
      set(8, n - 8, true);
    }
    format(0);
    // the data, in its zigzag from the bottom right
    i = 0;
    for (var right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var up = 0; up < n; up++) for (j = 0; j < 2; j++) {
        var cx = right - j, cy = (right + 1 & 2) === 0 ? n - 1 - up : up;
        if (!fixed[cy][cx] && i < all.length * 8) { m[cy][cx] = !!(all[i >>> 3] >>> 7 - (i & 7) & 1); i++; }
      }
    }
    // of the eight patterns it can be laid over, the one a camera reads most easily
    var MASKS = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
    function lay(f) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!fixed[y][x] && f(x, y) === 0) m[y][x] = !m[y][x]; }
    function cost() {
      var c = 0, dark = 0, x, y;
      for (var way = 0; way < 2; way++) for (y = 0; y < n; y++) {
        var run = 0, was = null, s = '';
        for (x = 0; x < n; x++) {
          var on = way ? m[x][y] : m[y][x]; s += on ? 1 : 0;
          if (on === was) { run++; if (run === 5) c += 3; else if (run > 5) c++; } else { run = 1; was = on; }
        }
        for (x = 0; x + 11 <= n; x++) { var p = s.substr(x, 11); if (p === '10111010000' || p === '00001011101') c += 40; }
      }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        if (m[y][x]) dark++;
        if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) c += 3;
      }
      return c + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    }
    var best = 0, least = Infinity;
    MASKS.forEach(function (f, k) { lay(f); format(k); var c = cost(); if (c < least) { least = c; best = k; } lay(f); });
    lay(MASKS[best]); format(best);
    return m;
  }
  // always black on white with a white edge, dark theme or not: cameras need it
  function picture(m) {
    var n = m.length, d = '';
    m.forEach(function (r, y) { for (var x = 0; x < n; x++) if (r[x]) { var w = 1; while (r[x + w]) w++; d += 'M' + (x + 4) + ' ' + (y + 4) + 'h' + w + 'v1h-' + w + 'z'; x += w; } });
    return '<svg class="ph-qr" viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" role="img" aria-label="QR code for this page" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" d="' + d + '"/></svg>';
  }

  // ---- the box
  var CSS = '.ph-dlg{width:min(360px,calc(100vw - 32px));margin:auto;position:fixed;inset:0;height:fit-content;max-height:calc(100dvh - 24px);overflow:auto}' +
    '.ph-top{display:flex;align-items:center;justify-content:space-between;margin:-12px -12px 10px 0}.ph-top h2{font-size:var(--T);letter-spacing:-.022em}' +
    '.ph-x{flex:none;width:44px;height:44px;display:grid;place-items:center}.ph-x svg{display:block}:where(html:not(.still)) .ph-x:hover{background:var(--fg);color:var(--bg)}' +
    '.ph-qr{display:block;width:100%;max-width:min(312px,56dvh);height:auto;margin:0 auto}:root .ph-dlg p{margin:14px 0 0;color:var(--mid)}';
  function open(what) {
    var old = document.querySelector('.ph-dlg'); if (old) old.close();
    if (!document.getElementById('ph-css')) { var st = document.createElement('style'); st.id = 'ph-css'; st.textContent = CSS; document.head.appendChild(st); }
    var code = qr(location.href), d = document.createElement('dialog');
    d.className = 'ph-dlg'; d.setAttribute('aria-labelledby', 'ph-t');
    d.innerHTML = '<div class="ph-top"><h2 id="ph-t">Open on your phone</h2><button type="button" class="ph-x" aria-label="Close"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" stroke-width="2"/></svg></button></div>' +
      (code ? picture(code) + '<p>Point your phone\'s camera at the code to open this ' + (what === 'question' ? 'question' : 'page') + '. If it asks you to sign in, this opens once you have.</p>' : '<p>This page\'s address is too long for a code.</p>');
    function shut() { d.close(); }
    d.addEventListener('close', function () { window.removeEventListener('hashchange', shut); d.remove(); });
    d.addEventListener('click', function (e) { if (e.target === d) shut(); });   // a click outside the box
    d.querySelector('.ph-x').addEventListener('click', shut);
    window.addEventListener('hashchange', shut);   // the code is for the page it was opened on
    document.body.appendChild(d);
    d.showModal();
    // marks and mocks that are only on this computer so far go to your account now, so the phone has them too (study.js)
    // (a moment later, or press.js would show the word as busy)
    setTimeout(function () { window.dispatchEvent(new Event('jbr-handoff')); }, 700);
  }
  return { open: open, qr: qr };
})();
