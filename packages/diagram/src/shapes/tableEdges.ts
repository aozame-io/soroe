/**
 * The lines of a table, found for each cell. One between two cells belongs to both, and is drawn with the one that is
 * painted later: over the colors of the two.
 */
import type { Shape } from '../model';
import { paramsOf, titleOf } from './lanes';
import type { Edge, Edges, Family } from './place';
import {
  CELL,
  CELL_LINES,
  cellAt,
  coveredIn,
  spanOf,
  spotOf,
  type Grid,
  type Spot,
} from './tables';

type Side = Exclude<keyof Edges, 'title'>;
const OPPOSITE: Readonly<Record<Side, Side>> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};
/** The word for a color that is the one of the table. */
export const INHERIT = 'inherit';
const STANDARD = '#000000';

const hasSide = ({ params }: Shape, side: Side): boolean => params[side] !== 0;
const isFlat = (side: Side): boolean => side === 'top' || side === 'bottom';

const colorIn = (shape: Shape, row: Shape | undefined, table: Shape): string | undefined =>
  [shape, row, table].find((one) => one !== undefined && one.look.stroke !== INHERIT)?.look.stroke;

type Pen = Edge & { readonly isOwn: boolean };
function penOf(cell: Shape, row: Shape | undefined, table: Shape): Pen {
  const { stroke, strokeWidth, dash } = cell.look;
  const isOwn = stroke !== INHERIT && stroke !== STANDARD;
  return { stroke: colorIn(cell, row, table), strokeWidth, dash, isOwn };
}
/** Of two cells the one that says more draws the line between them; the later one when they say as much. */
function stronger(a: Pen, b: Pen): Pen {
  const [one, other] = [a, b].map(
    ({ isOwn, strokeWidth, dash }) =>
      (isOwn ? 1000 : 0) + strokeWidth + (dash.length > 0 ? 0.5 : 0),
  );
  return (one ?? 0) > (other ?? 0) ? a : b;
}

type Beside = { readonly cell: Shape; readonly row: Shape | undefined; readonly isLater: boolean };
/** The cell on a side of another, or the one that covers it. */
function beside(
  grid: Grid,
  row: number,
  column: number,
  cell: Shape,
  side: Side,
): Beside | undefined {
  const span = spanOf(cell);
  const r = side === 'top' ? row - 1 : side === 'bottom' ? row + span.rows : row;
  const c = side === 'left' ? column - 1 : side === 'right' ? column + span.columns : column;
  const found = cellAt(grid, r, c);
  const owner = found === undefined ? undefined : coveredIn(grid).get(found);
  const [atRow, atColumn] = owner ?? [r, c];
  const next = cellAt(grid, atRow, atColumn);
  if (next === undefined) return undefined;
  const isLater = atRow > row || (atRow === row && atColumn > column);
  return { cell: next, row: grid.rows[atRow], isLater };
}

/** The line around the title of the table or of a row, if it has one. */
function titleLine({ table }: Grid, shape: Shape): Edge | undefined {
  if (titleOf(shape.box.width, shape.box.height, paramsOf(shape)) === 0) return undefined;
  return shape === table ? table.look : penOf(shape, undefined, table);
}
/** Whether the edge of the table is there already, as the end of a title. */
function endsTitle(grid: Grid, side: Side, row: Shape | undefined, pen: Edge): boolean {
  const titled = side === 'top' ? grid.table : side === 'left' ? row : undefined;
  return titled !== undefined && sameEdge(titleLine(grid, titled), pen);
}

function edgeOn({ grid, row, column }: Spot, cell: Shape, side: Side): Edge | undefined {
  const { table, rows } = grid;
  const own = rows[row];
  const next = beside(grid, row, column ?? 0, cell, side);
  const byCells = table.params[CELL_LINES] === 1;
  // Painted once: a second time would make a thin line look thicker
  if (next?.isLater === true) return undefined;
  // The table draws its own edge, round at the corners
  if (next === undefined && (!byCells || table.look.rounded)) return undefined;
  const lines = table.params[isFlat(side) ? 'rowLines' : 'columnLines'] !== 0;
  const mine = penOf(cell, own, table);
  const other = next === undefined ? undefined : penOf(next.cell, next.row, table);
  const pen = other === undefined ? mine : stronger(other, mine);
  if (byCells) {
    if (next === undefined && endsTitle(grid, side, own, mine)) return undefined;
    const isOn = hasSide(cell, side) && (next === undefined || hasSide(next.cell, OPPOSITE[side]));
    return isOn && (lines || next === undefined) ? pen : undefined;
  }
  if (next === undefined) return undefined;
  if (lines) return pen.isOwn ? pen : table.look;
  const adds = [
    ...[cell, ...(isFlat(side) && own !== undefined ? [own] : [])].map((one) => hasSide(one, side)),
    ...[next.cell, ...(isFlat(side) && next.row !== undefined ? [next.row] : [])].map((one) =>
      hasSide(one, OPPOSITE[side]),
    ),
  ];
  return adds.some(Boolean) ? pen : undefined;
}

const around = (on: (side: Side) => Edge | undefined, title: Edge | undefined): Edges => ({
  top: on('top'),
  right: on('right'),
  bottom: on('bottom'),
  left: on('left'),
  title,
});

/** The lines of a cell or a row, or of a shape that is drawn as a cell; nothing for all others. */
export function edgesOf(family: Family, shape: Shape): Edges | undefined {
  const spot = spotOf(family, shape);
  if (spot === undefined)
    return shape.shape === CELL
      ? around((side) => (hasSide(shape, side) ? shape.look : undefined), undefined)
      : undefined;
  const { grid, row, column } = spot;
  if (column === undefined) {
    const pen = penOf(shape, undefined, grid.table);
    const over = titleLine(grid, grid.rows[row - 1] ?? grid.table);
    return around((side) => (side === 'top' && !sameEdge(pen, over) ? pen : undefined), pen);
  }
  return around((side) => edgeOn(spot, shape, side), penOf(shape, grid.rows[row], grid.table));
}

const sameEdge = (a: Edge | undefined, b: Edge | undefined): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.stroke === b.stroke &&
    a.strokeWidth === b.strokeWidth &&
    a.dash.join(' ') === b.dash.join(' '));
export const sameEdges = (a: Edges | undefined, b: Edges | undefined): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    sameEdge(a.top, b.top) &&
    sameEdge(a.right, b.right) &&
    sameEdge(a.bottom, b.bottom) &&
    sameEdge(a.left, b.left) &&
    sameEdge(a.title, b.title));
