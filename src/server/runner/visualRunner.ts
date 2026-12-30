/**
 * The visual part of `soroe test --visual`: per story, screenshot every mode / viewport
 * through the Chrome DevTools Protocol and check it against the baseline (see ./visual.ts).
 */
import { appendFile } from 'node:fs/promises';
import { relative } from 'node:path';

import { log } from '../../shared/log';
import { withTimeout } from '../../shared/timeout';
import type { IndexEntry } from '../../shared/types';
import { assertRemovable } from '../build/removable';
import { loadConfig, type ConfigOverrides } from '../config/config';
import {
  checkSnapshot,
  defaultMissing,
  isVisualFailure,
  obsoleteBaselines,
  platformDir,
  readBaseline,
  snapshotFile,
  type SnapshotOptions,
  type VisualResult,
} from '../visual/visual';
import { hasMedia, planShots, setMedia, shoot, type Shot } from '../visual/visualCapture';
import {
  countByStatus,
  percent,
  resetReport,
  summaryMarkdown,
  writeReport,
} from '../visual/visualReport';
import {
  DEFAULT_VIEWPORT,
  type MissingBaseline,
  type VisualSettings,
} from '../visual/visualSettings';
import { enterShot, leaveShots } from './modeRuns';
import { isHeld } from './runnerPage';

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

/** Two modes whose names differ only in case or punctuation would overwrite each other's baseline. */
function sharedFiles(id: string, shots: Shot[]): Map<string, string> {
  const modes = new Map<string, string[]>();
  shots.forEach(({ mode, viewport }) => {
    if (mode === undefined) return;
    const file = snapshotFile(id, viewport, mode);
    modes.set(file, [...(modes.get(file) ?? []), mode]);
  });
  const messages = new Map<string, string>();
  modes.forEach((names, file) => {
    if (names.length < 2) return;
    const list = names.map((n) => `"${n}"`).join(' and ');
    messages.set(file, `the modes ${list} share the baseline ${file}: rename one of them`);
  });
  return messages;
}

/** One screenshot per mode / viewport of the story that is on screen, each checked against its baseline. */
export async function checkVisual(
  view: Bun.WebView,
  entry: IndexEntry,
  run: VisualRun,
  settings: VisualSettings,
  a11y: boolean,
): Promise<VisualResult[]> {
  const label = `${entry.title} › ${entry.name}`;
  const results: VisualResult[] = [];
  let shots: Shot[] = [];
  try {
    if (hasMedia(settings)) await setMedia(view, settings);
    shots = await planShots(view, settings);
    const shared = sharedFiles(entry.id, shots);
    // oxlint-disable-next-line no-restricted-syntax -- モード・ビューポートを切り替えながら同じページを順に撮る
    for (const [i, shot] of shots.entries()) {
      const { mode, viewport } = shot;
      const file = snapshotFile(entry.id, viewport, mode);
      const base = { id: entry.id, label, viewport, file, ...(mode === undefined ? {} : { mode }) };
      const clash = shared.get(file);
      if (clash !== undefined) {
        results.push({ ...base, status: 'error', message: clash, images: {} });
        continue;
      }
      try {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await enterShot(view, entry, shot, i === 0, settings, run.timeout, { visual: true, a11y });
        // oxlint-disable-next-line no-await-in-loop -- 同上
        const result = await withTimeout(
          (async () => {
            const baseline = await readBaseline(run.snapshots, file);
            const { png, note, ignore } = await shoot(view, settings, viewport, baseline);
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
    await leaveShots(view, shots, settings);
  }
  return results;
}

export function reportVisual(results: VisualResult[]): string[] {
  const lines: string[] = [];
  results.forEach((r) => {
    const size = `${String(r.viewport.width)}×${String(r.viewport.height)}`;
    const what = r.mode === undefined ? size : `${r.mode} (${size})`;
    if (isVisualFailure(r)) lines.push(`      visual ${r.status} ${what}: ${r.message ?? ''}`);
    else if (r.status === 'new' || r.status === 'updated') {
      const note = r.message === undefined ? '' : ` (${r.message})`;
      lines.push(log.dim(`      visual ${r.status} ${what} → ${r.file}${note}`));
    } else if (r.diffPixels !== undefined && r.diffPixels > 0)
      lines.push(log.dim(`      visual ${what}: ${percent(r.diffRatio ?? 0)} within tolerance`));
  });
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
  assertRemovable(snapshots.reportDir, [config.root, process.cwd()], '`visual.reportDir`');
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
    stale.forEach((file) => {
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
    });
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
