/** The shapes and lines of a sequence diagram. */
import { add, type Box } from '../canvas/geometry';
import { broken, guessed, heightOf } from '../draw/text';
import { newLine, newShape } from '../file/fresh';
import { arrowOf } from '../looks';
import {
  endAt,
  NO_ARROW,
  richOf,
  TEXT_LOOK,
  type End,
  type Line,
  type Shape,
  type TextLook,
  type Thing,
} from '../model';
import { columnsOf, LOOP, type Sizing } from './columns';
import type { Company, Player, Script } from './script';
import { CROSS, staged, TAG, type Bar, type Frame, type Life } from './staging';
import type { Home } from './things';

const SMALL = 11;
/** The figure over a name, and the space below it. */
const FIGURE = { width: 40, height: 40, below: 6 } as const;
const PERSON = 24;
/** Around the players of a company, with its name above them. */
const AROUND = 10;
const NAME = 24;

type Dress = Partial<Pick<Shape, 'params' | 'look'>> & { text?: Partial<TextLook> };
const dressed = (shape: Shape, label: string, { text, ...rest }: Dress = {}): Shape => ({
  ...shape,
  ...rest,
  params: { ...shape.params, ...rest.params },
  text: richOf(label),
  textLook: { ...shape.textLook, ...text },
});

function figureOf({ figure }: Player, parent: string, width: number): Shape[] {
  if (figure === undefined) return [];
  const wide = figure === 'person' ? PERSON : FIGURE.width;
  const y = -FIGURE.height - FIGURE.below;
  const box = { x: (width - wide) / 2, y, width: wide, height: FIGURE.height };
  const shape = newShape(figure, parent, box);
  return [figure === 'cylinder' ? { ...shape, params: { ...shape.params, size: 8 } } : shape];
}

/** A frame with its word and a line before each further part, and what is said of each of them. */
function frameOf(frame: Frame, layer: string, back: string | undefined) {
  const { step, left, right, top, bottom, parts } = frame;
  const box = { x: left, y: top, width: right - left, height: bottom - top };
  if (step.fill !== undefined) {
    const shape = newShape('rectangle', layer, box);
    const fill = step.fill === 'none' ? undefined : step.fill;
    return { shapes: [{ ...shape, look: { ...shape.look, fill, stroke: undefined } }], said: [] };
  }
  const shape = dressed(newShape('umlFrame', layer, box), step.word, {
    params: TAG,
    text: { size: SMALL, bold: true },
  });
  const rules = parts.map(({ y }) => {
    const at = { x: 0, y: y - top - 4, width: box.width, height: 8 };
    const rule = newShape('line', shape.id, at);
    return dressed(rule, '', { look: { ...rule.look, strokeWidth: 1, dash: [3, 3] } });
  });
  const said = [{ y: top, label: step.label }, ...parts].flatMap(({ y, label }) => {
    if (label === '') return [];
    const at = { x: frame.said - left, y: y - top, width: right - frame.said, height: TAG.height };
    const text = { size: SMALL, align: 'left', back } as const;
    return [dressed(newShape('text', shape.id, at), `[${label}]`, { text })];
  });
  return { shapes: [shape, ...rules], said };
}

/** Everything moved so that nothing lies before the beginning of the layer. */
function fromCorner(things: readonly Thing[], layer: string): Thing[] {
  const boxes = things.flatMap((thing) =>
    thing.kind === 'shape' && thing.parent === layer ? [thing.box] : [],
  );
  const by = {
    x: -Math.min(0, ...boxes.map(({ x }) => x)),
    y: -Math.min(0, ...boxes.map(({ y }) => y)),
  };
  const shifted = (thing: Thing): Thing => {
    if (thing.parent !== layer || thing.kind === 'layer') return thing;
    return thing.kind === 'line'
      ? { ...thing, via: thing.via.map((point) => add(point, by)) }
      : { ...thing, box: { ...thing.box, ...add(thing.box, by) } };
  };
  return things.map(shifted);
}

