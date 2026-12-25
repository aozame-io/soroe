/**
 * Containers of the diagram editor, turned or not, with a line between two shapes.
 *
 *   put shapes into a container, or take them out  → each is where it was on the sheet, and so is the line
 *   fold a container and open it                   → everything is where it was
 *   put in, save, read                             → the same places
 *
 * The expected places are those before the edit.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, integer, record } from 'fast-check';

import type { Point } from '../../../packages/diagram/src/canvas/geometry';
import { sceneOf } from '../../../packages/diagram/src/draw/scene';
import { guessed } from '../../../packages/diagram/src/draw/text';
import { folded, rehomed } from '../../../packages/diagram/src/editor/containers';
import { newLine, newShape } from '../../../packages/diagram/src/file/fresh';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import { endAt, newDiagram, type Diagram, type Page } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

const place = integer({ min: -300, max: 300 });
const point = record({ x: place, y: place });
const turn = constantFrom(0, 0, 90, 30, 215);
type Input = {
  lane: Point;
  laneTurn: number;
  onSide: boolean;
  a: Point;
  aTurn: number;
  b: Point;
  via: Point[];
  both: boolean;
};
const inputs = record({
  lane: point,
  laneTurn: turn,
  onSide: boolean(),
  a: point,
  aTurn: turn,
  b: point,
  via: array(point, { maxLength: 2 }),
  both: boolean(),
});
const authority = 'docs/ui/diagram.md "Containers"';
const plain: Input = {
  lane: { x: 100, y: 100 },
  laneTurn: 0,
  onSide: false,
  a: { x: 120, y: 160 },
  aTurn: 0,
  b: { x: 0, y: 0 },
  via: [{ x: 50, y: 50 }],
  both: true,
};
const edges: Input[] = [
  plain,
  { ...plain, laneTurn: 90 },
  { ...plain, laneTurn: 30, aTurn: 215, both: false },
  { ...plain, onSide: true, via: [] },
];

const ids = ({ both }: Input): string[] => (both ? ['a', 'b'] : ['a']);
function drawn(input: Input): { diagram: Diagram; page: Page } {
  const diagram = newDiagram('One');
  const [page] = diagram.pages;
  const layer = page?.things.find(({ kind }) => kind === 'layer')?.id;
  if (page === undefined || layer === undefined) throw new Error('a new drawing has a page');
  const lane = newShape('swimlane', layer, { ...input.lane, width: 240, height: 160 });
  const small = { width: 60, height: 40 };
  const things = [
    {
      ...lane,
      id: 'lane',
      rotation: input.laneTurn,
      textLook: { ...lane.textLook, sideways: input.onSide },
    },
    { ...newShape('rectangle', layer, { ...input.a, ...small }), id: 'a', rotation: input.aTurn },
    { ...newShape('rectangle', layer, { ...input.b, ...small }), id: 'b' },
    {
      ...newLine(layer, endAt('a', { x: 1, y: 0.5 }), endAt('b', { x: 0, y: 0.5 }), 'straight'),
      id: 'line',
      via: input.via,
    },
  ];
  return { diagram, page: { ...page, things: [...page.things, ...things] } };
}
/** Everything that is seen, as numbers in one order: corners, sizes, turns and the points of the line. */
function places(page: Page): Map<string, number[]> {
  const { placed, lines } = sceneOf(page, { measure: guessed, live: false });
  const found = new Map<string, number[]>(
    [...placed].map(([id, { box, rotation }]) => [
      id,
      [
        box.x,
        box.y,
        box.width,
        box.height,
        // 360° is 0°
        Math.cos((rotation * Math.PI) / 180),
        Math.sin((rotation * Math.PI) / 180),
      ],
    ]),
  );
  lines.forEach(({ points }, id) => {
    found.set(
      id,
      points.flatMap(({ x, y }) => [x, y]),
    );
  });
  return found;
}
function expectSame(now: Page, before: Page): void {
  const [is, was] = [places(now), places(before)];
  expect([...is.keys()].toSorted()).toEqual([...was.keys()].toSorted());
  was.forEach((numbers, id) => {
    const others = is.get(id) ?? [];
    expect(others).toHaveLength(numbers.length);
    numbers.forEach((number, i) => {
      expect(others[i]).toBeCloseTo(number, 1);
    });
  });
}
const parentOf = (page: Page, id: string): string | undefined =>
  page.things.find((thing) => thing.id === id)?.parent;

oracle<Input>({
  law: 'what is put into a container, and taken out again, stays where it is on the sheet, and so does the line',
  authority,
  inputs,
  edges,
  async check(input) {
    const { page } = drawn(input);
    const layer = parentOf(page, 'a');
    const inside = rehomed(page, ids(input), 'lane');
    expect(ids(input).map((id) => parentOf(inside, id))).toEqual(ids(input).map(() => 'lane'));
    // A line lies where both of its ends do
    expect(parentOf(inside, 'line')).toBe(input.both ? 'lane' : layer);
    expectSame(inside, page);
    const outside = rehomed(inside, ids(input), undefined);
    expect(['a', 'b', 'line'].map((id) => parentOf(outside, id))).toEqual([layer, layer, layer]);
    expectSame(outside, page);
  },
});

oracle<Input>({
  law: 'a container that is folded and opened again is as it was, with all that lies in it',
  authority,
  inputs,
  edges,
  async check(input) {
    const { page } = drawn(input);
    const inside = rehomed(page, ids(input), 'lane');
    const shut = folded(inside, ['lane'], true);
    const seen = places(shut);
    expect(seen.has('a')).toBe(false);
    expect(seen.has('line')).toBe(!input.both);
    expectSame(folded(shut, ['lane'], false), inside);
  },
});

oracle<Input>({
  law: 'a container that is saved and read again holds the same things at the same places, folded or not',
  authority,
  inputs,
  edges,
  async check(input) {
    const { diagram, page } = drawn(input);
    const inside = rehomed(page, ids(input), 'lane');
    const pages = [inside, { ...folded(inside, ['lane'], true), id: 'folded' }];
    const { pages: again } = await readDrawio(writeDrawio({ ...diagram, pages }));
    expect(again).toHaveLength(2);
    again.forEach((one, i) => {
      expectSame(one, pages[i] ?? one);
      expect(parentOf(one, 'a')).toBe('lane');
    });
  },
});
