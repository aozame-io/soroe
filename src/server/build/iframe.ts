/** The preview page (`iframe.html`): its template and the finishing touches of the static build. */
import { isRecord } from '../../shared/guards';
import { ownPath } from '../../shared/ownPaths';
import { openClosedPage } from '../../story/run/closedPage';
import { NAME_PREFIX, pageDevice } from '../../story/run/pageDevice';

/** Bun output path (`./assets/x.js`) -> URL path without leading slash (`assets/x.js`). */
export const outputPath = (p: string): string => p.replace(/^\.\//u, '').replaceAll('\\', '/');

/**
 * Tells the manager around the page what fails while the page starts: its script does not come, or the
 * project's preview file throws. Without it the canvas would stay empty and nobody would say why. The
 * manager stops listening once the preview is ready (src/ui/manager/canvas/canvasLoading.ts).
 */
export const TELL_FAILURES = `(() => {
  if (parent === window) return;
  const tell = (message) => parent.postMessage({ soroe: true, type: 'previewFailed', message: String(message) }, location.origin);
  addEventListener('error', (e) => {
    if (e.target instanceof HTMLScriptElement) {
      if (e.target.type === 'module') tell('Could not load ' + e.target.src);
    } else if (e.message) tell(e.message);
  }, true);
  addEventListener('unhandledrejection', (e) => tell(e.reason?.message ?? e.reason));
})()`;

/** Before every module of the page: one can look at `navigator` when it is loaded, and never again. */
export const PAGE_DEVICE = `globalThis.soroePageDevice = (${pageDevice.toString()})(${JSON.stringify(NAME_PREFIX)})`;

/** Before every other script, the project's `previewHead` too: any of them can read `localStorage`. */
export const OPEN_CLOSED_PAGE = `(${openClosedPage.toString()})()`;

/** The tokens, then what uses them. Not scheme.css: the page is the project's, its color scheme too. */
export const PREVIEW_STYLES = [
  ownPath('#ui/tokens.css'),
  ownPath('#internal/ui/preview/styles.css'),
];

/** `iframe.html`, shared by the dev server and the static build. Paths are relative to the page. */
export function iframeHtml(
  styles: readonly string[],
  script: string,
  head: string,
  body = '',
): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview</title>
<script>${TELL_FAILURES}</script>
<script>${OPEN_CLOSED_PAGE}</script>
<script>${PAGE_DEVICE}</script>
${styles.map((path) => `<link rel="stylesheet" href="${path}">`).join('\n')}
${head}
</head>
<body class="sb-show-main sb-main-padded" data-layout="padded">
${body}<div id="storybook-root"></div>
<div id="docs-root" hidden></div>
<div id="error-display" role="alert" hidden><div id="error-art"></div><h1>Failed to render story</h1><p id="error-hint"></p><pre id="error-message"></pre><pre id="error-stack"></pre></div>
<script type="module" src="./${script}"></script>
</body>
</html>`;
}

/**
 * `previewHead` for the dev page. Bun's dev server bundles the page and fails on URLs it can't
 * resolve (`/fonts.css` served from `staticDirs`), so the user's HTML is written by the browser
 * while it parses `<head>`: links load and scripts run in place, exactly as written, unbundled.
 */
export function devPreviewHead(head: string): string {
  if (head === '') return '';
  const literal = JSON.stringify(head).replaceAll('<', String.raw`\u003c`);
  return `<script>document.write(${literal})</script>`;
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/u;

/**
 * `define` for the dev page. Bun's dev server takes no `define`, so the replacements that can be
 * made at run time are: `process.env.NAME` (a `process.env` object) and plain names (globals).
 * Others, such as `import.meta.env.NAME`, only apply in builds.
 */
export function devDefines(define: Record<string, string>): string {
  const env: string[] = [];
  const globals: string[] = [];
  Object.entries(define).forEach(([key, code]) => {
    const name = key.startsWith('process.env.') ? key.slice('process.env.'.length) : undefined;
    if (name !== undefined && IDENTIFIER.test(name)) env.push(`${JSON.stringify(name)}:${code}`);
    else if (IDENTIFIER.test(key)) globals.push(`globalThis[${JSON.stringify(key)}]=${code};`);
  });
  if (env.length === 0 && globals.length === 0) return '';
  const script = `globalThis.process??={};process.env=Object.assign(process.env??{},{${env.join(',')}});${globals.join('')}`;
  return `<script>${script.replaceAll('</', String.raw`<\/`)}</script>`;
}

/** The files a stylesheet of the build was made of, by its output path (Bun's metafile). */
function stylesheets(metafile: unknown): Map<string, string[]> {
  const outputs = isRecord(metafile) ? metafile['outputs'] : undefined;
  if (!isRecord(outputs)) return new Map();
  return new Map(
    Object.entries(outputs).flatMap(([path, out]): [string, string[]][] =>
      path.endsWith('.css') && isRecord(out) && isRecord(out['inputs'])
        ? [[outputPath(path), Object.keys(out['inputs'])]]
        : [],
    ),
  );
}

/**
 * Takes out of `files` the stylesheets of lazily loaded story chunks whose every source is in the
 * page's own stylesheet too: Bun puts the CSS of the whole catalog there, in import order, so the
 * same rules would be downloaded twice, one request per story file, before anything is drawn.
 */
export function dropRepeatedCss(html: string, files: Map<string, Blob>, metafile: unknown): void {
  const sheets = stylesheets(metafile);
  const inPage = new Set(
    [...sheets].flatMap(([path, inputs]) => (html.includes(`./${path}"`) ? inputs : [])),
  );
  sheets.forEach((inputs, path) => {
    if (!html.includes(`./${path}"`) && inputs.length > 0 && inputs.every((i) => inPage.has(i)))
      files.delete(path);
  });
}

