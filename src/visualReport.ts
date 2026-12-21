/**
 * The results of the visual tests for people: the HTML report with baseline, screenshot and diff
 * side by side, `report.json`, and the Markdown table for the GitHub Actions job summary.
 */
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

import type { VisualResult, VisualStatus } from './visual';

export function percent(ratio: number): string {
  return `${(ratio * 100).toFixed(2)}%`;
}

export function countByStatus(results: VisualResult[]): Record<VisualStatus, number> {
  const counts: Record<VisualStatus, number> = {
    passed: 0,
    new: 0,
    updated: 0,
    changed: 0,
    missing: 0,
    error: 0,
    obsolete: 0,
  };
  for (const r of results) counts[r.status] += 1;
  return counts;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function figure(caption: string, src: string | undefined): string {
  if (src === undefined) return '';
  const href = escapeHtml(src);
  return `<figure><figcaption>${caption}</figcaption><a href="${href}"><img src="${href}" alt="${caption}" loading="lazy"></a></figure>`;
}

function card(r: VisualResult): string {
  const size = `${String(r.viewport.width)}×${String(r.viewport.height)}`;
  const note = r.message === undefined ? '' : `<p class="note">${escapeHtml(r.message)}</p>`;
  return `<section class="card ${r.status}">
<h2><span class="status">${r.status}</span> ${escapeHtml(r.label)} <small>${size} · ${escapeHtml(r.file)}</small></h2>
${note}<div class="images">${figure('baseline', r.images.baseline)}${figure('actual', r.images.actual)}${figure('diff', r.images.diff)}</div>
</section>`;
}

const REPORT_CSS = `
body{margin:0;padding:1.5rem;font:14px/1.5 ui-sans-serif,system-ui,sans-serif;color:#1f2328;background:#f6f8fa}
h1{margin:0 0 .5rem;font-size:1.4rem}
.counts{display:flex;flex-wrap:wrap;gap:.5rem;margin:0 0 1.5rem;padding:0;list-style:none}
.counts li{padding:.2rem .6rem;border-radius:999px;background:#fff;border:1px solid #d0d7de}
.card{margin:0 0 1rem;padding:1rem;border:1px solid #d0d7de;border-radius:8px;background:#fff}
.card h2{margin:0;font-size:1rem}
.card small{font-weight:normal;color:#59636e}
.status{display:inline-block;padding:0 .5rem;border-radius:4px;font-size:.8rem;text-transform:uppercase;color:#fff;background:#59636e}
.changed .status,.missing .status,.error .status{background:#cf222e}
.new .status,.updated .status{background:#0969da}
.obsolete .status{background:#9a6700}
.passed .status{background:#1a7f37}
.note{margin:.5rem 0 0;color:#59636e}
.images{display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:1rem;margin-top:.75rem}
figure{margin:0}
figcaption{font-size:.8rem;color:#59636e}
img{max-width:100%;border:1px solid #d0d7de;background:repeating-conic-gradient(#eee 0 25%,#fff 0 50%) 0 0/16px 16px}
`;

/** Write `index.html` (failures and new baselines first) and `report.json` into the report folder. */
export async function writeReport(reportDir: string, results: VisualResult[]): Promise<string> {
  const counts = countByStatus(results);
  const order: VisualStatus[] = [
    'error',
    'missing',
    'changed',
    'obsolete',
    'updated',
    'new',
    'passed',
  ];
  const sorted = results.toSorted((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
  const items = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `<li>${status}: ${String(n)}</li>`)
    .join('');
  const shown = sorted.filter((r) => r.status !== 'passed');
  const body =
    shown.length === 0 ? '<p>No visual changes.</p>' : shown.map((r) => card(r)).join('\n');
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Visual test report</title><style>${REPORT_CSS}</style></head>
<body><h1>Visual test report</h1><ul class="counts">${items}</ul>
${body}
</body>
</html>
`;
  const path = join(reportDir, 'index.html');
  await mkdir(reportDir, { recursive: true });
  await Promise.all([
    Bun.write(path, html),
    Bun.write(join(reportDir, 'report.json'), `${JSON.stringify({ counts, results }, null, 2)}\n`),
  ]);
  return path;
}

/** A Markdown table cell: no pipes or line breaks, and no HTML (GitHub would render it). */
const cell = (s: string): string =>
  s
    .replaceAll('|', String.raw`\|`)
    .replaceAll('\n', ' ')
    .replaceAll('<', '&lt;');

/** Markdown for `$GITHUB_STEP_SUMMARY`: counts plus one line per story that needs a look. */
export function summaryMarkdown(results: VisualResult[], title = 'Visual tests'): string {
  const counts = countByStatus(results);
  const line = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${status} ${String(n)}`)
    .join(' · ');
  const rows = results
    .filter((r) => r.status !== 'passed')
    .map((r) => `| ${r.status} | ${cell(r.label)} | ${cell(r.file)} | ${cell(r.message ?? '')} |`);
  const table =
    rows.length === 0
      ? ['No visual changes.']
      : ['| status | story | file | detail |', '| --- | --- | --- | --- |', ...rows];
  return [`### ${title}`, '', line === '' ? 'No stories.' : line, '', ...table, ''].join('\n');
}

export async function resetReport(reportDir: string): Promise<void> {
  await rm(reportDir, { recursive: true, force: true });
}
