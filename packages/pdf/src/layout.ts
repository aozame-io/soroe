/**
 * Where the pages are, by arithmetic alone: the viewer knows the size of every page, so nothing is
 * measured, and only the pages near the window are drawn. Sizes are CSS pixels.
 */

/** A page at 100%. */
export type PageSize = { width: number; height: number };

/**
 * `width` fills the width of the viewer, `page` shows a whole page, a number is a scale: 1 is 100%. What
 * fits is the first page: a file with sheets of several sizes keeps one scale from top to bottom.
 */
export type PdfZoom = 'width' | 'page' | number;

/** Around the pages, and between two of them. */
export const GAP = 12;

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 5;

/** The scales the zoom buttons stop at. */
const STEPS: readonly number[] = [
  0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5,
];

/** Two scales less apart than this are the same one: a fitted scale is rarely a round number. */
const SAME = 0.001;

export const clampScale = (scale: number): number =>
  Number.isFinite(scale) ? Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale)) : 1;

/** A page number that the file has: whole, from 1 to `pages`. */
export function clampPage(page: number, pages: number): number {
  if (!Number.isFinite(page)) return 1;
  return Math.min(Math.max(1, pages), Math.max(1, Math.round(page)));
}

/** The next stop above a scale, or the scale itself at the top. */
export const stepUp = (scale: number): number =>
  STEPS.find((step) => step > scale + SAME) ?? Math.max(scale, MAX_SCALE);

/** The next stop below a scale, or the scale itself at the bottom. */
export const stepDown = (scale: number): number =>
  STEPS.findLast((step) => step < scale - SAME) ?? Math.min(scale, MIN_SCALE);

/** The scale of a zoom, in a window of this size. Never so small or large that the buttons could not reach it. */
export function scaleOf(zoom: PdfZoom, page: PageSize, window: PageSize): number {
  if (typeof zoom === 'number') return clampScale(zoom);
  // A viewer that is not shown yet has no size to fit
  if (page.width <= 0 || page.height <= 0 || window.width <= 0 || window.height <= 0) return 1;
  const across = (window.width - 2 * GAP) / page.width;
  if (zoom === 'width') return clampScale(across);
  return clampScale(Math.min(across, (window.height - 2 * GAP) / page.height));
}

/** A length of the page on the screen: whole pixels, so that pages and their canvases have sharp edges. */
export const scaled = (length: number, scale: number): number =>
  Math.max(1, Math.floor(length * scale));

/**
 * Where each page starts, from the top of what scrolls. One more entry than pages: the last is the
 * height of everything.
 */
export function topsOf(sizes: readonly PageSize[], scale: number): number[] {
  const tops: number[] = [];
  let top = GAP;
  sizes.forEach((size) => {
    tops.push(top);
    top += scaled(size.height, scale) + GAP;
  });
  tops.push(top);
  return tops;
}

/** The index of the last entry of `tops` that is not below `y` (0 when all are). */
function lastAtOrAbove(tops: readonly number[], y: number): number {
  let [low, high] = [0, tops.length - 1];
  // oxlint-disable-next-line no-restricted-syntax -- halves the range each time: runs on every scroll
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((tops[middle] ?? Infinity) <= y) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** What is seen of the pages: scrolled this far, in a window this tall. */
export type Seen = {
  /** The first page of which something is seen, from 0, and the one after the last. */
  first: number;
  end: number;
  /** The page that fills most of the window, from 1; of two that fill as much, the upper one. */
  current: number;
};

export function seenOf(tops: readonly number[], top: number, height: number): Seen {
  const pages = tops.length - 1;
  if (pages <= 0) return { first: 0, end: 0, current: 1 };
  // A window that is scrolled past an end (the browser lets it bounce) sees the nearest page
  const from = Math.max(0, Math.min(top, (tops[pages] ?? 0) - height));
  const to = from + Math.max(1, height);
  // The gap below a page is not the page: one that ends at the top edge of the window is not seen
  const first = Math.min(pages - 1, lastAtOrAbove(tops, from + GAP));
  let [end, current, most] = [first, first, -1];
  // oxlint-disable-next-line no-restricted-syntax -- runs on every scroll: only the pages in the window are looked at
  while (end < pages && (tops[end] ?? Infinity) < to) {
    const bottom = (tops[end + 1] ?? 0) - GAP;
    const shown = Math.min(bottom, to) - Math.max(tops[end] ?? 0, from);
    if (shown > most) [current, most] = [end, shown];
    end += 1;
  }
  return { first, end: Math.max(end, first + 1), current: current + 1 };
}

/** The pages to keep drawn: those seen and `spare` on each side. */
export function keptOf(seen: Seen, pages: number, spare: number): [first: number, end: number] {
  return [Math.max(0, seen.first - spare), Math.min(pages, seen.end + spare)];
}

/**
 * A place in the file that stays put when the scale changes: a page, how far down its sheet (0 to 1),
 * or how many pixels above it, in the gap, which does not grow with the scale. Below the last sheet,
 * `above` is less than zero.
 */
export type Anchor = { page: number; part: number; above: number };

/** What is at the top of the window. The gap above a page belongs to that page. */
export function anchorOf(tops: readonly number[], top: number): Anchor {
  const pages = tops.length - 1;
  if (pages <= 0) return { page: 0, part: 0, above: 0 };
  const page = Math.min(pages - 1, lastAtOrAbove(tops, top + GAP));
  const from = tops[page] ?? 0;
  if (top < from) return { page, part: 0, above: Math.min(GAP, from - top) };
  const height = (tops[page + 1] ?? 0) - GAP - from;
  // Below the last sheet there is a gap too: as many pixels below it
  if (top > from + height) return { page, part: 1, above: -Math.min(GAP, top - from - height) };
  return { page, part: height <= 0 ? 0 : (top - from) / height, above: 0 };
}

/** How far to scroll so that the anchor is at the top of the window again. */
export function topOf(tops: readonly number[], anchor: Anchor): number {
  const pages = tops.length - 1;
  if (pages <= 0) return 0;
  const page = Math.min(pages - 1, Math.max(0, anchor.page));
  const from = tops[page] ?? 0;
  const height = (tops[page + 1] ?? 0) - GAP - from;
  return Math.max(0, Math.round(from - anchor.above + anchor.part * height));
}

/** The largest canvas that every browser draws: Safari on an iPhone gives up above this many pixels. */
const MOST_PIXELS = 16_777_216;

/**
 * How many canvas pixels a CSS pixel gets: those of the screen, or fewer where the page is so large
 * that the canvas would be more than a phone can hold. The page is then less sharp, not blank.
 */
export function pixelRatioOf(width: number, height: number, screen: number): number {
  const wanted = Number.isFinite(screen) && screen > 0 ? screen : 1;
  const area = width * height;
  if (area <= 0) return wanted;
  return Math.min(wanted, Math.sqrt(MOST_PIXELS / area));
}
