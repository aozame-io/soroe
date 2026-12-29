/**
 * The coverage as pages to browse, for the catalog's test widget: `index.html` lists the files, and
 * each file has a page with its source and how often every line ran (what Istanbul's `html`
 * reporter shows in Storybook, without scripts).
 */
import { mkdir, readdir, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';

import { REPORT_BASE_CSS, reportPartsCss, reportTable } from '../request/reportStyle';
import { allTotals, percent, sorted, totalsOf, type Totals } from './totals';
import type { CoverageMap, FileCoverage } from './v8';

const STYLE = `${REPORT_BASE_CSS}
.soroe-table td { font-variant-numeric: tabular-nums; }
.source { width: 100%; border-collapse: collapse; font: 12px/1.5 var(--soroe-font-mono); background: var(--soroe-surface); border: 1px solid var(--soroe-border); }
.source td { padding: 0 12px; white-space: pre; }
.source td:nth-child(-n+2) { width: 1%; color: var(--soroe-text-muted); text-align: right; user-select: none; }
.hit { background: var(--soroe-success-soft); }
.miss { background: var(--soroe-danger-soft); }
`;

const page = async (title: string, body: string): Promise<string> => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${Bun.escapeHTML(title)}</title>
<style>${await reportPartsCss('table')}${STYLE}</style>
</head>
<body>
${body}
</body>
</html>
`;

const cell = (part: [number, number]): string =>
  `<td>${percent(part)}% (${String(part[0])}/${String(part[1])})</td>`;
const cells = (t: Totals): string => cell(t.lines) + cell(t.functions);

function sourcePage(name: string, source: string, file: FileCoverage): Promise<string> {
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
      `<tr><th scope="row"><a href="${link}">${Bun.escapeHTML(name)}</a></th>${cells(totalsOf(file))}</tr>`,
  );
  const index = await page(
    'Coverage',
    `<h1>Coverage</h1>
${reportTable(
  'Coverage of each file',
  `<thead><tr><th>File</th><th>Lines</th><th>Functions</th></tr></thead>
<tbody><tr><th scope="row">All files</th>${cells(allTotals(map))}</tr>
${rows.join('\n')}</tbody>`,
)}`,
  );
  await Promise.all([
    Bun.write(join(dir, 'index.html'), index),
    ...files.map(async ({ path, name, link, file }) => {
      const source = await Bun.file(path)
        .text()
        .catch(() => '');
      await Bun.write(join(dir, link), await sourcePage(name, source, file));
    }),
  ]);
}
