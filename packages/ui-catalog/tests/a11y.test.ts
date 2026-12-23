/**
 * What axe does not see, on every story of the JSX components: the focus, a narrow window, larger
 * text spacing, and the dark theme and high contrast that `soroe test` does not open.
 * The keys of each component are tested by its own story.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { waitForRuntime } from '../../../src/runner/runnerPage';
import { warmChrome } from '../../../tests/chrome';

warmChrome();

const ROOT = join(import.meta.dir, '../../..');
let dir: string;
let view: Bun.WebView;
let server: Bun.Server<undefined>;
let stories: string[];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-a11y-'));
  await Bun.$`bun src/cli.ts build --cwd packages/ui-catalog --out ${dir}`.cwd(ROOT).quiet();
  const index = (await Bun.file(join(dir, 'index.json')).json()) as {
    entries: Record<string, { id: string; type: string }>;
  };
  stories = Object.values(index.entries)
    .filter(({ type }) => type === 'story')
    .map(({ id }) => id);
  server = Bun.serve({
    port: 0,
    fetch: (request) => new Response(Bun.file(join(dir, new URL(request.url).pathname))),
  });
  const path = process.env['BUN_CHROME_PATH'];
  const argv = process.getuid?.() === 0 ? ['--no-sandbox'] : [];
  view = new Bun.WebView({
    backend:
      path === undefined || path === ''
        ? { type: 'chrome', url: false, argv }
        : { type: 'chrome', url: false, path, argv },
    width: 800,
    height: 600,
  });
  await view.navigate(`${server.url.href}iframe.html`);
  await waitForRuntime(view, 30_000);
  // Else the page has no focus events once the Tab key has left it for the browser's own buttons
  await view.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
}, 60_000);
afterAll(async () => {
  view.close();
  await server.stop(true);
  await rm(dir, { recursive: true, force: true });
});

/** What the page is told of the user's settings. What is not given goes back to the default. */
const media = (settings: { 'forced-colors'?: 'active'; 'prefers-reduced-motion'?: 'reduce' }) =>
  view.cdp('Emulation.setEmulatedMedia', {
    features: (['forced-colors', 'prefers-reduced-motion'] as const).map((name) => ({
      name,
      value: settings[name] ?? '',
    })),
  });

type Result = { status: string; error?: string };

/** Draws each story, runs its play function and axe, then `look`. Returns what is wrong, by story. */
async function onEach(
  theme: 'Light' | 'Dark',
  look: () => Promise<string[]> = async () => [],
): Promise<string[]> {
  const wrong: string[] = [];
  for (const id of stories) {
    // oxlint-disable-next-line no-await-in-loop -- 1 つのページで順に描く
    const { status, error, ...rest } = await view.evaluate<Result>(
      `globalThis.__SOROE__.test(${JSON.stringify(id)}, ${JSON.stringify({ theme })})`,
    );
    if (status !== 'passed') wrong.push(`${id}: ${error ?? JSON.stringify(rest)}`);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const found = await look();
    wrong.push(...found.map((text) => `${id}: ${text}`));
  }
  return wrong;
}

/** The element with the focus, and whether a line of 2px or more shows it (on the switch, its track). */
const FOCUSED = `(() => {
  const el = document.activeElement;
  if (el === null || el === document.body) return null;
  const seen = [el, el.nextElementSibling].some((x) => {
    if (x === null) return false;
    const { outlineStyle, outlineWidth } = getComputedStyle(x);
    return outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2;
  });
  const box = el.getBoundingClientRect();
  const name = el.getAttribute('aria-label') ?? (el.textContent.trim() || el.id);
  el.dataset.seen = String(Number(el.dataset.seen ?? 0) + 1);
  return { name: el.localName + ' ' + name, seen, again: el.dataset.seen !== '1', size: box.width * box.height };
})()`;
type Focused = { name: string; seen: boolean; again: boolean; size: number } | null;

/** More than any story has, so that only a focus that is caught gets there. */
const MOST_STOPS = 400;

/**
 * The Tab key goes on from where the story had the focus, and past the end of the page to nothing. So
 * it starts from an element before all others: in the dialog when one is open, as the rest is inert.
 */
const START = `(() => {
  const start = document.createElement('span');
  start.id = 'tab-start';
  start.tabIndex = -1;
  (document.querySelector('dialog:modal') ?? document.body).prepend(start);
  start.focus();
  return document.activeElement === start;
})()`;

/** Goes through the story with the Tab key. */
async function tabThrough(): Promise<string[]> {
  if (!(await view.evaluate<boolean>(START))) return ['the focus cannot be put at its start'];
  try {
    return await tabOn();
  } finally {
    await view.evaluate(`document.querySelector('#tab-start')?.remove()`);
  }
}

async function tabOn(): Promise<string[]> {
  const wrong: string[] = [];
  for (let i = 0; i < MOST_STOPS; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 1 つずつ進む
    await view.press('Tab');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const at = await view.evaluate<Focused>(FOCUSED);
    if (at === null || at.again) return wrong;
    if (!at.seen) wrong.push(`no focus line on ${at.name}`);
    if (at.size === 0) wrong.push(`the focus is on ${at.name}, which is not visible`);
  }
  return [...wrong, 'the focus does not get out'];
}

describe('every story', () => {
  test('in the dark theme: axe, and a focus line of 2px on all that Tab reaches', async () => {
    expect(await onEach('Dark', tabThrough)).toEqual([]);
  }, 60_000);

  test('in high contrast: the same', async () => {
    await media({ 'forced-colors': 'active' });
    expect(await onEach('Light', tabThrough)).toEqual([]);
    await media({});
  }, 60_000);

  test('320px wide, with the text spacing of WCAG 1.4.12: nothing is cut off or pushed out', async () => {
    await view.cdp('Emulation.setDeviceMetricsOverride', {
      width: 320,
      height: 600,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const look = (): Promise<string[]> =>
      view.evaluate<string[]>(`(() => {
        const style = document.createElement('style');
        style.textContent = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important }';
        document.head.append(style);
        const root = document.querySelector('#storybook-root');
        const wrong = [...root.querySelectorAll('button, a, label, summary, th, p')]
          .filter((el) => el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).display !== 'inline')
          .map((el) => 'cut off: ' + el.localName + ' ' + el.textContent.trim());
        if (document.documentElement.scrollWidth > 320) wrong.push('wider than the window');
        style.remove();
        return wrong;
      })()`);
    const wrong = await onEach('Light', look);
    await view.cdp('Emulation.clearDeviceMetricsOverride');
    expect(wrong).toEqual([]);
  }, 60_000);
});

test('for those who asked for less motion, nothing moves', async () => {
  const moving = `(() => {
    const root = getComputedStyle(document.documentElement);
    return ['fast', 'slow', 'loop'].map((n) => root.getPropertyValue('--soroe-motion-' + n));
  })()`;
  await media({ 'prefers-reduced-motion': 'reduce' });
  expect(await view.evaluate<string[]>(moving)).toEqual(['0s', '0s', '0s']);
  await media({});
  expect(await view.evaluate<string[]>(moving)).not.toContain('0s');
});
