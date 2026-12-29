/* Study apps: grade calculator (apps.js) */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ------------------------------------------------------------------ grade calculator
  // June 2026 boundaries for big courses the subject sites don't keep, copied from the boards' own lists:
  // [code (with H or F for the tier), name, max, the lowest mark for each grade from the top]
  var MORE = [
    ['8300H', 'AQA GCSE Mathematics (Higher)', 240, '219 192 166 131 97 63 46'], ['8300F', 'AQA GCSE Mathematics (Foundation)', 240, '187 154 115 76 38'],
    ['8461H', 'AQA GCSE Biology (Higher)', 200, '133 120 107 88 70 52 43'], ['8461F', 'AQA GCSE Biology (Foundation)', 200, '144 127 91 55 19'],
    ['8462H', 'AQA GCSE Chemistry (Higher)', 200, '155 137 120 94 68 43 30'], ['8462F', 'AQA GCSE Chemistry (Foundation)', 200, '132 110 81 52 24'],
    ['8463H', 'AQA GCSE Physics (Higher)', 200, '157 142 128 107 87 67 57'], ['8463F', 'AQA GCSE Physics (Foundation)', 200, '141 126 92 58 24'],
    ['8464H', 'AQA GCSE Combined Science: Trilogy (Higher)', 420, '298 280 262 245 228 208 188 168 149 130 111 101'], ['8464F', 'AQA GCSE Combined Science: Trilogy (Foundation)', 420, '276 257 238 208 178 149 120 91 62'],
    ['8652H', 'AQA GCSE French (Higher)', 200, '179 164 149 135 121 108 101'], ['8652F', 'AQA GCSE French (Foundation)', 200, '146 134 98 62 27'],
    ['8662H', 'AQA GCSE German (Higher)', 200, '176 160 144 128 113 98 90'], ['8662F', 'AQA GCSE German (Foundation)', 200, '149 136 99 63 27'],
    ['8692H', 'AQA GCSE Spanish (Higher)', 200, '175 155 135 120 105 90 82'], ['8692F', 'AQA GCSE Spanish (Foundation)', 200, '144 130 94 59 24'],
    ['8132', 'AQA GCSE Business', 180, '133 124 115 102 89 77 55 34 13'], ['8136', 'AQA GCSE Economics', 160, '136 128 120 107 94 82 61 40 19'],
    ['8182', 'AQA GCSE Psychology', 200, '168 154 141 122 104 86 62 38 14'], ['8192', 'AQA GCSE Sociology', 200, '164 153 143 128 113 98 71 44 18'],
    ['1MA1H', 'Edexcel GCSE Mathematics (Higher)', 240, '208 177 146 114 82 50 34'], ['1MA1F', 'Edexcel GCSE Mathematics (Foundation)', 240, '181 151 110 69 29'],
    ['1BI0H', 'Edexcel GCSE Biology (Higher)', 200, '170 158 147 126 105 84 73'], ['1BI0F', 'Edexcel GCSE Biology (Foundation)', 200, '132 115 84 53 22'],
    ['1CH0H', 'Edexcel GCSE Chemistry (Higher)', 200, '165 146 127 103 79 55 43'], ['1CH0F', 'Edexcel GCSE Chemistry (Foundation)', 200, '137 118 88 59 30'],
    ['1PH0H', 'Edexcel GCSE Physics (Higher)', 200, '163 148 134 113 92 71 60'], ['1PH0F', 'Edexcel GCSE Physics (Foundation)', 200, '135 118 88 59 30'],
    ['1FR1H', 'Edexcel GCSE French (Higher)', 200, '175 161 147 133 120 107 100'], ['1FR1F', 'Edexcel GCSE French (Foundation)', 200, '152 141 100 60 20'],
    ['1GN1H', 'Edexcel GCSE German (Higher)', 200, '175 160 146 130 115 100 92'], ['1GN1F', 'Edexcel GCSE German (Foundation)', 200, '152 140 100 60 20'],
    ['1SP1H', 'Edexcel GCSE Spanish (Higher)', 200, '179 165 152 137 122 108 101'], ['1SP1F', 'Edexcel GCSE Spanish (Foundation)', 200, '152 141 100 60 20'],
    ['1BS0', 'Edexcel GCSE Business', 180, '147 136 125 110 95 81 58 35 12'], ['1CP2', 'Edexcel GCSE Computer Science', 150, '118 103 88 74 60 46 33 20 8'],
    ['1SC0H', 'Edexcel GCSE Combined Science (Higher)', 360, '282 266 251 236 221 202 183 164 145 126 108 99'], ['1SC0F', 'Edexcel GCSE Combined Science (Foundation)', 360, '231 212 194 168 142 116 91 66 41'],
    ['J560H', 'OCR GCSE Mathematics (Higher)', 300, '264 217 170 132 94 57 38'], ['J560F', 'OCR GCSE Mathematics (Foundation)', 300, '183 133 96 59 23'],
    ['J247H', 'OCR GCSE Biology A (Gateway) (Higher)', 180, '141 131 121 103 86 69 60'], ['J247F', 'OCR GCSE Biology A (Gateway) (Foundation)', 180, '112 93 68 43 18'],
    ['J248H', 'OCR GCSE Chemistry A (Gateway) (Higher)', 180, '163 151 139 118 97 76 65'], ['J248F', 'OCR GCSE Chemistry A (Gateway) (Foundation)', 180, '120 100 76 52 29'],
    ['J249H', 'OCR GCSE Physics A (Gateway) (Higher)', 180, '152 141 131 114 97 80 71'], ['J249F', 'OCR GCSE Physics A (Gateway) (Foundation)', 180, '123 108 80 53 26'],
    ['J277', 'OCR GCSE Computer Science', 160, '141 132 124 108 92 77 56 35 14']
  ];
  var SRC = {
    AQA: 'https://cdn.sanity.io/files/p28bar15/green/a8c1634eeced8e0ef79b2d179398dfd2414ee291.pdf',
    Edexcel: 'https://qualifications.pearson.com/content/dam/pdf/Support/Grade-boundaries/GCSE/grade-boundaries-june-2026-gcse.pdf',
    OCR: 'https://www.ocr.org.uk/Images/760866-gcse-grade-boundaries-june-2026.pdf'
  };
  var NINE = '9 8 7 6 5 4 3 2 1'.split(' ');
  var DOUBLE = '9-9 9-8 8-8 8-7 7-7 7-6 6-6 6-5 5-5 5-4 4-4 4-3 3-3 3-2 2-2 2-1 1-1'.split(' ');
  function builtIn() {
    var all = {};
    MORE.forEach(function (r) {
      var v = r[3].split(' '), keys = /Combined/.test(r[1]) ? DOUBLE : NINE, g = {};
      keys = /Foundation\)$/.test(r[1]) ? keys.slice(-v.length) : keys.slice(0, v.length);
      keys.forEach(function (k, i) { g[k] = +v[i]; });
      all[r[0]] = { name: r[1], latest: { series: 'June 2026', max: r[2], grades: g, source: SRC[r[1].split(' ')[0]] } };
    });
    return all;
  }

  // the boards' grade boundaries, as each subject site keeps them (data/boundaries.js, window.JBR_BOUNDARIES)
  var OLD = { '8658': 1, '1FR0': 1 };   // courses that ended, replaced by 8652 and 1FR1
  var bounds = null, got = {};
  function keep(b) {
    Object.keys(b || {}).forEach(function (k) { if (!got[k] && b[k] && (b[k].latest || b[k].typical_pct)) got[k] = b[k]; });
  }
  function boundaries() {
    if (bounds) return bounds;
    bounds = T.sites().then(function (list) {
      var missing = [];
      // each script sets window.JBR_BOUNDARIES: take it as soon as that one has run
      Object.defineProperty(window, 'JBR_BOUNDARIES', { configurable: true, get: function () { return got; }, set: keep });
      return Promise.all(list.map(function (s) {
        return T.script('/' + s.path + '/data/boundaries.js').then(function () {}, function () { missing.push(s.name || s.subject); });
      })).then(function () {
        var all = builtIn();
        Object.keys(got).forEach(function (k) { if (!OLD[k]) all[k] = got[k]; });
        if (!list.length || missing.length) bounds = null;   // try again next time
        return { all: all, missing: list.length ? missing : ['the subjects'] };
      });
    });
    return bounds;
  }
  function order(g) { return Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }); }
  // courses where the options you sit move the boundaries a little
  var OPTIONS = { '8145': 1, '1HI0': 1, '8062': 1, '1RA0': 1, '1DT0': 1 };
  var BOARDS = ['AQA', 'Edexcel GCSE', 'Edexcel International', 'OCR'];
  function draw(box, res) {
    var all = res.all;
    function nm(c) { return all[c].name || c; }
    var codes = Object.keys(all).sort(function (a, b) { return nm(a).localeCompare(nm(b)); });
    var st = T.load('grade', { code: '', marks: '' }); if (!all[st.code]) { st.code = codes[0]; st.marks = ''; }
    st.by = st.by || {};
    var groups = BOARDS.map(function (g) {
      var list = codes.filter(function (c) { return nm(c).indexOf(g) === 0; });
      return list.length ? '<optgroup label="' + g + '">' + list.map(option).join('') + '</optgroup>' : '';
    }).join('') + codes.filter(function (c) { return !BOARDS.some(function (g) { return nm(c).indexOf(g) === 0; }); }).map(option).join('');
    function option(c) { return '<option value="' + esc(c) + '"' + (c === st.code ? ' selected' : '') + '>' + esc(nm(c) + ' · ' + c.replace(/^(\d{4}|J\d{3}|1[A-Z]{2}\d)[HF]$/, '$1')) + '</option>'; }
    box.innerHTML = '<div class="tl-form gc"><label>Qualification<select class="gc-q">' + groups + '</select></label>' +
      '<label>Your marks<span class="gc-m"><input class="gc-v" inputmode="decimal" enterkeyhint="done" value="' + esc(st.marks) + '" autocomplete="off"> <span class="gc-of soft"></span></span></label></div>' +
      (res.missing.length ? '<p class="tl-err">Couldn’t load the boundaries for ' + esc(res.missing.join(', ')) + ', so some courses are missing. <button type="button" class="tl-btn" data-a="retry">Try again</button></p>' : '') +
      '<p class="gc-out" aria-live="polite"></p><p class="gc-next soft"></p><div class="gc-tables"></div><p class="soft tl-note gc-src"></p>';
    var q = $('.gc-q', box), v = $('.gc-v', box);
    function show() {
      var b = all[st.code], L = b.latest, g = L ? L.grades : b.typical_pct, max = L ? L.max : 100, keys = order(g);
      $('.gc-of', box).textContent = L ? 'out of ' + max + ' (all papers together)' : '% (out of 100)';
      // "123", "123/180" or "68%"
      var typed = /^\s*(\d+(?:\.\d*)?|\.\d+)\s*(%?)/.exec(String(st.marks).replace(',', '.')), m = typed ? +typed[1] : NaN, out = $('.gc-out', box), next = $('.gc-next', box);
      if (typed && typed[2] && L) m = Math.round(m / 100 * max);
      var gr = gradeOf(m);
      function gradeOf(x) { if (isNaN(x) || x > max) return null; for (var i = 0; i < keys.length; i++) if (x >= g[keys[i]]) return keys[i]; return 'U'; }
      function table(list) {
        return '<table class="tl-table gc-t"><tbody><tr class="soft"><td>Grade</td><td>' + (L ? 'Marks' : 'Percent') + '</td>' + (L ? '<td>Percent</td>' : '') + '</tr>' + list.map(function (k) {
          return '<tr' + (gr === k ? ' class="on"' : ' class="soft"') + '><td>' + esc(k) + '</td><td class="tl-num">' + g[k] + '</td>' + (L ? '<td class="tl-num">' + Math.round(g[k] / max * 100) + '%</td>' : '') + '</tr>';
        }).join('') + '</tbody></table>';
      }
      // double award courses have up to 17 grades: two tables side by side
      var half = keys.length > 10 ? Math.ceil(keys.length / 2) : keys.length;
      $('.gc-tables', box).innerHTML = table(keys.slice(0, half)) + (half < keys.length ? table(keys.slice(half)) : '');
      $('.gc-src', box).innerHTML = (L ? 'Boundaries from ' + esc(L.series) + (L.source ? ' (<a href="' + esc(L.source) + '" target="_blank" rel="noopener">the board’s list</a>)' : '') + '.'
        : 'Typical boundaries' + (b.from ? ', ' + esc(b.from) : '') + '.') + ' Each year’s are a little different.' + (OPTIONS[st.code] ? ' In this course they also depend on the options you sit.' : '');
      next.textContent = '';
      if (isNaN(m)) { out.textContent = ''; return; }
      if (m > max) { out.textContent = 'That’s more than ' + max + '.'; return; }
      var i = keys.indexOf(gr), up = i < 0 ? keys[keys.length - 1] : keys[i - 1];
      out.textContent = gr === 'U' ? 'U, no grade' : 'Grade ' + gr;
      next.textContent = Math.round(m / max * 100) + '%. ' + (i === 0 ? 'The top grade.' : +(g[up] - m).toFixed(1) + ' more ' + (L ? (g[up] - m === 1 ? 'mark' : 'marks') : 'percent') + ' for a ' + up + '.');
    }
    function saveIt() { T.save('grade', st); }
    q.addEventListener('change', function () { st.by[st.code] = st.marks; st.code = q.value; st.marks = st.by[st.code] || ''; v.value = st.marks; saveIt(); show(); });
    v.addEventListener('input', function () { st.marks = v.value; st.by[st.code] = v.value; saveIt(); show(); });
    var retry = $('[data-a=retry]', box);
    if (retry) retry.addEventListener('click', function () { open(box); });
    show();
    if (!matchMedia('(hover: none)').matches) { v.focus({ preventScroll: true }); v.select(); }
  }
  function open(box) {
    box.innerHTML = '<p class="soft">Loading the boundaries…</p>';
    boundaries().then(function (res) { if (box.isConnected) draw(box, res); }, function () {
      box.innerHTML = '<p class="tl-err">Couldn’t load the grade boundaries. Check your connection.</p>';
    });
  }
  T.def('grade', { open: open });

})(window.JBR_TOOLS);
