/**
 * What axe does not see, on every story of the JSX components: the focus, a narrow window, larger
 * text spacing, and the dark theme and high contrast that `soroe test` does not open.
 * The keys of each component are tested by its own story.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { openCatalog, type Catalog, type Result } from './catalogPage';
import { tabThrough } from './tabKey';

warmChrome();

let catalog: Catalog;
let view: Bun.WebView;
let stories: string[];

beforeAll(async () => {
  catalog = await openCatalog();
  ({ view, stories } = catalog);
}, 60_000);
afterAll(() => catalog.close());

/** What the page is told of the user's settings. What is not given goes back to the default. */
const media = (settings: { 'forced-colors'?: 'active'; 'prefers-reduced-motion'?: 'reduce' }) =>
  view.cdp('Emulation.setEmulatedMedia', {
    features: (['forced-colors', 'prefers-reduced-motion'] as const).map((name) => ({
      name,
      value: settings[name] ?? '',
    })),
  });

/**
 * The stories are gone through in parts, each a test with a time limit of its own: one test for all
 * of them comes nearer to its limit with every story that is added.
 */
const PARTS = [1, 2, 3, 4];

/** Draws each story of a part, runs its play function and axe, then `look`. Returns what is wrong, by story. */
async function onEach(
  part: number,
  theme: 'Light' | 'Dark',
  look: () => Promise<string[]> = async () => [],
): Promise<string[]> {
  const wrong: string[] = [];
  for (const id of stories.filter((_, at) => at % PARTS.length === part - 1)) {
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

describe.each(PARTS)('every story, part %d', (part) => {
  test('in the dark theme: axe, and a focus line of 2px on all that Tab reaches', async () => {
    expect(await onEach(part, 'Dark', () => tabThrough(view))).toEqual([]);
  }, 60_000);

  test('in high contrast: the same', async () => {
    await media({ 'forced-colors': 'active' });
    expect(await onEach(part, 'Light', () => tabThrough(view))).toEqual([]);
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
    const wrong = await onEach(part, 'Light', look);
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
