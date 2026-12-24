/**
 * Colors made from one color: its lighter and darker steps, and the colors that go with it by
 * their place on the wheel of hues.
 */
import { hexOf, hsvOf } from './color';
import { codeOf, oklchOf, parseCode, rgbOf, rgbOfOklch } from './colorSpaces';

export type ColorHarmonyKind =
  | 'complementary'
  | 'analogous'
  | 'triadic'
  | 'splitComplementary'
  | 'square';

/** How far around the wheel of hues the other colors lie, in degrees. */
const TURNS: Record<ColorHarmonyKind, readonly number[]> = {
  complementary: [180],
  analogous: [30, 330],
  triadic: [120, 240],
  splitComplementary: [150, 210],
  square: [90, 180, 270],
};
export const HARMONIES: readonly ColorHarmonyKind[] = [
  'complementary',
  'analogous',
  'triadic',
  'splitComplementary',
  'square',
];

const solid = (code: string): string => (parseCode(code) ?? '#000000').slice(0, 7);

/**
 * The color, and after it the colors that go with it: the same saturation and brightness at other
 * places on the wheel of hues (the one of `ColorWheel`). A gray has no hue, so it only gives itself.
 */
export function colorHarmony(code: string, kind: ColorHarmonyKind): string[] {
  const base = solid(code);
  const color = hsvOf(base);
  return [base, ...TURNS[kind].map((turn) => hexOf({ ...color, h: (color.h + turn) % 360 }))];
}

/** The lightness (of Oklch, 0 to 1) of the two ends of a scale. */
const [LIGHT, DARK] = [0.97, 0.22];

/**
 * The lighter and darker steps of a color, from the lightest to the darkest, in even steps for the
 * eye (the lightness of Oklch) and with its hue. The color itself is one of the steps: the one whose
 * place fits how light it is. Toward both ends the colors get less vivid, as tints and shades do.
 */
export function colorScale(code: string, steps = 11): string[] {
  const base = solid(code);
  const count = Math.max(Math.round(steps), 2);
  const [light, chroma, hue] = oklchOf(rgbOf(base));
  const place = Math.round(((LIGHT - light) / (LIGHT - DARK)) * (count - 1));
  const own = Math.min(Math.max(place, 0), count - 1);
  return Array.from({ length: count }, (_, i) => {
    if (i === own) return base;
    if (i < own) {
      const l = LIGHT + (light - LIGHT) * (i / own);
      return codeOf(rgbOfOklch([l, chroma * ((1 - l) / (1 - light)) ** 0.7, hue]));
    }
    const l = light + (DARK - light) * ((i - own) / (count - 1 - own));
    return codeOf(rgbOfOklch([l, chroma * Math.sqrt(l / light), hue]));
  });
}
