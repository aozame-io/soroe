/**
 * `web-catalog test`: builds the catalog, opens every story in a headless browser
 * (`Bun.WebView`, Chrome backend) and reports render errors, failed `play` functions
 * and accessibility violations (when `parameters.a11y.test` is 'error').
 */
import { appendFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

import type { StoryResult } from './client/preview/recorder';
import { loadConfig, type UserConfig } from './config';
import { isRecord } from './guards';
import { log } from './log';
import { serveDir, serverUrl } from './serveStatic';
import { buildStatic } from './static';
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

export type TestOptions = Partial<UserConfig> & {
  cwd?: string | undefined;
  /** Only run stories whose id or title contains this text. */
  filter?: string | undefined;
  /** Chrome / Chromium executable. Defaults to `BUN_CHROME_PATH` or Bun's auto-detection. */
  browser?: string | undefined;
  /** Milliseconds per story before it counts as failed. */
  timeout?: number | undefined;
  /** Take a screenshot of every story and compare it with its baseline (visual tests). */
  screenshots?: ScreenshotOptions | undefined;
};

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

export type TestSummary = {
  passed: number;
  failed: number;
  skipped: number;
  results: StoryResult[];
  /** Only with `screenshots`. */
  visual?: { results: VisualResult[]; report: string } | undefined;
};

/** Stories to run: `!test` opts a story (or a whole file via meta tags) out. */
export function selectStories(
  entries: IndexEntry[],
  filter?: string,
): { run: IndexEntry[]; skipped: number } {
  const stories = entries.filter((e) => e.type === 'story');
  const matching =
    filter === undefined
      ? stories
      : stories.filter((e) => e.id.includes(filter) || e.title.includes(filter));
  const run = matching.filter((e) => !e.tags.includes('!test'));
  return { run, skipped: matching.length - run.length };
}

function isStoryResult(value: unknown): value is StoryResult {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    (value['status'] === 'passed' || value['status'] === 'failed')
  );
}

function backend(browser: string | undefined): Bun.WebView.Backend {
  const path = browser ?? process.env['BUN_CHROME_PATH'];
  // Containers / CI usually run as root, where Chrome refuses to start sandboxed.
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  return path === undefined || path === ''
    ? { type: 'chrome', url: false, argv }
    : { type: 'chrome', url: false, path, argv };
}

async function withTimeout<T>(task: Promise<T>, ms: number, what: string): Promise<T> {
  const timer = Promise.withResolvers<never>();
  const id = setTimeout(() => {
    timer.reject(new Error(`${what} timed out after ${String(ms)} ms`));
  }, ms);
  try {
    return await Promise.race([task, timer.promise]);
  } finally {
    clearTimeout(id);
  }
}

async function waitForRuntime(view: Bun.WebView, timeout: number): Promise<void> {
  const ready = 'typeof globalThis.__WEB_CATALOG__?.test === "function"';
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-await-in-loop -- ページ側の準備完了を順番にポーリングするため
  while (!(await view.evaluate<boolean>(ready))) {
    if (Date.now() > deadline) throw new Error('the preview did not start (is the build broken?)');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(50);
  }
}

function report(entry: IndexEntry, r: StoryResult): void {
  const name = `${entry.title} › ${entry.name}`;
  if (r.status === 'passed') {
    const notes = r.a11y.length > 0 ? log.dim(` (a11y: ${String(r.a11y.length)} to do)`) : '';
    console.log(`  ✓ ${name} ${log.dim(`${String(r.ms)} ms`)}${notes}`);
    return;
  }
  console.log(`  ✗ ${log.bold(name)}`);
  if (r.error !== undefined) console.log(`      ${r.error}`);
  const failedStep = r.steps.find((s) => s.status === 'failed');
  if (failedStep !== undefined) console.log(`      play step: ${failedStep.label}`);
  if (r.a11yMode === 'error') {
    for (const v of r.a11y)
      console.log(`      a11y ${v.impact}: ${v.help} (${v.id}) ${log.dim(v.helpUrl)}`);
  }
}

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

type VisualRun = { snapshots: SnapshotOptions; defaults: VisualSettings; timeout: number };

