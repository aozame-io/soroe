/**
 * Sequence diagrams made of a text, over any players, messages, notes and frames.
 *
 *   - Every message is there once, level, from the lifeline of the one to that of the other.
 *   - They go down the page in the order of the text.
 *   - A frame is around all messages and notes in it, and no note is on another.
 *
 * The text is written here from the steps, and the drawing is compared with them.
 */
import { expect } from 'bun:test';

import { array, integer, record } from 'fast-check';

import type { Box, Point } from '../../../packages/diagram/src/canvas/geometry';
import { plain, type End, type Shape, type Thing } from '../../../packages/diagram/src/model';
import { diagramFromText } from '../../../packages/diagram/src/written/written';
import { oracle } from '../oracle';

const KINDS = ['message', 'note', 'open', 'close', 'on', 'part'] as const;
type Step = { kind: number; from: number; to: number; words: number };
const inputs = record({
  steps: array(
    record({
      kind: integer({ min: 0, max: KINDS.length - 1 }),
      from: integer({ min: 0, max: 4 }),
      to: integer({ min: 0, max: 4 }),
      words: integer({ min: 0, max: 9 }),
    }),
    { minLength: 1, maxLength: 30 },
  ),
});
type Told = {
  lines: string[];
  messages: { from: string; to: string; label: string; frames: number[] }[];
  notes: { label: string; frames: number[] }[];
};

/** The text, and what has to come of it. */
function told(steps: readonly Step[]): Told {
  // Everyone is there from the start, so that the order of the players is known
  const lines = ['sequenceDiagram', ...[0, 1, 2, 3, 4].map((i) => `participant p${String(i)}`)];
  const [messages, notes]: [Told['messages'], Told['notes']] = [[], []];
  const open: number[] = [];
  let frames = 0;
  for (const [i, { kind, from, to, words }] of steps.entries()) {
    const [a, b] = [`p${String(from)}`, `p${String(to)}`];
    const label = `s${String(i)}${' word'.repeat(words)}`;
    const what = KINDS[kind];
    if (what === 'message') {
      const sign = words === 1 ? '+' : words === 2 ? '-' : '';
      lines.push(`${a}->>${sign}${b}: ${label}`);
      messages.push({ from: a, to: b, label, frames: [...open] });
    } else if (what === 'note') {
      const where = [`right of ${a}`, `left of ${a}`, `over ${a}`, `over ${a},${b}`][words % 4];
      lines.push(`Note ${where ?? ''}: ${label}`);
      notes.push({ label, frames: [...open] });
    } else if (what === 'open') {
      lines.push(`loop f${String(frames)}`);
      open.push(frames);
      frames += 1;
    } else if (what === 'close' && open.pop() !== undefined) lines.push('end');
    else if (what === 'part' && open.length > 0) lines.push('else');
    else if (what === 'on') lines.push(`${words > 4 ? 'de' : ''}activate ${a}`);
  }
  return { lines, messages, notes };
}

/** The shapes by their ids, with their places on the page. */
function placed(things: readonly Thing[]) {
  const all = new Map(things.map((thing) => [thing.id, thing]));
  const boxOf = (shape: Shape): Box => {
    const outer = all.get(shape.parent ?? '');
    const from = outer?.kind === 'shape' ? boxOf(outer) : { x: 0, y: 0 };
    return { ...shape.box, x: shape.box.x + from.x, y: shape.box.y + from.y };
  };
  /** Where a line ends, and on whose lifeline: it may end at a bar on it. */
  const endOf = ({ thing, at }: End): { point: Point; on: string } => {
    const shape = all.get(thing ?? '');
    if (shape?.kind !== 'shape' || at === undefined) throw new Error('an end without a shape');
    const box = boxOf(shape);
    const outer = all.get(shape.parent ?? '');
    return {
      point: { x: box.x + at.x * box.width, y: box.y + at.y * box.height },
      on: plain(outer?.kind === 'shape' ? outer.text : shape.text),
    };
  };
  return { boxOf, endOf };
}
const isIn = ({ x, y }: Point, box: Box): boolean =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

oracle({
  law: 'a sequence diagram has every message once, level, in the order of the text and in its frames',
  authority: 'docs/ui/diagram.md "From a text"',
  inputs,
  edges: [
    { steps: [{ kind: 0, from: 0, to: 0, words: 9 }] },
    { steps: [{ kind: 0, from: 4, to: 0, words: 1 }] },
    // A frame with nobody in it, and a note beside the first one in a frame
    { steps: [{ kind: 2, from: 0, to: 0, words: 0 }] },
    {
      steps: [
        { kind: 2, from: 0, to: 0, words: 0 },
        { kind: 1, from: 0, to: 0, words: 9 },
      ],
    },
  ],
  async check({ steps }) {
    const { lines, messages, notes } = told(steps);
    const things = diagramFromText(lines.join('\n')).pages[0]?.things ?? [];
    const shapes = things.filter((thing): thing is Shape => thing.kind === 'shape');
    const { boxOf, endOf } = placed(things);
    const boxes = new Map(shapes.map((shape) => [plain(shape.text), boxOf(shape)]));
    /** What is said of a frame lies in it. */
    const frames = shapes.filter(({ shape }) => shape === 'umlFrame');
    const frameOf = (number: number): Box => {
      const text = shapes.find((shape) => plain(shape.text) === `[f${String(number)}]`);
      const frame = shapes.find(({ id }) => id === text?.parent);
      if (frame === undefined) throw new Error('no frame');
      return boxOf(frame);
    };
    expect(frames).toHaveLength(lines.filter((line) => line.startsWith('loop')).length);

    const sent = things.flatMap((thing) =>
      thing.kind === 'line'
        ? [{ label: plain(thing.text), from: endOf(thing.from), to: endOf(thing.to) }]
        : [],
    );
    expect(sent.map(({ label, from, to }) => [from.on, to.on, label])).toEqual(
      messages.map(({ from, to, label }) => [from, to, label]),
    );
    for (const [i, { from, to }] of sent.entries()) {
      if (from.on !== to.on) expect(from.point.y).toBeCloseTo(to.point.y, 6);
      const before = sent[i - 1];
      if (before !== undefined) expect(from.point.y).toBeGreaterThan(before.to.point.y);
      for (const number of messages[i]?.frames ?? []) {
        expect(isIn(from.point, frameOf(number))).toBe(true);
        expect(isIn(to.point, frameOf(number))).toBe(true);
      }
    }
    for (const [i, { label, frames: around }] of notes.entries()) {
      const box = boxes.get(label);
      if (box === undefined) throw new Error('a note is missing');
      const before = i === 0 ? undefined : boxes.get(notes[i - 1]?.label ?? '');
      if (before !== undefined) expect(box.y).toBeGreaterThanOrEqual(before.y + before.height);
      for (const number of around) {
        expect(isIn(box, frameOf(number))).toBe(true);
        const corner = { x: box.x + box.width, y: box.y + box.height };
        expect(isIn(corner, frameOf(number))).toBe(true);
      }
    }
  },
});
