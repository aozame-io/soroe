/**
 * The outlines of a map are kept as text and cut where the sheet ends. Neither may change a country.
 *
 *   decodeRings(encodeRings([[[139.69, 35.68], [141.35, 43.06], [130.4, 33.59]]], 2), 2)  → the same corners
 *   a box from 170°E to 170°W, on a map with 0° in the middle     → two pieces, 10° wide each
 *   the same box on a map with 180° in the middle                  → one piece, 20° wide
 *
 * The expected answers do not follow the code: the text gives back the numbers that went in, and a
 * box keeps its area (width times height, in degrees) wherever the cut is, with every corner on the
 * sheet. A country stretched across the map, or one that lost a part at the cut, has another area.
 *
 * Not covered: rings around a pole and rings wider than half the globe (packages/maps/tests has
 * Antarctica and Russia as examples), and what a projection does with the pieces afterwards.
 */
import { expect } from 'bun:test';

import { array, constant, constantFrom, integer, oneof, tuple, uniqueArray } from 'fast-check';

import { decodeRings, encodeRings, type Point } from '../../../packages/maps/src/geo/codec';
import { placeRing } from '../../../packages/maps/src/geo/cut';
import { oracle } from '../oracle';

/** A corner in hundredths of a degree, as the data has them. */
const corner = tuple(
  integer({ min: -18_000, max: 18_000 }),
  integer({ min: -9000, max: 9000 }),
).map(([x, y]): [number, number] => [x / 100, y / 100]);
/** A ring: no corner twice, since the text writes corners on the same place once. */
const ring = uniqueArray(corner, {
  minLength: 1,
  maxLength: 12,
  selector: ([x, y]) => `${x},${y}`,
});

oracle({
  law: 'For every shape, the text of its outlines gives back the same corners',
  authority:
    'docs/ui/maps.md "Your own outlines": `encodeRings` and `decodeRings` keep each corner to the precision of the data',
  inputs: array(ring, { minLength: 1, maxLength: 4 }),
  edges: [
    [[[0, 0]]],
    [[[-180, -90]], [[180, 90]]],
    [
      [
        [179.99, 0.01],
        [-179.99, -0.01],
        [0, 0],
      ],
    ],
    [
      [
        [139.69, 35.68],
        [141.35, 43.06],
        [130.4, 33.59],
      ],
      [
        [127.68, 26.21],
        [127.69, 26.21],
      ],
    ],
  ] satisfies [number, number][][][],
  check: async (rings: [number, number][][]) => {
    const back = decodeRings(encodeRings(rings, 2), 2);
    expect(back).toHaveLength(rings.length);
    for (const [at, one] of rings.entries()) {
      expect(back[at]).toHaveLength(one.length);
      for (const [n, [x, y]] of one.entries()) {
        expect(back[at]?.[n]?.[0]).toBeCloseTo(x, 9);
        expect(back[at]?.[n]?.[1]).toBeCloseTo(y, 9);
      }
    }
  },
});

/** A precision, and a ring of corners that have just as many decimals. */
const fineRing = integer({ min: 0, max: 12 }).chain((precision) => {
  const unit = 10 ** precision;
  const fine = tuple(
    integer({ min: -180 * unit, max: 180 * unit }),
    integer({ min: -90 * unit, max: 90 * unit }),
  );
  return tuple(
    constant(precision),
    uniqueArray(fine, { minLength: 1, maxLength: 8, selector: ([x, y]) => `${x},${y}` }),
  );
});

oracle({
  law: 'However many decimals are kept, up to 12, the text gives back the same corners',
  authority:
    'docs/ui/maps.md "Your own outlines": `precision` keeps that many decimals of a degree',
  inputs: fineRing,
  edges: [
    [
      7,
      [
        [1_396_917_064, 356_894_875],
        [-1_396_917_064, -356_894_875],
      ],
    ],
    [
      12,
      [
        [-180e12, -90e12],
        [180e12, 90e12],
        [-180e12, 90e12],
      ],
    ],
    [0, [[180, -90]]],
  ] satisfies [number, [number, number][]][],
  check: async ([precision, corners]: [number, [number, number][]]) => {
    const unit = 10 ** precision;
    const outline = corners.map(([x, y]): Point => [x / unit, y / unit]);
    const [back = []] = decodeRings(encodeRings([outline], precision), precision);
    expect(back.map(([x, y]) => [Math.round(x * unit), Math.round(y * unit)])).toEqual(
      corners.map(([x, y]) => [x || 0, y || 0]),
    );
  },
});

/** The longitude as the data writes it: from -180 to 180. */
const wrapped = (lon: number): number => (lon > 180 ? lon - 360 : lon);

/** A box by its west side, its south side, its width and its height, as a ring. */
function boxOf([west, south, width, height]: readonly number[]): Point[] {
  const [w = 0, s = 0, across = 0, up = 0] = [west, south, width, height];
  return [
    [w, s],
    [wrapped(w + across), s],
    [wrapped(w + across), s + up],
    [w, s + up],
  ];
}

/** The area of a piece in square degrees, by the shoelace formula. */
function areaOf(piece: readonly (readonly number[])[]): number {
  let twice = 0;
  for (const [at, [x = 0, y = 0]] of piece.entries()) {
    const [nextX = 0, nextY = 0] = piece[(at + 1) % piece.length] ?? [];
    twice += x * nextY - nextX * y;
  }
  return Math.abs(twice) / 2;
}

const box = tuple(
  integer({ min: -180, max: 179 }),
  integer({ min: -80, max: 40 }),
  integer({ min: 1, max: 170 }),
  integer({ min: 1, max: 40 }),
);
const middle = oneof(integer({ min: -180, max: 180 }), constantFrom(0, 180, -180, 139.69, -0.5));

oracle({
  law: 'For every box and every middle meridian, the pieces on the sheet have the area of the box',
  authority:
    'docs/ui/maps.md "A country in the middle": a country across the edge of the sheet is drawn on both sides, neither stretched nor cut short',
  inputs: tuple(box, middle),
  edges: [
    // Across 180°, with the cut far away, on it, and on each of its sides
    [[170, 10, 20, 10], 0],
    [[170, 10, 20, 10], 180],
    [[170, 10, 20, 10], -180],
    [[170, 10, 20, 10], 10],
    [[170, 10, 20, 10], -10],
    // Not across 180°, but across the cut of a map with the Pacific in the middle
    [[-10, -5, 20, 10], 180],
    [[-10, -5, 20, 10], 170],
    // One side on the cut
    [[0, 0, 30, 30], 180],
    [[-30, 0, 30, 30], 180],
    [[150, 0, 30, 30], 0],
    [[-180, 0, 30, 30], 0],
    [[-180, -80, 170, 40], 95],
  ] satisfies [number[], number][],
  check: async ([sides, center]: [number[], number]) => {
    const pieces = placeRing(boxOf(sides), center);
    const { 2: width = 0, 3: height = 0 } = sides;
    expect(pieces.length).toBeGreaterThanOrEqual(1);
    expect(pieces.length).toBeLessThanOrEqual(2);
    for (const piece of pieces)
      for (const [x] of piece) {
        expect(x).toBeGreaterThanOrEqual(-180);
        expect(x).toBeLessThanOrEqual(180);
      }
    expect(pieces.reduce((sum, piece) => sum + areaOf(piece), 0)).toBeCloseTo(width * height, 6);
  },
});
