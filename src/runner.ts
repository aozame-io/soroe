/**
 * `soroe test`: builds the catalog, opens every story in a headless browser
 * (`Bun.WebView`, Chrome backend) and reports render errors, failed `play` functions
 * and accessibility violations (when `parameters.a11y.test` is 'error').
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

import type { StoryResult } from './client/preview/recorder';
import type { ConfigOverrides } from './config';
import { collectCoverage, startCoverage } from './coverage/collect';
import type { CoverageResult } from './coverage/report';
import { errorSource, located } from './errorSource';
import { log } from './log';
import { checkModes, settingsOf } from './modeRuns';
import { isAborted, unlessAborted } from './runnerAbort';
import { isHeld, runStory, waitForRuntime } from './runnerPage';
import { report } from './runnerReport';
import { serveDir, serverUrl } from './serveStatic';
import { buildStatic } from './static';
import type { IndexEntry } from './types';
import { isVisualFailure, type VisualResult } from './visual';
import {
  checkVisual,
  finishVisual,
  prepareVisual,
  reportVisual,
  type ScreenshotOptions,
} from './visualRunner';

export type TestOptions = ConfigOverrides & {
  cwd?: string | undefined;
  /** Only run stories whose id or title contains this text. */
  filter?: string | undefined;
  /** Only run these stories (by id), for callers that chose them already (`soroe tools test run`). */
  only?: ReadonlySet<string> | undefined;
  /** Print nothing: the caller reports the summary itself. */
  quiet?: boolean | undefined;
  /** Chrome / Chromium executable. Defaults to `BUN_CHROME_PATH` or Bun's auto-detection. */
  browser?: string | undefined;
  /** Milliseconds per story before it counts as failed. */
  timeout?: number | undefined;
  /** Take a screenshot of every story and compare it with its baseline (visual tests). */
  screenshots?: ScreenshotOptions | undefined;
  /** Browser pages that run stories at the same time (Storybook test-runner's `--maxWorkers`). */
  maxWorkers?: number | undefined;
  /** Code coverage of the project's files, written into this folder (`--coverage`). */
  coverageDir?: string | undefined;
  /** Also write the coverage as pages to browse. */
  coverageHtml?: boolean | undefined;
  /**
   * Run the development code of React and others, which warns of mistakes on the console, as the dev
   * server does (`soroe tools test run`, the testing widget). Without it, what a build publishes.
   */
  development?: boolean | undefined;
  /** `false` leaves the accessibility checks out. */
  a11y?: boolean | undefined;
  /** Stops the run: `runTests` cleans up and rejects. */
  signal?: AbortSignal | undefined;
  /** The build is done and this many stories are about to run. */
  onStart?: ((total: number) => void) | undefined;
  /** A story finished (in the order they finish). */
  onResult?: ((result: StoryResult) => void) | undefined;
};

export type TestSummary = {
  passed: number;
  failed: number;
  skipped: number;
  results: StoryResult[];
  /** Only with `screenshots`. */
  visual?: { results: VisualResult[]; report: string } | undefined;
  /** Only with `coverageDir`. */
  coverage?: CoverageResult | undefined;
};

/** Stories to run: `!test` opts a story (or a whole file via meta tags) out. */
export function selectStories(
  entries: IndexEntry[],
  filter?: string,
  only?: ReadonlySet<string>,
): { run: IndexEntry[]; skipped: number } {
  const stories = entries.filter((e) => e.type === 'story' && (only?.has(e.id) ?? true));
  const matching =
    filter === undefined
      ? stories
      : stories.filter((e) => e.id.includes(filter) || e.title.includes(filter));
  const run = matching.filter((e) => e.tags.includes('test'));
  return { run, skipped: matching.length - run.length };
}

function backend(browser: string | undefined): Bun.WebView.Backend {
  const path = browser ?? process.env['BUN_CHROME_PATH'];
  // Containers / CI usually run as root, where Chrome refuses to start sandboxed.
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  return path === undefined || path === ''
    ? { type: 'chrome', url: false, argv }
    : { type: 'chrome', url: false, path, argv };
}

/**
 * Like Storybook's test-runner (Jest): one fewer than the CPUs. But two on two CPUs (small CI
 * machines): this process only waits while the pages work, so one page would leave a CPU idle.
 */
export function defaultWorkers(cpus = availableParallelism()): number {
  return cpus <= 2 ? cpus : cpus - 1;
}

/**
 * Starts the browser while the catalog builds: that takes a few hundred milliseconds, most of them
 * outside this process. Whatever goes wrong here is reported when the stories' own pages open, after
 * the build, so a broken build is still the first thing said.
 */
function startBrowser(browser: string | undefined): { close: () => void } {
  let view: Bun.WebView | undefined;
  const start = async (): Promise<void> => {
    try {
      view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
      await view.navigate('about:blank');
    } catch {
      // see above
    }
  };
  void start();
  return { close: () => view?.close() };
}

export async function openView(
  url: string,
  browser: string | undefined,
  timeout: number,
  coverage = false,
): Promise<Bun.WebView> {
  const view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
  if (coverage) {
    // Recording has to start before the catalog's scripts load.
    await view.navigate('about:blank');
    await startCoverage(view);
  }
  await view.navigate(url);
  await waitForRuntime(view, timeout);
  return view;
}

