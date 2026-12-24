/** The shapes and lines that a sketch stands for, each in a place that the lines give it. */
import type { Box } from '../canvas/geometry';
import { guessed, type Measure } from '../draw/text';
import { newLine, newShape } from '../file/fresh';
import { flowDown } from '../layout/layered';
import { arrowOf } from '../looks';
import {
  endAt,
  NO_ARROW,
  richOf,
  TEXT_LOOK,
  type Arrow,
  type End,
  type Line,
  type Shape,
  type TextLook,
  type Thing,
} from '../model';
import { breaksIn } from './lines';
import { portsOf } from './ports';
import { ROW, RULE, sizeOf, titleHeight, type Size } from './sizes';
import type { Direction, Sketch, SketchEdge, SketchLook, SketchNode } from './sketch';

/** Around what lies in a group. */
const PAD = 20;
const TITLE = 30;
/** The room for lines that go against the flow. */
const BACK = 30;
const BIG_HEAD = 12;

type Placing = { readonly boxes: ReadonlyMap<string, Box>; readonly size: Size };

const lyingDown = ({ width, height }: Size): Size => ({ width: height, height: width });

/** Lays out what is directly in one group, and before that what lies in the groups in it. */
export function placing(sketch: Sketch, measure: Measure) {
  const homes = new Map(
    [...sketch.nodes, ...sketch.groups].map(({ id, group }) => [id, group] as const),
  );
  /** What stands for a thing within a group: itself, or the group in between that it lies in. */
  const seenIn = (id: string, group: string | undefined): string | undefined => {
    let one: string | undefined = id;
    while (one !== undefined && homes.get(one) !== group) one = homes.get(one);
    return one;
  };
  const boxes = new Map<string, Box>();

  const lay = (group: string | undefined, before: Direction): Size => {
    const direction =
      group === undefined
        ? sketch.direction
        : (sketch.groups.find(({ id }) => id === group)?.direction ?? before);
    const inner = [
      ...sketch.groups
        .filter((one) => one.group === group)
        .map(({ id, label }) => {
          const { width, height } = lay(id, direction);
          const title = measure(label, { ...TEXT_LOOK, bold: true });
          return {
            id,
            width: Math.ceil(Math.max(width + 2 * PAD, title + 20)),
            height: height + TITLE + 2 * PAD,
          };
        }),
      ...sketch.nodes
        .filter((one) => one.group === group)
        .map((node) => {
          const { width, height } = sizeOf(node, measure);
          return { id: node.id, width, height };
        }),
    ];
    const numbers = new Map(inner.map(({ id }, i) => [id, i]));
    const isAcross = direction === 'right' || direction === 'left';
    let between = sketch.between ?? 50;
    const edges = sketch.edges.flatMap((edge): [number, number][] => {
      const from = numbers.get(seenIn(edge.from, group) ?? '');
      const to = numbers.get(seenIn(edge.to, group) ?? '');
      if (from === undefined || to === undefined || from === to) return [];
      between = Math.max(between, roomFor(edge, isAcross, measure));
      return [[from, to]];
    });
    const nodes = isAcross ? inner.map(lyingDown) : inner;
    const middles = flowDown({ nodes, edges, between }).map(({ x, y }) =>
      isAcross ? { x: y, y: x } : { x, y },
    );
    const corners = middles.map(({ x, y }, i) => ({
      x: x - (inner[i]?.width ?? 0) / 2,
      y: y - (inner[i]?.height ?? 0) / 2,
    }));
    const [left, top] = [
      Math.min(...corners.map(({ x }) => x)),
      Math.min(...corners.map(({ y }) => y)),
    ];
    const whole = {
      width: Math.max(0, ...corners.map(({ x }, i) => x - left + (inner[i]?.width ?? 0))),
      height: Math.max(0, ...corners.map(({ y }, i) => y - top + (inner[i]?.height ?? 0))),
    };
    const by = group === undefined ? { x: 0, y: 0 } : { x: PAD, y: TITLE + PAD };
    for (const [i, { id, width, height }] of inner.entries()) {
      let { x = 0, y = 0 } = corners[i] ?? {};
      [x, y] = [x - left, y - top];
      if (direction === 'left') x = whole.width - x - width;
      if (direction === 'up') y = whole.height - y - height;
      boxes.set(id, { x: Math.round(x + by.x), y: Math.round(y + by.y), width, height });
    }
    // A line that goes back does so beside the others
    const along = isAcross ? ('x' as const) : ('y' as const);
    const isBack = edges.some(([a, b]) => (middles[a]?.[along] ?? 0) > (middles[b]?.[along] ?? 0));
    if (!isBack) return whole;
    return isAcross
      ? { ...whole, height: whole.height + BACK }
      : { ...whole, width: whole.width + BACK };
  };
  return (): Placing => ({ size: lay(undefined, sketch.direction), boxes });
}
/** How far apart two rows have to be, so that what is written on the line between them can be read. */
function roomFor(edge: SketchEdge, isAcross: boolean, measure: Measure): number {
  const wide = (text = ''): number =>
    Math.max(...text.split('\n').map((line) => measure(line, { ...TEXT_LOOK, size: 11 })));
  const ends = [edge.startLabel, edge.endLabel];
  const hasBig = [edge.start, edge.end].some((head) => head !== 'none' && head !== 'classic');
  const heads = hasBig ? 40 : 20;
  if (isAcross) return wide(edge.label) + ends.reduce((sum, end) => sum + wide(end), 0) + 2 * heads;
  return edge.label === '' && ends.every((end) => end === undefined)
    ? 30 + heads
    : 14 * (breaksIn(edge.label) + 1) + 40 + heads;
}

