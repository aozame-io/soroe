/**
 * A large drawing leaves out what is far from the part in sight. What is in sight is never missing.
 *
 *   300 shapes in a row, the view at the last → the last is drawn, the first is not
 *   the view goes on by a little, by a lot, in and out → at each stop, whatever touches the sight is drawn
 *   a text of 200 letters that does not wrap, its shape far to the left → drawn, for the end of the text is in sight
 *
 * What touches the sight is worked out here, from the numbers that went in.
 */
import { expect } from 'bun:test';

import { array, constantFrom, double, integer, record } from 'fast-check';

import { sceneOf, type Scene } from '../../../packages/diagram/src/draw/scene';
import { guessed } from '../../../packages/diagram/src/draw/text';
import { createSight } from '../../../packages/diagram/src/editor/sight';
import { newShape } from '../../../packages/diagram/src/file/fresh';
import { newDiagram, TEXT_LOOK, type Thing } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

type Item = {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  letters: number;
};
type Look = { x: number; y: number; scale: number; width: number; height: number };

const place = integer({ min: -4000, max: 4000 });
const size = integer({ min: 1, max: 600 });
const item = record({
  x: place,
  y: place,
  width: size,
  height: size,
  rotation: constantFrom(0, 0, 30, 90, 200),
  letters: constantFrom(0, 0, 12, 200),
});
const look = record({
  x: place,
  y: place,
  scale: double({ min: 0.1, max: 8, noNaN: true }),
  width: integer({ min: 0, max: 2000 }),
  height: integer({ min: 0, max: 1500 }),
});
/** So many that some are left out. */
const MANY = 300;

function sceneWith(items: readonly Item[]): { scene: Scene; ids: string[] } {
  const [page] = newDiagram('One').pages;
  const layer = page?.things.find(({ kind }) => kind === 'layer')?.id;
  if (page === undefined || layer === undefined) throw new Error('a new drawing has a page');
  const far = Array.from({ length: MANY }, (_, i) =>
    newShape('rectangle', layer, { x: 20_000 + 50 * i, y: 0, width: 40, height: 40 }),
  );
  const shapes = items.map(({ rotation, letters, ...box }): Thing => ({
    ...newShape('rectangle', layer, box),
    rotation,
    text: letters === 0 ? [] : [{ text: 'm'.repeat(letters) }],
    textLook: { ...TEXT_LOOK, wraps: false },
  }));
  const things = [...page.things, ...far, ...shapes];
  return {
    scene: sceneOf({ ...page, things }, { measure: guessed, live: true }),
    ids: shapes.map(({ id }) => id),
  };
}

/** Points that are surely drawn on: the middle, the corners, and along the line of the text. */
function inked({ x, y, width, height, rotation, letters }: Item): [number, number][] {
  const [midX, midY] = [x + width / 2, y + height / 2];
  const angle = (rotation * Math.PI) / 180;
  const long = letters * TEXT_LOOK.size * 0.7;
  const flat: [number, number][] = [
    [0, 0],
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2],
    ...Array.from({ length: 21 }, (_, i): [number, number] => [(long * (i - 10)) / 20, 0]),
  ];
  return flat.map(([dx, dy]) => [
    midX + dx * Math.cos(angle) - dy * Math.sin(angle),
    midY + dx * Math.sin(angle) + dy * Math.cos(angle),
  ]);
}

oracle<{ items: Item[]; looks: Look[] }>({
  law: 'wherever the view goes, what touches the part in sight is drawn, in its order, and a second look at the same draws nothing anew',
  authority: 'docs/ui/diagram.md "Large drawings"',
  inputs: record({
    items: array(item, { minLength: 1, maxLength: 12 }),
    looks: array(look, { minLength: 1, maxLength: 8 }),
  }),
  edges: [
    {
      // The end of a long text, and then a step that stays within what was drawn already
      items: [{ x: -1000, y: 100, width: 10, height: 10, rotation: 0, letters: 200 }],
      looks: [
        { x: -300, y: 0, scale: 1, width: 400, height: 300 },
        { x: -350, y: 20, scale: 1.5, width: 400, height: 300 },
      ],
    },
    {
      // No room yet: all are drawn
      items: [{ x: 0, y: 0, width: 10, height: 10, rotation: 0, letters: 0 }],
      looks: [{ x: 3000, y: 3000, scale: 1, width: 0, height: 0 }],
    },
  ],
  async check({ items, looks }) {
    const { scene, ids } = sceneWith(items);
    const sight = createSight();
    for (const { x, y, scale, width, height } of looks) {
      const view = { x, y, scale };
      const seen = sight(scene, view, { width, height });
      const drawn = seen.marks.map(({ key }) => key);
      const [right, bottom] = [x + width / scale, y + height / scale];
      for (const [i, one] of items.entries()) {
        const touches = inked(one).some(
          ([px, py]) => px >= x && px <= right && py >= y && py <= bottom,
        );
        if (touches) expect(drawn).toContain(ids[i]);
      }
      expect(drawn).toEqual(scene.order.map(({ id }) => id).filter((id) => drawn.includes(id)));
      // The row of 300 begins 10,000 beside everything else: a small window has none of it
      if (width > 0 && height > 0 && right < 9000) expect(drawn.length).toBeLessThan(MANY);
      expect(sight(scene, view, { width, height }).marks).toBe(seen.marks);
    }
  },
});
