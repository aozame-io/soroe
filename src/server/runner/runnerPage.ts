/** Runs one story on a page of `soroe test`, also when the page reloads under it. */
import { isRecord } from '../../shared/guards';
import { timeoutMessage, withTimeout } from '../../shared/timeout';
import type { IndexEntry } from '../../shared/types';
import { SKIP_A11Y_FLAG } from '../../story/run/a11y';
import { VISUAL_TEST_FLAG } from '../../story/testing/isVisualTest';
import type { StoryResult } from '../../ui/preview/recorder';
import { startCoverage } from '../coverage/collect';
import { setMedia } from '../visual/visualCapture';

function isStoryResult(value: unknown): value is StoryResult {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    (value['status'] === 'passed' || value['status'] === 'failed')
  );
}

async function waitForRuntime(view: Bun.WebView, timeout: number): Promise<void> {
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- ページ側の準備完了を順番にポーリングするため
  while (!(await runtimeReady(view))) {
    if (Date.now() > deadline) throw new Error('the preview did not start (is the build broken?)');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(10);
  }
}

const READY = 'typeof globalThis.__SOROE__?.test === "function"';
/** Set on a page once a story ran on it, to tell a reloaded page from the old one. */
const USED = '__SOROE_PAGE_USED__';

async function runtimeReady(view: Bun.WebView, fresh = false): Promise<boolean> {
  try {
    return await view.evaluate<boolean>(fresh ? `${READY} && globalThis.${USED} !== true` : READY);
  } catch {
    // The page is navigating: not ready yet.
    return false;
  }
}

/**
 * Whether the page still waits for a story that never ended. It takes no other story then, because
 * `Bun.WebView` runs one `evaluate` at a time. (A reload would have ended the wait.)
 */
export async function isHeld(view: Bun.WebView): Promise<boolean> {
  try {
    await view.evaluate('0');
    return false;
  } catch (error) {
    return error instanceof Error && error.message.includes('already pending');
  }
}

