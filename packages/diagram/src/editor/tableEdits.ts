/** Edits of tables: more and fewer rows and columns, others in their place, and cells made one. */
import { newId, type Page, type Shape, type Thing } from '../model';
import { familyOf, type Family } from '../shapes/place';
import {
  cellAt,
  columnsOf,
  gridOf,
  isMerged,
  isTable,
  spanOf,
  spotOf,
  type Grid,
} from '../shapes/tables';
import { patched, removed } from './edits';

export type TableAxis = 'row' | 'column';
/** The rows and columns from the first to the last chosen one. */
export type Part = {
  readonly grid: Grid;
  readonly row: readonly [from: number, to: number];
  readonly column: readonly [from: number, to: number];
};

export const byIds = (page: Page, shapes: Iterable<Shape>): Page => {
  const known = new Map(Array.from(shapes, (shape) => [shape.id, shape]));
  return patched(page, known.keys(), (thing) => known.get(thing.id) ?? thing);
};
export const withSpan = (cell: Shape, rows: number, columns: number): Shape => {
  const { rowspan: _, colspan: __, ...params } = cell.params;
  return {
    ...cell,
    params: {
      ...params,
      ...(rows > 1 ? { rowspan: rows } : {}),
      ...(columns > 1 ? { colspan: columns } : {}),
    },
  };
};

/** The part of a table that is chosen: all of it with the table itself. Nothing when things beside it are chosen too. */
export function partOf(page: Page, ids: readonly string[]): Part | undefined {
  const family = familyOf(page.things);
  const [first] = ids;
  const only = first === undefined || ids.length > 1 ? undefined : family.byId.get(first);
  if (isTable(only)) {
    const grid = gridOf(family, only);
    return { grid, row: [0, grid.rows.length - 1], column: [0, columnsOf(grid) - 1] };
  }
  const spots = ids.map((id) => ({
    thing: family.byId.get(id),
    spot: spotOf(family, family.byId.get(id)),
  }));
  const grid = spots[0]?.spot?.grid;
  if (grid === undefined || spots.some(({ spot }) => spot?.grid !== grid)) return undefined;
  const rows: number[] = [];
  const columns: number[] = [];
  for (const { thing, spot } of spots) {
    if (thing?.kind !== 'shape' || spot === undefined) continue;
    const span = spot.column === undefined ? { rows: 1, columns: columnsOf(grid) } : spanOf(thing);
    rows.push(spot.row, spot.row + span.rows - 1);
    columns.push(spot.column ?? 0, (spot.column ?? 0) + span.columns - 1);
  }
  return {
    grid,
    row: [Math.min(...rows), Math.min(grid.rows.length - 1, Math.max(...rows))],
    column: [Math.min(...columns), Math.min(columnsOf(grid) - 1, Math.max(...columns))],
  };
}

/** The visible cells of a part, by their ids. */
export const cellsIn = ({ grid, row, column }: Part): string[] =>
  grid.rows
    .slice(row[0], row[1] + 1)
    .flatMap((_, i) => (grid.cells[row[0] + i] ?? []).slice(column[0], column[1] + 1))
    .flatMap((cell) => (cell.hidden ? [] : [cell.id]));

/** An empty one that looks like another. */
const emptyLike = (cell: Shape, parent: string): Shape => ({
  ...withSpan(cell, 1, 1),
  id: newId(),
  parent,
  text: [],
  hidden: false,
  kept: undefined,
  box: { ...cell.box, ...cell.otherSize },
});

/** The things with new ones right before or after another in the list, which is their order in the table. */
function besides(
  page: Page,
  fresh: ReadonlyMap<string, readonly Thing[]>,
  isBefore: boolean,
): Page {
  return {
    ...page,
    things: page.things.flatMap((thing) => {
      const added = fresh.get(thing.id) ?? [];
      return isBefore ? [...added, thing] : [thing, ...added];
    }),
  };
}

/** Merged cells that a new or a lost line goes through reach over one more or one less. */
const stretched = (
  { cells, rows }: Grid,
  axis: TableAxis,
  goesThrough: (from: number, size: number) => boolean,
  by: 1 | -1,
): Shape[] =>
  rows.flatMap((_, row) =>
    (cells[row] ?? []).flatMap((cell, column) => {
      const span = spanOf(cell);
      const isRow = axis === 'row';
      if (!isMerged(cell) || !goesThrough(isRow ? row : column, isRow ? span.rows : span.columns))
        return [];
      return [withSpan(cell, span.rows + (isRow ? by : 0), span.columns + (isRow ? 0 : by))];
    }),
  );

