/**
 * Lines of the diagram editor that go around shapes.
 *
 *   - Where every two shapes have room between them, a line never goes through a shape that is not its own end.
 *   - After any row of edits, the drawing that was brought up to date step by step is the one laid out at once.
 *   - With nothing in between, the way is the one of a line with right angles.
 *
 * Whether a line goes through a shape is worked out here from its points and the boxes of the shapes. The last rule
 * compares two programs: the search in Rust and the one in TypeScript.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, integer, record, uniqueArray } from 'fast-check';

import type { Box, Point } from '../../../packages/diagram/src/canvas/geometry';
import { sceneOf, type Scene } from '../../../packages/diagram/src/draw/scene';
import { guessed } from '../../../packages/diagram/src/draw/text';
import { moved, removed } from '../../../packages/diagram/src/editor/edits';
import { newLine, newShape } from '../../../packages/diagram/src/file/fresh';
import { around } from '../../../packages/diagram/src/lines/around';
import { orthogonal, type Port } from '../../../packages/diagram/src/lines/orthogonal';
import { endAt, newDiagram, type Page, type Shape } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

const LOOK = { measure: guessed, live: false };
const CELL = 120;

type Cell = { place: number; dx: number; dy: number; width: number; height: number };
/** Each shape stays in a cell of its own, with at least 10 to its edge. */
const cell = record({
  place: integer({ min: 0, max: 24 }),
  dx: integer({ min: 0, max: 40 }),
  dy: integer({ min: 0, max: 40 }),
  width: integer({ min: 4, max: 60 }),
  height: integer({ min: 4, max: 60 }),
});
const cells = uniqueArray(cell, { minLength: 2, maxLength: 20, selector: ({ place }) => place });
const boxOf = ({ place, dx, dy, width, height }: Cell): Box => ({
  x: (place % 5) * CELL + 10 + dx,
  y: Math.floor(place / 5) * CELL + 10 + dy,
  width,
  height,
});

function pageWith(shapes: readonly Shape[], ways: readonly (readonly [string, string])[]): Page {
  const [page] = newDiagram('One').pages;
  if (page === undefined) throw new Error('a new drawing has a page');
  const lines = ways.map(([from, to], i) => ({
    ...newLine('1', endAt(from), endAt(to), 'around'),
    id: `line${String(i)}`,
  }));
  return { ...page, things: [...page.things, ...shapes, ...lines] };
}
const shapesOf = (found: readonly Cell[]): Shape[] =>
  found.map((one, i) => ({
    ...newShape('rectangle', '1', boxOf(one)),
    id: `s${String(i)}`,
  }));

/** Whether a piece that goes across or down has a part inside the box. */
const isThrough = (a: Point, b: Point, { x, y, width, height }: Box): boolean =>
  Math.max(a.x, b.x) > x &&
  Math.min(a.x, b.x) < x + width &&
  Math.max(a.y, b.y) > y &&
  Math.min(a.y, b.y) < y + height;

const squareAt = (place: number): Cell => ({ place, dx: 0, dy: 0, width: 60, height: 60 });

oracle<Cell[]>({
  law: 'a line around shapes goes through none of them, and only across and down',
  authority: 'docs/ui/diagram.md "Lines that go around shapes"',
  inputs: cells,
  edges: [
    // One right in between, and a whole row
    [0, 2, 1].map((place) => squareAt(place)),
    [10, 14, 11, 12, 13].map((place) => squareAt(place)),
    // One end with others on all sides
    [12, 14, 11, 13, 7, 17, 6, 8, 16, 18].map((place) => squareAt(place)),
    // A wall over the whole height, which has to be gone around
    [10, 14, 2, 7, 12, 17, 22].map((place) => squareAt(place)),
  ],
  async check(found) {
    const shapes = shapesOf(found);
    const { lines } = sceneOf(pageWith(shapes, [['s0', 's1']]), LOOK);
    const points = lines.get('line0')?.points ?? [];
    expect(points.length).toBeGreaterThan(1);
    for (const [i, b] of points.entries()) {
      const a = points[i - 1];
      if (a === undefined) continue;
      expect(a.x === b.x || a.y === b.y).toBe(true);
      const met = shapes.slice(2).filter(({ box }) => isThrough(a, b, box));
      expect(met.map(({ id }) => id)).toEqual([]);
    }
  },
});

type Step = { does: 'move' | 'all' | 'turn' | 'fill' | 'delete' | 'into'; at: number; by: Point };
type Drawing = { found: Cell[]; hasGroup: boolean; steps: Step[] };