/** Where each page shows the catalog, to bring it back when a story navigated away. */
const homes = new WeakMap<Bun.WebView, string>();
const page = (url: string): string => url.split(/[?#]/u, 1).join('');

/** The address the page went to, when that is not the catalog (a link or a form in a story). */
async function leftFor(view: Bun.WebView): Promise<string | undefined> {
  const home = homes.get(view);
  try {
    const href = await view.evaluate<string>(
      'document.readyState === "loading" ? "" : location.href',
    );
    return home === undefined || href === '' || page(href) === page(home) ? undefined : href;
  } catch {
    // The page is navigating: not known yet.
    return undefined;
  }
}

/**
 * After a reload started under a story: wait for the new page, not the old one still unloading.
 * Returns the address instead, as soon as the page shows something that is not the catalog.
 */
async function waitForReload(view: Bun.WebView, timeout: number): Promise<string | undefined> {
  const deadline = Date.now() + timeout;
  // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 新しいページの準備ができるまで順にポーリングする
  while (!(await runtimeReady(view, true)) && Date.now() < deadline) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const away = await leftFor(view);
    if (away !== undefined) return away;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(25);
  }
  return undefined;
}

const failed = (id: string, error: string): StoryResult => ({
  id,
  status: 'failed',
  ms: 0,
  error,
  steps: [],
  a11y: [],
  a11yMode: 'off',
});

/** What Chrome says when the page changes under a command. */
const NAVIGATED = 'navigated or closed';

/**
 * Brings the page back to the catalog. The page a story opened can still be settling and cut this off:
 * one that is cut off starts over. Anything else, a closed browser included, is an error in the end.
 */
async function goHome(view: Bun.WebView, tries = 5): Promise<void> {
  try {
    await view.navigate(homes.get(view) ?? 'about:blank');
  } catch (error) {
    const cutOff = error instanceof Error && error.message.includes(NAVIGATED);
    if (!cutOff || tries <= 1) throw error;
    await Bun.sleep(25);
    await goHome(view, tries - 1);
  }
}

/** Every story is tested on the same page, so one that leaves it fails, and the page comes back. */
async function backFrom(view: Bun.WebView, away: string, id: string): Promise<StoryResult> {
  await goHome(view);
  return failed(
    id,
    `the story left the page: it opened ${away}. A link or a form in a story must not navigate while it is tested (call event.preventDefault(), or mock the navigation).`,
  );
}

/** The page went away under the story (a reload), as opposed to the story failing. */
const navigated = (r: StoryResult): boolean => r.error?.includes(NAVIGATED) === true;

/** What a run checks besides the story's own test. */
export type RunFlags = {
  visual: boolean;
  a11y: boolean;
  /** Globals on top of the preview's: a mode's (`parameters.visual.modes`). */
  globals?: Record<string, unknown> | undefined;
};

/** How often a story starts over because its page reloaded. A story that always reloads must end. */
const MAX_RELOADS = 10;

/** One story, started over on the new page when the page reloaded under it. */
export async function runStory(
  view: Bun.WebView,
  entry: IndexEntry,
  timeout: number,
  flags: RunFlags,
): Promise<StoryResult> {
  let result = await runOne(view, entry, timeout, flags);
  // The story hangs. Its evaluate() is still pending, so the page is there (a page that goes away
  // rejects it) but answers nothing more: asking whether it is ready would only wait again.
  if (result.error === timeoutMessage(entry.id, timeout)) return result;
  // A form submitting, or msw while its service worker is not in control yet, reloads the page: not
  // the story's fault. With several pages msw can reload a page more than once, until the worker that
  // another page registered is active.
  // oxlint-disable-next-line no-restricted-syntax -- 読み込み直しが終わるのを待ってから、順にやり直す
  for (let reloads = 0; reloads < MAX_RELOADS && result.status !== 'passed'; reloads += 1) {
    // A failure that does not name the reload gets one more try, only if the page is gone.
    // oxlint-disable-next-line no-await-in-loop -- 同上
    if (!navigated(result) && (reloads > 0 || (await runtimeReady(view)))) break;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const away = await waitForReload(view, timeout);
    if (away !== undefined) return backFrom(view, away, entry.id);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    result = await runOne(view, entry, timeout, flags);
  }
  return result;
}

async function runOne(
  view: Bun.WebView,
  entry: IndexEntry,
  timeout: number,
  { visual, a11y, globals = {} }: RunFlags,
): Promise<StoryResult> {
  try {
    await withTimeout(waitForRuntime(view, timeout), timeout, `the preview of ${entry.id}`);
    // Set per story: a page that reloaded has lost them.
    await view.evaluate(
      `(globalThis.${USED} = true, globalThis.${VISUAL_TEST_FLAG} = ${String(visual)}, globalThis.${SKIP_A11Y_FLAG} = ${String(!a11y)})`,
    );
    const raw = await withTimeout(
      view.evaluate(
        `globalThis.__SOROE__.test(${JSON.stringify(entry.id)}, ${JSON.stringify(globals)})`,
      ),
      timeout,
      entry.id,
    );
    if (isStoryResult(raw)) return raw;
    throw new Error('unexpected result from the preview');
  } catch (error) {
    return failed(entry.id, error instanceof Error ? error.message : String(error));
  }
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
 * Starts the browser while the catalog builds: that takes a few hundred milliseconds, most of them
 * outside this process. Whatever goes wrong here is reported when the stories' own pages open, after
 * the build, so a broken build is still the first thing said.
 */
export function startBrowser(browser: string | undefined): { close: () => void } {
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

/** A page of the browser that shows something else than a catalog. */
export async function openPage(url: string, browser: string | undefined): Promise<Bun.WebView> {
  const view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
  await view.navigate(url);
  return view;
}

export async function openView(
  url: string,
  browser: string | undefined,
  timeout: number,
  coverage = false,
): Promise<Bun.WebView> {
  const view = new Bun.WebView({ backend: backend(browser), width: 1024, height: 768 });
  // The color scheme and the recording have to be there before the catalog's scripts load.
  await view.navigate('about:blank');
  await setMedia(view, {});
  if (coverage) await startCoverage(view);
  homes.set(view, url);
  await view.navigate(url);
  await waitForRuntime(view, timeout);
  return view;
}
