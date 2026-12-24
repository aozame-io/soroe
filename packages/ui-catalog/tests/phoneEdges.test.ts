/**
 * The edges a phone covers (the notch, the bar that goes home): what the components keep clear of
 * them. A headless page has no such edges, so the tokens get their widths.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { openCatalog, type Catalog, type Result } from './catalogPage';

warmChrome();

let catalog: Catalog;
let view: Bun.WebView;

beforeAll(async () => {
  catalog = await openCatalog();
  ({ view } = catalog);
}, 60_000);
afterAll(() => catalog.close());

/** A phone that covers 47px at the top, 34px at the bottom and, on its side, 44px and 21px. */
const COVERED = { top: 47, bottom: 34, start: 44, end: 21 };
const PHONE = { width: 390, height: 700 };

describe('the edges a phone covers', () => {
  /** Draws the story as on that phone and returns what `measure` finds. The page cannot have a notch: the tokens get its widths. */
  async function onPhone<T>(id: string, measure: string, size = PHONE): Promise<T> {
    await view.cdp('Emulation.setDeviceMetricsOverride', {
      ...size,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await view.evaluate(`(() => {
      const style = document.createElement('style');
      style.id = 'covered';
      style.textContent = ':root:root { ${Object.entries(COVERED)
        .map(([side, px]) => `--soroe-safe-${side}: ${String(px)}px`)
        .join('; ')} }';
      document.head.append(style);
    })()`);
    try {
      const { status } = await view.evaluate<Result>(
        `globalThis.__SOROE__.test(${JSON.stringify(id)}, { theme: 'Light' })`,
      );
      expect(status).toBe('passed');
      return await view.evaluate<T>(measure);
    } finally {
      await view.evaluate(`document.querySelector('#covered')?.remove()`);
      await view.cdp('Emulation.clearDeviceMetricsOverride');
    }
  }
  type Box = { top: number; bottom: number; left: number; right: number };
  const BOX = `(el) => { const { top, bottom, left, right } = el.getBoundingClientRect(); return { top, bottom, left, right }; }`;

  test('an open drawer: its title, its close button and its text are clear of them', async () => {
    const at = await onPhone<{ drawer: Box; title: Box; close: Box; text: Box }>(
      'components-drawer--open',
      `(() => {
        const box = ${BOX};
        const drawer = document.querySelector('dialog[open]');
        const range = document.createRange();
        range.selectNodeContents(drawer);
        range.setStartAfter(drawer.querySelector('h2'));
        return { drawer: box(drawer), title: box(drawer.querySelector('h2')), close: box(drawer.querySelector('button')), text: box(range) };
      })()`,
    );
    // The surface itself goes to the edges of the window
    expect([at.drawer.top, at.drawer.bottom, at.drawer.right]).toEqual([
      0,
      PHONE.height,
      PHONE.width,
    ]);
    expect(at.title.top).toBeGreaterThanOrEqual(COVERED.top);
    expect(at.close.top).toBeGreaterThanOrEqual(COVERED.top);
    expect(at.close.right).toBeLessThanOrEqual(PHONE.width - COVERED.end);
    expect(at.text.right).toBeLessThanOrEqual(PHONE.width - COVERED.end);
    expect(at.text.bottom).toBeLessThanOrEqual(PHONE.height - COVERED.bottom);
  }, 30_000);

  test('a drawer at the start keeps away from the start side, and not from the other', async () => {
    const padding = await onPhone<string[]>(
      'components-drawer--side',
      `(() => {
        const { paddingLeft, paddingRight } = getComputedStyle(document.querySelector('dialog#pages'));
        return [paddingLeft, paddingRight];
      })()`,
    );
    expect(padding).toEqual([`${String(16 + COVERED.start)}px`, '16px']);
  }, 30_000);

  test('the side at the end of an app, on a phone held sideways: below the bar, its text clear of the end and the bottom', async () => {
    const at = await onPhone<{ bar: number; side: number; padding: number[] }>(
      'components-applayout--with-aside',
      `(() => {
        const side = document.querySelector('aside');
        const { paddingTop, paddingBottom, paddingLeft, paddingRight } = getComputedStyle(side.firstElementChild);
        const top = (el) => el.getBoundingClientRect();
        return { bar: top(document.querySelector('header')).bottom, side: top(side).top, padding: [paddingBottom, paddingTop, paddingRight, paddingLeft].map(parseFloat) };
      })()`,
      { width: 900, height: 420 },
    );
    expect([at.bar >= COVERED.top + 48, at.side]).toEqual([true, at.bar]);
    const [bottom = 0, top = 0, right = 0, left = 0] = at.padding;
    expect([bottom - top, right - left]).toEqual([COVERED.bottom, COVERED.end]);
  }, 30_000);

  test('the bar of an app: its color goes under the top, what is in it does not', async () => {
    const at = await onPhone<{ bar: Box; first: Box; last: Box; mainBottom: string }>(
      'components-applayout--default',
      `(() => {
        const box = ${BOX};
        const bar = document.querySelector('header');
        const inside = [...bar.children].filter((el) => el.getBoundingClientRect().width > 0);
        return { bar: box(bar), first: box(inside[0]), last: box(inside.at(-1)), mainBottom: getComputedStyle(document.querySelector('main')).paddingBottom };
      })()`,
    );
    expect(at.bar.top).toBeLessThanOrEqual(0);
    expect(at.first.top).toBeGreaterThanOrEqual(at.bar.top + COVERED.top);
    expect(at.first.left).toBeGreaterThanOrEqual(at.bar.left + COVERED.start);
    expect(at.last.right).toBeLessThanOrEqual(at.bar.right - COVERED.end);
    expect(Number.parseFloat(at.mainBottom)).toBeGreaterThanOrEqual(COVERED.bottom);
  }, 30_000);

  test('the main pages at the bottom: the bar goes to the edge, its links stay clear, and toasts know its height', async () => {
    const at = await onPhone<{ bar: Box; links: Box[]; padding: number; kept: number }>(
      'components-applayout--tabs',
      `(() => {
        const box = ${BOX};
        const bar = document.querySelector('nav[aria-label="Main pages"]');
        const main = getComputedStyle(document.querySelector('main'));
        return {
          bar: box(bar),
          links: [...bar.querySelectorAll('a')].map(box),
          padding: parseFloat(main.paddingBottom),
          kept: parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom),
        };
      })()`,
    );
    expect(at.bar.bottom).toBe(PHONE.height);
    expect(at.links).toHaveLength(3);
    for (const link of at.links) {
      expect(link.bottom).toBeLessThanOrEqual(PHONE.height - COVERED.bottom);
      expect(link.left).toBeGreaterThanOrEqual(at.bar.left + COVERED.start);
      expect(link.right).toBeLessThanOrEqual(at.bar.right - COVERED.end);
    }
    // The bar covers the bottom edge already, so the content does not keep clear of it once more
    expect(at.padding).toBe(16);
    // What toasts and scrolling keep free is as high as the bar really is
    expect(at.kept).toBeCloseTo(at.bar.bottom - at.bar.top, 0);
  }, 30_000);

  test('a toast stays above the bar to swipe home', async () => {
    const at = await onPhone<Box | null>(
      'components-toast--from-anywhere',
      `(() => {
        const box = ${BOX};
        const toast = [...document.querySelectorAll('[role="status"], [role="alert"]')].find((el) => el.getBoundingClientRect().height > 0);
        return toast === undefined ? null : box(toast);
      })()`,
    );
    expect(at).not.toBeNull();
    expect(at?.bottom).toBeLessThanOrEqual(PHONE.height - COVERED.bottom);
    expect(at?.right).toBeLessThanOrEqual(PHONE.width - COVERED.end);
  }, 30_000);
});