const looked = <T extends Shape | Line>(thing: T, look: SketchLook = {}): T => ({
  ...thing,
  look: {
    ...thing.look,
    ...(look.fill === undefined ? {} : { fill: look.fill === 'none' ? undefined : look.fill }),
    ...(look.stroke === undefined
      ? {}
      : { stroke: look.stroke === 'none' ? undefined : look.stroke }),
    ...(look.strokeWidth === undefined ? {} : { strokeWidth: look.strokeWidth }),
    ...(look.dash === undefined ? {} : { dash: look.dash }),
  },
  textLook: { ...thing.textLook, ...(look.color === undefined ? {} : { color: look.color }) },
});
const written = (shape: Shape, text: string, change: Partial<TextLook> = {}): Shape => ({
  ...shape,
  text: richOf(text),
  textLook: { ...shape.textLook, ...change },
});

/** A title with rows below it, as a class of the list of shapes has them. */
function tableOf(node: SketchNode, parent: string, box: Box): Shape[] {
  const title = titleHeight(node.label);
  const lane = looked(newShape('swimlane', parent, box), node.look);
  const rows: Shape[] = [];
  let y = title;
  for (const [i, block] of (node.rows ?? []).entries()) {
    if (i > 0) {
      const rule = newShape('line', lane.id, { x: 0, y, width: box.width, height: RULE });
      rows.push({ ...rule, look: { ...rule.look, strokeWidth: 1 } });
      y += RULE;
    }
    for (const row of block) {
      const text = newShape('text', lane.id, { x: 0, y, width: box.width, height: ROW });
      const inset = { ...text.textLook.inset, left: 6 };
      rows.push(written(text, row, { align: 'left', inset }));
      y += ROW;
    }
  }
  const named = written(lane, node.label);
  return [{ ...named, params: { ...lane.params, startSize: title } }, ...rows];
}

/** Names of a sketch for what is another form in a certain look or size. */
const FORMS: Readonly<Record<string, string>> = {
  circle: 'ellipse',
  roundedRectangle: 'rectangle',
};
function shapesOf(node: SketchNode, parent: string, box: Box): Shape[] {
  if (node.rows !== undefined) return tableOf(node, parent, box);
  const form = FORMS[node.shape] ?? node.shape;
  const shape = written(newShape(form, parent, box), node.label);
  const note = node.shape === 'note' ? { fill: '#fff9c4' } : {};
  const made = looked(shape, { ...note, ...node.look });
  const rounded = node.shape === 'roundedRectangle' || made.look.rounded;
  return [{ ...made, look: { ...made.look, rounded }, flipX: node.flipped === true }];
}

/** A text near one end of a line, which moves with it. */
function endText(line: Line, text: string | undefined, along: number): Shape[] {
  if (text === undefined || text === '') return [];
  const shape = newShape('text', line.id, { x: 0, y: 0, width: 0, height: 0 });
  const look = { size: 11, wraps: false, back: '#ffffff' };
  return [{ ...written(shape, text, look), placed: { x: along, y: 0 } }];
}
const arrow = (key: string): Arrow => {
  const head = arrowOf(key, NO_ARROW);
  return key === 'none' || key === 'classic' ? head : { ...head, size: BIG_HEAD };
};
function linesOf(edge: SketchEdge, { layer, route }: Home, ends: readonly [End, End]): Thing[] {
  const [from, to] = ends;
  const line = looked(newLine(layer, from, to, route), edge.look);
  const made: Line = {
    ...line,
    text: richOf(edge.label),
    start: arrow(edge.start),
    end: arrow(edge.end),
  };
  return [made, ...endText(made, edge.startLabel, -0.7), ...endText(made, edge.endLabel, 0.7)];
}

export type Home = {
  readonly layer: string;
  readonly route: Line['route'];
  /** How wide a text is. Left out, it is guessed, as on a server. */
  readonly measure?: Measure | undefined;
};
/** Shapes and lines for a layer, with the corner of all together at its beginning. */
export function thingsOf(sketch: Sketch, home: Home): Thing[] {
  const { layer, measure = guessed } = home;
  const { boxes } = placing(sketch, measure)();
  const things: Thing[] = [];
  /** The ids on the page: those of the text may be there twice when it is put in twice. */
  const ids = new Map<string, string>();
  const boxOf = (id: string): Box => boxes.get(id) ?? { x: 0, y: 0, width: 80, height: 40 };
  // Groups come before what lies in them, as the text opens them first
  for (const group of sketch.groups) {
    const parent = ids.get(group.group ?? '') ?? layer;
    const shape = written(newShape('swimlane', parent, boxOf(group.id)), group.label);
    ids.set(group.id, shape.id);
    things.push({ ...shape, params: { ...shape.params, startSize: TITLE } });
  }
  for (const node of sketch.nodes) {
    const shapes = shapesOf(node, ids.get(node.group ?? '') ?? layer, boxOf(node.id));
    ids.set(node.id, shapes[0]?.id ?? '');
    things.push(...shapes);
  }
  const ports = portsOf(sketch, boxes);
  for (const edge of sketch.edges) {
    const at = ports.get(edge);
    const [from, to] = [ids.get(edge.from), ids.get(edge.to)];
    if (edge.hidden === true || from === undefined || to === undefined) continue;
    things.push(...linesOf(edge, home, [endAt(from, at?.from), endAt(to, at?.to)]));
  }
  return things;
}
