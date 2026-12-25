/**
 * The background that Soroe UI makes from the color of a cover (packages/ui/jsx/lib/coverColor.ts).
 *
 *   backdropOf([255, 200, 0])  → a dark yellow: the same hue, dark enough for light text
 *   backdropOf([10, 0, 30])    → [10, 0, 30]: dark enough as it is
 *
 * Whatever the color of the cover is, the text of the dark theme can be read on its backdrop: the
 * text (#e6e8eb) has a contrast of at least 7 (WCAG 1.4.6) and the muted text (#bbc0c8) of at least
 * 4.5 (WCAG 1.4.3), the backdrop is never lighter than the color it was made from, and the channel
 * that was the largest is still the largest, so that the hue does not turn into another one.
 *
 * Not covered: which color a picture is "mostly of" (examples in tests/ui/media/uiCoverColor.test.ts).
 */
import { expect } from 'bun:test';

import { integer, tuple, type Arbitrary } from 'fast-check';

import { backdropOf, type Rgb } from '../../../packages/ui/jsx/lib/coverColor';
import { oracle } from '../oracle';

const byte = integer({ min: 0, max: 255 });
const color: Arbitrary<Rgb> = tuple(byte, byte, byte);

/** Relative luminance, written from the definition in WCAG 2.2 (not from the code that is checked). */
function light(rgb: Rgb): number {
  const [r, g, b] = rgb.map((value) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
const ratio = (a: Rgb, b: Rgb): number =>
  (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);

/** `--soroe-text` and `--soroe-text-muted` of the dark theme (gray-150 and gray-400 in base.css). */
const TEXT: Rgb = [0xe6, 0xe8, 0xeb];
const MUTED: Rgb = [0xbb, 0xc0, 0xc8];

oracle<Rgb>({
  law: 'for every color of a cover, the text of the dark theme is readable on its backdrop, which is no lighter than the color and keeps its strongest channel',
  authority:
    'docs/ui/components/music.md ("The large view"), WCAG 2.2 1.4.3 and 1.4.6, and the dark theme in packages/ui/src/tokens/purpose.css',
  inputs: color,
  edges: [
    [0, 0, 0],
    [255, 255, 255],
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 0],
    [128, 128, 128],
    // Just around the lightest a backdrop may be
    [72, 72, 72],
    [71, 70, 69],
    [1, 0, 0],
  ],
  check: async (input) => {
    await Promise.resolve();
    const made = backdropOf(input);
    expect(made.every((value) => Number.isInteger(value) && value >= 0 && value <= 255)).toBe(true);
    expect(ratio(TEXT, made)).toBeGreaterThanOrEqual(7);
    expect(ratio(MUTED, made)).toBeGreaterThanOrEqual(4.5);
    // Never lighter, in any channel
    for (const [i, value] of made.entries()) expect(value).toBeLessThanOrEqual(input[i] ?? 0);
    // The strongest channel stays one of the strongest, the weakest one of the weakest
    const most = input.indexOf(Math.max(...input));
    const least = input.indexOf(Math.min(...input));
    expect(made[most]).toBe(Math.max(...made));
    expect(made[least]).toBe(Math.min(...made));
    // A backdrop is its own backdrop, give or take the rounding to whole numbers
    for (const [i, value] of backdropOf(made).entries())
      expect(Math.abs(value - (made[i] ?? 0))).toBeLessThanOrEqual(1);
  },
});
