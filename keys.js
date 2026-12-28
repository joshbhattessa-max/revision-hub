/* Keys: tap Alt (Option on a Mac) and every button, link, box and option on the screen shows a letter, as in Windows.
   Type the letter to press it; when there are more than 26 things on the screen each gets two letters.
   Esc, Alt again or a click puts the letters away. The same file on the main site (root) and every subject site (assets/js). */
(function () {
  if (window.JBR_KEYS) return;
  var SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[contenteditable=""],[contenteditable=true],' +
    '[role=button],[role=link],[role=tab],[role=menuitem],[role=option],[role=checkbox],[role=radio],[role=switch],[role=treeitem],' +
    '[tabindex]:not([tabindex="-1"]),.rs-control,.rs-option';
  var ABC = 'abcdefghijklmnopqrstuvwxyz';
  var armed = false, on = false, typed = '', hints = [], box = null, bar = null, redraw = 0;

  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function txt(el) {
    var t = el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || el.title || '';
    if (!t.trim()) { var i = el.querySelector && el.querySelector('img[alt],svg[aria-label],[title]'); if (i) t = i.getAttribute('alt') || i.getAttribute('aria-label') || i.getAttribute('title') || ''; }
    if (!t.trim() && el.labels && el.labels[0]) t = el.labels[0].innerText;
    return String(t).normalize('NFD').toLowerCase().replace(/[^a-z\s]/g, '');
  }
  function shown(r) { return r.width > 1 && r.height > 1 && r.bottom > 6 && r.right > 6 && r.top < innerHeight - 6 && r.left < innerWidth - 6; }
  // the part of the thing that can be seen, and whether a click there would reach it
  function where(el) {
    var rs = el.getClientRects(), r = null;
    for (var i = 0; i < rs.length; i++) if (shown(rs[i])) { r = rs[i]; break; }
    if (!r) return null;
    var x = Math.min(Math.max(r.left, 0) + 2, innerWidth - 1), y = Math.min(Math.max(r.top, 0) + r.height / 2, innerHeight - 1),
      x2 = (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2;
    for (var k = 0; k < 2; k++) {
      var h = document.elementFromPoint(k ? x2 : x, y);
      if (h && (h === el || el.contains(h) || (h.control && h.control === el) || (h.closest && h.closest('label') && h.closest('label').control === el))) return r;
    }
    return null;
  }
  function usable(el) {
    if (el.disabled || el.closest('[inert],[hidden],#jbr-keys')) return false;
    if (el.getAttribute('aria-disabled') === 'true') return false;
    var s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.pointerEvents !== 'none';
  }

  // everything on the screen that can be pressed: real controls, and anything drawn with a pointer cursor
  function gather() {
    var seen = new Set(), out = [];
    var all = document.body.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i], real = el.matches(SEL), drawn = false;
      if (!real) {
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
        var r0 = el.getBoundingClientRect(); if (!shown(r0)) continue;
        var c = getComputedStyle(el).cursor, pc = el.parentElement ? getComputedStyle(el.parentElement).cursor : '';
        drawn = c === 'pointer' && pc !== 'pointer';
        if (!drawn) continue;
      }
      if (!usable(el)) continue;
      var at = el, r = where(el);
      // a box drawn over its own hidden input (checkboxes, switches): show the letter on its label
      if (!r && el.tagName === 'INPUT' && el.labels && el.labels[0]) { at = el.labels[0]; r = where(at); }
      if (!r) continue;
      // something drawn with a pointer inside something already counted is the same thing
      if (!real) { var up = el.parentElement, inside = false; while (up) { if (seen.has(up)) { inside = true; break; } up = up.parentElement; } if (inside) continue; }
      if (at !== el && seen.has(at)) continue;
      seen.add(el); out.push({ el: el, at: at, r: r, t: txt(el) });
      if (out.length >= 676) break;
    }
    return out;
  }

  // one letter each when they fit, picked from the thing's own words (first letters first), else two letters each
  function label(list) {
    var used = {}, two = list.length > 26;
    list.forEach(function (h) {
      var words = h.t.split(/\s+/).filter(Boolean), pref = words.map(function (w) { return w[0]; }).join('') + words.join('') + ABC, code = '';
      if (!two) {
        for (var i = 0; i < pref.length && !code; i++) if (!used[pref[i]]) code = pref[i];
      } else {
        var a = (words[0] || '')[0] || '', firsts = a ? [a] : [];
        firsts = firsts.concat(ABC.split(''));
        for (var j = 0; j < firsts.length && !code; j++) {
          var rest = (words.join('').slice(1) + ABC);
          for (var k = 0; k < rest.length && !code; k++) if (!used[firsts[j] + rest[k]]) code = firsts[j] + rest[k];
        }
      }
      used[code] = 1; h.code = code;
    });
    return list;
  }

  function host() {
    var d = null;
    try { d = $$('dialog[open]').filter(function (x) { return x.matches(':modal'); }).pop() || null; } catch (e) {}
    return d || document.body;
  }
  function paint() {
    if (!box) {
      box = document.createElement('div'); box.id = 'jbr-keys'; box.setAttribute('aria-hidden', 'true');
      box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:500 13px/1 "Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;letter-spacing:.04em;';
    }
    var to = host(); if (box.parentNode !== to) to.appendChild(box);
    box.textContent = '';
    var fg = 'var(--fg, #000)', bg = 'var(--bg, #fff)';
    hints.forEach(function (h) {
      if (typed && h.code.indexOf(typed) !== 0) return;
      var s = document.createElement('span'), r = h.r;
      s.innerHTML = typed ? '<span style="opacity:.45">' + typed.toUpperCase() + '</span>' + h.code.slice(typed.length).toUpperCase() : h.code.toUpperCase();
      s.style.cssText = 'position:absolute;padding:4px 5px 3px;min-width:20px;text-align:center;background:' + fg + ';color:' + bg + ';outline:1px solid ' + bg + ';white-space:nowrap;';
      box.appendChild(s);
      // to the left of the thing when that space is free, else over its first letters
      var w = s.offsetWidth, x = r.left - w - 6, y = Math.max(2, Math.min(innerHeight - 22, r.top + Math.min(r.height, 60) / 2 - 10));
      if (x < 2 || hints.some(function (o) { var q = o.r; return o !== h && q.left < r.left && q.right > x && q.left < x + w && q.top < y + 20 && q.bottom > y; })) x = Math.max(2, r.left);
      s.style.left = Math.min(x, innerWidth - w - 2) + 'px'; s.style.top = y + 'px';
    });
    if (!bar) { bar = document.createElement('div'); }
    bar.textContent = hints.length ? (typed ? 'Next letter, or Backspace' : 'Type a letter to press it') + ' · Esc to close' : 'Nothing to press here · Esc to close';
    bar.style.cssText = 'position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:9px 14px 8px;background:' + fg + ';color:' + bg + ';font-size:14px;letter-spacing:0;white-space:nowrap;';
    box.appendChild(bar);
  }
  function open() { on = true; typed = ''; hints = label(gather()); paint(); }
  function close() { on = false; typed = ''; hints = []; if (box && box.parentNode) box.parentNode.removeChild(box); }
  function refresh() { if (!on || redraw) return; redraw = requestAnimationFrame(function () { redraw = 0; if (on) { var t = typed; hints = label(gather()); typed = hints.some(function (h) { return h.code.indexOf(t) === 0; }) ? t : ''; paint(); } }); }

  function press(h) {
    var el = h.el, tag = el.tagName, type = (el.type || '').toLowerCase();
    close();
    if (tag === 'TEXTAREA' || el.isContentEditable || (tag === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|color|range|image)$/.test(type))) {
      el.focus(); if (el.select && type !== 'number' && type !== 'date') try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {}
      return;
    }
    if (tag === 'SELECT') { el.focus(); try { el.showPicker(); } catch (e) {} return; }
    // the custom dropdowns act when the mouse goes down
    if (el.closest('.rs-control,.rs-option,.rs-chip-remove,.rs-clear')) {
      var o = { bubbles: true, cancelable: true, view: window };
      el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new MouseEvent('mouseup', o));
      var inp = el.closest('.rs-control') && el.closest('.rs-control').querySelector('input'); if (inp) inp.focus();
      return;
    }
    try { el.focus({ preventScroll: true }); } catch (e) {}
    el.click();
  }

  function onKey(e) {
    if (e.key === 'Alt') { e.preventDefault(); e.stopImmediatePropagation(); armed = !e.repeat && !e.ctrlKey && !e.metaKey && !e.shiftKey; return; }
    armed = false;
    if (e.key === 'Shift') return;
    if (e.ctrlKey || e.metaKey || e.altKey) { close(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); if (typed) { typed = typed.slice(0, -1); paint(); } else close(); return; }
    var m = /^Key([A-Z])$/.exec(e.code || ''), ch = m ? m[1].toLowerCase() : (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : '');
    if (!ch) { close(); return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var t = typed + ch, hit = hints.filter(function (h) { return h.code.indexOf(t) === 0; });
    if (!hit.length) { if (bar) { bar.style.opacity = '.5'; setTimeout(function () { if (bar) bar.style.opacity = ''; }, 150); } return; }
    if (hit.length === 1 && hit[0].code === t) { press(hit[0]); return; }
    typed = t; paint();
  }

  addEventListener('keydown', function (e) {
    if (on) { onKey(e); return; }
    // only a tap of Alt on its own: Alt with another key (AltGr, Option accents, Alt+numbers) is left alone
    armed = e.key === 'Alt' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.shiftKey;
  }, true);
  addEventListener('keyup', function (e) {
    if (e.key !== 'Alt') return;
    if (armed) { e.preventDefault(); e.stopImmediatePropagation(); if (on) close(); else open(); }
    armed = false;
  }, true);
  addEventListener('keypress', function (e) { if (on) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('pointerdown', function () { armed = false; if (on) close(); }, true);
  addEventListener('blur', function () { armed = false; close(); });
  addEventListener('hashchange', close);
  addEventListener('scroll', refresh, true);
  addEventListener('resize', refresh);

  window.JBR_KEYS = { open: open, close: close, get on() { return on; } };
})();
