/** The preview page (`iframe.html`): its template and the finishing touches of the static build. */
import { isRecord } from './guards';

/** Bun output path (`./assets/x.js`) -> URL path without leading slash (`assets/x.js`). */
export const outputPath = (p: string): string => p.replace(/^\.\//u, '').replaceAll('\\', '/');

/** `iframe.html`, shared by the dev server and the static build. Paths are relative to the page. */
export function iframeHtml(styles: string, script: string, head: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview</title>
<link rel="stylesheet" href="${styles}">
${head}
</head>
<body class="sb-show-main sb-main-padded" data-layout="padded">
<div id="storybook-root"></div>
<div id="docs-root" hidden></div>
<div id="error-display" hidden><h1>Failed to render story</h1><pre class="wc-error-message"></pre><pre class="wc-error-stack"></pre></div>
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

/**
 * Adds what Bun's HTML bundler leaves out of `iframe.html`:
 * - stylesheets of lazily loaded story chunks (Bun emits them but nothing loads them), linked up
 *   front like before so a story never renders unstyled;
 * - `modulepreload` for chunks the entry imports statically, so they download in parallel with it;
 * - the user's `previewHead`, last, so it can override the catalog's styles.
 */
export function finishIframeHtml(
  html: string,
  files: Map<string, Blob>,
  metafile: unknown,
  previewHead: string,
): string {
  const end = html.lastIndexOf('</head>');
  if (end === -1) throw new Error('iframe.html has no </head>');
  const css = [...files.keys()].filter((p) => p.endsWith('.css') && !html.includes(`./${p}"`));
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
  for (const [path, out] of Object.entries(outputs)) {
    const p = outputPath(path);
    if (!p.endsWith('.js') || !html.includes(`./${p}"`) || !isRecord(out)) continue;
    const imports = Array.isArray(out['imports']) ? out['imports'] : [];
    return imports.flatMap((i: unknown) =>
      isRecord(i) && i['kind'] === 'import-statement' && typeof i['path'] === 'string'
        ? [outputPath(i['path'])]
        : [],
    );
  }
  return [];
}
