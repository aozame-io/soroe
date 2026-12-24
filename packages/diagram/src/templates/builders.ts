/** Drawings that no text tells: they are put together here, from shapes with places. */
import type { Box } from '../canvas/geometry';
import { tableOf } from '../editor/templates';
import { newLine, newShape } from '../file/fresh';
import {
  endAt,
  NO_ARROW,
  richOf,
  type Look,
  type Shape,
  type TextLook,
  type Thing,
} from '../model';
import { ROW, TABLE } from '../shapes/tables';
import type { Home } from '../written/things';

/** A soft color and the strong one that goes with it. */
type Color = readonly [fill: string, stroke: string];
const BLUE: Color = ['#d6e8fb', '#1f5fbf'];
const GREEN: Color = ['#d8f0dc', '#1e7a3c'];
const ORANGE: Color = ['#fdeccf', '#b45f06'];
const PURPLE: Color = ['#e6defa', '#6b3fc4'];
const RED: Color = ['#fadcdf', '#c0303d'];
const COLORS = [BLUE, GREEN, ORANGE, PURPLE] as const;
const colorAt = (i: number): Color => COLORS[i % COLORS.length] ?? BLUE;

type Style = { color?: Color | undefined; look?: Partial<Look>; text?: Partial<TextLook> };
function shapeIn(parent: string, form: string, box: Box, text: string, style: Style = {}): Shape {
  const { color, look, text: textLook } = style;
  const shape = newShape(form, parent, box);
  const colors = color === undefined ? {} : { fill: color[0], stroke: color[1] };
  return {
    ...shape,
    text: richOf(text),
    look: { ...shape.look, ...colors, ...look },
    textLook: { ...shape.textLook, ...textLook },
  };
}
const laneIn = (home: Home, box: Box, text: string, title: number, style: Style): Shape => {
  const lane = shapeIn(home.layer, 'swimlane', box, text, style);
  return { ...lane, params: { ...lane.params, startSize: title } };
};

const [STEP, LANE, HEAD] = [150, 120, 40];
/** Lanes above each other, with steps in them that follow each other. Each step has its lane and its column. */
export function lanesWith(
  names: readonly string[],
  places: readonly (readonly [lane: number, column: number, form: string])[],
  texts: readonly string[],
  home: Home,
): Thing[] {
  const { layer } = home;
  const width = HEAD + STEP * Math.max(...places.map(([, column]) => column + 1)) + 20;
  const lanes = names.map((name, i) =>
    laneIn(home, { x: 0, y: i * LANE, width, height: LANE }, name, HEAD, {
      color: colorAt(i),
      look: { body: '#ffffff' },
      text: { sideways: true },
    }),
  );
  const steps = places.map(([lane, column, form], i) => {
    const box = { x: HEAD + 20 + column * STEP, y: 35, width: 120, height: 50 };
    const look = { rounded: form === 'rectangle' };
    return shapeIn(lanes[lane]?.id ?? layer, form, box, texts[i] ?? '', { look });
  });
  const lines = steps.slice(1).map((step, i) => {
    const isUp = (places[i + 1]?.[0] ?? 0) < (places[i]?.[0] ?? 0);
    // Up into a step from below: on the way to its side the line would run along the edge of the lanes
    const [from, to] = isUp
      ? [
          { x: 1, y: 0.5 },
          { x: 0.5, y: 1 },
        ]
      : [];
    return newLine(layer, endAt(steps[i]?.id ?? '', from), endAt(step.id, to), 'orthogonal');
  });
  return [...lanes, ...steps, ...lines];
}

/** An idea in the middle, and what belongs to it on both sides. */
export function mindMap(
  root: string,
  branches: readonly string[],
  leaves: readonly string[],
  { layer }: Home,
): Thing[] {
  const middle = shapeIn(layer, 'ellipse', { x: 330, y: 105, width: 140, height: 70 }, root, {
    color: ['#fbf3c0', '#8a6d00'],
    text: { bold: true, size: 14 },
  });
  const joined = (from: Shape, to: Shape, isLeft: boolean, color: string): Thing => {
    const line = newLine(
      layer,
      endAt(from.id, { x: isLeft ? 0 : 1, y: 0.5 }),
      endAt(to.id, { x: isLeft ? 1 : 0, y: 0.5 }),
      'orthogonal',
    );
    return {
      ...line,
      curved: true,
      end: NO_ARROW,
      look: { ...line.look, stroke: color, strokeWidth: 2 },
    };
  };
  const parts = branches.flatMap((text, i): Thing[] => {
    const isLeft = i % 2 === 1;
    const color = colorAt(i);
    const y = i < 2 ? 40 : 200;
    const branch = shapeIn(
      layer,
      'rectangle',
      { x: isLeft ? 170 : 520, y, width: 110, height: 40 },
      text,
      { color, look: { rounded: true } },
    );
    const inner = leaves.flatMap((leaf, j): Thing[] => {
      const box = { x: isLeft ? 20 : 680, y: y - 25 + j * 50, width: 100, height: 40 };
      const look = { rounded: true, fill: '#ffffff', stroke: color[1] };
      const shape = shapeIn(layer, 'rectangle', box, leaf, { look });
      return [shape, joined(branch, shape, isLeft, color[1])];
    });
    return [branch, joined(middle, branch, isLeft, color[1]), ...inner];
  });
  return [middle, ...parts];
}

