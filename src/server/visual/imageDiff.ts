/**
 * Pixel comparison for visual tests. The colour distance is the perceptual YIQ metric
 * (Kotsarenko & Ramos, "Measuring perceived color difference using YIQ NTSC transmission
 * color space"), the same one popular pixel-diff tools use, so `threshold` means the same thing.
 * Anti-aliased pixels are told apart from real changes with the detector of Vyšniauskas,
 * "Anti-aliased Pixel and Intensity Slope Detector" (2009), as those tools do by default.
 */
import type { RgbaImage } from './png';

export type Area = { x: number; y: number; width: number; height: number };

export type CompareOptions = {
  /** 0 (exact) … 1 (anything goes). 0.1 ignores the faint noise of GPU blending. */
  threshold?: number | undefined;
  /** Count anti-aliased pixels (edges of text and shapes) as differences too. Default: ignore them. */
  includeAntiAliasing?: boolean | undefined;
  /**
   * Also count color changes below `threshold` where they fill a flat area (a background, a button):
   * a slightly wrong brand color. Text, edges and gradients never count.
   */
  faintAreas?: boolean | undefined;
  /** Areas left out of the comparison (`ignoreSelectors`). */
  ignore?: Area[] | undefined;
  /** Also paint the diff image (only needed when the comparison fails). */
  diffImage?: boolean | undefined;
};

export type DiffResult = {
  /** Pixels whose colours differ by more than `threshold` (including area that only one image has). */
  diffPixels: number;
  /** How many of `diffPixels` are there because of `faintAreas`. */
  faintPixels: number;
  /** `diffPixels` divided by the pixels of the larger canvas. */
  diffRatio: number;
  /** Differing pixels that were ignored because they look like anti-aliasing. */
  antiAliasedPixels: number;
  sameSize: boolean;
  /** The smallest box around all of `diffPixels`; none without a difference. */
  area?: Area | undefined;
  /** Baseline faded to grey, changes in red, anti-aliasing in yellow, ignored areas in blue. */
  diff?: RgbaImage | undefined;
};

/** Largest YIQ distance between two colours (black vs white). */
const MAX_DELTA = 35_215;
/**
 * The threshold for `faintAreas`. Blending noise between two runs stays below it, while a shade off in
 * one channel (#5b5bd6 → #6b5bd6) is above it.
 */
const FAINT_THRESHOLD = 0.0225;
/** From this many pixels (10 × 10) on, a faint change is an area. */
const FAINT_AREA = 100;
const DIFF_COLOUR = [255, 0, 64] as const;
const AA_COLOUR = [255, 200, 0] as const;
const IGNORED_COLOUR = [140, 170, 255] as const;

/** Colour of a channel drawn over white with the given alpha. */
function blend(channel: number, alpha: number): number {
  return 255 + ((channel - 255) * alpha) / 255;
}

function luma(r: number, g: number, b: number): number {
  return r * 0.29889531 + g * 0.58662247 + b * 0.11448223;
}

/** Brightness of pixel `i` (byte offset) of `d`, white-blended. */
function brightness(d: Uint8Array, i: number): number {
  const a = d[i + 3] ?? 255;
  return luma(blend(d[i] ?? 0, a), blend(d[i + 1] ?? 0, a), blend(d[i + 2] ?? 0, a));
}

/** Squared YIQ distance of pixel `i` of `a` and pixel `j` of `b` (white-blended). */
function delta(a: Uint8Array, i: number, b: Uint8Array, j: number): number {
  const a1 = a[i + 3] ?? 255;
  const a2 = b[j + 3] ?? 255;
  const r1 = blend(a[i] ?? 0, a1);
  const g1 = blend(a[i + 1] ?? 0, a1);
  const b1 = blend(a[i + 2] ?? 0, a1);
  const r2 = blend(b[j] ?? 0, a2);
  const g2 = blend(b[j + 1] ?? 0, a2);
  const b2 = blend(b[j + 2] ?? 0, a2);
  const dy = luma(r1, g1, b1) - luma(r2, g2, b2);
  const di = (r1 - r2) * 0.59597799 - (g1 - g2) * 0.2741765 - (b1 - b2) * 0.32180149;
  const dq = (r1 - r2) * 0.21147019 - (g1 - g2) * 0.52261724 + (b1 - b2) * 0.31114705;
  return 0.5053 * dy * dy + 0.299 * di * di + 0.1957 * dq * dq;
}

