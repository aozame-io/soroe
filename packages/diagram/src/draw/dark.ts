/**
 * The colors of a drawing on dark paper. They are chosen for white paper, so each one gets another lightness: white
 * becomes the dark paper, black nearly white, and a light blue a dark one. What stands out from something else on white
 * paper stands out from it on dark paper too, nearly as much.
 */
import { mark, type Mark } from '../canvas/marks';
import { colorOf } from '../file/color';
import { parseStyle } from '../file/style';
import type { Kept, Page } from '../model';

/** The paper itself, where a drawing has no color for it. */
export const DARK_PAPER = '#1a1a1a';
/**
 * The contrast of two colors, as the web counts it, is `(Y1 + 0.05) / (Y2 + 0.05)` with their luminances. On dark paper
 * it is this power of what it was, for any two: 21 becomes 15.2, and 4.5 becomes 3.8.
 */
const KEPT = 0.894;

const HEX = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/iu;
const RGB =
  /^rgba?\(\s*(?<r>\d+)[\s,]+(?<g>\d+)[\s,]+(?<b>\d+)(?:[\s,/]+(?<alpha>[\d.]+))?\s*\)$/iu;

const twoDigits = (part: number): string =>
  Math.round(Math.min(1, part) * 255)
    .toString(16)
    .padStart(2, '0');

/** Red, green and blue from 0 to 1, and the rest of a `#rrggbbaa`. */
type Parts = { readonly rgb: readonly number[]; readonly alpha: string };
function partsOf(color: string): Parts | undefined {
  const found = RGB.exec(color)?.groups;
  if (found !== undefined)
    return {
      rgb: [found['r'], found['g'], found['b']].map((one) => Math.min(1, Number(one) / 255)),
      alpha: found['alpha'] === undefined ? '' : twoDigits(Number(found['alpha'])),
    };
  if (!HEX.test(color)) return undefined;
  const digits = color.slice(1);
  const whole = digits.length < 5 ? digits.replaceAll(/./gu, '$&$&') : digits;
  const rgb = [0, 2, 4].map((at) => Number.parseInt(whole.slice(at, at + 2), 16) / 255);
  return { rgb, alpha: whole.slice(6) };
}

const linear = (value: number): number =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const curved = (value: number): number =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

type Lab = readonly [lightness: number, a: number, b: number];
function labOf([r = 0, g = 0, b = 0]: readonly number[]): Lab {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459949 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function rgbOf([lightness, a, b]: Lab): number[] {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147009 * s,
  ];
}
const fits = (rgb: readonly number[]): boolean => rgb.every((one) => one > -1e-4 && one < 1.0001);
const luminanceOf = ([r = 0, g = 0, b = 0]: readonly number[]): number =>
  0.2126 * r + 0.7152 * g + 0.0722 * b;
const PAPER = 0.01033 + 0.05;

/** The number from 0 to 1 at which `isBelow` ends to hold. */
function edgeOf(isBelow: (at: number) => boolean): number {
  let [least, most] = [0, 1];
  for (let step = 0; step < 14; step += 1) {
    const at = (least + most) / 2;
    if (isBelow(at)) least = at;
    else most = at;
  }
  return least;
}

function turned(rgb: readonly number[]): number[] {
  const flat = rgb.map(linear);
  const [, a, b] = labOf(flat);
  const wanted = PAPER * (1.05 / (luminanceOf(flat) + 0.05)) ** KEPT - 0.05;
  const withPart = (part: number): number[] => {
    const at = (lightness: number): number[] => rgbOf([lightness, a * part, b * part]);
    return at(edgeOf((lightness) => luminanceOf(at(lightness)) < wanted));
  };
  // As much of the color as a screen can show at this lightness
  const whole = withPart(1);
  const now = fits(whole) ? whole : withPart(edgeOf((part) => fits(withPart(part))));
  return now.map((one) => curved(Math.min(1, Math.max(0, one))));
}

/** What the browser makes of a name such as `lavender`. Without a browser only `#` and `rgb()` are known. */
function named(color: string): Parts | undefined {
  const context =
    typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (context === null) return undefined;
  context.fillStyle = color;
  return partsOf(context.fillStyle);
}

const known = new Map<string, string>();
/** The color on dark paper. */
export function darkOf(color: string): string {
  const before = known.get(color);
  if (before !== undefined) return before;
  const parts = partsOf(color) ?? named(color);
  const now =
    parts === undefined ? color : `#${turned(parts.rgb).map(twoDigits).join('')}${parts.alpha}`;
  known.set(color, now);
  return now;
}

/** `light`: as they are. `dark`: for dark paper. `both`: the page around the picture decides. */
export type Colors = 'light' | 'dark' | 'both';

/** Two colors for one, as some files have them: `light-dark(#fff, #222)`. */
const PAIR = /^light-dark\((?<light>.+?),(?<dark>[^,()]+(?:\([^()]*\))?)\)$/iu;
/** The dark colors that the file itself has for this thing. An edited color is no longer among the light ones. */
function pairsOf(kept: Kept | undefined): ReadonlyMap<string, string> {
  const style = kept?.cell.attrs['style'] ?? '';
  if (!style.includes('light-dark(')) return NO_PAIRS;
  return new Map(
    [...parseStyle(style).values()].flatMap((value): [string, string][] => {
      const { light, dark } = PAIR.exec(value)?.groups ?? {};
      const [found, other] = [colorOf(light), colorOf(dark)];
      return found === undefined || other === undefined ? [] : [[found, other]];
    }),
  );
}
const NO_PAIRS: ReadonlyMap<string, string> = new Map();

const PAINTS = ['fill', 'stroke', 'stop-color'] as const;
const isColor = (value: string): boolean =>
  value !== 'none' && value !== 'transparent' && !value.startsWith('url(');

/** The marks of a thing in the colors for its paper. */
export function colored(of: Mark, colors: Colors, kept: Kept | undefined): Mark {
  if (colors === 'light') return of;
  const pairs = pairsOf(kept);
  const paint = (color: string): string => {
    const dark = pairs.get(color) ?? darkOf(color);
    return colors === 'dark' ? dark : `light-dark(${color}, ${dark})`;
  };
  const again = (one: Mark): Mark => {
    const { tag, attrs, children, key } = one;
    // What only darkens, as a shadow does, does so on every paper
    const found = (attrs['fill-opacity'] ?? attrs['stroke-opacity']) === undefined ? PAINTS : [];
    const changed = found.flatMap((name): [string, string][] => {
      const value = attrs[name];
      return typeof value === 'string' && isColor(value) ? [[name, paint(value)]] : [];
    });
    const now = changed.length === 0 ? attrs : { ...attrs, ...Object.fromEntries(changed) };
    return mark(
      tag,
      now,
      children.map((child) => (typeof child === 'string' ? child : again(child))),
      key,
    );
  };
  return again(of);
}

/** Whether the page has dark paper of its own. Its colors are chosen for that, and stay in every theme. */
export function isDarkPage({ background }: Pick<Page, 'background'>): boolean {
  const parts = background === undefined ? undefined : (partsOf(background) ?? named(background));
  return parts !== undefined && luminanceOf(parts.rgb.map(linear)) < 0.18;
}

/** The color of the page as the style of what lies behind the drawing on the screen. */
export const paperStyle = ({ background }: Pick<Page, 'background'>): string | undefined =>
  background === undefined
    ? undefined
    : `background: light-dark(${background}, ${darkOf(background)})`;
