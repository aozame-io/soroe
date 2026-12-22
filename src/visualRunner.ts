/**
 * The visual part of `soroe test --visual`: per story, screenshot every mode / viewport
 * through the Chrome DevTools Protocol and check it against the baseline (see ./visual.ts).
 */
import { appendFile } from 'node:fs/promises';
import { relative } from 'node:path';

import { loadConfig, type ConfigOverrides } from './config';
import { isRecord } from './guards';
import { log } from './log';
import { isHeld } from './runnerPage';
import { withTimeout } from './timeout';
import type { IndexEntry } from './types';
import {
  checkSnapshot,
  defaultMissing,
  isVisualFailure,
  obsoleteBaselines,
  platformDir,
  readBaseline,
  snapshotFile,
  type MissingBaseline,
  type SnapshotOptions,
  type VisualResult,
} from './visual';
import {
  capture,
  hasMedia,
  planShots,
  prepare,
  setMedia,
  setViewport,
  stableShot,
} from './visualCapture';
import { countByStatus, percent, resetReport, summaryMarkdown, writeReport } from './visualReport';
import {
  DEFAULT_VIEWPORT,
  mergeVisualSettings,
  toVisualSettings,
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

export type VisualRun = { snapshots: SnapshotOptions; defaults: VisualSettings; timeout: number };

/** Render the story again with a mode's globals (loaders, play and all), as the mode would look. */
async function renderMode(
  view: Bun.WebView,
  entry: IndexEntry,
  globals: Record<string, unknown>,
  timeout: number,
): Promise<void> {
  const raw: unknown = await withTimeout(
    view.evaluate(
      `globalThis.__SOROE__.test(${JSON.stringify(entry.id)}, ${JSON.stringify(globals)})`,
    ),
    timeout,
    entry.id,
  );
  if (isRecord(raw) && raw['status'] === 'failed') {
    const error = typeof raw['error'] === 'string' ? raw['error'] : 'see the test output';
    throw new Error(`the story failed in this mode: ${error}`);
  }
}

/** One screenshot per mode / viewport of the story that is on screen, each checked against its baseline. */
export async function checkVisual(
  view: Bun.WebView,
  entry: IndexEntry,
  run: VisualRun,
): Promise<VisualResult[]> {
  const fromStory: unknown = await view.evaluate('globalThis.__SOROE__.visualParameters()');
  const layers = isRecord(fromStory) ? fromStory : {};
  const settings = mergeVisualSettings(
    run.defaults,
    toVisualSettings(layers['chromatic']),
    toVisualSettings(layers['visual']),
  );
  if (settings.disable === true) return [];
  const label = `${entry.title} › ${entry.name}`;
  const results: VisualResult[] = [];
  const media = hasMedia(settings);
  try {
    if (media) await setMedia(view, settings);
    const shots = await planShots(view, settings);
    for (const [i, { mode, globals, viewport }] of shots.entries()) {
      const file = snapshotFile(entry.id, viewport, mode);
      const base = { id: entry.id, label, viewport, file, ...(mode === undefined ? {} : { mode }) };
      try {
        // oxlint-disable-next-line no-await-in-loop -- モード・ビューポートを切り替えながら同じページを順に撮る
        await setViewport(view, viewport);
        // The story on screen already has the initial globals; other modes render it again.
        if (globals !== undefined && (i > 0 || Object.keys(globals).length > 0))
          // oxlint-disable-next-line no-await-in-loop -- 同上
          await renderMode(view, entry, globals, run.timeout);
        // oxlint-disable-next-line no-await-in-loop -- 同上
        const result = await withTimeout(
          (async () => {
            const { area, ignore } = await prepare(view, settings);
            if (settings.delay !== undefined) await Bun.sleep(settings.delay);
            const baseline = await readBaseline(run.snapshots, file);
            const { png, note } = await stableShot(() => capture(view, area, viewport), baseline);
            return checkSnapshot(run.snapshots, file, png, settings, {
              ignore,
              baseline: baseline ?? null,
              note,
            });
          })(),
          run.timeout,
          entry.id,
        );
        results.push({ ...base, ...result });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        results.push({ ...base, status: 'error', message, images: {} });
      }
    }
  } finally {
    // A story that hangs in one of its modes holds the page, which the runner then replaces
    if (!(await isHeld(view))) await view.evaluate('globalThis.__SOROE__.endCapture()');
    await setViewport(view, DEFAULT_VIEWPORT);
    if (media) await setMedia(view, {});
  }
  return results;
}

export function reportVisual(results: VisualResult[]): string[] {
  const lines: string[] = [];
  for (const r of results) {
    const size = `${String(r.viewport.width)}×${String(r.viewport.height)}`;
    const what = r.mode === undefined ? size : `${r.mode} (${size})`;
    if (isVisualFailure(r)) lines.push(`      visual ${r.status} ${what}: ${r.message ?? ''}`);
    else if (r.status === 'new' || r.status === 'updated') {
      const note = r.message === undefined ? '' : ` (${r.message})`;
      lines.push(log.dim(`      visual ${r.status} ${what} → ${r.file}${note}`));
    } else if (r.diffPixels !== undefined && r.diffPixels > 0)
      lines.push(log.dim(`      visual ${what}: ${percent(r.diffRatio ?? 0)} within tolerance`));
  }
  return lines;
}

export async function prepareVisual(
  cwd: string | undefined,
  overrides: ConfigOverrides,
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

/**
 * Report files, the GitHub Actions job summary (when running there) and a one-line tally.
 * `complete` = every story ran (no filter), so baselines no story produced are obsolete.
 */
export async function finishVisual(
  run: VisualRun,
  results: VisualResult[],
  complete = false,
): Promise<string> {
  const all = [...results];
  if (complete) {
    const stale = await obsoleteBaselines(
      run.snapshots,
      results.map((r) => r.file),
    );
    for (const file of stale) {
      all.push({
        id: file.replace(/\.png$/u, ''),
        label: file,
        viewport: DEFAULT_VIEWPORT,
        file,
        status: 'obsolete',
        message: run.snapshots.update
          ? 'deleted: no story produces this baseline any more'
          : 'no story produces this baseline any more (--update deletes it)',
        images: {},
      });
    }
  }
  const reportPath = await writeReport(run.snapshots.reportDir, all);
  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile !== undefined && summaryFile !== '')
    await appendFile(
      summaryFile,
      summaryMarkdown(all, `Visual tests (${relative(process.cwd(), run.snapshots.dir) || '.'})`),
    );
  const counts = countByStatus(all);
  const tally = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${String(n)} ${status}`)
    .join(', ');
  log.info(
    `visual: ${tally === '' ? 'no screenshots' : tally} ${log.dim(`→ ${relative(process.cwd(), reportPath)}`)}`,
  );
  return reportPath;
}