/** Squared YIQ distance of two RGB colours (opaque). */
export function colourDelta(a: [number, number, number], b: [number, number, number]): number {
  return delta(Uint8Array.of(...a, 255), 0, Uint8Array.of(...b, 255), 0);
}

/** Whether (x, y) and all 8 pixels around it have one color. */
function isFlat(img: RgbaImage, x: number, y: number): boolean {
  if (x === 0 || y === 0 || x >= img.width - 1 || y >= img.height - 1) return false;
  const i = (y * img.width + x) * 4;
  // oxlint-disable-next-line no-restricted-syntax -- speed: looks around a pixel, for every pixel of a picture
  for (let ny = y - 1; ny <= y + 1; ny += 1)
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let nx = x - 1; nx <= x + 1; nx += 1)
      if (!samePixel(img.data, i, (ny * img.width + nx) * 4)) return false;
  return true;
}

function samePixel(d: Uint8Array, i: number, j: number): boolean {
  return d[i] === d[j] && d[i + 1] === d[j + 1] && d[i + 2] === d[j + 2] && d[i + 3] === d[j + 3];
}

/** More than two of the (up to 8) neighbours of (x, y) have exactly its colour: a flat area. */
function hasManySiblings(img: RgbaImage, x: number, y: number): boolean {
  const i = (y * img.width + x) * 4;
  let same = 0;
  // oxlint-disable-next-line no-restricted-syntax -- speed: looks around a pixel, for every pixel of a picture
  for (let ny = Math.max(0, y - 1); ny <= Math.min(img.height - 1, y + 1); ny += 1) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let nx = Math.max(0, x - 1); nx <= Math.min(img.width - 1, x + 1); nx += 1) {
      if ((nx !== x || ny !== y) && samePixel(img.data, i, (ny * img.width + nx) * 4)) {
        same += 1;
        if (same > 2) return true;
      }
    }
  }
  return false;
}

/**
 * Whether (x, y) of `img` sits on an anti-aliased edge: it has both a darker and a brighter
 * neighbour, few identical ones, and the darkest or brightest neighbour is inside a flat area in
 * both images (the edge moved by a sub-pixel, the shapes around it did not).
 */
export function isAntiAliased(img: RgbaImage, x: number, y: number, other: RgbaImage): boolean {
  const i = (y * img.width + x) * 4;
  const centre = brightness(img.data, i);
  let zeroes = x === 0 || x === img.width - 1 || y === 0 || y === img.height - 1 ? 1 : 0;
  let min = 0;
  let max = 0;
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  // oxlint-disable-next-line no-restricted-syntax -- speed: looks around a pixel, for every pixel of a picture
  for (let ny = Math.max(0, y - 1); ny <= Math.min(img.height - 1, y + 1); ny += 1) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let nx = Math.max(0, x - 1); nx <= Math.min(img.width - 1, x + 1); nx += 1) {
      if (nx === x && ny === y) continue;
      const d = brightness(img.data, (ny * img.width + nx) * 4) - centre;
      if (d === 0) {
        zeroes += 1;
        if (zeroes > 2) return false;
      } else if (d < min) {
        min = d;
        minX = nx;
        minY = ny;
      } else if (d > max) {
        max = d;
        maxX = nx;
        maxY = ny;
      }
    }
  }
  if (min === 0 || max === 0) return false;
  const flat = (px: number, py: number): boolean =>
    px < other.width &&
    py < other.height &&
    hasManySiblings(img, px, py) &&
    hasManySiblings(other, px, py);
  return flat(minX, minY) || flat(maxX, maxY);
}

