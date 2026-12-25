/**
 * A color with how much of it shows, and the ways it is written: `#rrggbb`, `rgb()`, `hsl()`,
 * `oklch()`. All of them are colors a screen in sRGB can show; a color outside of it is brought in.
 */
import { hexOf, hsvOf, parseHex, type Hsv } from './color';

/** Hue (0 to 360), saturation and brightness (0 to 100), and `a`: 0 shows nothing, 1 all of it. */
export type Hsva = Hsv & { a: number };
export type ColorFormat = 'hex' | 'rgb' | 'hsl' | 'oklch';
type Rgb = readonly [number, number, number];

const clamp = (n: number, max: number): number => Math.min(Math.max(n, 0), max);
const two = (n: number): string => n.toString(16).padStart(2, '0');
const byte = (n: number): number => Math.round(clamp(n, 255));
/** At most `digits` after the point, and no zeros at the end. */
const each = (rgb: Rgb, change: (part: number) => number): Rgb => [
  change(rgb[0]),
  change(rgb[1]),
  change(rgb[2]),
];
/** A number that may be a share of a whole: `50%` of 255. */
const share = (n: number, unit: string | undefined, whole: number): number =>
  unit === '%' ? (n / 100) * whole : n;
const short = (n: number, digits: number): string => String(Number(n.toFixed(digits)));

/** `#rrggbb`, or `#rrggbbaa` for a color that lets through what is behind it. */
export function parseCode(text: string): string | undefined {
  const plain = parseHex(text);
  if (plain !== undefined) return plain;
  const digits = /^#?(?<hex>[\da-f]{8}|[\da-f]{4})$/iu.exec(text.trim())?.groups?.['hex'];
  if (digits === undefined) return undefined;
  const all = (digits.length === 4 ? digits.replaceAll(/./gu, '$&$&') : digits).toLowerCase();
  return all.endsWith('ff') ? `#${all.slice(0, 6)}` : `#${all}`;
}

export function rgbOf(code: string): Rgb {
  const all = Number.parseInt((parseCode(code) ?? '#000000').slice(1, 7), 16);
  return [Math.floor(all / 65_536), Math.floor(all / 256) % 256, all % 256];
}

/** 1 for a color without the last two digits. */
function alphaOf(code: string): number {
  const all = parseCode(code) ?? '#000000';
  return all.length === 9 ? Number.parseInt(all.slice(7), 16) / 255 : 1;
}

export function codeOf([r, g, b]: Rgb, a = 1): string {
  const last = byte(a * 255);
  return `#${two(byte(r))}${two(byte(g))}${two(byte(b))}${last === 255 ? '' : two(last)}`;
}

export const hsvaOf = (code: string): Hsva => ({ ...hsvOf(code.slice(0, 7)), a: alphaOf(code) });
export const codeOfHsva = (color: Hsva): string => codeOf(rgbOf(hexOf(color)), color.a);

function hslOf([r, g, b]: Rgb): Rgb {
  const { h } = hsvOf(codeOf([r, g, b]));
  const [max, min] = [Math.max(r, g, b) / 255, Math.min(r, g, b) / 255];
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return [h, s * 100, l * 100];
}

function rgbOfHsl([h, s, l]: Rgb): Rgb {
  const [sat, light] = [clamp(s, 100) / 100, clamp(l, 100) / 100];
  const v = light + sat * Math.min(light, 1 - light);
  const inHsv = { h: ((h % 360) + 360) % 360, s: v === 0 ? 0 : 200 * (1 - light / v), v: v * 100 };
  return rgbOf(hexOf(inHsv));
}

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number): number =>
  c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;

/** Lightness (0 to 1), chroma and hue of Oklch, by Björn Ottosson's numbers. */
export function oklchOf(rgb: Rgb): Rgb {
  const [r, g, b] = each(rgb, (c) => toLinear(c / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = (Math.atan2(b2, a) * 180) / Math.PI;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, b2),
    (hue + 360) % 360,
  ];
}

