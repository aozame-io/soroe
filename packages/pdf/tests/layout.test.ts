/** Where the pages are and which are seen (src/layout.ts), on numbers small enough to check by hand. */
import { describe, expect, test } from 'bun:test';

import {
  anchorOf,
  clampPage,
  clampScale,
  keptOf,
  pixelRatioOf,
  scaled,
  scaleOf,
  seenOf,
  stepDown,
  stepUp,
  topOf,
  topsOf,
} from '../src/layout';

/** Three pages of 100, 200 and 100 high, with a gap of 12 around each. */
const SIZES = [
  { width: 80, height: 100 },
  { width: 80, height: 200 },
  { width: 80, height: 100 },
];
const TOPS = [12, 124, 336, 448];

describe('the places of the pages', () => {
  test('a page starts a gap below the one before it; the last number is the height of all', () => {
    expect(topsOf(SIZES, 1)).toEqual(TOPS);
    expect(topsOf(SIZES, 2)).toEqual([12, 224, 636, 848]);
    expect(topsOf([], 1)).toEqual([12]);
  });

  test('a length on the screen is whole pixels, and never nothing', () => {
    expect(scaled(100, 0.333)).toBe(33);
    expect(scaled(1, 0.25)).toBe(1);
  });
});

describe('what is seen', () => {
  test('the pages that the window touches, and the one that fills most of it', () => {
    expect(seenOf(TOPS, 0, 150)).toEqual({ first: 0, end: 2, current: 1 });
    // 12 of page 1, then 76 of page 2
    expect(seenOf(TOPS, 100, 100)).toEqual({ first: 0, end: 2, current: 2 });
    expect(seenOf(TOPS, 150, 100)).toEqual({ first: 1, end: 2, current: 2 });
    expect(seenOf(TOPS, 300, 148)).toEqual({ first: 1, end: 3, current: 3 });
  });

  test('a page that ends at the edge of the window, or starts at its other edge, is not seen', () => {
    // Page 1 ends at 112; page 3 starts at 336
    expect(seenOf(TOPS, 112, 224)).toEqual({ first: 1, end: 2, current: 2 });
    expect(seenOf(TOPS, 112, 225)).toEqual({ first: 1, end: 3, current: 2 });
  });

  test('of two pages that fill as much, the upper one is the current', () => {
    // 50 of page 1 and 50 of page 2
    expect(seenOf(TOPS, 62, 112).current).toBe(1);
  });

  test('scrolled past an end, the nearest page is seen', () => {
    expect(seenOf(TOPS, -50, 100)).toEqual({ first: 0, end: 1, current: 1 });
    expect(seenOf(TOPS, 9999, 100)).toEqual({ first: 2, end: 3, current: 3 });
  });

  test('a file without pages, and a window without height', () => {
    expect(seenOf([12], 0, 100)).toEqual({ first: 0, end: 0, current: 1 });
    expect(seenOf(TOPS, 130, 0)).toEqual({ first: 1, end: 2, current: 2 });
  });

  test('the pages to keep: those seen and some on each side, inside the file', () => {
    expect(keptOf({ first: 5, end: 7, current: 6 }, 100, 2)).toEqual([3, 9]);
    expect(keptOf({ first: 0, end: 1, current: 1 }, 3, 2)).toEqual([0, 3]);
  });
});

