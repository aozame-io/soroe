/** The signs at the ends of lines, and how wide a text is on a screen. */
import { describe, expect, test } from 'bun:test';

import { guessed, measuring } from '../src/draw/text';
import { arrowAt } from '../src/lines/arrows';
import { ARROW_KEYS, arrowOf } from '../src/looks';

describe('arrows', () => {
  const tip = { x: 100, y: 0 };
  const from = { x: 0, y: 0 };
  const names = [
    ...ARROW_KEYS.filter((name) => name !== 'none'),
    'dash',
    'openThin',
    'diamondThin',
  ];
  test.each(names)('%s stays at the end of its line', (name) => {
    const arrow = arrowOf(name, { head: 'classic', size: 6, filled: true });
    const drawn = arrowAt(arrow, tip, from, 1);
    expect(drawn?.line.y).toBeCloseTo(0);
    expect(drawn?.line.x).toBeGreaterThan(80);
    expect(drawn?.line.x).toBeLessThan(100.001);
    // NaN would be written as null
    expect(JSON.stringify(drawn?.path)).not.toContain('null');
  });
  test('none is none, and one we do not know is the usual one', () => {
    const arrow = { head: 'none', size: 6, filled: true };
    expect(arrowAt(arrow, tip, from, 1)).toBeUndefined();
    const usual = arrowAt({ ...arrow, head: 'classic' }, tip, from, 1);
    expect(arrowAt({ ...arrow, head: 'odd' }, tip, from, 1)).toEqual(usual);
  });
});

test('a text is measured once in each font, by the canvas of the page', () => {
  const asked: string[] = [];
  const context = {
    font: '',
    measureText(text: string) {
      asked.push(`${this.font}: ${text}`);
      return { width: text.length };
    },
  };
  const page = (found: unknown): Document =>
    ({ createElement: () => ({ getContext: () => found }) }) as unknown as Document;
  const measure = measuring(page(context));
  const font = { size: 12, family: 'Helvetica', bold: true, italic: true };
  expect([measure('abc', font), measure('abc', font)]).toEqual([3, 3]);
  expect(asked).toEqual(['italic bold 12px Helvetica, Arial, sans-serif: abc']);
  // Where there is no canvas it is guessed
  expect(measuring(page(null))).toBe(guessed);
});
