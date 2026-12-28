/* Study apps: grade calculator (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ grade calculator
  // the boards' grade boundaries, as each subject site keeps them (data/boundaries.js, window.JBR_BOUNDARIES)
  var bounds = null;
  function boundaries() {
    if (bounds) return bounds;
    bounds = T.sites().then(function (list) {
      var all = {}, chain = Promise.resolve();
      list.forEach(function (s) {
        chain = chain.then(function () {
          window.JBR_BOUNDARIES = null;
          return T.script('/' + s.path + '/data/boundaries.js').then(function () {
            var b = window.JBR_BOUNDARIES || {};
            Object.keys(b).forEach(function (k) { if (!all[k] && b[k] && (b[k].latest || b[k].typical_pct)) all[k] = Object.assign({ subject: s.subject }, b[k]); });
          }, function () {});
        });
      });
      return chain.then(function () { if (!Object.keys(all).length) { bounds = null; throw new Error('Couldn’t load the grade boundaries. Check your connection.'); } return all; });
    });
    return bounds;
  }
  function order(g) { return Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }); }
  T.def('grade', { open: function (box) {
    box.innerHTML = '<p class="soft">Loading the boundaries…</p>';
    boundaries().then(function (all) {
      var codes = Object.keys(all).sort(function (a, b) { return (all[a].name || a).localeCompare(all[b].name || b); });
      var st = T.load('grade', { code: codes[0], marks: '' }); if (!all[st.code]) st.code = codes[0];
      box.innerHTML = '<div class="tl-form gc"><label>Qualification<select class="gc-q">' + codes.map(function (c) { return '<option value="' + esc(c) + '"' + (c === st.code ? ' selected' : '') + '>' + esc((all[c].name || c) + ' (' + c + ')') + '</option>'; }).join('') + '</select></label>' +
        '<label>Your marks<span class="gc-m"><input class="gc-v" inputmode="numeric" value="' + esc(st.marks) + '" autocomplete="off"> <span class="gc-of soft"></span></span></label></div>' +
        '<p class="gc-out" aria-live="polite"></p><p class="gc-next soft"></p><table class="tl-table gc-t"><tbody></tbody></table><p class="soft tl-note gc-src"></p>';
      var q = $('.gc-q', box), v = $('.gc-v', box);
      function draw() {
        var b = all[st.code], L = b.latest, g = L ? L.grades : b.typical_pct, max = L ? L.max : 100, keys = order(g);
        $('.gc-of', box).textContent = L ? 'out of ' + max + ' (all papers together)' : '% (out of 100)';
        var m = parseFloat(String(st.marks).replace(/[^\d.]/g, '')), out = $('.gc-out', box), next = $('.gc-next', box);
        $('.gc-t tbody', box).innerHTML = '<tr class="soft"><td>Grade</td><td>' + (L ? 'Marks' : 'Percent') + '</td>' + (L ? '<td>Percent</td>' : '') + '</tr>' + keys.map(function (k) {
          return '<tr' + (gradeOf(m) === k ? ' class="on"' : '') + '><td>' + esc(k) + '</td><td class="tl-num">' + g[k] + '</td>' + (L ? '<td class="tl-num soft">' + Math.round(g[k] / max * 100) + '%</td>' : '') + '</tr>';
        }).join('');
        $('.gc-src', box).innerHTML = L ? 'Boundaries from ' + esc(L.series) + (L.source ? ' (<a href="' + esc(L.source) + '" target="_blank" rel="noopener">the board’s list</a>)' : '') + '. Each year’s are a little different.'
          : 'Typical boundaries' + (b.from ? ', ' + esc(b.from) : '') + '. Each year’s are a little different.';
        function gradeOf(x) { if (isNaN(x)) return null; for (var i = 0; i < keys.length; i++) if (x >= g[keys[i]]) return keys[i]; return 'U'; }
        if (isNaN(m)) { out.textContent = ''; next.textContent = ''; return; }
        if (m > max) { out.textContent = 'That’s more than ' + max + '.'; next.textContent = ''; return; }
        var gr = gradeOf(m), i = keys.indexOf(gr), up = i < 0 ? keys[keys.length - 1] : keys[i - 1];
        out.innerHTML = 'Grade ' + esc(gr) + ' <span class="soft">· ' + Math.round(m / max * 100) + '%</span>';
        next.textContent = up && i !== 0 ? (g[up] - m) + ' more ' + (L ? 'marks' : 'percent') + ' for a ' + up + '.' : i === 0 ? 'The top grade.' : '';
      }
      q.addEventListener('change', function () { st.code = q.value; T.save('grade', st); draw(); });
      v.addEventListener('input', function () { st.marks = v.value; T.save('grade', st); draw(); });
      draw();
    }, function (e) { box.innerHTML = '<p class="tl-err">' + esc(e.message) + '</p>'; });
  } });

})(window.JBR_TOOLS);
