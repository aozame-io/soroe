/**
 * Baselines and reports of the visual tests (`web-catalog test --visual`).
 *
 * Baselines are plain PNG files under `<dir>/<platform>/`, meant to be committed. The platform is
 * part of the path because fonts and anti-aliasing differ between macOS, Linux and Windows:
 * comparing across them would only report noise.
 */
import { mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { compareImages } from './imageDiff';
import { decodePng, encodePng } from './png';
import { DEFAULT_VIEWPORT, type Viewport, type VisualSettings } from './visualSettings';

/** What to do when a story has no baseline yet. */
export type MissingBaseline = 'write' | 'fail' | 'skip';

export const MISSING_MODES: readonly MissingBaseline[] = ['write', 'fail', 'skip'];

export type SnapshotOptions = {
  /** Folder that holds the baselines (already including the platform folder). */
  dir: string;
  /** Folder for the HTML report and the images of failed comparisons. */
  reportDir: string;
  /** Overwrite baselines with the new screenshots instead of comparing. */
  update: boolean;
  missing: MissingBaseline;
};

export type VisualStatus = 'passed' | 'new' | 'updated' | 'changed' | 'missing' | 'error';

export type VisualResult = {
  id: string;
  /** `Title › Name`, for humans. */
  label: string;
  viewport: Viewport;
  /** File name of the baseline inside the snapshot folder. */
  file: string;
  status: VisualStatus;
  diffPixels?: number | undefined;
  diffRatio?: number | undefined;
  message?: string | undefined;
  /** Images copied into the report, relative to the report folder. */
  images: { baseline?: string; actual?: string; diff?: string };
};

export function isVisualFailure(r: Pick<VisualResult, 'status'>): boolean {
  return r.status === 'changed' || r.status === 'missing' || r.status === 'error';
}

/** Defaults to `CI` → fail (a forgotten baseline must not pass silently), elsewhere → write. */
export function defaultMissing(
  env: Record<string, string | undefined> = process.env,
): MissingBaseline {
  const ci = env['CI'];
  return ci !== undefined && ci !== '' && ci !== 'false' && ci !== '0' ? 'fail' : 'write';
}

export function platformDir(dir: string, platform: string = process.platform): string {
  return join(dir, platform);
}

/** `button--primary.png`, or `button--primary@375x667.png` for any non-default viewport. */
export function snapshotFile(id: string, viewport: Viewport): string {
  const isDefault =
    viewport.width === DEFAULT_VIEWPORT.width && viewport.height === DEFAULT_VIEWPORT.height;
  return isDefault ? `${id}.png` : `${id}@${String(viewport.width)}x${String(viewport.height)}.png`;
}

/** Every tolerance that is set must hold; with none set, any differing pixel fails. */
function within(diffPixels: number, diffRatio: number, s: VisualSettings): boolean {
  const { maxDiffPixels, maxDiffPixelRatio } = s;
  if (maxDiffPixels === undefined && maxDiffPixelRatio === undefined) return diffPixels === 0;
  return (
    (maxDiffPixels === undefined || diffPixels <= maxDiffPixels) &&
    (maxDiffPixelRatio === undefined || diffRatio <= maxDiffPixelRatio)
  );
}

async function save(path: string, data: Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await Bun.write(path, data);
}

/** Compare one screenshot with its baseline (or write the baseline), copying evidence into the report. */
export async function checkSnapshot(
  o: SnapshotOptions,
  file: string,
  png: Uint8Array,
  settings: VisualSettings,
): Promise<Pick<VisualResult, 'status' | 'diffPixels' | 'diffRatio' | 'message' | 'images'>> {
  const baselinePath = join(o.dir, file);
  const baselineFile = Bun.file(baselinePath);
  const stem = file.replace(/\.png$/u, '');
  const evidence = (kind: 'baseline' | 'actual' | 'diff'): string => `images/${stem}.${kind}.png`;
  const exists = await baselineFile.exists();
  const actual = await decodePng(png);

  if (!exists) {
    if (o.update || o.missing === 'write') {
      await save(baselinePath, png);
      return { status: 'new', images: {} };
    }
    await save(join(o.reportDir, evidence('actual')), png);
    return o.missing === 'fail'
      ? {
          status: 'missing',
          message: `no baseline at ${baselinePath} (run with --update and commit it)`,
          images: { actual: evidence('actual') },
        }
      : { status: 'new', images: { actual: evidence('actual') } };
  }

  const baselineBytes = await baselineFile.bytes();
  const result = compareImages(await decodePng(baselineBytes), actual, settings.threshold);
  const { diffPixels, diffRatio } = result;
  if (result.sameSize && within(diffPixels, diffRatio, settings))
    return { status: 'passed', diffPixels, diffRatio, images: {} };
  if (o.update) {
    await save(baselinePath, png);
    return { status: 'updated', diffPixels, diffRatio, images: {} };
  }
  await Promise.all([
    save(join(o.reportDir, evidence('baseline')), baselineBytes),
    save(join(o.reportDir, evidence('actual')), png),
    save(join(o.reportDir, evidence('diff')), await encodePng(result.diff)),
  ]);
  const size = result.sameSize
    ? ''
    : ` (size ${String(result.diff.width)}×${String(result.diff.height)} max; baseline and screenshot differ)`;
  return {
    status: 'changed',
    diffPixels,
    diffRatio,
    message: `${String(diffPixels)} px differ (${percent(diffRatio)})${size}`,
    images: {
      baseline: evidence('baseline'),
      actual: evidence('actual'),
      diff: evidence('diff'),
    },
  };
}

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
  const order: VisualStatus[] = ['error', 'missing', 'changed', 'updated', 'new', 'passed'];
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
