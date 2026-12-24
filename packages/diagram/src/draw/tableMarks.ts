/**
 * Tables as they are drawn. Each cell draws all lines around it over its own color: then the color of the next one,
 * which is painted later, hides none of them.
 */
import { mark, type Mark } from '../canvas/marks';
import { box, type Params } from '../shapes/form';
import { laneRadius, ON_SIDE, paramsOf, titleOf } from '../shapes/lanes';
import { open, pathText, type Path } from '../shapes/path';
import type { Edge, Placed } from '../shapes/place';
import { CELL, CELL_LINES, isTable, ROW } from '../shapes/tables';
import { bodyPath, outlineOf, titlePath } from './laneMarks';

export type TablePaint = {
  readonly fill: string;
  readonly live: boolean;
  readonly pen: (edge: Edge) => Mark['attrs'];
};

const lineAs = (path: Path, edge: Edge, pen: TablePaint['pen']): Mark =>
  mark('path', {
    d: pathText(path),
    fill: 'none',
    ...pen(edge),
    // Without this two lines that meet leave out the corner between them
    'stroke-linecap': edge.dash.length === 0 ? 'square' : undefined,
    'pointer-events': 'none',
  });

/** The line between a title and the rest. */
const belowTitle = (w: number, h: number, title: number, params: Params): Path =>
  params[ON_SIDE] === 1 ? open([title, 0], [title, h]) : open([0, title], [w, title]);

/** The lines around a cell and below its title. */
function cellLines({ shape, box: { width: w, height: h }, edges }: Placed, { pen }: TablePaint) {
  const params = paramsOf(shape);
  const title = shape.shape === CELL ? 0 : titleOf(w, h, params);
  const below = belowTitle(w, h, title, params);
  const lines: [Path, Edge | undefined][] = [
    [below, title > 0 ? edges?.title : undefined],
    [open([0, 0], [w, 0]), edges?.top],
    [open([w, 0], [w, h]), edges?.right],
    [open([0, h], [w, h]), edges?.bottom],
    [open([0, 0], [0, h]), edges?.left],
  ];
  return lines.flatMap(([path, edge]) =>
    edge?.stroke === undefined ? [] : [lineAs(path, edge, pen)],
  );
}

export function tableMarks(placed: Placed, paint: TablePaint): Mark[] {
  const { shape, box: place } = placed;
  const { width, height } = place;
  const { fill, live, pen } = paint;
  const params = paramsOf(shape);
  const radius = isTable(shape) && shape.look.rounded ? laneRadius(width, height, params) : 0;
  const whole = pathText(outlineOf(width, height, radius));
  const title = titleOf(width, height, params);
  /** A cell is one place, and so is a row without a title. */
  const isWhole = shape.shape === CELL || (shape.shape === ROW && title === 0);
  const titled = title > 0 ? titlePath(width, height, params, radius) : undefined;
  const { body } = shape.look;
  const filled = isWhole ? whole : titled === undefined ? undefined : pathText(titled);
  const marks: Mark[] = [
    ...(body === undefined
      ? []
      : [
          mark('path', {
            d: pathText(bodyPath(width, height, params, radius)),
            fill: body,
            'pointer-events': live ? 'none' : undefined,
          }),
        ]),
    ...(filled === undefined
      ? []
      : [mark('path', { d: filled, fill, 'pointer-events': live ? 'all' : undefined })]),
  ];
  if (shape.shape === ROW) {
    const edge = placed.edges?.title;
    if (titled === undefined || edge?.stroke === undefined) return marks;
    // What is above has drawn the upper side; with the title on the side only that one meets it
    const isOpen = params[ON_SIDE] === 1 && placed.edges?.top === undefined;
    const sides = open([0, 0], [0, height], [title, height], [title, 0]);
    return [...marks, lineAs(isOpen ? sides : titled, edge, pen)];
  }
  if (!isTable(shape)) return [...marks, ...cellLines(placed, paint)];
  if (shape.look.stroke === undefined) return marks;
  const drawsAll = params[CELL_LINES] !== 1 || shape.look.rounded;
  if (drawsAll)
    return [
      ...marks,
      lineAs(outlineOf(width, height, radius), shape.look, pen),
      ...(title > 0 ? [lineAs(belowTitle(width, height, title, params), shape.look, pen)] : []),
    ];
  if (titled === undefined) return marks;
  const head = params[ON_SIDE] === 1 ? box(title, height) : box(width, title);
  return [...marks, lineAs(head, shape.look, pen)];
}
