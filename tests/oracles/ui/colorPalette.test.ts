/**
 * The colors made from one color keep what the guide says of them: the steps of a scale go from
 * light to dark and hold the color, the colors of a harmony differ only in their hue, and the
 * contrast of two colors does not depend on which of them is asked first.
 */
import { expect } from 'bun:test';

import { constantFrom, integer, record, tuple } from 'fast-check';

import {
  colorHarmony,
  colorScale,
  type ColorHarmonyKind,
} from '../../../packages/ui/jsx/lib/colorPalette';
import { contrastOf } from '../../../packages/ui/jsx/lib/colorSpaces';
import { oracle } from '../oracle';

type Rgb = [number, number, number];
const byte = integer({ min: 0, max: 255 });
const two = (n: number): string => (n < 16 ? '0' : '') + n.toString(16);
const codeOf = ([r, g, b]: Rgb): string => `#${two(r)}${two(g)}${two(b)}`;
const partsOf = (code: string): Rgb => [
  Number.parseInt(code.slice(1, 3), 16),
  Number.parseInt(code.slice(3, 5), 16),
  Number.parseInt(code.slice(5, 7), 16),
];
/** How light a color is for WCAG 2.2 (relative luminance), from its definition. */
function lightOf(code: string): number {
  const [r, g, b] = partsOf(code).map((part) => {
    const share = part / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}
/** The hue of a color in degrees, as HSV and HSL define it. */
function hueOf([r, g, b]: Rgb): number {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const sixth =
    max === r
      ? ((g - b) / (max - min)) % 6
      : max === g
        ? (b - r) / (max - min) + 2
        : (r - g) / (max - min) + 4;
  return (sixth * 60 + 360) % 360;
}

type Scaled = { color: Rgb; steps: number };

oracle<Scaled>({
  law: 'for every color and number of steps, a scale has that many colors, holds the color itself, and each step is darker than the one before',
  authority:
    'docs/ui/components/colors.md (Lighter and darker steps): from the lightest to the darkest, the color itself is one of the steps',
  inputs: record({ color: tuple(byte, byte, byte), steps: integer({ min: 2, max: 15 }) }),
  edges: [
    { color: [0, 0, 0], steps: 11 },
    { color: [255, 255, 255], steps: 11 },
    { color: [0, 0, 0], steps: 15 },
    { color: [255, 255, 255], steps: 2 },
    { color: [255, 255, 0], steps: 11 },
    { color: [0, 0, 255], steps: 15 },
    { color: [250, 250, 250], steps: 3 },
    { color: [30, 30, 30], steps: 15 },
    { color: [1, 0, 0], steps: 15 },
    { color: [254, 255, 255], steps: 15 },
  ],
  check: async ({ color, steps }) => {
    await Promise.resolve();
    const scale = colorScale(codeOf(color), steps);
    expect(scale).toHaveLength(steps);
    expect(scale.filter((step) => step === codeOf(color))).toHaveLength(1);
    const lights = scale.map(lightOf);
    for (const [i, light] of lights.entries()) {
      if (i > 0) expect(light).toBeLessThan(lights[i - 1] ?? 0);
    }
  },
});

type Matched = { color: Rgb; kind: ColorHarmonyKind };
const TURNS: Record<ColorHarmonyKind, number[]> = {
  complementary: [0, 180],
  analogous: [0, 30, 330],
  triadic: [0, 120, 240],
  splitComplementary: [0, 150, 210],
  square: [0, 90, 180, 270],
};

oracle<Matched>({
  law: 'for every color and kind of harmony, the colors start with the color itself and differ from it only in the hue, by the turns of the kind',
  authority:
    'docs/ui/components/colors.md (Colors that go together): the same saturation and brightness at other places on the wheel of hues; a gray only gives itself',
  inputs: record({
    color: tuple(byte, byte, byte),
    kind: constantFrom<ColorHarmonyKind>(
      'complementary',
      'analogous',
      'triadic',
      'splitComplementary',
      'square',
    ),
  }),
  edges: [
    { color: [0, 0, 0], kind: 'square' },
    { color: [255, 255, 255], kind: 'triadic' },
    { color: [128, 128, 128], kind: 'analogous' },
    { color: [255, 0, 0], kind: 'analogous' },
    { color: [255, 0, 1], kind: 'complementary' },
    { color: [0, 0, 255], kind: 'splitComplementary' },
    { color: [1, 0, 0], kind: 'square' },
    { color: [200, 200, 199], kind: 'triadic' },
  ],
  check: async ({ color, kind }) => {
    await Promise.resolve();
    const colors = colorHarmony(codeOf(color), kind);
    expect(colors[0]).toBe(codeOf(color));
    expect(colors).toHaveLength(TURNS[kind].length);
    const [most, least] = [Math.max(...color), Math.min(...color)];
    for (const [i, code] of colors.entries()) {
      const parts = partsOf(code);
      // The brightness is the largest part and the saturation the share of the smallest in it
      expect(Math.abs(Math.max(...parts) - most)).toBeLessThanOrEqual(1);
      expect(Math.abs(Math.min(...parts) - least)).toBeLessThanOrEqual(1);
      // A screen has 256 steps of each part: with little color in it, a hue is only that exact
      const [wide, narrow] = [Math.max(...parts), Math.min(...parts)];
      if (wide - narrow >= 48 && most - least >= 48) {
        const turn = Math.abs(hueOf(parts) - ((hueOf(color) + (TURNS[kind][i] ?? 0)) % 360));
        expect(Math.min(turn, 360 - turn)).toBeLessThan(3);
      }
    }
  },
});

type Pair = { text: Rgb; background: Rgb };

oracle<Pair>({
  law: 'for every two colors, the contrast is the same from both sides, between 1 and 21, and is the one that WCAG defines',
  authority:
    'docs/ui/components/colors.md (Whether text can be read): the contrast as WCAG 2.2 counts it, (L1 + 0.05) / (L2 + 0.05) with L1 the lighter',
  inputs: record({ text: tuple(byte, byte, byte), background: tuple(byte, byte, byte) }),
  edges: [
    { text: [0, 0, 0], background: [255, 255, 255] },
    { text: [255, 255, 255], background: [0, 0, 0] },
    { text: [0, 0, 0], background: [0, 0, 0] },
    { text: [118, 118, 118], background: [255, 255, 255] },
    { text: [10, 10, 10], background: [11, 11, 11] },
    { text: [255, 255, 0], background: [255, 255, 255] },
  ],
  check: async ({ text, background }) => {
    await Promise.resolve();
    const [one, other] = [codeOf(text), codeOf(background)];
    const contrast = contrastOf(one, other);
    const [light, dark] = [
      Math.max(lightOf(one), lightOf(other)),
      Math.min(lightOf(one), lightOf(other)),
    ];
    expect(contrast).toBeCloseTo((light + 0.05) / (dark + 0.05), 9);
    expect(contrastOf(other, one)).toBe(contrast);
    expect(contrast >= 1 && contrast <= 21).toBe(true);
    // Text that does not show at all looks like what is behind it
    expect(contrastOf(`${one}00`, other)).toBe(1);
  },
});
