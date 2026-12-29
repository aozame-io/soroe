import type { ResolvedConfig } from '../config/config';
/** The manager page (`index.html`): the catalog UI around the preview iframe. */
import type { ManagerBundle } from './builder';
import { VERSION } from './version';

/**
 * Light or dark before the UI's script has run, or a dark catalog would flash white: the mode shown last
 * (src/client/manager/layout.ts keeps it), on a first visit that of the OS. And white, where the user chose it.
 */
export const FIRST_PAINT = `(() => {
  let mode;
  try {
    mode = localStorage.getItem('soroe:shownMode');
    if (localStorage.getItem('soroe:lightShade') === '"white"') document.documentElement.dataset.soroeLight = 'white';
  } catch {}
  const dark = mode ? mode === '"dark"' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.soroeTheme = dark ? 'dark' : 'light';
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
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(config.title)}</title>${more.tags === undefined ? '' : `\n${more.tags}`}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%235b5bd6'/%3E%3Cpath d='M8 3 13 8 8 13 3 8Z' fill='white'/%3E%3C/svg%3E">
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
