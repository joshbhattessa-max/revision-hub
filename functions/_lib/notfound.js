// The 404 page, in the site's own look: large words, black on white.
import { LOGO_PATHS } from './scene.js';
import { ICON_LINKS } from './icons.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function notFoundPage(path) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="color-scheme" content="light dark">
<title>Page not found · JB Revision</title>
<script>try { var t = localStorage.getItem('hub-theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch (e) {}</script>
${ICON_LINKS}
<link rel="stylesheet" href="/fonts.css?v=4">
<style>
:root { --bg: #fff; --ink: #000; --muted: #6b6b6b; color-scheme: light; }
:root[data-theme="dark"] { --bg: #000; --ink: #fff; --muted: #969696; color-scheme: dark; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #000; --ink: #fff; --muted: #969696; color-scheme: dark; } }
* { box-sizing: border-box; border-radius: 0; }
body { margin: 0; min-height: 100vh; padding: 26px clamp(16px, 2.6vw, 36px) 40px; background: var(--bg); color: var(--ink); font: 500 16px/1.45 'Inter Tight', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: -.006em; -webkit-font-smoothing: antialiased; }
.logo { display: block; width: 44px; height: 44px; margin: 0 0 16vh -3px; } .jbr-ink { fill: var(--ink); } .jbr-ring { stroke: var(--ink); }
h1 { font-size: clamp(40px, 6.8vw, 120px); font-weight: 500; line-height: 1.05; letter-spacing: -.055em; margin: 0 0 24px -.05em; max-width: 12em; text-wrap: balance; }
p { color: var(--muted); margin: 0 0 14px; max-width: 60ch; } .ink { color: var(--ink); }
a, button { display: inline-flex; align-items: center; min-height: 44px; font: inherit; color: var(--ink); background: none; border: 0; padding: 0; margin: 0 24px 0 0; cursor: pointer; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }
.path { color: var(--ink); overflow-wrap: anywhere; }
</style></head>
<body>
<svg class="logo" viewBox="0 0 248 248" aria-hidden="true">${LOGO_PATHS}</svg>
<h1>Nothing here</h1>
<p>We couldn't find <span class="path">${esc(path)}</span>. It may have moved, or the link might be wrong.</p>
<a href="/">All subjects</a><button type="button" onclick="history.length > 1 ? history.back() : location.assign('/')">Go back</button>
</body></html>`;
}
