/**
 * Lining up, spreading and grouping in the diagram editor, over any shapes.
 *
 *   boxes 40 and 60 wide at x = 0 and 100, right edges → both end at 160, no size and no y has changed
 *   three boxes, same gaps → the outer two stay, the gaps on both sides of the middle one are equal
 *   group, group again, take apart twice → every shape is where it was on the sheet
 *
 * The expected places are worked out from the boxes that went in, not with the functions that move them.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record, uniqueArray } from 'fast-check';

import { grouped, ungrouped } from '../../../packages/diagram/src/editor/groups';
import { aligned, spreadOut } from '../../../packages/diagram/src/editor/lineUp';
import { newShape } from '../../../packages/diagram/src/file/fresh';
import { newDiagram, type Page } from '../../../packages/diagram/src/model';
import { familyOf, placeOf } from '../../../packages/diagram/src/shapes/place';
import { oracle } from '../oracle';

type Box = { x: number; y: number; width: number; height: number };
type Drawn = { page: Page; ids: string[]; layer: string };

const place = integer({ min: -500, max: 500 });
const size = integer({ min: 1, max: 300 });
const box = record({ x: place, y: place, width: size, height: size });
const NONE: Box = { x: 0, y: 0, width: 0, height: 0 };
const authority = 'docs/ui/diagram.md "Lining up, groups and layers"';

function drawn(boxes: readonly Box[]): Drawn {
  const [page] = newDiagram('One').pages;
  const layer = page?.things.find(({ kind }) => kind === 'layer')?.id;
  if (page === undefined || layer === undefined) throw new Error('a new drawing has a page');
  const shapes = boxes.map((one) => newShape('rectangle', layer, one));
  return {
    page: { ...page, things: [...page.things, ...shapes] },
    ids: shapes.map(({ id }) => id),
    layer,
  };
}
/** Where the shapes are on the sheet, whatever they are in. */
function places(page: Page, ids: readonly string[]): Box[] {
  const family = familyOf(page.things);
  return ids.map((id) => {
    const shape = family.byId.get(id);
    if (shape?.kind !== 'shape') throw new Error(`${id} is gone`);
    return placeOf(family, shape).box;
  });
}
const byId = (boxes: readonly Box[], ids: readonly string[]): Map<string, Box> =>
  new Map(ids.flatMap((id, i) => (boxes[i] === undefined ? [] : [[id, boxes[i]]])));

const EDGES = {
  left: (all: Box[]) => Math.min(...all.map(({ x }) => x)),
  right: (all: Box[]) => Math.max(...all.map(({ x, width }) => x + width)),
  top: (all: Box[]) => Math.min(...all.map(({ y }) => y)),
  bottom: (all: Box[]) => Math.max(...all.map(({ y, height }) => y + height)),
};
type Edge = keyof typeof EDGES;

oracle<{ boxes: Box[]; to: Edge }>({
  law: 'lining up brings every shape to the outermost edge, and changes neither its size nor its other place',
  authority,
  inputs: record({
    boxes: array(box, { minLength: 2, maxLength: 8 }),
    to: constantFrom<Edge>('left', 'right', 'top', 'bottom'),
  }),
  edges: [
    {
      to: 'right',
      boxes: [
        { x: 0, y: 0, width: 40, height: 10 },
        { x: 100, y: 5, width: 60, height: 10 },
      ],
    },
  ],
  async check({ boxes, to }) {
    const { page, ids } = drawn(boxes);
    const edge = EDGES[to](boxes);
    expect(places(aligned(page, byId(boxes, ids), to), ids)).toEqual(
      boxes.map((one) => ({
        ...one,
        ...(to === 'left' ? { x: edge } : {}),
        ...(to === 'right' ? { x: edge - one.width } : {}),
        ...(to === 'top' ? { y: edge } : {}),
        ...(to === 'bottom' ? { y: edge - one.height } : {}),
      })),
    );
  },
});

oracle<Box[]>({
  law: 'spreading leaves the outer two where they are and makes every gap the same',
  authority,
  // Shapes of one middle have no order of their own
  inputs: uniqueArray(box, {
    minLength: 3,
    maxLength: 8,
    selector: ({ x, width }) => x + width / 2,
  }),
  edges: [
    [
      { x: 0, y: 0, width: 10, height: 10 },
      { x: 5, y: 0, width: 300, height: 10 },
      { x: 200, y: 0, width: 10, height: 10 },
    ],
  ],
  async check(boxes) {
    const { page, ids } = drawn(boxes);
    const middle = ({ x, width }: Box): number => x + width / 2;
    const order = [...boxes.keys()].toSorted(
      (a, b) => middle(boxes[a] ?? NONE) - middle(boxes[b] ?? NONE),
    );
    const now = places(spreadOut(page, byId(boxes, ids), 'x'), ids);
    const row = order.flatMap((i) => now[i] ?? []);
    expect(row).toHaveLength(boxes.length);
    expect(row[0]?.x).toBe(boxes[order[0] ?? 0]?.x ?? Number.NaN);
    expect(row.at(-1)?.x).toBeCloseTo(boxes[order.at(-1) ?? 0]?.x ?? Number.NaN, 4);
    const gaps = row.slice(1).map((one, i) => one.x - (row[i]?.x ?? 0) - (row[i]?.width ?? 0));
    gaps.forEach((gap) => {
      expect(gap).toBeCloseTo(gaps[0] ?? Number.NaN, 4);
    });
  },
});

oracle<{ boxes: Box[]; first: number }>({
  law: 'a group in a group, taken apart again, leaves every shape where it was',
  authority,
  inputs: record({
    boxes: array(box, { minLength: 3, maxLength: 8 }),
    first: integer({ min: 2, max: 7 }),
  }),
  edges: [{ boxes: [NONE, NONE, NONE], first: 2 }],
  async check({ boxes, first }) {
    const { page, ids, layer } = drawn(boxes);
    const inner = grouped(page, ids.slice(0, first), layer);
    if (inner === undefined) throw new Error('two shapes make a group');
    expect(places(inner.page, ids)).toEqual(boxes);
    const rest = ids.slice(first);
    // A group alone makes no other group
    const outer = grouped(inner.page, [...inner.ids, ...rest], layer) ?? inner;
    expect(places(outer.page, ids)).toEqual(boxes);
    const once = ungrouped(outer.page, outer.ids);
    const twice = once === undefined ? undefined : (ungrouped(once.page, once.ids) ?? once);
    expect(places(twice?.page ?? outer.page, ids)).toEqual(boxes);
    expect(twice?.ids.toSorted()).toEqual(ids.toSorted());
  },
});
