/**
 * In the package each component brings its own stylesheet, so their order is the order of the app's
 * imports. The components have to look the same in any order.
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { warmChrome } from '../../../tests/chrome';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
beforeAll(async () => {
  pages = await openPages();
});
afterAll(() => pages.close());

/** Runs in the page: what looks different from styles.css, for each order of the stylesheets. */
function differences(base: string, orders: readonly string[][]): string[] {
  const whole = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"]');
  const style = document.createElement('style');
  const still = document.createElement('style');
  still.textContent = '* { transition: none !important; animation: none !important; }';
  document.head.append(style, still);
  document.querySelectorAll('dialog, details').forEach((el) => {
    el.setAttribute('open', '');
  });
  // One of each kind of element is enough, and sizes follow from the rest
  const kinds = new Map<string, Element>();
  document.querySelectorAll('body *').forEach((el) => {
    if (el.closest('svg') !== null && el.localName !== 'svg') return;
    const key = [el, el.parentElement]
      .map((e) =>
        [e?.localName, e?.getAttribute('class'), ...(e?.getAttributeNames() ?? [])].join(','),
      )
      .join('>');
    if (!kinds.has(key)) kinds.set(key, el);
  });
  const names = [...getComputedStyle(document.body)].filter(
    (name) => !/^--|size|origin|inset|top|left|right|bottom|webkit/u.test(name),
  );
  const look = (): string[][] =>
    [...kinds.values()].map((el) => {
      const computed = getComputedStyle(el);
      return names.map((name) => computed.getPropertyValue(name));
    });
  const expected = look();
  if (whole !== null) whole.disabled = true;
  const found = new Set<string>();
  const elements = [...kinds.values()];
  orders.forEach((order) => {
    style.textContent = [base, ...order].join('\n');
    look().forEach((values, i) =>
      values.forEach((value, j) => {
        const was = expected[i]?.[j];
        if (value !== was)
          found.add(`${elements[i]?.getAttribute('class')} ${names[j]}: ${was} / ${value}`);
      }),
    );
  });
  return [String(elements.length), ...found];
}

test('the order of the stylesheets does not change how a component looks', async () => {
  const dir = join(pages.dir, 'styles');
  const all = await readdir(dir);
  const files = all.filter((name) => name !== 'base.css').toSorted();
  const css = await Promise.all(files.map((name) => Bun.file(join(dir, name)).text()));
  const base = await Bun.file(join(dir, 'base.css')).text();
  // The names' order, its reverse, and two mixed ones
  const mixed = (seed: number): string[] =>
    css.toSorted((a, b) => Bun.hash.crc32(a, seed) - Bun.hash.crc32(b, seed));
  const orders = [css, css.toReversed(), mixed(1), mixed(2)];
  await pages.load('react', false);
  const [count, ...found] = JSON.parse(
    await pages.view.evaluate<string>(
      `JSON.stringify((${differences.toString()})(${JSON.stringify(base)}, ${JSON.stringify(orders)}))`,
    ),
  ) as string[];
  expect(Number(count)).toBeGreaterThan(200);
  expect(found).toEqual([]);
}, 30_000);
