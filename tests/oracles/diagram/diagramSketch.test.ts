/**
 * The filling of a hand-drawn shape stays inside its form, also where the form has a bay or a hole, and reaches all of it.
 *
 *   a square with a corner cut out, lines at 30° → each line lies in what is left of the square
 *
 * What is inside is counted here from the corners alone: how often a ray to the right meets a side.
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, record, tuple } from 'fast-check';

import { rows } from '../../../packages/diagram/src/draw/rough';
import { closed } from '../../../packages/diagram/src/shapes/path';
import { oracle } from '../oracle';

type Place = readonly [number, number];
type Input = { corners: Place[]; angle: number; gap: number };

const sides = (corners: readonly Place[]): [Place, Place][] =>
  corners.map((corner, i) => [corner, corners[(i + 1) % corners.length] ?? corner]);
/** How often the sides go around the point. */
function turns(corners: readonly Place[], x: number, y: number): number {
  let count = 0;
  sides(corners).forEach(([[ax, ay], [bx, by]]) => {
    if (ay <= y === by <= y) return;
    if (ax + ((y - ay) / (by - ay)) * (bx - ax) > x) count += by > ay ? 1 : -1;
  });
  return count;
}

oracle<Input>({
  law: 'the lines that fill a hand-drawn shape lie inside of it, one gap from each other',
  authority: 'docs/ui/diagram.md "Hand-drawn shapes"',
  inputs: record({
    corners: array(tuple(integer({ min: 0, max: 200 }), integer({ min: 0, max: 200 })), {
      minLength: 3,
      maxLength: 8,
    }),
    angle: double({ min: -360, max: 360, noNaN: true }),
    gap: constantFrom(1, 4, 7.5, 40),
  }),
  edges: [
    // With a bay, in both directions around
    {
      corners: [
        [0, 0],
        [100, 0],
        [100, 100],
        [50, 50],
        [0, 100],
      ],
      angle: 0,
      gap: 4,
    },
    {
      corners: [
        [0, 100],
        [50, 50],
        [100, 100],
        [100, 0],
        [0, 0],
      ],
      angle: -41,
      gap: 4,
    },
    // Without an inside
    {
      corners: [
        [0, 0],
        [100, 100],
        [0, 0],
      ],
      angle: 45,
      gap: 4,
    },
    {
      corners: [
        [5, 5],
        [5, 5],
        [5, 5],
      ],
      angle: 0,
      gap: 4,
    },
    // Over itself, twice around
    {
      corners: [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ],
      angle: 10,
      gap: 7.5,
    },
  ],
  check({ corners, angle, gap }) {
    const found = rows(closed(...corners), angle, gap);
    const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
    const levels = found.map((row) =>
      row.map(([a, b]) => {
        [0.01, 0.5, 0.99].forEach((part) => {
          expect(turns(corners, a.x + (b.x - a.x) * part, a.y + (b.y - a.y) * part)).not.toBe(0);
        });
        // How far beside the first line of the sheet it is: the same at both ends
        const [here, there] = [a, b].map(({ x, y }) => y * cos - x * sin);
        expect(there).toBeCloseTo(here ?? Number.NaN, 5);
        return here ?? Number.NaN;
      }),
    );
    levels.forEach((row, i) => {
      const [first = 0] = row;
      row.forEach((level) => {
        expect(level).toBeCloseTo(first, 5);
      });
      // Whole gaps from the row before: more than one only where a row met nothing
      const before = levels[i - 1]?.[0];
      if (before !== undefined) {
        const steps = (first - before) / gap;
        expect(steps).toBeGreaterThan(0.99);
        expect(steps).toBeCloseTo(Math.round(steps), 4);
      }
    });
    return Promise.resolve();
  },
});
