/** Cells of a table made one, and taken apart again. */
import type { Page, Shape } from '../model';
import { cellAt, columnsOf, coveredIn, isMerged, spanOf } from '../shapes/tables';
import { byIds, withSpan, type Part } from './tableEdits';

/** The part with all of every merged cell that reaches into it. */
export function wholePart(part: Part): Part {
  const { grid } = part;
  let { row, column } = part;
  const covered = coveredIn(grid);
  for (let isDone = false; !isDone;) {
    isDone = true;
    for (let r = row[0]; r <= row[1]; r += 1)
      for (let c = column[0]; c <= column[1]; c += 1) {
        const cell = cellAt(grid, r, c);
        if (cell === undefined) continue;
        const [top, left] = covered.get(cell) ?? [r, c];
        const span = spanOf(cellAt(grid, top, left) ?? cell);
        const rows = [Math.min(row[0], top), Math.max(row[1], top + span.rows - 1)] as const;
        const columns = [
          Math.min(column[0], left),
          Math.max(column[1], left + span.columns - 1),
        ] as const;
        if (
          rows[0] === row[0] &&
          rows[1] === row[1] &&
          columns[0] === column[0] &&
          columns[1] === column[1]
        )
          continue;
        [row, column] = [rows, columns];
        isDone = false;
      }
  }
  return {
    grid,
    row: [row[0], Math.min(row[1], grid.rows.length - 1)],
    column: [column[0], Math.min(column[1], columnsOf(grid) - 1)],
  };
}

/** The cells of the part as one. The texts of the others stay in the file, and come back when it is taken apart. */
export function merged(page: Page, part: Part): { page: Page; id: string } | undefined {
  const { grid, row, column } = wholePart(part);
  const first = cellAt(grid, row[0], column[0]);
  const [rows, columns] = [row[1] - row[0] + 1, column[1] - column[0] + 1];
  if (first === undefined || rows * columns < 2) return undefined;
  const all = grid.cells
    .slice(row[0], row[1] + 1)
    .flatMap((cells) => cells.slice(column[0], column[1] + 1));
  const single = all.map((cell) => (isMerged(cell) ? withSpan(cell, 1, 1) : cell));
  return {
    page: byIds(byIds(page, single), [withSpan(first, rows, columns)]),
    id: first.id,
  };
}

/** The merged cells of the part taken apart again. */
export function split(page: Page, part: Part): Page {
  const { grid, row, column } = wholePart(part);
  const covered = coveredIn(grid);
  const changed: Shape[] = [];
  for (let r = row[0]; r <= row[1]; r += 1)
    for (let c = column[0]; c <= column[1]; c += 1) {
      const cell = cellAt(grid, r, c);
      if (cell === undefined) continue;
      if (covered.has(cell)) changed.push({ ...cell, hidden: false });
      else if (isMerged(cell)) changed.push(withSpan(cell, 1, 1));
    }
  return byIds(page, changed);
}
