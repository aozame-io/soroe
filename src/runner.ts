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
  /** Browser tabs testing stories side by side. Default: the number of CPU cores, at most 8. */
  maxWorkers?: number | undefined;
  /** Take a screenshot of every story and compare it with its baseline (visual tests). */
  screenshots?: ScreenshotOptions | undefined;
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

const navigated = (r: StoryResult): boolean => r.error?.includes('navigated or closed') === true;

async function runtimeReady(view: Bun.WebView): Promise<boolean> {
  try {
    return await view.evaluate<boolean>('typeof globalThis.__WEB_CATALOG__?.test === "function"');
  } catch {
    // The page is navigating: not ready yet.
    return false;
  }
}

function report(entry: IndexEntry, r: StoryResult): string[] {
  const name = `${entry.title} › ${entry.name}`;
  if (r.status === 'passed') {
    const notes = r.a11y.length > 0 ? log.dim(` (a11y: ${String(r.a11y.length)} to do)`) : '';
    return [`  ✓ ${name} ${log.dim(`${String(r.ms)} ms`)}${notes}`];
  }
  const lines = [`  ✗ ${log.bold(name)}`];
  if (r.error !== undefined) lines.push(`      ${r.error}`);
  const failedStep = r.steps.find((s) => s.status === 'failed');
  if (failedStep !== undefined) lines.push(`      play step: ${failedStep.label}`);
  if (r.a11yMode === 'error') {
    for (const v of r.a11y)
      lines.push(`      a11y ${v.impact}: ${v.help} (${v.id}) ${log.dim(v.helpUrl)}`);
  }
  return lines;
}

/** Tabs to open: `maxWorkers`, else one per core (screenshots mostly wait for frames), at most 8. */
export function workerCount(stories: number, maxWorkers?: number): number {
  const wanted = maxWorkers ?? Math.min(8, availableParallelism());
  return Math.max(1, Math.min(Math.floor(wanted), stories));
}

async function runOne(
  view: Bun.WebView,
  entry: IndexEntry,
  timeout: number,
  visual: boolean,
): Promise<StoryResult> {
  try {
    await withTimeout(waitForRuntime(view, timeout), timeout, entry.id);
    // Set per story: a page that reloaded has lost it.
    if (visual) await view.evaluate(`globalThis.${VISUAL_TEST_FLAG} = true`);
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
  const { filter, browser, timeout = 15_000, screenshots, maxWorkers, ...buildOptions } = opts;
  const visualRun =
    screenshots === undefined
      ? undefined
      : await prepareVisual(opts.cwd, buildOptions, screenshots, timeout);
  const outDir = await mkdtemp(join(tmpdir(), 'web-catalog-test-'));
  const server = { current: undefined as ReturnType<typeof Bun.serve> | undefined };
  const views: Bun.WebView[] = [];
  try {
    const { index } = await buildStatic({ ...buildOptions, outDir, quiet: true });
    const { run, skipped } = selectStories(Object.values(index.entries), filter);
    server.current = serveDir(outDir, { port: 0, hostname: '127.0.0.1' });
    const url = `${serverUrl(server.current)}iframe.html`;
    const open = async (): Promise<Bun.WebView> => {
      const view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
      views.push(view);
      await view.navigate(url);
      await waitForRuntime(view, timeout);
      return view;
    };
    const workers = workerCount(run.length, maxWorkers);
    const tabs = await Promise.all(Array.from({ length: workers }, open));

    log.info(
      `testing ${log.bold(String(run.length))} stories${workers > 1 ? log.dim(` (${String(workers)} tabs)`) : ''}`,
    );
    type Done = { result: StoryResult; shots: VisualResult[]; lines: string[]; shot: boolean };
    const done: (Done | undefined)[] = run.map(() => undefined);
    let printed = 0;
    // Results come back out of order; print them in index order as soon as the next one is in.
    const flush = (): void => {
      for (let next = done[printed]; next !== undefined; next = done[printed]) {
        for (const line of next.lines) console.log(line);
        printed += 1;
      }
    };
    // Each tab takes the next story in the index as soon as it is free.
    const queue = run.map((entry, i) => ({ entry, i }));
    const work = async (view: Bun.WebView): Promise<void> => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
        const { entry, i } = item;
        // oxlint-disable-next-line no-await-in-loop -- 1 つのタブではストーリーを順番に実行する
        let result = await runOne(view, entry, timeout, visualRun !== undefined);
        // The page reloaded under the story (a service worker taking over, a form submitting):
        // that is the page's doing, not the story's, so it gets one more try on the fresh page.
        // oxlint-disable-next-line no-await-in-loop -- 同上
        if (result.status === 'failed' && (navigated(result) || !(await runtimeReady(view))))
          // oxlint-disable-next-line no-await-in-loop -- 同上
          result = await runOne(view, entry, timeout, visualRun !== undefined);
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
        const lines = [...report(entry, result), ...reportVisual(shots)];
        done[i] = { result, shots, lines, shot };
        flush();
      }
    };
    await Promise.all(tabs.map(work));
    const finished = done.filter((d) => d !== undefined);
    const results = finished.map((d) => d.result);
    const visual = finished.flatMap((d) => d.shots);
    const failed = results.filter((r) => r.status === 'failed').length;
    const summary: TestSummary = { passed: results.length - failed, failed, skipped, results };
    if (visualRun === undefined) return summary;
    // Every story was screenshotted (no text filter, none failed before): unused baselines are obsolete.
    const complete = filter === undefined && finished.every((d) => d.shot);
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
