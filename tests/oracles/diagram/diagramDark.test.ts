/**
 * A drawing on dark paper can be read as well as on white paper. Two colors that stand out from each other enough for a
 * text (4.5) on white paper stand out by at least 3.75 on dark paper, and the more of two contrasts stays the more.
 *
 *   #1f5fbf on #ffffff, 6.1 → its dark colors, 5.0
 *
 * The contrast is counted here by the formula of WCAG, from the colors that come out.
 */
import { expect } from 'bun:test';

import { constantFrom, integer, oneof, record } from 'fast-check';

import { darkOf } from '../../../packages/diagram/src/draw/dark';
import { oracle } from '../oracle';

const color = oneof(
  constantFrom('#ffffff', '#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#808080'),
  integer({ min: 0, max: 0xff_ff_ff }).map((value) => `#${value.toString(16).padStart(6, '0')}`),
);
function luminance(of: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(of.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}
function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a) + 0.05, luminance(b) + 0.05];
  return Math.max(x, y) / Math.min(x, y);
}

oracle({
  law: 'what stands out on white paper stands out on dark paper',
  authority: 'docs/ui/diagram.md "Size, words and theme"',
  inputs: record({ a: color, b: color }),
  edges: [
    { a: '#ffffff', b: '#000000' },
    { a: '#ffffff', b: '#767676' },
    { a: '#0000ff', b: '#ffffff' },
    { a: '#550181', b: '#0db60b' },
  ],
  check({ a, b }) {
    const [before, now] = [contrast(a, b), contrast(darkOf(a), darkOf(b))];
    expect(darkOf(a)).toMatch(/^#[\da-f]{6}$/u);
    if (before >= 4.5) expect(now).toBeGreaterThan(3.75);
    // Darker on white paper is lighter on dark paper
    if (before > 1.1)
      expect(luminance(a) < luminance(b)).toBe(luminance(darkOf(a)) > luminance(darkOf(b)));
    return Promise.resolve();
  },
});