/** A new row or column before the place `at`, which looks like the one beside it that is `like`. */
export function withLine(
  page: Page,
  { grid }: Pick<Part, 'grid'>,
  axis: TableAxis,
  at: number,
): Page {
  const isLast = at >= (axis === 'row' ? grid.rows.length : columnsOf(grid));
  const like = Math.max(0, isLast ? at - 1 : at);
  // A cell that begins before the new line and ends after it goes on through it
  const longer = stretched(grid, axis, (from, size) => from < at && from + size > at, 1);
  const next = byIds(page, longer);
  if (axis === 'column') {
    const fresh = new Map(
      grid.cells.flatMap((cells): [string, Shape[]][] => {
        const cell = cells[like] ?? cells.at(-1);
        return cell === undefined ? [] : [[cell.id, [emptyLike(cell, cell.parent ?? '')]]];
      }),
    );
    return besides(next, fresh, !isLast);
  }
  const model = grid.rows[like];
  if (model === undefined) return page;
  const row: Shape = { ...model, id: newId(), text: [], kept: undefined };
  const cells = (grid.cells[like] ?? []).map((cell) => emptyLike(cell, row.id));
  return besides(next, new Map([[model.id, [row, ...cells]]]), !isLast);
}

/** Without one row or column. A merged cell that began there goes on from the next one. */
function withoutLine(page: Page, table: string, axis: TableAxis, at: number): Page {
  const family = familyOf(page.things);
  const thing = family.byId.get(table);
  if (!isTable(thing)) return page;
  const grid = gridOf(family, thing);
  const isRow = axis === 'row';
  const shorter = stretched(grid, axis, (from, size) => from < at && from + size > at, -1);
  const cells = isRow ? (grid.cells[at] ?? []) : grid.cells.flatMap((row) => row[at] ?? []);
  const heirs = cells.flatMap((cell, i): Shape[] => {
    const span = spanOf(cell);
    if ((isRow ? span.rows : span.columns) < 2) return [];
    const heir = isRow ? cellAt(grid, at + 1, i) : cellAt(grid, rowOf(grid, cell), at + 1);
    if (heir === undefined) return [];
    const { text, look, textLook } = cell;
    const next = { ...heir, text, look, textLook, hidden: false };
    return [withSpan(next, span.rows - (isRow ? 1 : 0), span.columns - (isRow ? 0 : 1))];
  });
  const row = grid.rows[at];
  const gone = isRow ? (row === undefined ? [] : [row.id]) : cells.map((cell) => cell.id);
  return removed(byIds(page, [...shorter, ...heirs]), gone);
}
const rowOf = (grid: Grid, cell: Shape): number =>
  grid.cells.findIndex((cells) => cells.includes(cell));

/** Without the rows or columns of the part; with none left the table goes too. */
export function withoutLines(page: Page, part: Part, axis: TableAxis): Page {
  const { grid } = part;
  const [from, to] = part[axis];
  const count = axis === 'row' ? grid.rows.length : columnsOf(grid);
  if (to - from + 1 >= count) return removed(page, [grid.table.id]);
  let next = page;
  for (let at = to; at >= from; at -= 1) next = withoutLine(next, grid.table.id, axis, at);
  return next;
}

/** Whether no merged cell lies across the border before `at`. */
const isFree = ({ cells, rows }: Grid, axis: TableAxis, at: number): boolean =>
  rows.every((_, row) =>
    (cells[row] ?? []).every((cell, column) => {
      const span = spanOf(cell);
      const [from, size] = axis === 'row' ? [row, span.rows] : [column, span.columns];
      return from >= at || from + size <= at;
    }),
  );

/** The rows or columns of the part, one place on; the page as it is where they cannot go. */
export function movedLines(page: Page, part: Part, axis: TableAxis, by: 1 | -1): Page {
  const { grid } = part;
  const [from, to] = part[axis];
  const count = axis === 'row' ? grid.rows.length : columnsOf(grid);
  const other = by === 1 ? to + 1 : from - 1;
  if (other < 0 || other >= count) return page;
  // Between these borders everything changes places
  if (![from, to + 1, other, other + 1].every((at) => isFree(grid, axis, at))) return page;
  const lists = axis === 'row' ? [grid.rows] : grid.cells;
  const places = new Map<string, Thing>();
  for (const list of lists) {
    const mine = list.slice(from, to + 1);
    const next = list[other];
    if (next === undefined || mine.length === 0) continue;
    const now = by === 1 ? [...mine, next] : [next, ...mine];
    const then = by === 1 ? [next, ...mine] : [...mine, next];
    now.forEach((shape, i) => {
      const comes = then[i];
      if (comes !== undefined) places.set(shape.id, comes);
    });
  }
  return { ...page, things: page.things.map((thing) => places.get(thing.id) ?? thing) };
}

/** The ids with the table in place of its rows and cells: what moves, is copied or put in order goes as a whole. */
export function wholeTables(family: Family, ids: readonly string[]): string[] {
  const all = ids.map((id) => spotOf(family, family.byId.get(id))?.grid.table.id ?? id);
  return [...new Set(all)];
}

/** Takes things away; of cells and rows only their texts. */
export function cleared(page: Page, ids: readonly string[]): Page {
  const family = familyOf(page.things);
  const parts = ids.filter((id) => spotOf(family, family.byId.get(id)) !== undefined);
  const others = ids.filter((id) => !parts.includes(id));
  const empty = patched(page, parts, (thing) =>
    thing.text.length === 0 ? thing : { ...thing, text: [] },
  );
  return removed(empty, others);
}