function ignoredMask(width: number, height: number, areas: Area[]): Uint8Array | undefined {
  if (areas.length === 0) return undefined;
  const mask = new Uint8Array(width * height);
  areas.forEach((a) => {
    const x0 = Math.max(0, Math.floor(a.x));
    const y0 = Math.max(0, Math.floor(a.y));
    const x1 = Math.min(width, Math.ceil(a.x + a.width));
    const y1 = Math.min(height, Math.ceil(a.y + a.height));
    // oxlint-disable-next-line no-restricted-syntax -- speed: fills an area row by row
    for (let y = y0; y < y1; y += 1)
      mask.fill(1, y * width + x0, Math.max(y * width + x0, y * width + x1));
  });
  return mask;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  if (a.byteOffset % 4 === 0 && b.byteOffset % 4 === 0 && a.length % 4 === 0) {
    const wa = new Uint32Array(a.buffer, a.byteOffset, a.length / 4);
    const wb = new Uint32Array(b.buffer, b.byteOffset, b.length / 4);
    // oxlint-disable-next-line no-restricted-syntax -- speed: compares every pixel, and stops at the first that differs
    for (let i = 0; i < wa.length; i += 1) if (wa[i] !== wb[i]) return false;
    return true;
  }
  // oxlint-disable-next-line no-restricted-syntax -- as above
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

/** Compare two screenshots. */
export function compareImages(
  baseline: RgbaImage,
  actual: RgbaImage,
  options: CompareOptions = {},
): DiffResult {
  const {
    threshold = 0.1,
    includeAntiAliasing = false,
    faintAreas = false,
    ignore = [],
    diffImage = false,
  } = options;
  const width = Math.max(baseline.width, actual.width);
  const height = Math.max(baseline.height, actual.height);
  const total = width * height;
  const sameSize = baseline.width === actual.width && baseline.height === actual.height;
  if (sameSize && !diffImage && sameBytes(baseline.data, actual.data))
    return { diffPixels: 0, faintPixels: 0, diffRatio: 0, antiAliasedPixels: 0, sameSize };

  const limit = MAX_DELTA * threshold * threshold;
  const faintLimit = faintAreas ? MAX_DELTA * FAINT_THRESHOLD ** 2 : Infinity;
  /** The faintly changed flat pixels, which count only when there are enough of them. */
  const faint: number[] = [];
  const ignored = ignoredMask(width, height, ignore);
  const out = diffImage ? new Uint8Array(total * 4) : undefined;
  const paint = (o: number, colour: readonly [number, number, number]): void => {
    if (out === undefined) return;
    out.set(colour, o);
    out[o + 3] = 255;
  };
  let diffPixels = 0;
  let antiAliasedPixels = 0;
  let [left, top, right, bottom] = [width, height, 0, 0];
  const differs = (p: number): void => {
    const x = p % width;
    const y = (p - x) / width;
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + 1);
    bottom = Math.max(bottom, y + 1);
    diffPixels += 1;
    paint(p * 4, DIFF_COLOUR);
  };
  // oxlint-disable-next-line no-restricted-syntax -- speed: runs for every pixel of a picture
  for (let y = 0; y < height; y += 1) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      const o = p * 4;
      if (ignored?.[p] === 1) {
        paint(o, IGNORED_COLOUR);
        continue;
      }
      const inBoth =
        x < baseline.width && y < baseline.height && x < actual.width && y < actual.height;
      if (!inBoth) {
        differs(p);
        continue;
      }
      const i = (y * baseline.width + x) * 4;
      const j = (y * actual.width + x) * 4;
      const distance = delta(baseline.data, i, actual.data, j);
      if (distance > limit) {
        if (
          !includeAntiAliasing &&
          (isAntiAliased(baseline, x, y, actual) || isAntiAliased(actual, x, y, baseline))
        ) {
          antiAliasedPixels += 1;
          paint(o, AA_COLOUR);
        } else differs(p);
        continue;
      }
      if (distance > faintLimit && isFlat(baseline, x, y) && isFlat(actual, x, y)) faint.push(p);
      if (out !== undefined) {
        // Faded grey of the baseline, so the red stands out but the layout stays readable.
        const grey = blend(brightness(baseline.data, i), 25);
        paint(o, [grey, grey, grey]);
      }
    }
  }
  const faintPixels = faint.length >= FAINT_AREA ? faint.length : 0;
  if (faintPixels > 0)
    faint.forEach((p) => {
      differs(p);
    });
  return {
    diffPixels,
    faintPixels,
    diffRatio: total === 0 ? 0 : diffPixels / total,
    antiAliasedPixels,
    sameSize,
    area:
      diffPixels === 0 ? undefined : { x: left, y: top, width: right - left, height: bottom - top },
    diff: out === undefined ? undefined : { width, height, data: out },
  };
}