/** One screenshot per viewport of the story that is on screen, each checked against its baseline. */
async function checkVisual(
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

function reportVisual(results: VisualResult[]): void {
  for (const r of results) {
    const size = `${String(r.viewport.width)}×${String(r.viewport.height)}`;
    if (isVisualFailure(r)) console.log(`      visual ${r.status} ${size}: ${r.message ?? ''}`);
    else if (r.status === 'new' || r.status === 'updated')
      console.log(log.dim(`      visual ${r.status} ${size} → ${r.file}`));
    else if (r.diffPixels !== undefined && r.diffPixels > 0)
      console.log(log.dim(`      visual ${size}: ${percent(r.diffRatio ?? 0)} within tolerance`));
  }
}

async function runOne(view: Bun.WebView, entry: IndexEntry, timeout: number): Promise<StoryResult> {
  try {
    const raw = await withTimeout(
      view.evaluate(`globalThis.__WEB_CATALOG__.test(${JSON.stringify(entry.id)})`),
      timeout,
      entry.id,
    );
    if (isStoryResult(raw)) return raw;
    throw new Error('unexpected result from the preview');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      id: entry.id,
      status: 'failed',
      ms: 0,
      error: message,
      steps: [],
      a11y: [],
      a11yMode: 'off',
    };
  }
}

export async function runTests(opts: TestOptions = {}): Promise<TestSummary> {
  const { filter, browser, timeout = 15_000, screenshots, ...buildOptions } = opts;
  const visualRun =
    screenshots === undefined ? undefined : await prepareVisual(opts.cwd, buildOptions, screenshots, timeout);
  const outDir = await mkdtemp(join(tmpdir(), 'web-catalog-test-'));
  const server = { current: undefined as ReturnType<typeof Bun.serve> | undefined };
  let view: Bun.WebView | undefined;
  try {
    const { index } = await buildStatic({ ...buildOptions, outDir, quiet: true });
    const { run, skipped } = selectStories(Object.values(index.entries), filter);
    server.current = serveDir(outDir, { port: 0, hostname: '127.0.0.1' });
    view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
    await view.navigate(`${serverUrl(server.current)}iframe.html`);
    await waitForRuntime(view, timeout);

    log.info(`testing ${log.bold(String(run.length))} stories`);
    const results: StoryResult[] = [];
    const visual: VisualResult[] = [];
    for (const entry of run) {
      // oxlint-disable-next-line no-await-in-loop -- 1つのプレビューを使い回すのでストーリーは順番に実行する
      let result = await runOne(view, entry, timeout);
      const shots =
        visualRun === undefined || result.status === 'failed'
          ? []
          : // oxlint-disable-next-line no-await-in-loop -- 同上
            await checkVisual(view, entry, visualRun);
      const visualFailures = shots.filter((r) => isVisualFailure(r)).length;
      if (visualFailures > 0) {
        const error = `visual: ${String(visualFailures)} of ${String(shots.length)} screenshots failed`;
        result = { ...result, status: 'failed', error };
      }
      report(entry, result);
      reportVisual(shots);
      results.push(result);
      visual.push(...shots);
    }
    const failed = results.filter((r) => r.status === 'failed').length;
    const summary: TestSummary = { passed: results.length - failed, failed, skipped, results };
    if (visualRun === undefined) return summary;
    return { ...summary, visual: { results: visual, report: await finishVisual(visualRun, visual) } };
  } finally {
    view?.close();
    await server.current?.stop(true);
    await rm(outDir, { recursive: true, force: true });
  }
}

async function prepareVisual(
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
async function finishVisual(run: VisualRun, results: VisualResult[]): Promise<string> {
  const report = await writeReport(run.snapshots.reportDir, results);
  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile !== undefined && summaryFile !== '')
    await appendFile(summaryFile, summaryMarkdown(results, `Visual tests (${relative(process.cwd(), run.snapshots.dir) || '.'})`));
  const counts = countByStatus(results);
  const tally = Object.entries(counts)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${String(n)} ${status}`)
    .join(', ');
  log.info(`visual: ${tally === '' ? 'no screenshots' : tally} ${log.dim(`→ ${relative(process.cwd(), report)}`)}`);
  return report;
}
