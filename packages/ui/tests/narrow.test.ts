/** What stays in shape beside a long text, and what takes the whole width, for each framework, in a real Chrome. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { warmChrome } from '../../../tests/chrome';
import { FRAMEWORKS } from '../build';
import { openPages, type Pages } from './openPages';

warmChrome();

let pages: Pages;
beforeAll(async () => {
  pages = await openPages();
});
afterAll(() => pages.close());

describe.each(FRAMEWORKS)('%s', (framework) => {
  const run = <T>(script: string): Promise<T> => pages.view.evaluate<T>(script);

  test('the box of a choice keeps its size beside a text of several lines', async () => {
    await pages.load(framework);
    const boxes = await run<{ size: number[]; lines: number }[]>(`
      [...document.querySelectorAll('#narrow-choices label')].map((label) => {
        const { width, height } = label.querySelector('input').getBoundingClientRect();
        const text = document.createRange();
        text.selectNodeContents(label.querySelector('span'));
        return { size: [width, height], lines: new Set([...text.getClientRects()].map(({ top }) => top)).size };
      })`);
    expect(boxes).toHaveLength(4);
    for (const { size, lines } of boxes) {
      expect(lines).toBeGreaterThan(1);
      expect(size).toEqual([13, 13]);
    }
  });

  test.each(['list', 'sortable'])(
    '%s: the text wraps, and the button stays at the end',
    async (kind) => {
      await pages.load(framework);
      const rows = await run<{ gap: number; isBeside: boolean; textEnd: number; start: number }[]>(`
      [...document.querySelectorAll('#narrow-${kind} li')].map((row) => {
        const button = [...row.querySelectorAll('button')].at(-1);
        const text = document.createRange();
        text.selectNodeContents(button.parentElement.previousElementSibling);
        const [a, b, c] = [row, button, text].map((one) => one.getBoundingClientRect());
        return { gap: a.right - b.right, isBeside: b.top < c.bottom && b.bottom > c.top, textEnd: c.right, start: b.left };
      })`);
      expect(rows).toHaveLength(2);
      for (const { isBeside, textEnd, start } of rows) {
        expect(isBeside).toBe(true);
        expect(textEnd).toBeLessThanOrEqual(start);
      }
      // At the same place in every row, inside the edge of the row
      expect(rows[0]?.gap).toBe(rows[1]?.gap ?? Number.NaN);
      expect(rows[0]?.gap).toBeLessThan(16);
    },
  );

  test('a calendar is as wide as its days, or with `fill` as its place', async () => {
    await pages.load(framework);
    const widths = (id: string) =>
      run<number[][]>(`[...document.querySelectorAll('#${id} table')].map((table) => {
        const days = [...table.querySelectorAll('tbody tr:nth-child(2) td')].map((day) => Math.round(day.getBoundingClientRect().width));
        return [table.getBoundingClientRect().width, Math.min(...days), Math.max(...days)];
      })`);
    expect(await widths('narrow-calendars')).toEqual([
      [224, 32, 32],
      [224, 32, 32],
    ]);
    expect(await widths('narrow-filled')).toEqual([
      [350, 50, 50],
      [350, 50, 50],
    ]);
  });
});
