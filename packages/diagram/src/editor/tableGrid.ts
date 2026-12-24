/**
 * Keeps tables in order: whatever an edit did to a cell, a row or the whole, afterwards all cells of a column are as
 * wide as each other, all of a row as high, and none lies beside its place.
 */
import { sameBox, type Box } from '../canvas/geometry';
import type { Page, Shape, Thing } from '../model';
import { familyOf, type Family } from '../shapes/place';
import {
  columnsOf,
  coveredIn,
  gridOf,
  isMerged,
  isTable,
  ownSize,
  spanOf,
  titlesOf,
  type Grid,
} from '../shapes/tables';

/** No row and no column gets smaller than this. */
const LEAST = 10;
const sum = (sizes: readonly number[]): number => sizes.reduce((all, size) => all + size, 0);

const isSame = (a: Grid, b: Grid): boolean =>
  a.table.box.width === b.table.box.width &&
  a.table.box.height === b.table.box.height &&
  a.table.params === b.table.params &&
  a.table.textLook === b.table.textLook &&
  a.rows.length === b.rows.length &&
  a.rows.every((row, i) => row === b.rows[i]) &&
  a.cells.every(
    (cells, i) =>
      cells.length === b.cells[i]?.length && cells.every((cell, j) => cell === b.cells[i]?.[j]),
  );

/** The new sizes along one axis: what was pulled at one cell is for all, and what at the table is shared out. */
function sized(
  before: readonly number[],
  pulled: ReadonlyMap<number, number>,
  room: number | undefined,
): number[] {
  const all = sum(before);
  const by = room === undefined || pulled.size > 0 || all <= 0 ? 1 : room / all;
  return before.map((size, i) => Math.max(LEAST, size * by + (pulled.get(i) ?? 0)));
}

const found = (into: Map<number, number>, at: number, by: number): void => {
  if (Math.abs(by) > 1e-6 && !into.has(at)) into.set(at, by);
};
/** How much larger the cells were made by hand, by their last column and row. */
function pulls(before: Family, grid: Grid): { x: Map<number, number>; y: Map<number, number> } {
  const x = new Map<number, number>();
  const y = new Map<number, number>();
  grid.rows.forEach((row, i) => {
    const was = before.byId.get(row.id);
    if (was?.kind === 'shape') found(y, i, row.box.height - was.box.height);
    grid.cells[i]?.forEach((cell, j) => {
      const old = before.byId.get(cell.id);
      if (old?.kind !== 'shape' || cell.hidden || old.hidden || old.params !== cell.params) return;
      const span = spanOf(cell);
      found(x, j + span.columns - 1, cell.box.width - old.box.width);
      found(y, i + span.rows - 1, cell.box.height - old.box.height);
    });
  });
  return { x, y };
}

/** A shape in another box; the same one when nothing is different. */
function put(shape: Shape, box: Box, own = shape.otherSize, hidden = shape.hidden): Shape {
  const isSameSize =
    own?.width === shape.otherSize?.width && own?.height === shape.otherSize?.height;
  return sameBox(shape.box, box) && isSameSize && hidden === shape.hidden
    ? shape
    : { ...shape, box, otherSize: own, hidden };
}

/** Every part of a table in its place, for these widths and heights. */
function laid(grid: Grid, widths: readonly number[], heights: readonly number[]): Shape[] {
  const { left, top, inRow } = titlesOf(grid);
  const covered = coveredIn(grid);
  const wide = inRow + sum(widths);
  const out = [
    put(grid.table, { ...grid.table.box, width: left + wide, height: top + sum(heights) }),
  ];
  let y = top;
  grid.rows.forEach((row, i) => {
    const height = heights[i] ?? LEAST;
    out.push(put(row, { x: left, y, width: wide, height }));
    y += height;
    let x = inRow;
    grid.cells[i]?.forEach((cell, j) => {
      const width = widths[j] ?? LEAST;
      const own = { width, height };
      const span = spanOf(cell);
      const isCovered = covered.has(cell);
      const box =
        isCovered || !isMerged(cell)
          ? { x, y: 0, ...own }
          : {
              x,
              y: 0,
              width: sum(widths.slice(j, j + span.columns)),
              height: sum(heights.slice(i, i + span.rows)),
            };
      const keeps = isCovered || isMerged(cell) || cell.otherSize !== undefined;
      out.push(put(cell, box, keeps ? own : undefined, isCovered || cell.hidden));
      x += width;
    });
  });
  return out;
}

const alone = (cell: Shape): boolean => !cell.hidden && !isMerged(cell);
/** How wide a column was. One that went to another place takes its width along. */
function widthBefore(before: Family, now: Grid, column: number): number {
  const cells = now.cells.flatMap((row) => row[column] ?? []);
  const known = cells.flatMap((cell) => {
    const old = before.byId.get(cell.id);
    return old?.kind === 'shape' ? [old] : [];
  });
  const model = known.find(alone) ?? known[0] ?? cells.find(alone) ?? cells[0];
  return model === undefined ? LEAST : ownSize(model).width;
}

function settledTable(before: Family, old: Grid, now: Grid): Shape[] {
  const { left, top, inRow } = titlesOf(now);
  const pulled = pulls(before, now);
  const columns = columnsOf(now);
  const sameRows = old.rows.length === now.rows.length;
  const was = old.table.box;
  const is = now.table.box;
  const widths = sized(
    Array.from({ length: columns }, (_, column) => widthBefore(before, now, column)),
    pulled.x,
    columnsOf(old) === columns && was.width !== is.width ? is.width - left - inRow : undefined,
  );
  const heights = sized(
    // A row that went to another place takes its height along
    now.rows.map((row) => {
      const own = before.byId.get(row.id);
      return own?.kind === 'shape' ? own.box.height : row.box.height;
    }),
    pulled.y,
    sameRows && was.height !== is.height ? is.height - top : undefined,
  );
  return laid(now, widths, heights);
}

/** The page after an edit, with the tables in order that the edit changed. */
export function tidied(before: Page, after: Page): Page {
  if (before === after || !after.things.some(isTable)) return after;
  const [was, now] = [familyOf(before.things), familyOf(after.things)];
  const changed = new Map<string, Thing>();
  for (const table of after.things) {
    if (!isTable(table)) continue;
    const old = was.byId.get(table.id);
    // One that is new came with all of its places
    if (!isTable(old)) continue;
    const [from, to] = [gridOf(was, old), gridOf(now, table)];
    if (to.rows.length === 0 || isSame(from, to)) continue;
    for (const shape of settledTable(was, from, to))
      if (shape !== now.byId.get(shape.id)) changed.set(shape.id, shape);
  }
  return changed.size === 0
    ? after
    : { ...after, things: after.things.map((thing) => changed.get(thing.id) ?? thing) };
}
