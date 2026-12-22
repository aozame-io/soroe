/**
 * The gaps that Measure shows between two elements are the distances between their facing edges.
 *
 *   box at 0–10, another at 34–50          → one line of 24
 *   box at 0–10, another below and right   → one line for each axis
 *   box inside another                     → the four insets, without those that are 0
 *
 * The boxes are built from the distances, so the expected answer is known before the code runs.
 */
import { describe, expect } from 'bun:test';

import { boolean, integer, record } from 'fast-check';

import { gapsBetween, lengthOf, type Box, type Line } from '../../src/addons/measure/geometry';
import { oracle } from './oracle';

const side = integer({ min: 1, max: 400 });
const gap = integer({ min: 0, max: 400 });
const size = record({ w: side, h: side });
const place = integer({ min: -500, max: 500 });

const turned = (b: Box): Box => ({ left: b.top, top: b.left, right: b.bottom, bottom: b.right });
const solid = (lines: Line[]): number[] =>
  lines.filter((l) => l.dashed !== true).map((l) => lengthOf(l));
const sorted = (values: number[]): number[] => values.toSorted((a, b) => a - b);

describe('gaps between elements', () => {
  oracle({
    law: 'For any two boxes apart on one axis or both, each axis shows its own distance, whichever box comes first',
    authority: 'docs/essentials/measure-and-outline.md, "the gap between two elements"',
    inputs: record({
      at: record({ left: place, top: place }),
      a: size,
      b: size,
      x: gap,
      /** Down from `a` too, or level with it. */
      y: gap,
      diagonal: boolean(),
      turn: boolean(),
    }),
    edges: [
      {
        at: { left: 0, top: 0 },
        a: { w: 10, h: 10 },
        b: { w: 16, h: 10 },
        x: 24,
        y: 0,
        diagonal: false,
        turn: false,
      },
      {
        at: { left: 0, top: 0 },
        a: { w: 1, h: 1 },
        b: { w: 1, h: 1 },
        x: 0,
        y: 0,
        diagonal: true,
        turn: true,
      },
      {
        at: { left: -5, top: 7 },
        a: { w: 400, h: 1 },
        b: { w: 1, h: 400 },
        x: 3,
        y: 9,
        diagonal: true,
        turn: false,
      },
    ],
    check: async ({ at: { left, top }, a: from, b: to, x, y, diagonal, turn }) => {
      const a = { left, top, right: left + from.w, bottom: top + from.h };
      const bLeft = a.right + x;
      const bTop = diagonal ? a.bottom + y : top;
      const b = { left: bLeft, top: bTop, right: bLeft + to.w, bottom: bTop + to.h };
      const [p, q] = turn ? [turned(a), turned(b)] : [a, b];
      const expected = sorted(diagonal ? [x, y] : [x]);
      expect(sorted(solid(gapsBetween(p, q)))).toEqual(expected);
      expect(sorted(solid(gapsBetween(q, p)))).toEqual(expected);
    },
  });

  oracle({
    law: 'For any box inside another, the lines are its distances from the four sides',
    authority: 'docs/essentials/measure-and-outline.md, "the gap between two elements"',
    inputs: record({ inner: size, top: gap, right: gap, bottom: gap, left: gap }),
    edges: [
      { inner: { w: 10, h: 10 }, top: 0, right: 0, bottom: 0, left: 0 },
      { inner: { w: 1, h: 1 }, top: 8, right: 0, bottom: 16, left: 0 },
    ],
    check: async ({ inner: { w, h }, top, right, bottom, left }) => {
      const inner = { left: 0, top: 0, right: w, bottom: h };
      const outer = { left: -left, top: -top, right: w + right, bottom: h + bottom };
      const expected = sorted([top, right, bottom, left].filter((n) => n > 0));
      expect(sorted(solid(gapsBetween(outer, inner)))).toEqual(expected);
      expect(sorted(solid(gapsBetween(inner, outer)))).toEqual(expected);
    },
  });
});
