/** The provider, compiled for each framework, in a real Chrome: what a switch inside it changes. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
let view: Bun.WebView;
beforeAll(async () => {
  pages = await openPages();
  ({ view } = pages);
});
afterAll(() => pages.close());

describe.each(FRAMEWORKS)('%s', (framework) => {
  const click = async (id: string): Promise<unknown> => {
    await view.evaluate(`document.getElementById('${id}').click()`);
    return pages.read('#ui');
  };
  const run = <T>(script: string): Promise<T> => view.evaluate<T>(script);
  const drawn = () => run<number>('drawn.still');
  const look = (selector: string, property: string) =>
    run<string>(`getComputedStyle(document.querySelector('${selector}')).${property}`);

  test('the language changes only what uses it, and the theme draws nothing again', async () => {
    await pages.load(framework);
    expect(await pages.read('#ui')).toEqual(['en-US', 'light']);
    const times = await drawn();
    const parts = () =>
      run<string>(
        `[...document.querySelectorAll('[role="group"][aria-label="Provided"] [data-part]')].map((el) => el.dataset.part + el.value).join()`,
      );
    expect(await parts()).toBe('month12,day10,year2026');
    expect(await click('to-ja')).toEqual(['ja-JP', 'light']);
    expect(await parts()).toBe('year2026,month12,day10');
    expect(await run(`document.querySelector('[aria-label="次の月"]') !== null`)).toBe(true);
    expect(await run(`document.querySelector('#provider [aria-live]').textContent`)).toBe(
      '2026年12月',
    );
    expect(await run(`document.querySelector('[aria-label="Own"]').type`)).toBe('date');

    const before = await look('#provider button[aria-label="次の月"]', 'color');
    expect(await click('to-dark')).toEqual(['ja-JP', 'dark']);
    expect(await look('#provider button[aria-label="次の月"]', 'color')).not.toBe(before);
    expect(await run('document.documentElement.dataset.soroeTheme')).toBe('dark');
    // A provider in the provider keeps what it was given, and takes over the rest
    const inner = `document.querySelector('#inner').parentElement`;
    expect(await run(`[${inner}.dataset.soroeTheme, ${inner}.lang].join()`)).toBe('light,ja-JP');

    expect(await click('to-ar')).toEqual(['ar-EG', 'dark']);
    expect(await look('#provider p', 'direction')).toBe('rtl');
    expect(
      await run(
        `document.querySelector('[aria-label="Provided amount"]').getAttribute('aria-valuetext')`,
      ),
    ).toBe('٧٠');
    // hono/jsx draws all that is in a component again, whether it changed or not
    if (framework !== 'hono') expect(await drawn()).toBe(times);
  });

  test('an app changes the colors as the guide says, in the provider too', async () => {
    await pages.load(framework);
    await pages.read('#ui');
    await run(
      `document.head.append(Object.assign(document.createElement('style'), {
        textContent: ':root, [data-soroe-theme] { --soroe-text: rgb(1, 2, 3) }' }))`,
    );
    expect(await look('#provider p', 'color')).toBe('rgb(1, 2, 3)');
  });

  test('own tokens reach every part, also in a provider inside, and text on them can be read', async () => {
    await pages.load(framework);
    await pages.read('#ui');
    const seen = async (selector: string) => [
      await look(selector, 'backgroundColor'),
      await look(selector, 'color'),
      await look(selector, 'borderRadius'),
    ];
    const [white, black] = ['color(srgb-linear 1 1 1)', 'color(srgb-linear 0 0 0)'];
    expect(await seen('#own')).toEqual(['rgb(15, 123, 77)', white, '10px']);
    expect(await seen('#own-dark')).toEqual(['rgb(255, 228, 94)', black, '10px']);
    expect(await seen('#own-danger')).toEqual(['rgb(255, 208, 208)', black, '10px']);
    // The yellow is light enough in the dark, so the switch has it as it is
    expect(await look('#provider [role="switch"] + span', 'backgroundColor')).toStartWith(
      'oklch(0.916',
    );
  });

  test('an icon of another set is as large as ours, and in the color of the text', async () => {
    await pages.load(framework);
    await pages.read('#ui');
    /** The size and the color of each icon that starts with this shape. */
    const icons = (first: string) =>
      run<string[]>(
        `[...document.querySelectorAll('#icons ${first}')].filter((shape) => shape.checkVisibility()).map((shape) =>
          getComputedStyle(shape.closest('svg')).width + ' ' + getComputedStyle(shape).stroke)`,
      );
    const theirs = await icons('#theirs path[d="M4 12h16"]');
    expect(theirs).toEqual(
      await icons(
        '#ours path[d="M6 5h6.5a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-6.5a1 1 0 0 1-1-1v-6.5a1 1 0 0 1 1-1ZM3 10.5V2.5h8"]',
      ),
    );
    expect(theirs).toHaveLength(11);
    expect(theirs.every((shown) => /^1\d(\.\d+)?px rgb/u.test(shown))).toBe(true);
  });
});
