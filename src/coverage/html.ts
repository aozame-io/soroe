/**
 * The coverage as pages to browse, for the catalog's test widget: `index.html` lists the files, and
 * each file has a page with its source and how often every line ran (what Istanbul's `html`
 * reporter shows in Storybook, without scripts).
 */
import { mkdir, readdir, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { allTotals, percent, sorted, totalsOf, type Totals } from './report';
import type { CoverageMap, FileCoverage } from './v8';

const STYLE = `
:root { color-scheme: light dark; }
body { margin: 2rem; font: 14px/1.5 system-ui, sans-serif; }
h1 { font-size: 1.25rem; }
table { border-collapse: collapse; }
.files th, .files td { padding: .35rem 1rem .35rem 0; text-align: left; border-bottom: 1px solid #8884; }
.files td + td { font-variant-numeric: tabular-nums; }
.source { width: 100%; font: 12px/1.5 ui-monospace, monospace; }
.source td { padding: 0 .75rem; white-space: pre; }
.source td:nth-child(-n+2) { width: 1%; color: #888; text-align: right; user-select: none; }
.hit { background: #1f9d5522; }
.miss { background: #d6334b33; }
`;

const page = (title: string, body: string): string => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${Bun.escapeHTML(title)}</title>
<style>${STYLE}</style>
</head>
<body>
${body}
</body>
</html>
`;

const cell = (part: [number, number]): string =>
  `<td>${percent(part)}% (${String(part[0])}/${String(part[1])})</td>`;
const cells = (t: Totals): string => cell(t.lines) + cell(t.functions);

function sourcePage(name: string, source: string, file: FileCoverage): string {
  const t = totalsOf(file);
  const rows = source.split('\n').map((text, i) => {
    const count = file.lines.get(i + 1);
    const state = count === undefined ? '' : count > 0 ? ' class="hit"' : ' class="miss"';
    const times = count === undefined ? '' : `${String(count)}×`;
    return `<tr${state}><td>${String(i + 1)}</td><td>${times}</td><td>${Bun.escapeHTML(text)}</td></tr>`;
  });
  return page(
    name,
    `<p><a href="index.html">All files</a></p>
<h1>${Bun.escapeHTML(name)}</h1>
<p>${percent(t.lines)}% of lines, ${percent(t.functions)}% of functions</p>
<table class="source">${rows.join('\n')}</table>`,
  );
}

/** Writes the pages into `dir`, in place of the ones there. */
export async function writeCoverageHtml(
  map: CoverageMap,
  dir: string,
  root: string,
): Promise<void> {
  await mkdir(dir, { recursive: true });
  const old = await readdir(dir);
  await Promise.all(old.filter((f) => f.endsWith('.html')).map((f) => rm(join(dir, f))));
  const files = sorted(map).map(([path, file], i) => ({
    path,
    file,
    name: relative(root, path).replaceAll('\\', '/'),
    link: `file-${String(i + 1)}.html`,
  }));
  const rows = files.map(
    ({ name, link, file }) =>
      `<tr><td><a href="${link}">${Bun.escapeHTML(name)}</a></td>${cells(totalsOf(file))}</tr>`,
  );
  const index = page(
    'Coverage',
    `<h1>Coverage</h1>
<table class="files">
<tr><th>File</th><th>Lines</th><th>Functions</th></tr>
<tr><td>All files</td>${cells(allTotals(map))}</tr>
${rows.join('\n')}
</table>`,
  );
  await Promise.all([
    Bun.write(join(dir, 'index.html'), index),
    ...files.map(async ({ path, name, link, file }) => {
      const source = await Bun.file(path)
        .text()
        .catch(() => '');
      await Bun.write(join(dir, link), sourcePage(name, source, file));
    }),
  ]);
}
