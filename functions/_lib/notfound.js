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
:root { --bg: #fff; --fg: #000; --mid: #6b6b6b; --m: 36px; --top: 80px; color-scheme: light; }
:root[data-theme="dark"] { --bg: #000; --fg: #fff; --mid: #969696; color-scheme: dark; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #000; --fg: #fff; --mid: #969696; color-scheme: dark; } }
@media (max-width: 759px) { :root { --m: 16px; --top: 52px; } }
* { box-sizing: border-box; border-radius: 0; }
html { background: var(--bg); }
body { margin: 0; padding: 0 var(--m) 40px; background: var(--bg); color: var(--fg); font: 500 16px/1.45 'Inter Tight', 'Helvetica Neue', Helvetica, Arial, sans-serif; letter-spacing: -.006em; -webkit-font-smoothing: antialiased; -webkit-text-size-adjust: 100%; }
header { min-height: var(--top); display: flex; align-items: center; }
header > a, header > span { display: flex; align-items: center; min-height: 44px; margin-left: -3px; } .logo { display: block; width: 44px; height: 44px; }
.jbr-ink { fill: var(--fg); } .jbr-ring { stroke: var(--fg); }
.big { font-size: clamp(44px, min(9vw, 17vh), 170px); line-height: 1.07; letter-spacing: -.055em; margin: 4vh 0 0 -.055em; }
h1 { font: inherit; margin: 0; color: var(--mid); text-wrap: balance; }
.big a, .big button { display: inline; font: inherit; letter-spacing: inherit; line-height: inherit; color: var(--fg); background: none; border: 0; padding: 0; text-align: left; text-decoration: none; cursor: pointer; white-space: nowrap; }
@media (hover: hover) { .big:has(a:hover, button:hover) :is(a, button):not(:hover) { color: var(--mid); } }
p { color: var(--mid); margin: 28px 0 0; max-width: 40em; font-size: clamp(16px, 1.45vw, 22px); line-height: 1.3; }
.ink { color: var(--fg); overflow-wrap: anywhere; }
p a { display: inline-block; padding: 10px 0; color: var(--fg); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
a:focus-visible, button:focus-visible { outline: 2px solid var(--fg); outline-offset: 4px; }
</style></head>
<body>
<header><a href="/" aria-label="JB Revision: all subjects"><svg class="logo" viewBox="0 0 248 248" aria-hidden="true">${LOGO_PATHS}</svg></a></header>
<main>
<div class="big">
<h1>Nothing here.</h1>
<a href="/">All subjects</a>, <button type="button" onclick="history.length > 1 ? history.back() : location.assign('/')">go back</button>
</div>
<p>We couldn't find <span class="ink">${esc(path)}</span>. It may have moved, or the link might be wrong.</p>
</main>
</body></html>`;
}
