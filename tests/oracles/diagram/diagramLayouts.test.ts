/**
 * The layouts of the diagram editor, over any shapes and any lines between them.
 *
 *   - After each layout no two of the shapes lie on each other.
 *   - The corner of all together stays where it was, and nothing but places and lines between the shapes changes.
 *   - In a flow down, a line that is on no circle leads from a shape to one further down.
 *
 * All of it is read off the page that comes out, with the boxes of the shapes and the lines of the input.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, record } from 'fast-check';

import type { Box } from '../../../packages/diagram/src/canvas/geometry';
import { laidOut, LAYOUTS, type LayoutName } from '../../../packages/diagram/src/editor/layouts';
import { newLine, newShape } from '../../../packages/diagram/src/file/fresh';
import { endAt, newDiagram, type Page } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

type Drawing = { name: LayoutName; boxes: Box[]; lines: { from: number; to: number }[] };

const place = integer({ min: -300, max: 300 });
const inputs = record({
  name: constantFrom<LayoutName>(...LAYOUTS),
  boxes: array(
    record({
      x: place,
      y: place,
      width: integer({ min: 1, max: 900 }),
      height: integer({ min: 1, max: 500 }),
    }),
    { minLength: 2, maxLength: 24 },
  ),
  lines: array(record({ from: integer({ min: 0, max: 23 }), to: integer({ min: 0, max: 23 }) }), {
    maxLength: 40,
  }),
});

const nameOf = (i: number): string => `s${String(i)}`;
function pageOf({ boxes, lines }: Drawing): Page {
  const [page] = newDiagram('One').pages;
  if (page === undefined) throw new Error('a new drawing has a page');
  const shapes = boxes.map((box, i) => ({ ...newShape('rectangle', '1', box), id: nameOf(i) }));
  const joins = lines
    .filter(({ from, to }) => from < boxes.length && to < boxes.length)
    .map(({ from, to }) => newLine('1', endAt(nameOf(from)), endAt(nameOf(to)), 'around'));
  return { ...page, things: [...page.things, ...shapes, ...joins] };
}
const boxesIn = (page: Page): Map<string, Box> =>
  new Map(page.things.flatMap((thing) => (thing.kind === 'shape' ? [[thing.id, thing.box]] : [])));
const isOn = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Whether the lines lead back to where they began. */
function isBack(lines: Drawing['lines'], from: number, to: number): boolean {
  const seen = new Set([to]);
  seen.forEach((at) => {
    lines.forEach((line) => {
      if (line.from === at) seen.add(line.to);
    });
  });
  return seen.has(from);
}

const same = { x: 0, y: 0, width: 80, height: 40 };

oracle<Drawing>({
  law: 'after a layout no shapes lie on each other, all stand where they stood together, and a flow goes down',
  authority: 'docs/ui/diagram.md "Arranging by the lines"',
  inputs,
  edges: LAYOUTS.flatMap((name): Drawing[] => [
    { name, boxes: [same, same], lines: [] },
    // All in one place, a circle, a line to itself, and two lines between the same
    {
      name,
      boxes: Array.from({ length: 12 }, () => same),
      lines: [
        { from: 0, to: 1 },
        { from: 1, to: 2 },
        { from: 2, to: 0 },
        { from: 3, to: 3 },
        { from: 4, to: 5 },
        { from: 4, to: 5 },
      ],
    },
    // A few very wide ones in a circle
    {
      name,
      boxes: [0, 1, 2].map(() => ({ x: 0, y: 0, width: 800, height: 60 })),
      lines: [
        { from: 0, to: 1 },
        { from: 1, to: 2 },
        { from: 2, to: 0 },
      ],
    },
    // One after another, and one over all of them
    {
      name,
      boxes: Array.from({ length: 6 }, () => same),
      lines: [...[0, 1, 2, 3, 4].map((from) => ({ from, to: from + 1 })), { from: 0, to: 5 }],
    },
  ]),
  async check(drawing) {
    const { name, boxes, lines } = drawing;
    const page = pageOf(drawing);
    const after = laidOut(page, boxesIn(page), name);
    const found = [...boxesIn(after).values()];
    found.forEach((a, i) => {
      found.slice(i + 1).forEach((b) => {
        expect(isOn(a, b)).toBe(false);
      });
    });
    expect(found.map(({ width, height }) => [width, height])).toEqual(
      boxes.map(({ width, height }) => [width, height]),
    );
    expect(after.things.map(({ id }) => id)).toEqual(page.things.map(({ id }) => id));
    if (name !== 'apart') {
      const corner = (all: readonly Box[], axis: 'x' | 'y') =>
        Math.min(...all.map((box) => box[axis]));
      expect(Math.abs(corner(found, 'x') - corner(boxes, 'x'))).toBeLessThanOrEqual(1);
      expect(Math.abs(corner(found, 'y') - corner(boxes, 'y'))).toBeLessThanOrEqual(1);
    }
    if (name !== 'down') return;
    lines.forEach(({ from, to }) => {
      const [a, b] = [found[from], found[to]];
      if (a === undefined || b === undefined || isBack(lines, from, to)) return;
      expect(b.y).toBeGreaterThanOrEqual(a.y + a.height);
    });
  },
});
