/* Map skills (apps.js): a made-up 1:50 000 map with contours, a river, roads and symbols, and eight questions on it */
(function (T) {
  var $ = T.$, $$ = T.$$, esc = T.esc;
  var N = 10, R = 10;   // ten grid squares each way; heights sampled ten times a kilometre
  var NAMES = ['Ashby Moor', 'Kelbrook', 'Thornley', 'Hallow End', 'Brindle', 'Westcott', 'Marlow Green', 'Fernside', 'Oakhurst', 'Little Haddon', 'Croxley', 'Saltmere'];
  var RIVERS = ['River Wend', 'River Esk', 'River Lune', 'River Calder', 'River Tove', 'River Brent', 'River Alne'];
  var FEAT = {
    church: { name: 'place of worship', the: 'the place of worship', also: ['church', 'chapel', 'worship'] },
    school: { name: 'school', the: 'the school', also: ['Sch'] },
    pub: { name: 'pub', the: 'the pub', also: ['PH', 'public house'] },
    po: { name: 'post office', the: 'the post office' },
    parking: { name: 'car park', the: 'the car park', also: ['parking'] },
    camp: { name: 'campsite', the: 'the campsite', also: ['camp site', 'camping'] },
    view: { name: 'viewpoint', the: 'the viewpoint' },
    farm: { name: 'farm', the: 'the farm', also: ['Fm'] }
  };
  var DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  var DIR_WORD = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };

  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

  // ---------------------------------------------------------------- the land, made in a plain frame and then turned round
  function makeMap(seed) {
    var r = rng(seed), rand = function (a, b) { return a + (b - a) * r(); }, pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var phase = rand(0, 6), wob = rand(.5, .9), y0 = rand(5.6, 6.6), drop = rand(.2, .4);
    function ry(x) { return y0 - drop * x + wob * Math.sin(.85 * x + phase); }
    var river = []; for (var i = 0; i <= 200; i++) { var x = -0.2 + i * 10.4 / 200; river.push([x, ry(x)]); }
    var hills = [], tries = 0;
    while (hills.length < 4 && tries++ < 200) {
      var hx = rand(.8, 9.2), hy = rand(.8, 9.2);
      if (Math.abs(hy - ry(hx)) < 2.3 || hills.some(function (h) { return Math.hypot(h.x - hx, h.y - hy) < 2.6; })) continue;
      hills.push({ x: hx, y: hy, h: rand(60, 150), s: rand(.9, 1.6) });
    }
    var north = rand(18, 30), south = rand(32, 55);   // one valley side steeper than the other
    function dist(x, y) { var best = 1e9; for (var i = 0; i < river.length; i++) { var d = Math.hypot(river[i][0] - x, river[i][1] - y); if (d < best) best = d; } return best; }
    function hc(x, y) {
      var d = dist(x, y), side = y > ry(x) ? north : south, bed = 25 + 3.2 * (10 - x);
      var h = bed + side * (1 - Math.exp(-d / 1.6)) * 1.6;
      var clear = 1 - Math.exp(-d * d / 1.44);   // hills fade out by the river, so it runs downhill all the way
      hills.forEach(function (k) { h += clear * k.h * Math.exp(-(Math.pow(x - k.x, 2) + Math.pow(y - k.y, 2)) / (2 * k.s * k.s)); });
      return h;
    }
    // turn and mirror so the river can run any of four ways
    var turn = Math.floor(r() * 4), flip = r() < .5;
    function fwd(p) { var x = p[0] - 5, y = p[1] - 5; if (flip) x = -x; for (var k = 0; k < turn; k++) { var t = x; x = y; y = -t; } return [x + 5, y + 5]; }
    function back(p) { var x = p[0] - 5, y = p[1] - 5; for (var k = 0; k < turn; k++) { var t = y; y = x; x = -t; } if (flip) x = -x; return [x + 5, y + 5]; }
    var H = []; for (var j = 0; j <= N * R; j++) { H.push([]); for (i = 0; i <= N * R; i++) { var c = back([i / R, j / R]); H[j].push(hc(c[0], c[1])); } }
    function height(x, y) {   // bilinear, in the turned frame
      var i = Math.max(0, Math.min(N * R - 1, Math.floor(x * R))), j = Math.max(0, Math.min(N * R - 1, Math.floor(y * R))), fx = x * R - i, fy = y * R - j;
      return H[j][i] * (1 - fx) * (1 - fy) + H[j][i + 1] * fx * (1 - fy) + H[j + 1][i] * (1 - fx) * fy + H[j + 1][i + 1] * fx * fy;
    }
    var m = { seed: seed, E0: 10 + Math.floor(r() * 80), N0: 10 + Math.floor(r() * 80), H: H, height: height, river: river.map(fwd), riverName: pick(RIVERS), town: pick(NAMES) };
    m.nearRiver = function (x, y, d) { return m.river.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < d; }); };
    m.flow = fwd([10, 0]); var f0 = fwd([0, 0]); m.flow = [m.flow[0] - f0[0], m.flow[1] - f0[1]];   // canonical east, turned
    // roads: one along the valley, one across it, meeting in the village
    var cx = rand(3, 7), cy = ry(cx) + (r() < .5 ? 1 : -1) * rand(.9, 1.4);
    var road1 = [], road2 = [];
    for (i = 0; i <= 20; i++) { x = i / 2; road1.push(fwd([x, cy + (ry(x) - ry(cx)) * .6 + .15 * Math.sin(x * 1.7)])); }
    var top = cx + rand(-1.5, 1.5), bot = cx + rand(-1.5, 1.5);
    for (i = 0; i <= 20; i++) { var t = i / 20, yy = t * 10, xx = t < cy / 10 ? bot + (cx - bot) * (yy / cy) : cx + (top - cx) * ((yy - cy) / (10 - cy)); road2.push(fwd([xx + .12 * Math.sin(yy * 2.1), yy])); }
    m.roads = [road1, road2];
    var village = fwd([cx, cy]); m.village = village;
    // symbols, each in a square of its own, off the river and the roads
    var used = {}, feats = [];
    function onRoad(x, y) { return m.roads.some(function (rd) { return rd.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < .22; }); }); }
    function place(kind, near, spread) {
      for (var k = 0; k < 400; k++) {
        var x = near ? near[0] + rand(-spread, spread) : rand(.4, 9.6), y = near ? near[1] + rand(-spread, spread) : rand(.4, 9.6);
        var sq = Math.floor(x) + ',' + Math.floor(y), fx = x % 1, fy = y % 1;
        if (x < .3 || y < .3 || x > 9.7 || y > 9.7 || used[sq] || (Math.abs(x - village[0]) < .9 && y - village[1] > .1 && y - village[1] < .5) || fx < .15 || fx > .85 || fy < .15 || fy > .85 || m.nearRiver(x, y, .45) || onRoad(x, y)) continue;
        used[sq] = 1; var f = { kind: kind, x: x, y: y }; feats.push(f); return f;
      }
    }
    // the village's houses first, so they don't sit on the symbols
    m.houses = [];
    for (i = 0; i < 26; i++) { var a = rand(0, 6.3), d = rand(.05, .55); var hx2 = village[0] + Math.cos(a) * d, hy2 = village[1] + Math.sin(a) * d; if (!m.nearRiver(hx2, hy2, .2)) m.houses.push([hx2, hy2]); }
    used[Math.floor(village[0]) + ',' + Math.floor(village[1])] = 1;
    ['church', 'pub', 'po', 'school'].forEach(function (k) { place(k, village, 1.4) || place(k); });
    ['parking', 'camp', 'farm', 'farm'].forEach(function (k) { place(k); });
    // the viewpoint on the highest hill
    var hi = hills.slice().sort(function (a, b) { return b.h - a.h; })[0];
    if (hi) { var hp = fwd([hi.x, hi.y]); hp = [hp[0] + .12, hp[1] + .12].map(function (v) { return Math.floor(v) + Math.max(.2, Math.min(.8, v - Math.floor(v))); });   // clear of the grid lines
      var sq = Math.floor(hp[0]) + ',' + Math.floor(hp[1]); if (!used[sq]) { used[sq] = 1; feats.push({ kind: 'view', x: hp[0], y: hp[1] }); } }
    m.feats = feats.filter(Boolean);
    m.tops = hills.map(function (k) { var p = fwd([k.x, k.y]); return { x: p[0], y: p[1], h: Math.round(height(p[0], p[1])) }; }).filter(function (p) { return p.x > .3 && p.x < 9.7 && p.y > .3 && p.y < 9.7; });
    // woods: a few soft blobs away from the village
    m.woods = [];
    for (k = 0; k < 40 && m.woods.length < 3; k++) {
      var wx = rand(1, 9), wy = rand(1, 9);
      if (Math.hypot(wx - village[0], wy - village[1]) < 2 || m.nearRiver(wx, wy, .7) || m.feats.some(function (f) { return Math.hypot(f.x - wx, f.y - wy) < 1; })) continue;
      var pts = [], rr = rand(.35, .7); for (i = 0; i < 10; i++) { var an = i / 10 * 6.283; var q = rr * rand(.7, 1.2); pts.push([wx + Math.cos(an) * q, wy + Math.sin(an) * q * rand(.6, 1)]); }
      m.woods.push(pts);
    }
    return m;
  }

  // ---------------------------------------------------------------- drawing it
  var S = 100;   // svg units a kilometre
  function X(x) { return +(x * S).toFixed(1); } function Y(y) { return +((N - y) * S).toFixed(1); }
  function line(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]); }).join(''); }
  function smooth(pts) {
    var d = 'M' + X(pts[0][0]) + ' ' + Y(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) { var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += 'Q' + X(pts[i][0]) + ' ' + Y(pts[i][1]) + ' ' + X(mx) + ' ' + Y(my); }
    return d + 'L' + X(pts[pts.length - 1][0]) + ' ' + Y(pts[pts.length - 1][1]);
  }
  function contours(m) {
    var lo = 1e9, hi = -1e9; m.H.forEach(function (row) { row.forEach(function (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); }); });
    var out = { thin: '', thick: '', labels: [] }, taken = [];
    for (var lev = Math.ceil(lo / 10) * 10; lev <= hi; lev += 10) {
      var d = '', segs = [];
      for (var j = 0; j < N * R; j++) for (var i = 0; i < N * R; i++) {
        var a = m.H[j][i], b = m.H[j][i + 1], c = m.H[j + 1][i + 1], e = m.H[j + 1][i];
        var pts = [];
        function cut(v1, v2, x1, y1, x2, y2) { if ((v1 < lev) !== (v2 < lev)) { var t = (lev - v1) / (v2 - v1); pts.push([(x1 + (x2 - x1) * t) / R, (y1 + (y2 - y1) * t) / R]); } }
        cut(a, b, i, j, i + 1, j); cut(b, c, i + 1, j, i + 1, j + 1); cut(e, c, i, j + 1, i + 1, j + 1); cut(a, e, i, j, i, j + 1);
        for (var k = 0; k + 1 < pts.length; k += 2) { d += 'M' + X(pts[k][0]) + ' ' + Y(pts[k][1]) + 'L' + X(pts[k + 1][0]) + ' ' + Y(pts[k + 1][1]); segs.push(pts[k]); }
      }
      if (lev % 50 === 0) {
        out.thick += d;
        // a height on a few of the thick lines, away from each other and from the symbols
        for (var s = 0, mine = 0; s < segs.length && mine < 2 && out.labels.length < 14; s += 7) {
          var p = segs[s];
          if (p[0] < .5 || p[0] > 9.5 || p[1] < .5 || p[1] > 9.5) continue;
          if (taken.some(function (q) { return Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.2; }) || m.feats.some(function (f) { return Math.hypot(f.x - p[0], f.y - p[1]) < .5; }) || m.nearRiver(p[0], p[1], .3)) continue;
          taken.push(p); out.labels.push({ x: p[0], y: p[1], t: lev }); mine++;
        }
      } else out.thin += d;
    }
    return out;
  }
  function symbol(f) {
    var x = X(f.x), y = Y(f.y);
    switch (f.kind) {
      case 'church': return '<g class="mp-s"><rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" fill="#111"/><path d="M' + x + ' ' + (y - 15) + 'v9M' + (x - 4) + ' ' + (y - 11) + 'h8" stroke="#111" stroke-width="2"/></g>';
      case 'school': return '<text class="mp-t" x="' + x + '" y="' + (y + 5) + '">Sch</text>';
      case 'pub': return '<text class="mp-t" x="' + x + '" y="' + (y + 5) + '">PH</text>';
      case 'po': return '<text class="mp-t" x="' + x + '" y="' + (y + 5) + '">PO</text>';
      case 'parking': return '<g class="mp-s"><rect x="' + (x - 9) + '" y="' + (y - 9) + '" width="18" height="18" rx="2" fill="#1d5fb4"/><text x="' + x + '" y="' + (y + 6) + '" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">P</text></g>';
      case 'camp': return '<path class="mp-s" d="M' + (x - 10) + ' ' + (y + 8) + 'L' + x + ' ' + (y - 9) + 'L' + (x + 10) + ' ' + (y + 8) + 'Z" fill="#1d5fb4"/>';
      case 'view': return '<g class="mp-s" stroke="#1d5fb4" stroke-width="2.4">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return '<path d="M' + (x + Math.cos(r) * 4) + ' ' + (y + Math.sin(r) * 4) + 'L' + (x + Math.cos(r) * 11) + ' ' + (y + Math.sin(r) * 11) + '"/>'; }).join('') + '</g>';
      case 'farm': return '<text class="mp-t mp-tf" x="' + x + '" y="' + (y + 5) + '">Fm</text>';
    }
    return '';
  }
  function svg(m) {
    var c = contours(m), g = '';
    for (var i = 0; i <= N; i++) g += '<path d="M' + X(i) + ' 0V' + (N * S) + 'M0 ' + Y(i) + 'H' + (N * S) + '"/>';
    var lab = '';
    for (i = 0; i < N; i++) {
      var e = String(m.E0 + i).padStart(2, '0'), n = String(m.N0 + i).padStart(2, '0');
      lab += '<text x="' + X(i) + '" y="-10">' + e + '</text><text x="' + X(i) + '" y="' + (N * S + 26) + '">' + e + '</text>';
      lab += '<text x="-24" y="' + (Y(i) + 6) + '">' + n + '</text><text x="' + (N * S + 24) + '" y="' + (Y(i) + 6) + '">' + n + '</text>';
    }
    return '<svg class="mp-svg" viewBox="-46 -34 1092 1072" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Map, 1:50 000, ten kilometre squares each way">' +
      '<rect x="0" y="0" width="1000" height="1000" fill="#fbfaf5"/>' +
      m.woods.map(function (w) { return '<path d="' + smooth(w.concat([w[0], w[1]])) + 'Z" fill="#cfe5c2"/>'; }).join('') +
      '<path d="' + c.thin + '" class="mp-c"/><path d="' + c.thick + '" class="mp-c mp-ck"/>' +
      c.labels.map(function (l) { return '<text class="mp-cl" x="' + X(l.x) + '" y="' + (Y(l.y) + 4) + '">' + l.t + '</text>'; }).join('') +
      '<path d="' + smooth(m.river) + '" class="mp-r"/>' +
      m.roads.map(function (rd) { return '<path d="' + smooth(rd) + '" class="mp-rc"/>'; }).join('') +
      m.roads.map(function (rd) { return '<path d="' + smooth(rd) + '" class="mp-rd"/>'; }).join('') +
      m.houses.map(function (h) { return '<rect x="' + (X(h[0]) - 3.5) + '" y="' + (Y(h[1]) - 3.5) + '" width="7" height="7" fill="#444"/>'; }).join('') +
      '<g class="mp-grid">' + g + '</g>' +
      m.feats.map(symbol).join('') +
      m.tops.map(function (t) { return '<g class="mp-spot"><circle cx="' + X(t.x) + '" cy="' + Y(t.y) + '" r="2.6"/><text x="' + (X(t.x) + 6) + '" y="' + (Y(t.y) + 4) + '">' + t.h + '</text></g>'; }).join('') +
      '<text class="mp-name" x="' + X(m.village[0]) + '" y="' + (Y(m.village[1]) - 26) + '">' + esc(m.town) + '</text>' +
      riverName(m) +
      '<g class="mp-lab">' + lab + '</g><g class="mp-mark"></g></svg>';
  }
  function riverName(m) {
    var p = m.river[Math.round(m.river.length * .22)], q = m.river[Math.round(m.river.length * .22) + 6];
    var a = Math.atan2(-(q[1] - p[1]), q[0] - p[0]) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
    return '<text class="mp-rn" transform="translate(' + X(p[0]) + ' ' + (Y(p[1]) - 14) + ') rotate(' + a.toFixed(0) + ')">' + esc(m.riverName) + '</text>';
  }

  // ---------------------------------------------------------------- questions
  function ref4(m, x, y) { return String(m.E0 + Math.floor(x)).padStart(2, '0') + String(m.N0 + Math.floor(y)).padStart(2, '0'); }
  function ref6(m, x, y) { return String(m.E0 * 10 + Math.floor(x * 10)).padStart(3, '0') + String(m.N0 * 10 + Math.floor(y * 10)).padStart(3, '0'); }
  function bearing(a, b) { return (Math.atan2(b.x - a.x, b.y - a.y) * 180 / Math.PI + 360) % 360; }
  function compass(deg) { return DIRS[Math.round(deg / 45) % 8]; }
  function questions(m, r) {
    var pick = function (a) { return a[Math.floor(r() * a.length)]; }, rand = function (a, b) { return a + (b - a) * r(); };
    var named = m.feats.filter(function (f, i, all) { return all.filter(function (g) { return g.kind === f.kind; }).length === 1; });
    var q = [];
    var f1 = pick(named);
    q.push({ k: 'four', q: 'Give the four-figure grid reference of the square with ' + FEAT[f1.kind].the + ' in it.', want: ref4(m, f1.x, f1.y), hint: 'Eastings first (along the bottom), then northings (up the side): the numbers of the lines to the left of and below the square.', mark: [] });
    var sx, sy; do { sx = rand(.5, 9.5); sy = rand(.5, 9.5); } while (Math.abs((sx * 10) % 1 - .5) > .3 || Math.abs((sy * 10) % 1 - .5) > .3);
    q.push({ k: 'six', q: 'Give the six-figure grid reference of point X.', want: ref6(m, sx, sy), x: sx, y: sy, hint: 'Find the four-figure square, then split it into tenths each way: eastings first, then northings.', mark: [{ t: 'X', x: sx, y: sy }] });
    var f2 = pick(named.filter(function (f) { return f !== f1; }));
    var wrong = Object.keys(FEAT).filter(function (k) { return k !== f2.kind; }).sort(function () { return r() - .5; }).slice(0, 3);
    q.push({ k: 'what', q: 'What is in grid square ' + ref4(m, f2.x, f2.y) + '?', choices: wrong.concat([f2.kind]).sort(function () { return r() - .5; }).map(function (k) { return [k, FEAT[k].name]; }), want: f2.kind, hint: 'The first two numbers find the line along the bottom, the last two the line up the side; the square is above and to the right of where they meet.', mark: [] });
    var pairs = [];
    named.forEach(function (a) { named.forEach(function (b) { if (a !== b) { var d = Math.hypot(a.x - b.x, a.y - b.y), br = bearing(a, b), off = Math.abs(((br + 22.5) % 45) - 22.5); if (d > 1.5) pairs.push({ a: a, b: b, d: d, off: off }); } }); });
    var p1 = pick(pairs);
    if (p1) q.push({ k: 'dist', q: 'How far is it in a straight line from ' + FEAT[p1.a.kind].the + ' to ' + FEAT[p1.b.kind].the + '? Answer in kilometres.', want: +p1.d.toFixed(1), hint: 'Each grid square is 1 km across. Measure against the side of a square, or use the scale bar.', mark: [] });
    var good = pairs.filter(function (p) { return p.off <= 13 && p !== p1; });   // plainly one of the eight
    var p2 = pick(good.length ? good : pairs);
    if (p2) q.push({ k: 'dir', q: 'Which direction is ' + FEAT[p2.b.kind].the + ' from ' + FEAT[p2.a.kind].the + '?', want: compass(bearing(p2.a, p2.b)), deg: bearing(p2.a, p2.b), choices: DIRS.map(function (d) { return [d, d]; }), hint: 'North is the top of the map. Stand on ' + FEAT[p2.a.kind].the + ' and look towards ' + FEAT[p2.b.kind].the + '.', mark: [] });
    var hx, hy, tries = 0; do { hx = rand(1, 9); hy = rand(1, 9); } while ((m.nearRiver(hx, hy, .4) || m.feats.some(function (f) { return Math.hypot(f.x - hx, f.y - hy) < .4; })) && tries++ < 100);
    q.push({ k: 'height', q: 'Roughly how high is the land at point H, in metres?', want: Math.round(m.height(hx, hy)), hint: 'The brown contour lines are every 10 m, and the thick ones every 50 m are labelled. Count up or down from a labelled one.', mark: [{ t: 'H', x: hx, y: hy }] });
    // the way the drawn river runs from end to end (it can sit between two compass points: either will do)
    var down = bearing({ x: m.river[0][0], y: m.river[0][1] }, { x: m.river[m.river.length - 1][0], y: m.river[m.river.length - 1][1] });
    q.push({ k: 'flow', q: 'Which way does the ' + m.riverName + ' flow?', want: compass(down), deg: down, choices: DIRS.map(function (d) { return [d, d]; }), hint: 'Rivers flow downhill. Where a contour crosses a river it makes a V that points uphill, so the river flows the other way.', mark: [] });
    // two slopes the same length: one plainly steeper. No ridge or dip along either.
    function even(a, b) {
      var up = 0, down = 0, was = m.height(a.x, a.y);
      for (var i = 1; i <= 8; i++) { var h = m.height(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); if (h > was + .5) up = 1; if (h < was - .5) down = 1; was = h; }
      return !(up && down);
    }
    var best = null;
    for (var t = 0; t < 300; t++) {
      var a = { x: rand(1, 9), y: rand(1, 9) }, ang = rand(0, 6.283), b = { x: a.x + Math.cos(ang) * .8, y: a.y + Math.sin(ang) * .8 };
      var c = { x: rand(1, 9), y: rand(1, 9) }; ang = rand(0, 6.283); var d = { x: c.x + Math.cos(ang) * .8, y: c.y + Math.sin(ang) * .8 };
      if ([a, b, c, d].some(function (p) { return p.x < .5 || p.x > 9.5 || p.y < .5 || p.y > 9.5; }) || Math.hypot(a.x - c.x, a.y - c.y) < 1.8) continue;
      var g1 = Math.abs(m.height(a.x, a.y) - m.height(b.x, b.y)), g2 = Math.abs(m.height(c.x, c.y) - m.height(d.x, d.y));
      if (Math.min(g1, g2) < 6 || Math.max(g1, g2) / Math.min(g1, g2) < 2.2 || !even(a, b) || !even(c, d)) continue;
      best = { a: a, b: b, c: c, d: d, want: g1 > g2 ? 'A' : 'B' }; break;
    }
    if (best) q.push({ k: 'steep', q: 'Which slope is steeper, A or B?', want: best.want, choices: [['A', 'A'], ['B', 'B']], hint: 'Where the contour lines are closer together, the land is steeper.', mark: [{ t: 'A', x: best.a.x, y: best.a.y, to: best.b }, { t: 'B', x: best.c.x, y: best.c.y, to: best.d }] });
    return q;
  }
  function check(q, raw) {
    var s = String(raw).replace(/^\s*(about|around|approx\.?|roughly|~)/i, '').replace(/(\d),(\d)(?!\d\d)/g, '$1.$2').replace(/[\s,]/g, '');
    if (q.k === 'four') return s === q.want;
    if (q.k === 'six') {
      if (!/^\d{6}$/.test(s)) return false;
      return Math.abs(+s.slice(0, 3) - +q.want.slice(0, 3)) <= 1 && Math.abs(+s.slice(3) - +q.want.slice(3)) <= 1;
    }
    if (q.k === 'dist') { s = s.replace(/(kilometres?|kms?)$/i, ''); var v = /(m|metres?)$/i.test(s) ? parseFloat(s) / 1000 : parseFloat(s); return isFinite(v) && Math.abs(v - q.want) <= Math.max(.2, q.want * .1); }
    if (q.k === 'height') { var h = parseFloat(s.replace(/(m|metres?)$/i, '')); return isFinite(h) && Math.abs(h - q.want) <= 10; }
    // a direction: one of the eight within 30 degrees of the true one
    if ((q.k === 'dir' || q.k === 'flow') && DIRS.indexOf(s) >= 0) return s === q.want || Math.abs((DIRS.indexOf(s) * 45 - q.deg + 540) % 360 - 180) <= 30;
    return s === q.want;
  }

  T.def('map', { open: function (box) {
    var st = T.load('map', { best: 0 });
    box.innerHTML = '<div class="mp"><div class="mp-map" data-fill="300"></div><div class="mp-side"><div class="vb mp-q"></div>' +
      '<p class="mp-key soft"><span><svg viewBox="-12 -16 24 24"><rect x="-5" y="-5" width="10" height="10" fill="#111"/><path d="M0-15v9M-4-11h8" stroke="#111" stroke-width="2"/></svg>place of worship</span><span><b>Sch</b> school</span><span><b>PH</b> pub</span><span><b>PO</b> post office</span><span><b>Fm</b> farm</span>' +
      '<span><svg viewBox="-10 -10 20 20"><rect x="-9" y="-9" width="18" height="18" rx="2" fill="#1d5fb4"/><text y="6" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">P</text></svg>car park</span><span><svg viewBox="-11 -10 22 20"><path d="M-10 8L0-9L10 8Z" fill="#1d5fb4"/></svg>campsite</span>' +
      '<span><svg viewBox="-12 -12 24 24" stroke="#1d5fb4" stroke-width="2.4">' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return '<path d="M' + (Math.cos(r) * 4).toFixed(1) + ' ' + (Math.sin(r) * 4).toFixed(1) + 'L' + (Math.cos(r) * 11).toFixed(1) + ' ' + (Math.sin(r) * 11).toFixed(1) + '"/>'; }).join('') + '</svg>viewpoint</span>' +
      '<span class="mp-scale"><i></i>1 km · 1:50 000</span></p></div></div>';
    var mapEl = $('.mp-map', box), stage = $('.mp-q', box), m, qs, at, right, r;
    function round() {
      var seed = (Math.random() * 4294967296) >>> 0; r = rng(seed ^ 0x9e3779b9);
      m = makeMap(seed); qs = questions(m, r); at = 0; right = 0;
      mapEl.innerHTML = svg(m); ask();
    }
    function marks(list) {
      var g = $('.mp-mark', mapEl);
      g.innerHTML = list.map(function (k) {
        var x = X(k.x), y = Y(k.y);
        if (k.to) return '<path d="M' + x + ' ' + y + 'L' + X(k.to.x) + ' ' + Y(k.to.y) + '" class="mp-ml"/><circle cx="' + x + '" cy="' + y + '" r="4" class="mp-md"/><circle cx="' + X(k.to.x) + '" cy="' + Y(k.to.y) + '" r="4" class="mp-md"/><text class="mp-mt" x="' + (x + 8) + '" y="' + (y - 8) + '">' + k.t + '</text>';
        return '<circle cx="' + x + '" cy="' + y + '" r="5" class="mp-md"/><text class="mp-mt" x="' + (x + 8) + '" y="' + (y - 8) + '">' + k.t + '</text>';
      }).join('');
    }
    function ask() {
      if (at >= qs.length) {
        marks([]);
        if (right > (st.best || 0)) { st.best = right; T.save('map', st); }
        stage.innerHTML = '<p class="vb-q">' + right + ' of ' + qs.length + '</p><p class="soft">Each new map is different: the river, the hills and the grid numbers all change.</p><div class="tl-acts"><button type="button" class="tl-go" data-a="new">New map</button></div>';
        return;
      }
      var q = qs[at]; marks(q.mark);
      stage.innerHTML = '<p class="soft vb-n">' + (at + 1) + ' of ' + qs.length + '</p><p class="vb-q mp-qq">' + esc(q.q) + '</p>' +
        (q.choices ? '<div class="mp-ch' + (q.choices.length === 8 ? ' mp-ch8' : '') + '">' + q.choices.map(function (c, i) { return '<button type="button" class="tl-btn" data-c="' + esc(c[0]) + '">' + (q.k === 'what' ? T.pickKey(i) : '') + esc(c[1]) + '</button>'; }).join('') + '</div>' + T.pickForm(q.k === 'what' ? 'Or type the name or letter' : q.k === 'steep' ? 'Or type A or B' : 'Or type it, like NE') + '<p class="vb-r" aria-live="polite"></p>'
          : '<form class="vb-f"><input class="vb-a" inputmode="' + (q.k === 'four' || q.k === 'six' ? 'numeric' : 'decimal') + '" autocomplete="off" spellcheck="false" aria-label="Your answer" placeholder="' + (q.k === 'dist' ? 'km' : q.k === 'height' ? 'metres' : q.k === 'four' ? '4 figures' : '6 figures') + '"><div class="tl-acts"><button type="submit" class="tl-go">Check</button><button type="button" class="tl-btn" data-a="show">Show me</button></div><p class="vb-r" aria-live="polite"></p></form>');
      if (q.choices) T.onPick(stage, q.choices.map(function (c) { return q.choices.length === 8 ? [c[0], DIR_WORD[c[0]]] : c.concat(q.k === 'what' ? FEAT[c[0]].also || [] : []); }), { letters: q.k === 'what', near: q.k === 'what' }, function (i) { answer(q.choices[i][0]); });
      var a = $('.vb-a', stage); if (a && !matchMedia('(hover: none)').matches) a.focus();
    }
    function said(q) { return q.k === 'dist' ? q.want + ' km' : q.k === 'height' ? 'about ' + q.want + ' m' : q.k === 'what' ? 'the ' + FEAT[q.want].name : q.choices && q.choices.length === 8 ? q.want + ' (' + DIR_WORD[q.want] + ')' : q.want; }
    function answer(v, skip) {
      var q = qs[at], res = $('.vb-r', stage); if (!res || res.dataset.done) return;
      if (!skip && !String(v).trim()) return;
      var ok = !skip && check(q, v);
      res.dataset.done = 1; if (ok) right++;
      res.innerHTML = (ok ? 'Right' + (q.k === 'dist' || q.k === 'height' ? ': it’s ' + esc(said(q)) : '') + '.' : 'It’s <b>' + esc(said(q)) + '</b>.') + ' <span class="soft">' + esc(q.hint) + '</span>' +
        '<span class="tl-acts"><button type="button" class="tl-go" data-a="next">' + (at + 1 < qs.length ? 'Next' : 'See how you did') + '</button></span>';
      $$('[data-c], .vb-a, button[type=submit], [data-a=show]', stage).forEach(function (b) { b.disabled = true; if (b.dataset.c === (ok ? String(v) : q.want)) b.classList.add('on'); });
      var row = $('.vb-f > .tl-acts', stage); if (row) row.remove(); // Next takes its place
      T.pickDone(stage);
    }
    stage.addEventListener('submit', function (e) { e.preventDefault(); var a = $('.vb-a', stage); if (a) answer(a.value); });
    stage.addEventListener('click', function (e) {
      var c = e.target.closest('[data-c]'); if (c) { answer(c.dataset.c); return; }
      var b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'show') answer('', true);
      if (b.dataset.a === 'next') { at++; ask(); }
      if (b.dataset.a === 'new') round();
    });
    round();
  } });
  T.geo = { makeMap: makeMap, questions: questions, check: check, ref4: ref4, ref6: ref6, compass: compass, rng: rng };
})(window.JBR_TOOLS);
