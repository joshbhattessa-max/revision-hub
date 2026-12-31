// Puts each script's, style sheet's and font's own fingerprint in its address (app.js?v=3f9c…) just before a deploy, so
// browsers can keep the file for good and never ask about it again: a changed file gets a new address by itself. Run by
// .github/workflows/deploy-cloudflare.yml on the copy being uploaded (never on the repository). The same file in the hub
// and every subject repo.
//   node tools/stamp.js <folder>
// - every "path?v=…" in the pages, scripts, styles and functions, and every plain src/href/url() to a script, style
//   sheet, font or icon in the pages and styles, gets ?v=<first 12 of the file's sha256> (a ?v= to a file that isn't here,
//   such as the hub's from a subject site, is left alone)
// - _headers says each file's fingerprint (X-Hash), and the hub (functions/_middleware.js) only lets a browser keep a
//   file for good when the two agree, so an answer from the middle of a deploy is never kept under the wrong address
// - subject sites: data/questions.js gets each paper's picture version (pv: 4 characters a paper, in the order of its
//   papers list), from git's own fingerprint of img/<paper>/; app.js puts it on the picture addresses
// - subject sites: each script, style sheet and data file named that way also goes up packed as small as it gets
//   (app.js.br: Brotli at its best, about a quarter less than Cloudflare's own quick packing); the hub sends that one
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm'), cp = require('child_process'), zlib = require('zlib');
const root = path.resolve(process.argv[2] || '.');
const SKIP = /^(\.|node_modules$|img$|ms$|tools$|apps-site$|space$|examiner$|study$|look-fonts$)/;
const read = f => fs.readFileSync(f), isFile = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };

// ---- picture versions (first, as they change questions.js)
const qf = path.join(root, 'data/questions.js');
if (isFile(qf) && fs.existsSync(path.join(root, 'img'))) {
  const src = read(qf).toString('utf8'), box = { window: {} };
  vm.runInNewContext(src, box);
  const D = box.window.CHEMQ_DATA, trees = {};
  if (D && D.papers && !D.pv) {
    cp.execFileSync('git', ['-C', root, 'ls-tree', 'HEAD', 'img/'], { maxBuffer: 1 << 26 }).toString().split('\n').forEach(l => {
      const m = /^040000 tree ([0-9a-f]+)\timg\/(.+)$/.exec(l);
      if (m) trees[m[2]] = m[1].slice(0, 4);
    });
    const none = D.papers.filter(p => !trees[p[0]]).length;
    fs.writeFileSync(qf, src.replace(/\s*$/, '\n') + 'window.CHEMQ_DATA.pv="' + D.papers.map(p => trees[p[0]] || '0000').join('') + '";\n');
    console.log('picture versions: ' + D.papers.length + ' papers' + (none ? ', ' + none + ' without pictures' : ''));
  }
}

// ---- fingerprints
const done = new Map(), busy = new Set();
function stamp(f) {          // the file's fingerprint, after the addresses inside it have theirs
  if (done.has(f)) return done.get(f);
  if (busy.has(f)) return null;                       // two files naming each other: leave that one address as it is
  busy.add(f);
  if (/\.(js|css|html)$/.test(f)) rewrite(f);
  busy.delete(f);
  const h = crypto.createHash('sha256').update(read(f)).digest('hex').slice(0, 12);
  done.set(f, h);
  return h;
}
function target(ref, from) {  // the file an address means: from its page's or style sheet's folder, or (scripts) the site's
  if (/^(\w+:|\/\/)/.test(ref)) return null;
  const css = /\.(css|html)$/.test(from);
  const f = ref[0] === '/' ? path.join(root, ref) : path.resolve(css ? path.dirname(from) : root, ref);
  return f.startsWith(root + path.sep) && isFile(f) ? f : null;
}
function rewrite(f) {
  const was = read(f).toString('utf8');
  const put = (all, pre, ref, end) => { const t = target(ref, f), h = t && t !== f && stamp(t); return h ? pre + ref + '?v=' + h + end : all; };
  let s = was.replace(/(["'(=])([\w./-]+\.(?:js|css|woff2))\?v=[\w.]+(["')])/g, put);
  if (/\.html$/.test(f)) s = s.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")([\w./-]+\.(?:js|css|woff2|svg|png))(")/g, put);
  if (/\.css$/.test(f)) s = s.replace(/(url\(["']?)([\w./-]+\.woff2)(["']?\))/g, put);
  if (s !== was) fs.writeFileSync(f, s);
}
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.test(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f); else if (/\.(js|css|html)$/.test(e.name)) stamp(f);
  }
})(root);

// ---- what the hub checks. Only files that something names with a ?v= need it; Pages reads at most 100 rules
const named = new Set();
(function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.test(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) scan(f);
    else if (/\.(js|css|html)$/.test(e.name)) for (const m of read(f).toString('utf8').matchAll(/\?v=([0-9a-f]{12})["')]/g)) named.add(m[1]);
  }
})(root);
const rules = [...done].filter(([f, h]) => named.has(h) && !path.relative(root, f).startsWith('functions'))
  .map(([f, h]) => '/' + path.relative(root, f).split(path.sep).join('/') + '\n  X-Hash: ' + h).sort();
if (isFile(qf)) for (const [f, h] of done) {
  if (!named.has(h) || !/\.(js|css)$/.test(f)) continue;
  const b = read(f);
  if (b.length < 2000) continue;
  fs.writeFileSync(f + '.br', zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: b.length } }));
  rules.push('/' + path.relative(root, f).split(path.sep).join('/') + '.br\n  X-Hash: ' + h);
}
const hf = path.join(root, '_headers'), had = isFile(hf) ? read(hf).toString('utf8').replace(/\s*$/, '\n') : '';
const room = 95 - (had.match(/^\//gm) || []).length;
if (rules.length > room) console.log('::warning::' + (rules.length - room) + ' files have no fingerprint rule (Pages reads 100)');
fs.writeFileSync(hf, had + rules.slice(0, room).join('\n') + '\n');
console.log(rules.length + ' files fingerprinted');