const EDITS: Record<Step['does'], (page: Page, id: string, by: Point) => Page> = {
  move: (page, id, by) => moved(page, [id], by),
  all: (page, _, by) =>
    moved(
      page,
      page.things.flatMap(({ id, parent }) => (parent === '1' ? [id] : [])),
      by,
    ),
  turn: (page, id, by) => changed(page, id, { rotation: by.x }),
  fill: (page, id, by) => changed(page, id, { params: { size: by.x } }),
  delete: (page, id) => removed(page, [id]),
  into: (page, id) => changed(page, id, { parent: id === 'box' ? '1' : 'box' }),
};
const withChange = (shape: Shape, change: Partial<Shape>): Shape => ({ ...shape, ...change });
const changed = (page: Page, id: string, change: Partial<Shape>): Page => ({
  ...page,
  things: page.things.map((thing) =>
    thing.id === id && thing.kind === 'shape' ? withChange(thing, change) : thing,
  ),
});
const even = (value: number): number => Math.round(value * 1000) / 1000 + 0;
/** To a thousandth: a way that was moved along has other last digits than one that is worked out anew. */
const waysIn = ({ lines }: Scene): [string, Point[]][] =>
  Array.from(lines, ([id, { points }]) => [
    id,
    points.map(({ x, y }) => ({ x: even(x), y: even(y) })),
  ]);

const goodness = (points: readonly Point[]): { corners: number; long: number } => ({
  corners: points.length,
  long: Math.round(
    points.reduce(
      (sum, { x, y }, i) =>
        sum + Math.abs(x - (points[i - 1]?.x ?? x)) + Math.abs(y - (points[i - 1]?.y ?? y)),
      0,
    ),
  ),
});

oracle<Drawing>({
  law: 'lines around shapes, brought up to date edit by edit, are those of the drawing laid out at once',
  authority:
    'packages/diagram/src/draw/scene.ts "What did not change since `before` is taken from there"',
  inputs: record({
    found: cells,
    hasGroup: boolean(),
    steps: array(
      record({
        does: constantFrom<Step['does']>('move', 'move', 'all', 'turn', 'fill', 'delete', 'into'),
        at: integer({ min: 0, max: 20 }),
        by: record({ x: integer({ min: -90, max: 90 }), y: integer({ min: -90, max: 90 }) }),
      }),
      { maxLength: 8 },
    ),
  }),
  edges: [
    {
      found: [10, 14, 12].map((place) => squareAt(place)),
      hasGroup: false,
      steps: [
        // Out of the way, back into it, and then all together
        { does: 'move', at: 2, by: { x: 0, y: 90 } },
        { does: 'move', at: 2, by: { x: 0, y: -90 } },
        { does: 'all', at: 0, by: { x: 7, y: 5 } },
        { does: 'move', at: 2, by: { x: 0, y: 40 } },
      ],
    },
  ],
  async check({ found, hasGroup, steps }) {
    const box = {
      ...newShape(hasGroup ? 'group' : 'rectangle', '1', {
        x: 130,
        y: 130,
        width: 200,
        height: 90,
      }),
      id: 'box',
    };
    const shapes = [...shapesOf(found), box];
    const ways = shapes.slice(1).map(({ id }, i) => [`s${String(i)}`, id] as const);
    let page = pageWith(shapes, ways);
    let scene = sceneOf(page, LOOK);
    for (const { does, at, by } of steps) {
      page = EDITS[does](page, shapes[at % shapes.length]?.id ?? '', by);
      scene = sceneOf(page, LOOK, scene);
      const anew = new Map(waysIn(sceneOf(page, LOOK)));
      for (const [id, points] of waysIn(scene)) {
        const wanted = anew.get(id) ?? [];
        // Of two ways as good, either may stay
        if (JSON.stringify(points) !== JSON.stringify(wanted))
          expect({ id, ...goodness(points) }).toEqual({ id, ...goodness(wanted) });
      }
      expect(scene.lines.size).toBe(anew.size);
    }
  },
});

const portOf = (one: Cell): Port => {
  const { x, y, width, height } = boxOf(one);
  const [right, bottom, midX, midY] = [x + width, y + height, x + width / 2, y + height / 2];
  return {
    box: boxOf(one),
    exits: [
      { point: { x: midX, y }, way: 'n' },
      { point: { x: right, y: midY }, way: 'e' },
      { point: { x: midX, y: bottom }, way: 's' },
      { point: { x, y: midY }, way: 'w' },
    ],
  };
};

oracle<Cell[]>({
  law: 'with nothing in between, the search in Rust finds the very way that the one in TypeScript does',
  authority: 'docs/ui/diagram.md "Where WebAssembly is not allowed"',
  inputs: uniqueArray(cell, { minLength: 2, maxLength: 2, selector: ({ place }) => place }),
  edges: [[0, 1].map((place) => squareAt(place))],
  async check(found) {
    const [from, to] = found.map((one) => portOf(one));
    if (from === undefined || to === undefined) throw new Error('there are two');
    expect(around(from, to, () => [])).toEqual(orthogonal(from, to));
  },
});
