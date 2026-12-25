/**
 * A background in the color of a cover, on which the text stays readable: the color keeps its hue
 * and is made as dark as the dark theme needs. Nothing here reads a picture (coverBackdrop.ts does).
 */

/** Red, green and blue, each from 0 to 255. */
export type Rgb = readonly [number, number, number];

const linear = (channel: number): number => {
  const part = channel / 255;
  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
};

const channel = (light: number): number => {
  const part = light <= 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(Math.max(part, 0), 1) * 255);
};

/** How light a color is, from 0 to 1, as WCAG counts it. */
export const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

/** The contrast of two colors as WCAG counts it, from 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
}

/**
 * The lightest a backdrop may be. On it the text of the dark theme has a contrast of 7 and its
 * muted text one of 4.5, with room to spare (tests/oracles/ui/coverColor.test.ts holds the numbers).
 */
const BACKDROP_LIGHT = 0.06;

/** The same hue, no lighter than a backdrop may be. A color that is dark enough stays as it is. */
export function backdropOf(color: Rgb): Rgb {
  const light = luminance(color);
  if (light <= BACKDROP_LIGHT) return color;
  const by = BACKDROP_LIGHT / light;
  const [r, g, b] = color;
  return [channel(linear(r) * by), channel(linear(g) * by), channel(linear(b) * by)];
}

/** How many parts the circle of hues is cut into to find the one that a picture has most of. */
const HUES = 12;

/** Which part of the circle of hues a color is in, from its strongest and weakest channel. */
function hueOf(r: number, g: number, b: number, most: number, spread: number): number {
  const turn =
    most === r
      ? ((g - b) / spread + 6) % 6
      : most === g
        ? (b - r) / spread + 2
        : (r - g) / spread + 4;
  return Math.floor((turn / 6) * HUES) % HUES;
}

/** A pixel is gray when its channels are this close: it has no hue to count. */
const GRAY = 24;

/** Adds one pixel to a row of sums: red, green, blue, how many. */
function add(row: number[] | undefined, r: number, g: number, b: number): void {
  if (row === undefined) return;
  row[0] = (row[0] ?? 0) + r;
  row[1] = (row[1] ?? 0) + g;
  row[2] = (row[2] ?? 0) + b;
  row[3] = (row[3] ?? 0) + 1;
}

/**
 * The color that a picture is mostly of, from its pixels (red, green, blue, alpha in a row): the
 * hue that most of its colorful pixels have, as the mean of those pixels. A picture that is all
 * gray gives the mean of all of it. Pixels that are see-through are left out, and without any
 * pixel there is no color.
 */
export function mainColor(pixels: ArrayLike<number>): Rgb | undefined {
  // One row for each hue and a last one for all pixels: red, green, blue, how many
  const sums = Array.from({ length: HUES + 1 }, () => [0, 0, 0, 0]);
  // oxlint-disable-next-line no-restricted-syntax -- runs for every pixel of the picture
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    const [r, g, b, a] = [
      pixels[i] ?? 0,
      pixels[i + 1] ?? 0,
      pixels[i + 2] ?? 0,
      pixels[i + 3] ?? 0,
    ];
    if (a < 128) continue;
    add(sums[HUES], r, g, b);
    const most = Math.max(r, g, b);
    const spread = most - Math.min(r, g, b);
    if (spread >= GRAY) add(sums[hueOf(r, g, b, most, spread)], r, g, b);
  }
  const all = sums[HUES];
  const hues = sums.slice(0, HUES).toSorted((x, y) => (y[3] ?? 0) - (x[3] ?? 0));
  const [red = 0, green = 0, blue = 0, count = 0] =
    (hues[0]?.[3] ?? 0) > 0 ? (hues[0] ?? []) : (all ?? []);
  if (count === 0) return undefined;
  return [Math.round(red / count), Math.round(green / count), Math.round(blue / count)];
}

export const cssOf = ([r, g, b]: Rgb): string => `rgb(${String(r)} ${String(g)} ${String(b)})`;
