/**
 * Tables: a shape with its rows in it, and in those the cells, as `.drawio` files have them. They are things like all
 * others, and where they lie in each other says what they are.
 */
import type { Shape, Thing } from '../model';
import { hasSideTitle, paramsOf, titleOf } from './lanes';
import type { Family } from './place';

export const TABLE = 'table';
export const ROW = 'tableRow';
export const CELL = 'partialRectangle';
/** A number of a table: its cells draw all lines. In older files the table draws them, and a cell only adds to that. */
export const CELL_LINES = 'cellLines';

export const isTable = (thing: Thing | undefined): thing is Shape =>
  thing?.kind === 'shape' && thing.shape === TABLE;

/** How many rows and columns a cell reaches over. */
type Span = { readonly rows: number; readonly columns: number };
export type Grid = {
  readonly table: Shape;
  readonly rows: readonly Shape[];
  /** The cells of each row. Those that another one covers are there too, and hidden. */
  readonly cells: readonly (readonly Shape[])[];
};
/** Where something is in a table. A row itself has no column. */
export type Spot = {
  readonly grid: Grid;
  readonly row: number;
  readonly column: number | undefined;
};

const shapesIn = (family: Family, id: string): Shape[] =>
  (family.within.get(id) ?? []).filter((thing): thing is Shape => thing.kind === 'shape');

const grids = new WeakMap<Family, Map<string, Grid>>();
export function gridOf(family: Family, table: Shape): Grid {
  const known = grids.get(family) ?? new Map<string, Grid>();
  grids.set(family, known);
  const found = known.get(table.id);
  if (found !== undefined) return found;
  const rows = shapesIn(family, table.id).filter((shape) => shape.shape === ROW);
  const grid = { table, rows, cells: rows.map((row) => shapesIn(family, row.id)) };
  known.set(table.id, grid);
  return grid;
}

/** Where a row or a cell is; nothing for what is none. */
export function spotOf(family: Family, thing: Thing | undefined): Spot | undefined {
  if (thing?.kind !== 'shape' || thing.placed !== undefined) return undefined;
  const parent = family.byId.get(thing.parent ?? '');
  if (thing.shape === ROW)
    return isTable(parent)
      ? { grid: gridOf(family, parent), row: rowAt(family, parent, thing), column: undefined }
      : undefined;
  if (parent?.kind !== 'shape' || parent.shape !== ROW) return undefined;
  const table = family.byId.get(parent.parent ?? '');
  if (!isTable(table)) return undefined;
  const grid = gridOf(family, table);
  const row = rowAt(family, table, parent);
  return { grid, row, column: grid.cells[row]?.indexOf(thing) };
}
const rowAt = (family: Family, table: Shape, row: Shape): number =>
  gridOf(family, table).rows.indexOf(row);

export const spanOf = ({ params }: Shape): Span => ({
  rows: Math.max(1, Math.round(params['rowspan'] ?? 1)),
  columns: Math.max(1, Math.round(params['colspan'] ?? 1)),
});
export function isMerged(cell: Shape): boolean {
  const { rows, columns } = spanOf(cell);
  return rows > 1 || columns > 1;
}

export const cellAt = ({ cells }: Grid, row: number, column: number): Shape | undefined =>
  cells[row]?.[column];
export const columnsOf = ({ cells }: Grid): number =>
  Math.max(0, ...cells.map((row) => row.length));

type Owners = ReadonlyMap<Shape, readonly [row: number, column: number]>;
const owners = new WeakMap<Grid, Owners>();
/** The cells that lie under a merged one, each with the place of that. */
export function coveredIn(grid: Grid): Owners {
  const known = owners.get(grid);
  if (known !== undefined) return known;
  const covered = new Map<Shape, readonly [number, number]>();
  grid.cells.forEach((cells, row) => {
    cells.forEach((cell, column) => {
      if (!isMerged(cell) || covered.has(cell)) return;
      const span = spanOf(cell);
      for (let r = row; r < Math.min(grid.rows.length, row + span.rows); r += 1)
        for (let c = column; c < Math.min(cells.length, column + span.columns); c += 1) {
          const under = cellAt(grid, r, c);
          if (under !== undefined && under !== cell) covered.set(under, [row, column]);
        }
    });
  });
  owners.set(grid, covered);
  return covered;
}

/** The width and height that a cell has alone, also while it is merged or lies under another. */
export const ownSize = (cell: Shape): { width: number; height: number } =>
  cell.hidden || isMerged(cell) ? (cell.otherSize ?? cell.box) : cell.box;

/** What the titles take: of the table on top or on the left, and of the rows on their left. */
export function titlesOf({ table, rows }: Grid): { left: number; top: number; inRow: number } {
  const own = titleOf(table.box.width, table.box.height, paramsOf(table));
  const inRow = Math.max(
    0,
    ...rows
      .filter(hasSideTitle)
      .map((row) => titleOf(row.box.width, row.box.height, paramsOf(row))),
  );
  return hasSideTitle(table) ? { left: own, top: 0, inRow } : { left: 0, top: own, inRow };
}
