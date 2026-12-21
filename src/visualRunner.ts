/**
 * The visual part of `web-catalog test --visual`: per story, screenshot every viewport through
 * the Chrome DevTools Protocol and check it against the baseline (see ./visual.ts).
 */
import { appendFile } from 'node:fs/promises';
import { relative } from 'node:path';

import { loadConfig, type UserConfig } from './config';
import { isRecord } from './guards';
import { log } from './log';
import { withTimeout } from './timeout';
import type { IndexEntry } from './types';
import {
  checkSnapshot,
  countByStatus,
  defaultMissing,
  isVisualFailure,
  percent,
  platformDir,
  resetReport,
  snapshotFile,
  summaryMarkdown,
  writeReport,
  type MissingBaseline,
  type SnapshotOptions,
  type VisualResult,
} from './visual';
import {
  DEFAULT_VIEWPORT,
  mergeVisualSettings,
  toVisualSettings,
  type Viewport,
  type VisualSettings,
} from './visualSettings';

export type ScreenshotOptions = {
  /** Overwrite the baselines instead of comparing. */
  update?: boolean | undefined;
  /** Baseline folder, used as is (no platform folder added). Default: config `visual.dir` + platform. */
  dir?: string | undefined;
  /** Report folder. Default: config `visual.reportDir`. */
  reportDir?: string | undefined;
  /** No baseline yet: write it, fail, or just report it. Default: fail on CI, write elsewhere. */
  missing?: MissingBaseline | undefined;
};

function isArea(value: unknown): value is { x: number; y: number; width: number; height: number } {
  return (
    isRecord(value) &&
    ['x', 'y', 'width', 'height'].every((k) => typeof value[k] === 'number' && value[k] >= 0)
  );
}

async function setViewport(view: Bun.WebView, v: Viewport): Promise<void> {
  await view.cdp('Emulation.setDeviceMetricsOverride', {
    width: v.width,
    height: v.height,
    deviceScaleFactor: 1,
    mobile: false,
  });
}

/** Screenshot of the story's box (beyond the viewport when it is taller), as PNG bytes. */
async function screenshot(view: Bun.WebView, settings: VisualSettings): Promise<Uint8Array> {
  const area: unknown = await view.evaluate(
    `globalThis.__WEB_CATALOG__.prepareCapture(${JSON.stringify(settings.mask ?? [])})`,
  );
  if (!isArea(area)) throw new Error('the preview did not report the area to capture');
  if (settings.delay !== undefined) await Bun.sleep(settings.delay);
  const shot: unknown = await view.cdp('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { ...area, scale: 1 },
  });
  if (!isRecord(shot) || typeof shot['data'] !== 'string')
    throw new Error('Chrome returned no screenshot');
  return Uint8Array.fromBase64(shot['data']);
}

export type VisualRun = { snapshots: SnapshotOptions; defaults: VisualSettings; timeout: number };

/** One screenshot per viewport of the story that is on screen, each checked against its baseline. */
export async function checkVisual(
  view: Bun.WebView,
  entry: IndexEntry,
  run: VisualRun,
): Promise<VisualResult[]> {
  if (entry.tags.includes('!visual')) return [];
  const fromStory = toVisualSettings(
    await view.evaluate('globalThis.__WEB_CATALOG__.visualParameters()'),
  );
  const settings = mergeVisualSettings(run.defaults, fromStory);
  if (settings.disable === true) return [];
  const label = `${entry.title} › ${entry.name}`;
  const results: VisualResult[] = [];
  try {
    for (const viewport of settings.viewports ?? [DEFAULT_VIEWPORT]) {
      const file = snapshotFile(entry.id, viewport);
      const base = { id: entry.id, label, viewport, file };
      try {
        // oxlint-disable-next-line no-await-in-loop -- ビューポートを切り替えながら同じページを順に撮る
        await setViewport(view, viewport);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        const png = await withTimeout(screenshot(view, settings), run.timeout, entry.id);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        results.push({ ...base, ...(await checkSnapshot(run.snapshots, file, png, settings)) });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        results.push({ ...base, status: 'error', message, images: {} });
      }
    }
  } finally {
    await view.evaluate('globalThis.__WEB_CATALOG__.endCapture()');
    await setViewport(view, DEFAULT_VIEWPORT);
  }
  return results;
}

export function reportVisual(results: VisualResult[]): void {
  for (const r of results) {
    const size = `${String(r.viewport.width)}×${String(r.viewport.height)}`;
    if (isVisualFailure(r)) console.log(`      visual ${r.status} ${size}: ${r.message ?? ''}`);
    else if (r.status === 'new' || r.status === 'updated')
      console.log(log.dim(`      visual ${r.status} ${size} → ${r.file}`));
    else if (r.diffPixels !== undefined && r.diffPixels > 0)
      console.log(log.dim(`      visual ${size}: ${percent(r.diffRatio ?? 0)} within tolerance`));
  }
}

export async function prepareVisual(
  cwd: string | undefined,
  overrides: Partial<UserConfig>,
  o: ScreenshotOptions,
  timeout: number,
): Promise<VisualRun> {
  const config = await loadConfig(cwd, overrides);
  const snapshots: SnapshotOptions = {
    dir: o.dir ?? platformDir(config.visualDir),
    reportDir: o.reportDir ?? config.visualReportDir,
    update: o.update === true,
    missing: o.missing ?? defaultMissing(),
  };
  await resetReport(snapshots.reportDir);
  return { snapshots, defaults: config.visual, timeout };
}

/** Report files, the GitHub Actions job summary (when running there) and a one-line tally. */
export async function finishVisual(run: VisualRun, results: VisualResult[]): Promise<string> {
  const reportPath = await writeReport(run.snapshots.reportDir, results);
  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile !== undefined && summaryFile !== '')
    await appendFile(
      summaryFile,
      summaryMarkdown(
        results,
        `Visual tests (${relative(process.cwd(), run.snapshots.dir) || '.'})`,
      ),
    );
  const counts = countByStatus(results);
  const tally = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${String(n)} ${status}`)
    .join(', ');
  log.info(
    `visual: ${tally === '' ? 'no screenshots' : tally} ${log.dim(`→ ${relative(process.cwd(), reportPath)}`)}`,
  );
  return reportPath;
}
