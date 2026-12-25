/**
 * A color goes from its code to a hue, a saturation and a brightness and back without a change, so
 * that opening a color picker never changes the color that was there.
 */
import { expect } from 'bun:test';

import { integer, tuple } from 'fast-check';

import { hexOf, hsvOf, parseHex } from '../../../packages/ui/jsx/lib/color';
import { oracle } from '../oracle';

const byte = integer({ min: 0, max: 255 });
const two = (n: number): string => (n < 16 ? '0' : '') + n.toString(16);
type Rgb = [number, number, number];

oracle<Rgb>({
  law: 'for every color, its hue, saturation and brightness give the same color again',
  authority: 'packages/ui: ColorPicker does not change a color that nobody touched',
  inputs: tuple(byte, byte, byte),
  edges: [
    [0, 0, 0],
    [255, 255, 255],
    [128, 128, 128],
    [255, 0, 1],
    [1, 0, 0],
    [254, 255, 255],
  ],
  check: async (rgb) => {
    await Promise.resolve();
    const hex = `#${rgb.map(two).join('')}`;
    const { h, s, v } = hsvOf(hex);
    expect(hexOf({ h, s, v })).toBe(hex);
    expect(parseHex(` ${hex.slice(1).toUpperCase()} `)).toBe(hex);
    expect(h >= 0 && h < 360 && s >= 0 && s <= 100 && v >= 0 && v <= 100).toBe(true);
    // The brightest part says how bright it is; a gray, and only a gray, has no saturation
    expect(Math.round(v * 2.55)).toBe(Math.max(...rgb));
    expect(s === 0).toBe(new Set(rgb).size === 1);
  },
});
