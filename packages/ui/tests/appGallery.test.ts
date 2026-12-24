/** The layout of an app, its toasts, links and forms, and a pale accent, compiled for each framework, in a real Chrome. */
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

/** The contrast of two CSS colors, as the browser paints them. */
const CONTRAST = `(a, b) => {
  const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const light = (color) => {
    paint.fillStyle = color;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((n) => n / 255).map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
  };
  const [x, y] = [light(a), light(b)];
  return Math.max(x, y) / Math.min(x, y);
}`;

describe.each(FRAMEWORKS)('%s', (framework) => {
  const says = () => pages.read('#app-says');
  const run = async <T>(script: string): Promise<T> => {
    const value = await view.evaluate<T>(script);
    await says();
    return value;
  };
  const press = (name: string) =>
    run(`[...document.querySelectorAll('#app :is(button, a, summary)')]
      .find((el) => el.checkVisibility() && (el.ariaLabel ?? el.textContent) === ${JSON.stringify(name)}).click()`);
  const load = async () => {
    await pages.load(framework);
    await says();
  };

  test('a pale accent stays to be seen where only the color says something', async () => {
    await load();
    const contrasts = await run<number[]>(`(() => {
      const contrast = ${CONTRAST};
      const track = document.querySelector('#app [role="switch"] + span');
      const of = (el, name, pseudo) => getComputedStyle(el, pseudo)[name];
      const surface = getComputedStyle(track).getPropertyValue('--soroe-surface-hover');
      const fill = document.querySelector('#app [name="strength"]').parentElement.querySelector('rect:last-child');
      const button = document.querySelector('#app .soroe-button-btn');
      return [
        contrast(of(track, 'backgroundColor'), surface),
        contrast(of(track, 'backgroundColor'), of(track, 'backgroundColor', '::after')),
        contrast(of(fill, 'fill'), surface),
      ];
    })()`);
    expect(contrasts.map((ratio) => ratio >= 3)).toEqual([true, true, true]);
  });

  test('the menu of the last row is not cut off by its table, and opens a dialog', async () => {
    await load();
    await run(`document.querySelector('[aria-label="Rows"]').scrollIntoView({ block: 'center' })`);
    await press('Actions for last');
    /** What is in the middle of the last item: itself, if nothing hides it. */
    const seen = await run<string>(`(() => {
      const item = document.querySelector('#app details[open] [role="menu"] > :last-child');
      const { left, top, width, height } = item.getBoundingClientRect();
      return document.elementFromPoint(left + width / 2, top + height / 2)?.textContent;
    })()`);
    expect(seen).toBe('Remove…');
    const beside = () =>
      run<number>(`(() => {
        const details = document.querySelector('#app details[open]');
        const [button, menu] = [...details.children].map((el) => el.getBoundingClientRect());
        return Math.round(Math.abs(button.right - menu.right) + Math.abs(menu.top - button.bottom - 4));
      })()`);
    expect(await beside()).toBe(0);
    await run('scrollBy(0, 40)'); // it goes with its button
    expect(await beside()).toBe(0);
    await press('Remove…');
    expect(await run<boolean>(`document.querySelector('#app-remove').open`)).toBe(true);
    await view.press('Escape');
    await says();
    expect(await run<string>('document.activeElement.textContent')).toBe('Actions for last');
  });

  test('a table begins its titles where its cells begin, except at the end', async () => {
    await load();
    const aligned = await run<string[]>(
      `[...document.querySelectorAll('[aria-label="Rows"] :is(th, td)')].map((el) => getComputedStyle(el).textAlign)`,
    );
    const row = ['start', 'start', 'end'];
    expect(aligned).toEqual([...row, ...row, ...row]);
  });

  test('a link of the app goes to its router, and others stay with the browser', async () => {
    await load();
    await press('Orders');
    await press('2');
    await press('Below');
    expect(await says()).toMatchObject({ went: ['/orders', '/orders?page=2'] });
    expect(await run<string>('location.hash')).toBe('#below');
  });

  test('a toast goes by itself, and one with an action waits for it', async () => {
    await load();
    const toasts = () =>
      run<string>(`document.querySelector('#app .soroe-notice-notices').textContent`);
    await press('Greet');
    expect(await toasts()).toBe('Gone soon');
    await Bun.sleep(500); // its time, and then it fades out
    expect(await toasts()).toBe('');
    await press('Archive');
    await Bun.sleep(300);
    expect(await toasts()).toBe('ArchivedUndo');
    await press('Undo');
    await Bun.sleep(300); // it fades out first
    expect(await toasts()).toBe('');
    expect(await says()).toMatchObject({ undone: 1 });
  });

  test('a form sends what each control has, but not while it waits', async () => {
    await load();
    await press('Wait');
    await press('Send');
    expect(await says()).toMatchObject({ sent: [] });
    await press('Wait');
    await run(`document.querySelector('#app [name="gift"]').click()`);
    await press('Send');
    expect(await says()).toMatchObject({
      sent: [
        ['strength', '40'],
        ['one', 'tea'],
        ['all', 'tea'],
        ['all', 'milk'],
        ['box', 'milk'],
        ['paint', '#102030'],
        ['from', '2026-12-22'],
        ['to', '2026-12-24'],
        ['gift', 'yes'],
      ],
    });
  });

  test('on a small screen the pages are in a drawer, which a link closes', async () => {
    await load();
    const isShown = (selector: string) =>
      run<boolean>(`document.querySelector(${JSON.stringify(selector)}).checkVisibility()`);
    expect(await isShown('#app [aria-label="Menu"]')).toBe(false);
    expect(await isShown('#app nav[aria-label="App"]')).toBe(true);
    await view.resize(390, 600);
    await says();
    expect(await isShown('#app nav[aria-label="App"]')).toBe(false);
    await press('Menu');
    const drawer = `document.querySelector('#app dialog:has(nav)')`;
    expect(await run<boolean>(`${drawer}.open`)).toBe(true);
    await run(`${drawer}.querySelector('a').click()`);
    await view.resize(800, 600);
    expect(await run<boolean>(`${drawer}.open`)).toBe(false);
    expect(await says()).toMatchObject({ went: ['/orders'] });
  });
});
