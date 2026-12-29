import type { ResolvedConfig } from '../config/config';
/** The manager page (`index.html`): the catalog UI around the preview iframe. */
import { LOGO_ICON } from '../options/logo';
import type { ManagerBundle } from './builder';
import type { FirstEntries } from './firstEntries';
import { VERSION } from './version';

/**
 * Light or dark before the UI's script has run, or a dark catalog would flash white: the mode shown last
 * (src/client/manager/layout.ts keeps it), on a first visit that of the OS. And white, where the user chose it.
 * Then the canvas, where and as it was the last time this entry was open (src/client/manager/canvas/firstCanvas.ts).
 * On a first visit: docs pages are gray in the light, and a story that fills the canvas is likely white
 * (./firstEntries.ts), others show the canvas behind them.
 */
export const FIRST_PAINT = `(() => {
  let mode;
  try {
    mode = localStorage.getItem('soroe:shownMode');
    if (localStorage.getItem('soroe:lightShade') === '"white"') document.documentElement.dataset.soroeLight = 'white';
  } catch {}
  const dark = mode ? mode === '"dark"' : matchMedia('(prefers-color-scheme: dark)').matches;
  const { dataset, style } = document.documentElement;
  dataset.soroeTheme = dark ? 'dark' : 'light';
  const first = (name, value) => style.setProperty('--first-' + name, value);
  const path = new URLSearchParams(location.search).get('path') ?? '/';
  const entry = path === '/' ? dataset.soroeFirst ?? path : path;
  const isDocs = entry.startsWith('/docs/');
  if (!isDocs && path !== '/' && !path.startsWith('/story/')) return first('inset', '100% 0 0');
  if (isDocs) first('inset', '40px 0 0 300px');
  if (isDocs && !dark && !dataset.soroeLight) first('ground', 'var(--soroe-bg)');
  if ((dataset.soroeFull ?? '').split(' ').includes(entry.slice(7))) first('ground', 'var(--soroe-surface)');
  try {
    const { look, inset, colors } = JSON.parse(localStorage.getItem('soroe:firstCanvas'));
    first('inset', ['top', 'right', 'bottom', 'left'].map((side) => inset[side] + 'px').join(' '));
    const color = look === dataset.soroeTheme + (dataset.soroeLight ? ' white' : ' off-white') && colors[path];
    if (color) first('ground', color);
  } catch {}
})()`;

/** When the UI's script does not come. In English: the UI's language comes with the script. */
const NOT_LOADED =
  "document.getElementById('app').innerHTML='<p role=alert>The catalog could not be loaded. Check the connection, then reload the page.</p>'";

/** `managerHead` (Storybook's main.ts option) goes last in `<head>`, so it can override the UI's styles. */
export function managerHtml(
  config: ResolvedConfig,
  dev: boolean,
  bundle: ManagerBundle,
  more: {
    /** Lets this page send to the dev server (other sites' pages cannot read it). */
    wsToken?: string;
    /** The build has a `review.json` (`--review`). */
    review?: boolean;
    /** The catalogs of `compare` that have a list of their own: id to file. */
    reviews?: Record<string, string>;
    /** What other sites show with a link to the catalog (`share`). */
    tags?: string;
    /** For the first paint. Only a build has it. */
    entries?: FirstEntries;
  } = {},
): string {
  const cfg = JSON.stringify({
    title: config.title,
    dev,
    version: VERSION,
    features: config.features,
    tags: config.tags,
    refs: config.refs,
    compare: config.compare,
    docsMode: config.docsMode,
    wsToken: more.wsToken,
    review: more.review === true ? true : undefined,
    reviews: Object.keys(more.reviews ?? {}).length > 0 ? more.reviews : undefined,
    // The dev server has no pages for the links
    share: dev ? undefined : config.share,
    serverChannel: config.addons.some((a) => a.serverChannel !== undefined),
  }).replaceAll('<', String.raw`\u003c`);
  const { first, full = [] } = more.entries ?? {};
  const attributes = [
    ...(first === undefined ? [] : [` data-soroe-first="${escapeHtml(first)}"`]),
    ...(full.length === 0 ? [] : [` data-soroe-full="${escapeHtml(full.join(' '))}"`]),
  ].join('');
  return `<!doctype html>
<html lang="en"${attributes}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(config.title)}</title>${more.tags === undefined ? '' : `\n${more.tags}`}
<link rel="icon" href="${LOGO_ICON}">
<script>${FIRST_PAINT}</script>
<link rel="stylesheet" href="./${bundle.css}">
<script type="application/json" id="soroe-config">${cfg}</script>
<script type="module" src="./${bundle.js}" onerror="${NOT_LOADED}"></script>
${config.managerHead}
</head>
<body><div id="app"></div></body>
</html>`;
}

function escapeHtml(s: string): string {
  return s.replaceAll(/[&<>"']/gu, (c) => `&#${c.codePointAt(0) ?? 0};`);
}