export async function runTests(opts: TestOptions = {}): Promise<TestSummary> {
  const {
    filter,
    only,
    quiet = false,
    browser,
    timeout = 15_000,
    screenshots,
    maxWorkers,
    coverageDir,
    coverageHtml = false,
    a11y = true,
    development = false,
    signal,
    onStart,
    onResult,
    ...buildOptions
  } = opts;
  const coverage = coverageDir !== undefined;
  const visualRun =
    screenshots === undefined
      ? undefined
      : await prepareVisual(opts.cwd, buildOptions, screenshots, timeout);
  const outDir = await mkdtemp(join(tmpdir(), 'soroe-test-'));
  const server = { current: undefined as ReturnType<typeof Bun.serve> | undefined };
  const views: Bun.WebView[] = [];
  const started = startBrowser(browser);
  try {
    // The catalog UI too, though no story needs it: whatever fails `build --check` fails here, so a
    // CI job that runs the tests needs no check beside them
    const built = await buildStatic({
      ...buildOptions,
      outDir,
      quiet: true,
      coverage,
      sourceMaps: !coverage,
      mode: development ? 'development' : 'production',
    });
    signal?.throwIfAborted();
    const { index } = built;
    const source = errorSource(outDir, built.root);
    const { run, skipped } = selectStories(Object.values(index.entries), filter, only);
    server.current = serveDir(outDir, { port: 0, hostname: '127.0.0.1' });
    const url = `${serverUrl(server.current)}iframe.html`;
    const open = () => openView(url, browser, timeout, coverage);
    const wanted = maxWorkers ?? defaultWorkers();
    if (Number.isNaN(wanted)) throw new Error('maxWorkers must be a number (got NaN)');
    const count = Math.max(1, Math.min(wanted, run.length));
    views.push(...(await Promise.all(Array.from({ length: count }, open))));

    signal?.throwIfAborted();
    onStart?.(run.length);
    if (!quiet) log.info(`the catalog builds, testing ${log.bold(String(run.length))} stories`);
    const done: { entry: IndexEntry; result: StoryResult; shots: VisualResult[]; shot: boolean }[] =
      [];
    let reported = 0;
    // Results are printed in index order, whichever page finished first.
    const flush = (): void => {
      for (let next = done[reported]; next !== undefined; next = done[reported]) {
        if (!quiet) report(next.entry, next.result);
        for (const line of reportVisual(next.shots)) console.log(line);
        reported += 1;
      }
    };
    let cursor = 0;
    // Each page runs one story at a time (mocks and globals are page-wide); the pages share the queue.
    const work = async (first: Bun.WebView): Promise<void> => {
      let view = first;
      for (let i = cursor, entry = run[i]; entry !== undefined; i = cursor, entry = run[i]) {
        if (isAborted(signal)) return;
        cursor += 1;
        // oxlint-disable-next-line no-await-in-loop -- 1つのページではストーリーを順番に実行する
        if (await isHeld(view)) {
          // The story before hangs: only that one fails. What it covered is read at the end.
          if (!coverage) view.close();
          // oxlint-disable-next-line no-await-in-loop -- 同上
          view = await open();
          views.push(view);
          if (isAborted(signal)) {
            view.close(); // the others are closed already
            return;
          }
        }
        // oxlint-disable-next-line no-await-in-loop -- 同上
        let result = await runStory(view, entry, timeout, {
          visual: visualRun !== undefined,
          a11y,
        });
        if (isAborted(signal)) return;
        // oxlint-disable-next-line no-await-in-loop -- 同上
        result = await located(result, source);
        const shot = result.status === 'passed';
        let shots: VisualResult[] = [];
        if (shot) {
          // oxlint-disable-next-line no-await-in-loop -- 同上
          const settings = await settingsOf(view, built.visual);
          if (visualRun !== undefined && settings.disable !== true) {
            // oxlint-disable-next-line no-await-in-loop -- 同上
            shots = await checkVisual(view, entry, visualRun, settings, a11y);
          } else {
            const flags = { visual: visualRun !== undefined, a11y };
            // oxlint-disable-next-line no-await-in-loop -- 同上
            const failed = await checkModes(view, entry, settings, timeout, flags);
            if (failed.length > 0)
              result = { ...result, status: 'failed', error: failed.join('\n      ') };
          }
          if (isAborted(signal)) return;
        }
        const visualFailures = shots.filter((r) => isVisualFailure(r)).length;
        if (visualFailures > 0) {
          const error = `visual: ${String(visualFailures)} of ${String(shots.length)} screenshots failed`;
          result = { ...result, status: 'failed', error };
        }
        done[i] = { entry, result, shots, shot };
        onResult?.(result);
        flush();
      }
    };
    await unlessAborted(Promise.all(views.map((view) => work(view))), signal);
    const results = done.map((d) => d.result);
    const visual = done.flatMap((d) => d.shots);
    const failed = results.filter((r) => r.status === 'failed').length;
    const summary: TestSummary = {
      passed: results.length - failed,
      failed,
      skipped,
      results,
      coverage:
        coverageDir === undefined
          ? undefined
          : await collectCoverage(
              views,
              outDir,
              serverUrl(server.current),
              built,
              coverageDir,
              coverageHtml,
            ),
    };
    if (visualRun === undefined) return summary;
    // Every story was screenshotted (no text filter, none failed before): unused baselines are obsolete.
    const all = done.length === run.length && done.every((d) => d.shot);
    const complete = filter === undefined && only === undefined && all;
    return {
      ...summary,
      visual: { results: visual, report: await finishVisual(visualRun, visual, complete) },
    };
  } finally {
    started.close();
    for (const view of views) view.close();
    await server.current?.stop(true);
    await rm(outDir, { recursive: true, force: true });
  }
}
