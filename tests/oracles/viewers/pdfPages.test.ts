/**
 * The PDF viewer paints only the pages near its window. That is safe when, wherever the reader has
 * scrolled, every page of which a pixel is in the window is among the pages said to be seen, and the
 * page named as the current one is in the window. And zooming keeps the reader's place: the point of
 * the file at the top of the window is there again at the new scale.
 *
 *   pages of 100, 200, 100 high, a gap of 12 → tops 12, 124, 336, 448
 *   scrolled to 100 in a window of 100 → pages 1 and 2 are seen; page 2 fills more, so it is current
 *
 * The expected answer is not the viewer's arithmetic done again: each page is laid out here one after
 * the other, and asked whether it overlaps the window, which is slow and plainly right. The viewer
 * finds the same with a binary search over running sums.
 *
 * Not covered: a window scrolled past the ends of the file (the bounce of a touch screen), where the
 * viewer shows the nearest page; packages/pdf/tests/layout.test.ts has examples.
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, record, tuple } from 'fast-check';

import { anchorOf, GAP, scaled, seenOf, topOf, topsOf } from '../../../packages/pdf/src/layout';
import { oracle } from '../oracle';

const size = record({
  width: integer({ min: 50, max: 3000 }),
  height: integer({ min: 50, max: 3000 }),
});
const sizes = array(size, { minLength: 1, maxLength: 60 });
const scale = constantFrom(0.25, 0.33, 0.5, 0.9, 1, 1.1, 1.5, 2, 5);
/** How far down the file the window is, as a part of what can be scrolled. */
const place = double({ min: 0, max: 1, noNaN: true });

type Box = { top: number; bottom: number };

/** Each sheet, laid out one after the other: a gap, then the sheet. */
function boxesOf(pages: readonly { height: number }[], at: number): Box[] {
  const boxes: Box[] = [];
  let y = 0;
  for (const page of pages) {
    y += GAP;
    const height = Math.max(1, Math.floor(page.height * at));
    boxes.push({ top: y, bottom: y + height });
    y += height;
  }
  return boxes;
}

const A4 = { width: 794, height: 1123 };

/** The pages of a file, then three numbers that each law names. */
type Input = [pages: { width: number; height: number }[], number, number, number];

oracle<Input>({
  law: 'For every file, scale and scroll position, the pages said to be seen are exactly those with a pixel in the window, and the current page is the one that shows most',
  authority:
    'docs/ui/pdf.md "Long files": only the pages in sight are painted, and the page number is that of the page that fills most of the viewer',
  inputs: tuple(sizes, scale, place, integer({ min: 1, max: 2000 })),
  edges: [
    [[A4], 1, 0, 600],
    [[A4, A4, A4], 1, 1, 600],
    // The window starts exactly where a page ends, and where the next begins
    [
      [
        { width: 80, height: 100 },
        { width: 80, height: 200 },
      ],
      1,
      112 / 136,
      200,
    ],
    [
      [
        { width: 80, height: 100 },
        { width: 80, height: 200 },
      ],
      1,
      124 / 136,
      200,
    ],
    // A window of one pixel, inside a gap
    [[A4, A4], 1, 0.5, 1],
    // A window taller than the whole file
    [[{ width: 80, height: 50 }], 0.25, 0, 2000],
  ],
  check: async ([pages, at, part, height]) => {
    await Promise.resolve();
    const boxes = boxesOf(pages, at);
    const total = (boxes.at(-1)?.bottom ?? 0) + GAP;
    const top = Math.round(part * Math.max(0, total - height));
    const shown = boxes.map((box) => Math.min(box.bottom, top + height) - Math.max(box.top, top));
    const inWindow = shown.flatMap((pixels, index) => (pixels > 0 ? [index] : []));

    const seen = seenOf(topsOf(pages, at), top, height);
    const said = Array.from({ length: seen.end - seen.first }, (_, index) => seen.first + index);
    // A window that lies wholly in a gap shows no page: the viewer still names one beside it
    if (inWindow.length === 0) {
      expect(said).toHaveLength(1);
      return;
    }
    expect(said).toEqual(inWindow);
    const most = Math.max(...shown);
    expect(shown[seen.current - 1]).toBe(most);
    // Of pages that show as much, the upper one
    expect(seen.current - 1).toBe(shown.indexOf(most));
  },
});

oracle<Input>({
  law: 'For every file and scroll position, zooming and zooming back leaves the same point of the file at the top of the window, to the pixel a sheet is rounded by',
  authority:
    'docs/ui/pdf.md "Zoom": the place you are reading stays at the top when the scale changes',
  inputs: tuple(sizes, scale, scale, place),
  edges: [
    [[A4], 1, 2, 0],
    [[A4, A4], 1, 5, 1],
    [[A4, A4], 5, 0.25, 0.5],
    // In the gap above the second page
    [
      [
        { width: 80, height: 100 },
        { width: 80, height: 100 },
      ],
      1,
      2,
      116 / 236,
    ],
    // In the gap below the last page (found by this test: the place came back a pixel higher)
    [[{ width: 50, height: 50 }], 0.25, 0.25, 25 / 36],
  ],
  check: async ([pages, from, to, part]) => {
    await Promise.resolve();
    const [before, after] = [topsOf(pages, from), topsOf(pages, to)];
    const top = Math.round(part * (before.at(-1) ?? 0));
    const anchor = anchorOf(before, top);
    // At the same scale, the place is the same to the pixel
    expect(topOf(before, anchor)).toBe(top);

    // At the other scale it is the same point of the same sheet: worked out here from the sheets
    const [old, next] = [boxesOf(pages, from), boxesOf(pages, to)];
    const page = old.findLastIndex((box) => box.top - GAP <= top);
    const [was, is] = [old[page], next[page]];
    if (was === undefined || is === undefined) throw new Error('no page at the top');
    // In a gap, as many pixels from the sheet: gaps do not grow. On a sheet, as far down it
    const expected =
      top < was.top
        ? is.top - (was.top - top)
        : top > was.bottom
          ? is.bottom + (top - was.bottom)
          : is.top + ((top - was.top) / (was.bottom - was.top)) * (is.bottom - is.top);
    expect(Math.abs(topOf(after, anchor) - expected)).toBeLessThanOrEqual(1);
    expect(scaled(pages[page]?.height ?? 0, to)).toBe(is.bottom - is.top);
  },
});