/** Red, green and blue from 0 to 1, or outside of that for a color that sRGB does not have. */
function linearOfOklch([light, chroma, hue]: Rgb): Rgb {
  const [a, b] = [
    chroma * Math.cos((hue * Math.PI) / 180),
    chroma * Math.sin((hue * Math.PI) / 180),
  ];
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const SLACK = 0.005;
const fits = (rgb: Rgb): boolean => rgb.every((c) => c >= -SLACK && c <= 1 + SLACK);

/** The color in sRGB: one outside of it loses chroma until it fits, and keeps its lightness and hue. */
export function rgbOfOklch([light, chroma, hue]: Rgb): Rgb {
  const l = clamp(light, 1);
  let [low, high] = [0, Math.max(chroma, 0)];
  if (!fits(linearOfOklch([l, high, hue]))) {
    // oxlint-disable-next-line no-restricted-syntax -- halves the range each time
    for (let i = 0; i < 24; i += 1) {
      const middle = (low + high) / 2;
      if (fits(linearOfOklch([l, middle, hue]))) low = middle;
      else high = middle;
    }
    high = low;
  }
  return each(linearOfOklch([l, high, hue]), (c) => toGamma(clamp(c, 1)) * 255);
}

/** How a color is written in a format, as CSS takes it. */
export function formatColor(code: string, format: ColorFormat): string {
  const all = parseCode(code) ?? '#000000';
  if (format === 'hex') return all;
  const rgb = rgbOf(all);
  const a = alphaOf(all);
  const end = a === 1 ? ')' : ` / ${short(a * 100, 1)}%)`;
  if (format === 'rgb') return `rgb(${rgb.join(' ')}${end}`;
  if (format === 'hsl') {
    const [h, s, l] = hslOf(rgb);
    return `hsl(${short(h, 1)} ${short(s, 1)}% ${short(l, 1)}%${end}`;
  }
  const [l, c, h] = oklchOf(rgb);
  // A gray has no hue: its tiny chroma would give one by chance
  const hue = c < 0.0005 ? 0 : h;
  return `oklch(${short(l * 100, 3)}% ${short(c, 5)} ${short(hue, 2)}${end}`;
}

const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)`;
const CALL = new RegExp(
  String.raw`^(?<name>rgba?|hsla?|oklch)\(\s*(?<a>${NUMBER})(?<au>%|deg)?[\s,]+(?<b>${NUMBER})(?<bu>%)?[\s,]+(?<c>${NUMBER})(?<cu>%|deg)?(?:\s*[,/]\s*(?<o>${NUMBER})(?<ou>%)?)?\s*\)$`,
  'iu',
);

/**
 * The code of what was typed in any of the formats, whichever is shown: `#5b5bd6`, `5b5bd680`,
 * `rgb(91 91 214)`, `rgb(91, 91, 214, 0.5)`, `hsl(240 60% 60% / 50%)`, `oklch(54% 0.19 277)`.
 */
export function parseColor(text: string): string | undefined {
  const code = parseCode(text);
  if (code !== undefined) return code;
  const found = CALL.exec(text.trim())?.groups;
  if (found === undefined) return undefined;
  const [a, b, c] = [Number(found['a']), Number(found['b']), Number(found['c'])];
  const o = found['o'] === undefined ? 1 : clamp(share(Number(found['o']), found['ou'], 1), 1);
  const name = (found['name'] ?? '').toLowerCase();
  if (name.startsWith('rgb')) {
    return codeOf(
      [share(a, found['au'], 255), share(b, found['bu'], 255), share(c, found['cu'], 255)],
      o,
    );
  }
  if (name.startsWith('hsl')) return codeOf(rgbOfHsl([a, b, c]), o);
  return codeOf(rgbOfOklch([share(a, found['au'], 1), share(b, found['bu'], 0.4), c]), o);
}

/** How light a color is to the eye, from 0 (black) to 1 (white): the relative luminance of WCAG. */
function lightOf(rgb: Rgb): number {
  const [r, g, b] = each(rgb, (c) => toLinear(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * How far apart two colors are for reading, as WCAG counts it: from 1 (the same) to 21 (black on
 * white). Text that is see-through is taken as it looks on the background.
 */
export function contrastOf(text: string, background: string): number {
  const [front, back, a] = [rgbOf(text), rgbOf(background), alphaOf(text)];
  const mix = (i: 0 | 1 | 2): number => front[i] * a + back[i] * (1 - a);
  const [one, other] = [lightOf([mix(0), mix(1), mix(2)]), lightOf(back)];
  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
}

/** Black or white, whichever is read better on the color: for a mark that lies on it. */
export function inkOn(code: string): '#000000' | '#ffffff' {
  return contrastOf('#000000', code) >= contrastOf('#ffffff', code) ? '#000000' : '#ffffff';
}
