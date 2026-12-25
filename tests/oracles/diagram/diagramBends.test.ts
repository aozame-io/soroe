/**
 * Bending a line of the diagram editor by hand, for lines between any two shapes.
 *
 *   take a piece of the line and move it across → the line goes through where it was let go
 *   move the text of the line to a point        → the text is at that point
 *   turn the line around                        → the same way, and the texts on it where they were; twice, the same line
 *
 * The expected places are the ones the pointer went to, or those before the edit.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, nat, record } from 'fast-check';

import { distance, type Point } from '../../../packages/diagram/src/canvas/geometry';
import { sceneOf } from '../../../packages/diagram/src/draw/scene';
import { guessed } from '../../../packages/diagram/src/draw/text';
import { textSpot } from '../../../packages/diagram/src/editor/bending';
import { withLine } from '../../../packages/diagram/src/editor/edits';
import { newLine, newShape } from '../../../packages/diagram/src/file/fresh';
import {
  awayFromWay,
  bendsOf,
  bentTo,
  textPlace,
  turnedAround,
} from '../../../packages/diagram/src/lines/bends';
import { endAt, newDiagram, type Line, type Page } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

const place = integer({ min: -300, max: 300 });
const point = record({ x: place, y: place });
type Input = { a: Point; b: Point; via: Point[]; route: Line['route']; which: number; to: Point };
const inputs = record({
  a: point,
  b: point,
  via: array(point, { maxLength: 3 }),
  route: constantFrom<Line['route']>('straight', 'orthogonal'),
  which: nat(20),
  to: point,
});
const authority = 'docs/ui/diagram.md "Bending a line"';
const edges: Input[] = [
  {
    a: { x: 0, y: 0 },
    b: { x: 200, y: 0 },
    via: [],
    route: 'orthogonal',
    which: 0,
    to: { x: 0, y: 90 },
  },
  {
    a: { x: 0, y: 0 },
    b: { x: 200, y: 0 },
    via: [],
    route: 'straight',
    which: 0,
    to: { x: 0, y: 90 },
  },
  {
    a: { x: 0, y: 0 },
    b: { x: 0, y: 0 },
    via: [],
    route: 'orthogonal',
    which: 1,
    to: { x: 150, y: 9 },
  },
];

function drawn({ a, b, via, route }: Input): { page: Page; id: string } {
  const [page] = newDiagram('One').pages;
  const layer = page?.things.find(({ kind }) => kind === 'layer')?.id;
  if (page === undefined || layer === undefined) throw new Error('a new drawing has a page');
  const [one, two] = [a, b].map((at) =>
    newShape('rectangle', layer, { ...at, width: 60, height: 40 }),
  );
  if (one === undefined || two === undefined) throw new Error('there are two');
  const line = { ...newLine(layer, endAt(one.id), endAt(two.id), route), via };
  return { page: { ...page, things: [...page.things, one, two, line] }, id: line.id };
}
function laidIn(page: Page, id: string) {
  const laid = sceneOf(page, { measure: guessed, live: false }).lines.get(id);
  if (laid === undefined) throw new Error('the line is gone');
  return laid;
}
oracle<Input>({
  law: 'a line that is taken by any of its places goes through the point where it is let go',
  authority,
  inputs,
  edges,
  async check(input) {
    const { page, id } = drawn(input);
    const { line, points } = laidIn(page, id);
    const bends = bendsOf(line, points);
    const bend = bends[input.which % Math.max(1, bends.length)];
    if (bend === undefined) return;
    const via = bentTo(points, bend, input.to);
    // A piece goes across only, so of the point the other part stays that of its middle
    const wanted =
      bend.along === undefined ? input.to : { ...bend.point, [bend.along]: input.to[bend.along] };
    expect(awayFromWay(laidIn(withLine(page, [id], { via }), id).points, wanted)).toBeLessThan(
      0.01,
    );
  },
});

oracle<Input>({
  law: 'the text of a line is where it is let go, on the line or beside it',
  authority,
  inputs,
  edges,
  async check(input) {
    const { page, id } = drawn(input);
    const { points } = laidIn(page, id);
    if (points.length < 2) return;
    const next = laidIn(withLine(page, [id], textPlace(points, input.to, 0)), id);
    const spot = textSpot(next);
    expect(Math.hypot(spot.x - input.to.x, spot.y - input.to.y)).toBeLessThan(0.6);
  },
});

oracle<Input>({
  law: 'a line turned around goes the same way with its texts in the same place, and twice is the line itself',
  authority,
  // Lines that find their own way may choose another one of two as good from the other side
  inputs: record({
    a: point,
    b: point,
    via: array(point, { maxLength: 3 }),
    route: constantFrom('straight' as const),
    which: nat(20),
    to: point,
  }),
  edges,
  async check(input) {
    const { page, id } = drawn(input);
    const { line, points } = laidIn(page, id);
    const texts = textPlace(points, input.to, 0);
    // A text that is a thing of its own on the line, as other programs write them
    const label = {
      ...newShape('text', id, { ...texts.textBy, width: 40, height: 20 }),
      placed: texts.textAt,
    };
    const own = withLine(page, [id], texts);
    const written = { ...own, things: [...own.things, label] };
    const back = turnedAround(written, [id]);
    expect(turnedAround(back, [id])).toEqual(written);
    if (line.route !== 'straight') return;
    expect(laidIn(back, id).points.toReversed()).toEqual([...points]);
    const spots = [written, back].map((one) => {
      const scene = sceneOf(one, { measure: guessed, live: false });
      const on = scene.placed.get(label.id)?.box;
      if (on === undefined) throw new Error('no text on the line');
      return { own: textSpot(laidIn(one, id)), label: { x: on.x, y: on.y } };
    });
    const [was, is] = spots;
    if (was === undefined || is === undefined) return;
    expect(distance(was.own, is.own)).toBeLessThan(0.01);
    expect(distance(was.label, is.label)).toBeLessThan(0.01);
  },
});