/** Shapes and lines for a layer, with the corner of all together near its beginning. */
export function playedThings(script: Script, { layer, measure = guessed }: Home): Thing[] {
  const sizeWith =
    (size: number): Sizing =>
    (label) => {
      const lines = broken(richOf(label), { ...TEXT_LOOK, size }, measure);
      return {
        width: Math.ceil(Math.max(0, ...lines.map((line) => line.width))),
        height: Math.ceil(heightOf(lines)),
      };
    };
  const [sizing, naming] = [sizeWith(SMALL), sizeWith(TEXT_LOOK.size)];
  const names = new Map(script.players.map(({ id, label }) => [id, naming(label)]));
  const widthOf = (id: string): number => Math.max(80, (names.get(id)?.width ?? 0) + 24);
  const headHeight = Math.max(40, ...[...names.values()].map(({ height }) => height + 16));
  const xs = columnsOf(script, sizing, widthOf);
  const { lives, bars, sent, notes, frames } = staged(script, xs, { sizing, headHeight });

  /** Behind the letters, so that no lifeline goes through them. On a color it would be seen. */
  const hasColor = [...script.companies, ...frames.map(({ step }) => step)].some(
    ({ fill = 'none' }) => fill !== 'none',
  );
  const paper = hasColor ? undefined : '#ffffff';

  const lifelines = new Map<string, Shape>();
  const boxOf = (id: string, { top, bottom }: Life): Box => {
    const width = widthOf(id);
    return { x: (xs.get(id) ?? 0) - width / 2, y: top, width, height: bottom - top };
  };
  const stand = script.players.flatMap((player): Shape[] => {
    const life = lives.get(player.id) ?? { top: 0, bottom: 0, goes: false };
    const box = boxOf(player.id, life);
    const line = dressed(newShape('umlLifeline', layer, box), player.label, {
      params: { size: headHeight },
    });
    lifelines.set(player.id, line);
    const sign = {
      x: (box.width - CROSS) / 2,
      y: box.height - CROSS,
      width: CROSS,
      height: CROSS,
    };
    return [
      line,
      ...figureOf(player, line.id, box.width),
      ...(life.goes ? [newShape('umlDestroy', line.id, sign)] : []),
    ];
  });
  const works = new Map<Bar, Shape>(
    bars.map((bar) => {
      const line = lifelines.get(bar.id);
      const [x, y] = [bar.x - (line?.box.x ?? 0), bar.top - (line?.box.y ?? 0)];
      const box = { x, y, width: 10, height: bar.bottom - bar.top };
      return [bar, newShape('rectangle', line?.id ?? layer, box)];
    }),
  );

  const endOf = ({ id, bar, isRight }: (typeof sent)[number]['from'], y: number): End => {
    const work = bar === undefined ? undefined : works.get(bar);
    if (bar !== undefined && work !== undefined)
      return endAt(work.id, { x: isRight ? 1 : 0, y: (y - bar.top) / work.box.height });
    const line = lifelines.get(id);
    const down = y - (line?.box.y ?? 0);
    // To the head of one who comes with it, else to the line below
    const x = down < headHeight ? (isRight ? 1 : 0) : 0.5;
    return endAt(line?.id ?? '', { x, y: down / (line?.box.height ?? 1) });
  };
  const messageOf = ({ message, y, endY, from, to }: (typeof sent)[number]): Line => {
    const line = newLine(layer, endOf(from, y), endOf(to, endY), 'straight');
    const text = sizing(message.label);
    const isOwn = message.from === message.to;
    const out = (xs.get(message.from) ?? 0) + LOOP.out;
    return {
      ...line,
      text: richOf(message.label),
      textBy: isOwn ? { x: text.width / 2 + 6, y: 0 } : { x: 0, y: -text.height / 2 - 3 },
      textLook: { ...line.textLook, size: SMALL, back: paper },
      via: isOwn
        ? [
            { x: out, y },
            { x: out, y: endY },
          ]
        : [],
      start: arrowOf(message.start, NO_ARROW),
      end: arrowOf(message.end, NO_ARROW),
      look: { ...line.look, dash: message.isDashed ? [3, 3] : [] },
    };
  };

  const above = script.players.some(({ figure }) => figure !== undefined)
    ? FIGURE.height + FIGURE.below
    : 0;
  const companyOf = ({ label, fill, players }: Company): Shape[] => {
    const boxes = players.flatMap((id) => lifelines.get(id)?.box ?? []);
    if (boxes.length === 0) return [];
    const left = Math.min(...boxes.map(({ x }) => x)) - AROUND;
    const right = Math.max(...boxes.map(({ x, width }) => x + width)) + AROUND;
    const top = -above - NAME;
    const bottom = Math.max(...boxes.map(({ y, height }) => y + height)) + AROUND;
    const box = { x: left, y: top, width: right - left, height: bottom - top };
    const shape = newShape('rectangle', layer, box);
    return [
      dressed(shape, label, {
        look: { ...shape.look, fill, stroke: '#999999' },
        text: { valign: 'top', bold: true },
      }),
    ];
  };
  const framed = frames.map((frame) => frameOf(frame, layer, paper));
  const written = notes.map(({ note, box }) => {
    const shape = newShape('rectangle', layer, box);
    return dressed(shape, note.label, {
      look: { ...shape.look, fill: '#fff9c4' },
      text: { size: SMALL, wraps: false },
    });
  });
  const things = [
    ...script.companies.flatMap(companyOf),
    ...framed.flatMap(({ shapes }) => shapes),
    ...stand,
    ...works.values(),
    ...framed.flatMap(({ said }) => said),
    ...sent.map(messageOf),
    ...written,
  ];
  // The figures stand on the lifelines, above their boxes
  return fromCorner(things, layer);
}
