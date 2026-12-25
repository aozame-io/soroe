/**
 * A color goes into each way of writing it and back without a change, and onto each shape of a color
 * picker and back, so that showing a color another way never changes it.
 */
import { expect } from 'bun:test';

import { constantFrom, integer, record, tuple } from 'fast-check';

import type { Hsv } from '../../../packages/ui/jsx/lib/color';
import { colorAt, pointOf, type Shape } from '../../../packages/ui/jsx/lib/colorShapes';
import {
  formatColor,
  parseColor,
  type ColorFormat,
} from '../../../packages/ui/jsx/lib/colorSpaces';
import { oracle } from '../oracle';

const byte = integer({ min: 0, max: 255 });
const two = (n: number): string => (n < 16 ? '0' : '') + n.toString(16);
type Written = { parts: [number, number, number, number]; format: ColorFormat };

oracle<Written>({
  law: 'for every color and every way of writing it, what the field shows is read as the same color',
  authority:
    'docs/ui/components/colors.md (The color as text): a format changes how a color is written, never the color',
  inputs: record({
    parts: tuple(byte, byte, byte, byte),
    format: constantFrom<ColorFormat>('hex', 'rgb', 'hsl', 'oklch'),
  }),
  edges: [
    { parts: [0, 0, 0, 255], format: 'oklch' },
    { parts: [255, 255, 255, 255], format: 'oklch' },
    { parts: [255, 255, 255, 0], format: 'hsl' },
    { parts: [128, 128, 128, 1], format: 'hsl' },
    { parts: [255, 0, 1, 254], format: 'rgb' },
    { parts: [0, 0, 255, 128], format: 'oklch' },
    { parts: [1, 0, 0, 255], format: 'hsl' },
  ],
  check: async ({ parts: [r, g, b, a], format }) => {
    await Promise.resolve();
    // A color that is all there is written without its last two digits
    const code = `#${two(r)}${two(g)}${two(b)}${a === 255 ? '' : two(a)}`;
    const text = formatColor(code, format);
    expect(parseColor(text)).toBe(code);
    expect(text.startsWith(format === 'hex' ? '#' : `${format}(`)).toBe(true);
  },
});

type Placed = { color: Hsv; shape: Shape };
const percent = integer({ min: 0, max: 100 });

oracle<Placed>({
  law: 'for every color and every shape, the color at the place of a color is that color',
  authority: 'docs/ui/components/colors.md: all parts in a group show one color and move together',
  inputs: record({
    color: record({ h: integer({ min: 0, max: 359 }), s: percent, v: percent }),
    shape: constantFrom<Shape>('plane', 'disc', 'triangle', 'ring'),
  }),
  edges: [
    { color: { h: 0, s: 0, v: 0 }, shape: 'triangle' },
    { color: { h: 0, s: 0, v: 100 }, shape: 'triangle' },
    { color: { h: 240, s: 100, v: 100 }, shape: 'triangle' },
    { color: { h: 359, s: 0, v: 50 }, shape: 'disc' },
    { color: { h: 180, s: 100, v: 0 }, shape: 'disc' },
    { color: { h: 0, s: 100, v: 100 }, shape: 'ring' },
    { color: { h: 359, s: 1, v: 1 }, shape: 'plane' },
  ],
  check: async ({ color, shape }) => {
    await Promise.resolve();
    const point = pointOf(shape, color);
    // What a shape does not show is taken from the color before: here one that differs in all of it
    const other = { h: (color.h + 123) % 360, s: 100 - color.s, v: 100 - color.v };
    const kept = {
      plane: { ...other, h: color.h },
      disc: { ...other, v: color.v },
      triangle: { ...other, h: color.h },
      ring: { ...color, h: other.h },
    }[shape];
    // Where every saturation or every hue is the same color, that part cannot be read: it is kept
    const before = {
      ...kept,
      ...(shape === 'triangle' && color.v === 0 ? { s: color.s } : {}),
      ...(shape === 'disc' && color.s === 0 ? { h: color.h } : {}),
    };
    const back = colorAt(shape, point, before);
    // The same up to the last digits of a float: a place holds shares, not whole percents
    const turn = Math.abs(back.h - color.h);
    expect(Math.min(turn, 360 - turn)).toBeLessThan(1e-6);
    expect(Math.abs(back.s - color.s)).toBeLessThan(1e-6);
    expect(Math.abs(back.v - color.v)).toBeLessThan(1e-6);
    expect(point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1).toBe(true);
  },
});