describe('the place that stays when the scale changes', () => {
  test('a place on a sheet is the same part of the sheet at another scale', () => {
    // 50 of 200 down page 2
    expect(anchorOf(TOPS, 174)).toEqual({ page: 1, part: 0.25, above: 0 });
    expect(topOf(topsOf(SIZES, 2), { page: 1, part: 0.25, above: 0 })).toBe(224 + 100);
  });

  test('a place in the gap above a page is as many pixels above it: the gap does not grow', () => {
    expect(anchorOf(TOPS, 116)).toEqual({ page: 1, part: 0, above: 8 });
    expect(topOf(topsOf(SIZES, 2), { page: 1, part: 0, above: 8 })).toBe(216);
    expect(anchorOf(TOPS, 0)).toEqual({ page: 0, part: 0, above: 12 });
  });

  test('no pages, a page that is not there, a place above the top', () => {
    expect(anchorOf([12], 40)).toEqual({ page: 0, part: 0, above: 0 });
    expect(topOf([12], { page: 3, part: 0.5, above: 0 })).toBe(0);
    expect(topOf(TOPS, { page: 9, part: 0, above: 0 })).toBe(336);
    expect(anchorOf(TOPS, -30)).toEqual({ page: 0, part: 0, above: 12 });
    // Below the last sheet, which ends at 436: in the gap under it, and never further than the gap
    expect(anchorOf(TOPS, 440)).toEqual({ page: 2, part: 1, above: -4 });
    expect(topOf(topsOf(SIZES, 2), { page: 2, part: 1, above: -4 })).toBe(836 + 4);
    expect(anchorOf(TOPS, 9999)).toEqual({ page: 2, part: 1, above: -12 });
  });
});

describe('the scale', () => {
  const page = { width: 600, height: 800 };

  test('"width" leaves a gap on each side, "page" also above and below', () => {
    expect(scaleOf('width', page, { width: 624, height: 300 })).toBe(1);
    expect(scaleOf('page', page, { width: 624, height: 424 })).toBe(0.5);
    // A window wider than tall still shows the whole width with "page" when the height allows
    expect(scaleOf('page', page, { width: 324, height: 2000 })).toBe(0.5);
  });

  test('a number is itself, inside the ends', () => {
    expect(scaleOf(1.5, page, { width: 10, height: 10 })).toBe(1.5);
    expect(scaleOf(40, page, { width: 10, height: 10 })).toBe(5);
    expect(clampScale(0)).toBe(0.25);
    expect(clampScale(Number.NaN)).toBe(1);
  });

  test('nothing to fit, or nowhere to fit it: 100%', () => {
    expect(scaleOf('width', { width: 0, height: 0 }, { width: 500, height: 500 })).toBe(1);
    expect(scaleOf('page', page, { width: 0, height: 0 })).toBe(1);
  });

  test('a window narrower than the smallest scale allows gets the smallest scale', () => {
    expect(scaleOf('width', page, { width: 100, height: 100 })).toBe(0.25);
  });

  test('the buttons go to the next stop, from a fitted scale too', () => {
    expect(stepUp(1)).toBe(1.1);
    expect(stepUp(0.977)).toBe(1);
    expect(stepDown(1)).toBe(0.9);
    expect(stepDown(1.03)).toBe(1);
    // A scale that is a stop but for the rounding of a float
    expect(stepUp(0.9999)).toBe(1.1);
    expect(stepUp(5)).toBe(5);
    expect(stepDown(0.25)).toBe(0.25);
  });

  test('a page number is whole and in the file', () => {
    expect(clampPage(3.6, 10)).toBe(4);
    expect(clampPage(-2, 10)).toBe(1);
    expect(clampPage(11, 10)).toBe(10);
    expect(clampPage(Number.NaN, 10)).toBe(1);
    expect(clampPage(5, 0)).toBe(1);
  });
});

describe('the pixels of a canvas', () => {
  test('those of the screen, while the canvas stays under what a phone can hold', () => {
    expect(pixelRatioOf(800, 1000, 2)).toBe(2);
    // 4096 × 4096 is the limit at one pixel each
    expect(pixelRatioOf(4096, 4096, 3)).toBe(1);
    expect(pixelRatioOf(8192, 8192, 1)).toBe(0.5);
  });

  test('a screen that does not say, and a page without a size', () => {
    expect(pixelRatioOf(800, 1000, Number.NaN)).toBe(1);
    expect(pixelRatioOf(0, 0, 2)).toBe(2);
  });
});
