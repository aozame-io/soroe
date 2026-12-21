/**
 * Pixel comparison for visual tests. The colour distance is the perceptual YIQ metric
 * (Kotsarenko & Ramos, "Measuring perceived color difference using YIQ NTSC transmission
 * color space"), the same one popular pixel-diff tools use, so `threshold` means the same thing.
 */
import type { RgbaImage } from './png';

export type DiffResult = {
  /** Pixels whose colours differ by more than `threshold` (including area that only one image has). */
  diffPixels: number;
  /** `diffPixels` divided by the pixels of the larger canvas. */
  diffRatio: number;
  sameSize: boolean;
  /** Baseline faded to grey, with differing pixels in red. Covers both images. */
  diff: RgbaImage;
};

/** Largest YIQ distance between two colours (black vs white). */
const MAX_DELTA = 35_215;
const DIFF_COLOUR = [255, 0, 64] as const;

function blend(channel: number, alpha: number): number {
  return 255 + ((channel - 255) * alpha) / 255;
}

function yiq(r: number, g: number, b: number): [number, number, number] {
  return [
    r * 0.298_895_31 + g * 0.586_622_47 + b * 0.114_482_23,
    r * 0.595_977_99 - g * 0.274_176_5 - b * 0.321_801_49,
    r * 0.211_470_19 - g * 0.522_617_24 + b * 0.311_147_05,
  ];
}

function pixel(img: RgbaImage, x: number, y: number): [number, number, number] | undefined {
  if (x >= img.width || y >= img.height) return undefined;
  const i = (y * img.width + x) * 4;
  const a = img.data[i + 3] ?? 255;
  return [
    blend(img.data[i] ?? 0, a),
    blend(img.data[i + 1] ?? 0, a),
    blend(img.data[i + 2] ?? 0, a),
  ];
}

/** Squared YIQ distance of two (white-blended) colours. */
export function colourDelta(a: [number, number, number], b: [number, number, number]): number {
  const [y1, i1, q1] = yiq(...a);
  const [y2, i2, q2] = yiq(...b);
  const dy = y1 - y2;
  const di = i1 - i2;
  const dq = q1 - q2;
  return 0.5053 * dy * dy + 0.299 * di * di + 0.1957 * dq * dq;
}

/**
 * Compare two screenshots.
 * @param threshold 0 (exact) … 1 (anything goes). 0.1 ignores the faint noise of GPU blending.
 */
export function compareImages(baseline: RgbaImage, actual: RgbaImage, threshold = 0.1): DiffResult {
  const width = Math.max(baseline.width, actual.width);
  const height = Math.max(baseline.height, actual.height);
  const limit = MAX_DELTA * threshold * threshold;
  const data = new Uint8Array(width * height * 4);
  let diffPixels = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const a = pixel(baseline, x, y);
      const b = pixel(actual, x, y);
      const o = (y * width + x) * 4;
      const changed = a === undefined || b === undefined || colourDelta(a, b) > limit;
      if (changed) {
        diffPixels += 1;
        data.set(DIFF_COLOUR, o);
      } else {
        // Faded grey of the baseline, so the red stands out but the layout stays readable.
        const [luma] = yiq(...a);
        const grey = blend(luma, 25);
        data.set([grey, grey, grey], o);
      }
      data[o + 3] = 255;
    }
  }
  const total = width * height;
  return {
    diffPixels,
    diffRatio: total === 0 ? 0 : diffPixels / total,
    sameSize: baseline.width === actual.width && baseline.height === actual.height,
    diff: { width, height, data },
  };
}