/**
 * Adds what Bun's HTML bundler leaves out of `iframe.html`:
 * - stylesheets of lazily loaded story chunks that the page's own one lacks (nothing else loads
 *   them), linked up front so a story never renders unstyled;
 * - `modulepreload` for chunks the entry imports statically, so they download in parallel with it;
 * - the user's `previewHead`, last, so it can override the catalog's styles.
 */
export function finishIframeHtml(
  html: string,
  files: Map<string, Blob>,
  metafile: unknown,
  previewHead: string,
  previewBody = '',
): string {
  const end = html.lastIndexOf('</head>');
  if (end === -1) throw new Error('iframe.html has no </head>');
  const body = /<body[^>]*>\n?/u.exec(html);
  if (previewBody !== '' && body !== null) {
    const at = body.index + body[0].length;
    return finishIframeHtml(
      `${html.slice(0, at)}${previewBody}${html.slice(at)}`,
      files,
      metafile,
      previewHead,
    );
  }
  // Sorted: Bun lists outputs in the order its threads finish, and the same sources must give the
  // same page (and cascade order) on every build.
  const css = [...files.keys()]
    .filter((p) => p.endsWith('.css') && !html.includes(`./${p}"`))
    .toSorted();
  const tags = [
    ...css.map((p) => `<link rel="stylesheet" crossorigin href="./${p}">`),
    ...staticImports(metafile, html).map(
      (p) => `<link rel="modulepreload" crossorigin href="./${p}">`,
    ),
    previewHead,
  ].filter((t) => t !== '');
  return `${html.slice(0, end)}${tags.join('\n')}${html.slice(end)}`;
}

/** Chunks the page's entry script imports statically, from Bun's metafile. */
export function staticImports(metafile: unknown, html: string): string[] {
  const outputs = isRecord(metafile) ? metafile['outputs'] : undefined;
  if (!isRecord(outputs)) return [];
  const entry = Object.entries(outputs).find(([path, out]) => {
    const p = outputPath(path);
    return p.endsWith('.js') && html.includes(`./${p}"`) && isRecord(out);
  })?.[1];
  const imports = isRecord(entry) && Array.isArray(entry['imports']) ? entry['imports'] : [];
  return imports.flatMap((i: unknown) =>
    isRecord(i) && i['kind'] === 'import-statement' && typeof i['path'] === 'string'
      ? [outputPath(i['path'])]
      : [],
  );
}
