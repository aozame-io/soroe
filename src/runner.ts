/**
 * `web-catalog test`: builds the catalog, opens every story in a headless browser
 * (`Bun.WebView`, Chrome backend) and reports render errors, failed `play` functions
 * and accessibility violations (when `parameters.a11y.test` is 'error').
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

import type { StoryResult } from './client/preview/recorder';
import type { UserConfig } from './config';
import { collectCoverage, startCoverage } from './coverage/collect';
import { isRecord } from './guards';
import { VISUAL_TEST_FLAG } from './isVisualTest';
import { log } from './log';
import { serveDir, serverUrl } from './serveStatic';
import { buildStatic } from './static';
import { withTimeout } from './timeout';
import type { IndexEntry } from './types';
import { isVisualFailure, type VisualResult } from './visual';
import {
  checkVisual,
  finishVisual,
  prepareVisual,
  reportVisual,
  type ScreenshotOptions,
} from './visualRunner';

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
  /** Browser pages that run stories at the same time (Storybook test-runner's `--maxWorkers`). */
  maxWorkers?: number | undefined;
  /** Code coverage of the project's files, written into this folder (`--coverage`). */
  coverageDir?: string | undefined;
};

export type TestSummary = {
  passed: number;
  failed: number;
  skipped: number;
  results: StoryResult[];
  /** Only with `screenshots`. */
  visual?: { results: VisualResult[]; report: string } | undefined;
  /** Only with `coverageDir`: the table of covered lines and functions per file. */
  coverage?: string | undefined;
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
  const run = matching.filter((e) => e.tags.includes('test'));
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

async function waitForRuntime(view: Bun.WebView, timeout: number): Promise<void> {
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-await-in-loop -- ページ側の準備完了を順番にポーリングするため
  while (!(await runtimeReady(view))) {
    if (Date.now() > deadline) throw new Error('the preview did not start (is the build broken?)');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(50);
  }
}

const READY = 'typeof globalThis.__WEB_CATALOG__?.test === "function"';
/** Set on a page once a story ran on it, to tell a reloaded page from the old one. */
const USED = '__WEB_CATALOG_PAGE_USED__';

async function runtimeReady(view: Bun.WebView, fresh = false): Promise<boolean> {
  try {
    return await view.evaluate<boolean>(fresh ? `${READY} && globalThis.${USED} !== true` : READY);
  } catch {
    // The page is navigating: not ready yet.
    return false;
  }
}

/** After a reload started under a story: wait for the new page, not the old one still unloading. */
async function waitForReload(view: Bun.WebView, timeout: number): Promise<void> {
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-await-in-loop -- 新しいページの準備ができるまで順にポーリングする
  while (!(await runtimeReady(view, true)) && Date.now() < deadline) await Bun.sleep(25);
}

/** The page went away under the story (a reload), as opposed to the story failing. */
const navigated = (r: StoryResult): boolean => r.error?.includes('navigated or closed') === true;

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

/** One story, retried once on a fresh page when the page reloaded under it. */
async function runStory(
  view: Bun.WebView,
  entry: IndexEntry,
  timeout: number,
  visual: boolean,
): Promise<StoryResult> {
  const result = await runOne(view, entry, timeout, visual);
  // A service worker taking over (msw reloads a page it does not control yet) or a form
  // submitting reloads the page: not the story's fault, so it gets one more try on the new page.
  if (result.status === 'passed' || !(navigated(result) || !(await runtimeReady(view))))
    return result;
  await waitForReload(view, timeout);
  return runOne(view, entry, timeout, visual);
}

async function runOne(
  view: Bun.WebView,
  entry: IndexEntry,
  timeout: number,
  visual: boolean,
): Promise<StoryResult> {
  try {
    await withTimeout(waitForRuntime(view, timeout), timeout, entry.id);
    // Set per story: a page that reloaded has lost them.
    await view.evaluate(
      `(globalThis.${USED} = true, globalThis.${VISUAL_TEST_FLAG} = ${String(visual)})`,
    );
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

/** Like Storybook's test-runner (Jest): one fewer than the CPUs, at least one. */
function defaultWorkers(): number {
  return Math.max(1, availableParallelism() - 1);
}

async function openView(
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
    browser,
    timeout = 15_000,
    screenshots,
    maxWorkers,
    coverageDir,
    ...buildOptions
  } = opts;
  const coverage = coverageDir !== undefined;
  const visualRun =
    screenshots === undefined
      ? undefined
      : await prepareVisual(opts.cwd, buildOptions, screenshots, timeout);
  const outDir = await mkdtemp(join(tmpdir(), 'web-catalog-test-'));
  const server = { current: undefined as ReturnType<typeof Bun.serve> | undefined };
  const views: Bun.WebView[] = [];
  try {
    const built = await buildStatic({ ...buildOptions, outDir, quiet: true, coverage });
    const { index } = built;
    const { run, skipped } = selectStories(Object.values(index.entries), filter);
    server.current = serveDir(outDir, { port: 0, hostname: '127.0.0.1' });
    const url = `${serverUrl(server.current)}iframe.html`;
    const count = Math.max(1, Math.min(maxWorkers ?? defaultWorkers(), run.length));
    views.push(
      ...(await Promise.all(
        Array.from({ length: count }, () => openView(url, browser, timeout, coverage)),
      )),
    );

    log.info(`testing ${log.bold(String(run.length))} stories`);
    const done: { entry: IndexEntry; result: StoryResult; shots: VisualResult[]; shot: boolean }[] =
      [];
    let reported = 0;
    // Results are printed in index order, whichever page finished first.
    const flush = (): void => {
      for (let next = done[reported]; next !== undefined; next = done[reported]) {
        report(next.entry, next.result);
        for (const line of reportVisual(next.shots)) console.log(line);
        reported += 1;
      }
    };
    let cursor = 0;
    // Each page runs one story at a time (mocks and globals are page-wide); the pages share the queue.
    const work = async (view: Bun.WebView): Promise<void> => {
      for (let i = cursor, entry = run[i]; entry !== undefined; i = cursor, entry = run[i]) {
        cursor += 1;
        // oxlint-disable-next-line no-await-in-loop -- 1つのページではストーリーを順番に実行する
        let result = await runStory(view, entry, timeout, visualRun !== undefined);
        const shot = result.status === 'passed';
        const shots =
          visualRun === undefined || !shot
            ? []
            : // oxlint-disable-next-line no-await-in-loop -- 同上
              await checkVisual(view, entry, visualRun);
        const visualFailures = shots.filter((r) => isVisualFailure(r)).length;
        if (visualFailures > 0) {
          const error = `visual: ${String(visualFailures)} of ${String(shots.length)} screenshots failed`;
          result = { ...result, status: 'failed', error };
        }
        done[i] = { entry, result, shots, shot };
        flush();
      }
    };
    await Promise.all(views.map((view) => work(view)));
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
          : await collectCoverage(views, outDir, serverUrl(server.current), built, coverageDir),
    };
    if (visualRun === undefined) return summary;
    // Every story was screenshotted (no text filter, none failed before): unused baselines are obsolete.
    const complete = filter === undefined && done.every((d) => d.shot);
    return {
      ...summary,
      visual: { results: visual, report: await finishVisual(visualRun, visual, complete) },
    };
  } finally {
    for (const view of views) view.close();
    await server.current?.stop(true);
    await rm(outDir, { recursive: true, force: true });
  }
}