/** Columns with a title, and cards in them. */
export function boardWith(columns: readonly (readonly string[])[], home: Home): Thing[] {
  return columns.flatMap(([title = '', ...cards], i) => {
    const color = [RED, ORANGE, GREEN][i % 3];
    const box = { x: i * 200, y: 0, width: 180, height: 300 };
    const column = laneIn(home, box, title, 36, { color, look: { body: '#f7f8fa' } });
    const notes = cards.map((card, j) =>
      shapeIn(column.id, 'rectangle', { x: 15, y: 51 + j * 75, width: 150, height: 60 }, card, {
        look: { rounded: true, shadow: true },
      }),
    );
    return [column, ...notes];
  });
}

/** Dates along a line, with what happens then in turns above and below it. */
export function timeline(dates: readonly string[], texts: readonly string[], home: Home): Thing[] {
  const { layer } = home;
  const wide = 170;
  const axis = shapeIn(
    layer,
    'rectangle',
    { x: 0, y: 116, width: dates.length * wide, height: 8 },
    '',
    {
      look: { fill: '#5f6673', stroke: undefined, rounded: true },
    },
  );
  const points = dates.flatMap((date, i): Thing[] => {
    const color = colorAt(i);
    const isUp = i % 2 === 0;
    const x = i * wide + wide / 2;
    const dot = shapeIn(layer, 'ellipse', { x: x - 10, y: 110, width: 20, height: 20 }, '', {
      color,
    });
    const card = shapeIn(
      layer,
      'rectangle',
      { x: x - 65, y: isUp ? 20 : 170, width: 130, height: 50 },
      texts[i] ?? '',
      { color, look: { rounded: true } },
    );
    const name = shapeIn(
      layer,
      'text',
      { x: x - 50, y: isUp ? 134 : 80, width: 100, height: 26 },
      date,
      {
        text: { bold: true },
      },
    );
    const line = newLine(layer, endAt(card.id), endAt(dot.id), 'straight');
    return [dot, card, name, { ...line, end: NO_ARROW, look: { ...line.look, stroke: color[1] } }];
  });
  return [axis, ...points];
}

/** Four fields, two by two, each with a question to begin with. */
export function quarters(names: readonly string[], texts: readonly string[], home: Home): Thing[] {
  return names.flatMap((name, i) => {
    const box = { x: (i % 2) * 260, y: Math.floor(i / 2) * 180, width: 250, height: 170 };
    const color = [GREEN, RED, BLUE, ORANGE][i];
    const field = laneIn(home, box, name, 34, { color, look: { body: '#ffffff' } });
    const inner = { x: 10, y: 44, width: 230, height: 116 };
    const look = { align: 'left', valign: 'top', color: '#5f6673' } as const;
    return [field, shapeIn(field.id, 'text', inner, texts[i] ?? '', { text: look })];
  });
}

/** A table that has a title, names of columns and names of rows, and room to write in. */
export function comparedIn(
  title: string,
  columns: readonly string[],
  rows: readonly string[],
  { layer }: Home,
): Thing[] {
  const things = tableOf(title, {
    rows: rows.length + 1,
    columns: columns.length + 1,
    cell: { width: 120, height: 40 },
    head: 36,
  });
  const names = [['', ...columns], ...rows.map((row) => [row])];
  let [row, cell] = [-1, 0];
  const written = (thing: Shape): Shape => {
    if (thing.shape === TABLE) {
      const look = { ...thing.look, fill: BLUE[0], stroke: BLUE[1] };
      return { ...thing, parent: layer, look, textLook: { ...thing.textLook, bold: true } };
    }
    if (thing.shape === ROW) {
      [row, cell] = [row + 1, 0];
      return thing;
    }
    const text = names[row]?.[cell] ?? '';
    const isName = row === 0 || cell === 0;
    cell += 1;
    const look = isName ? { ...thing.look, fill: '#eef5fd' } : thing.look;
    return { ...thing, text: richOf(text), look, textLook: { ...thing.textLook, bold: isName } };
  };
  return things.map((thing) => (thing.kind === 'shape' ? written(thing) : thing));
}
