/** What the buttons and keys do in a table. */
import type { Point } from '../canvas/geometry';
import type { Page } from '../model';
import {
  cellAt,
  columnsOf,
  coveredIn,
  isMerged,
  spanOf,
  spotOf,
  type Grid,
} from '../shapes/tables';
import type { Editor } from './editor';
import {
  cellsIn,
  movedLines,
  partOf,
  withLine,
  withoutLines,
  type Part,
  type TableAxis,
} from './tableEdits';
import { merged, split } from './tableMerge';

export type TableState = {
  readonly rows: number;
  readonly columns: number;
  /** Cells are chosen, and not the table as a whole. */
  readonly isPart: boolean;
  readonly canMerge: boolean;
  readonly canSplit: boolean;
  readonly canMove: (axis: TableAxis, by: 1 | -1) => boolean;
};

/** The next cell that is seen in a direction. */
function cellBeside(grid: Grid, id: string, { x, y }: Point): string | undefined {
  for (const [row, cells] of grid.cells.entries()) {
    const column = cells.findIndex((cell) => cell.id === id);
    const cell = cells[column];
    if (cell === undefined) continue;
    const span = spanOf(cell);
    const at = [
      y > 0 ? row + span.rows : row + y,
      x > 0 ? column + span.columns : column + x,
    ] as const;
    const next = cellAt(grid, ...at);
    if (next === undefined) return undefined;
    const [atRow, atColumn] = coveredIn(grid).get(next) ?? at;
    return cellAt(grid, atRow, atColumn)?.id;
  }
  return undefined;
}

/** The same part after an edit, or the table when that was chosen. */
function chosenAfter(page: Page, { grid, row, column }: Part, whole: boolean): string[] {
  if (whole) return [grid.table.id];
  const now = partOf(page, [grid.table.id]);
  return now === undefined ? [] : cellsIn({ grid: now.grid, row, column });
}
const countOf = ({ grid }: Part, axis: TableAxis): number =>
  axis === 'row' ? grid.rows.length : columnsOf(grid);

export function tableCommands(editor: Editor) {
  const part = (): Part | undefined => partOf(editor.page(), editor.selection());
  const isWhole = ({ grid }: Part): boolean => editor.selection().includes(grid.table.id);
  const change = (next: Page, after: Part, whole: boolean): void => {
    editor.edit(() => next, { select: chosenAfter(next, after, whole) });
  };
  /** Goes to one cell after another, row by row, over those that are covered. */
  const following = (id: string, by: 1 | -1): string | undefined => {
    const { family } = editor.scene();
    const grid = spotOf(family, family.byId.get(id))?.grid;
    const cells = grid?.cells.flat().filter((cell) => !cell.hidden) ?? [];
    const at = cells.findIndex((cell) => cell.id === id);
    return at === -1 ? undefined : cells[at + by]?.id;
  };

  return {
    /** The table that is chosen, or in which cells are chosen. */
    table(): TableState | undefined {
      const now = part();
      if (now === undefined) return undefined;
      const { grid } = now;
      const whole = isWhole(now);
      const ids = new Set(cellsIn(now));
      const chosen = grid.cells.flat().filter((cell) => ids.has(cell.id));
      const page = editor.page();
      return {
        rows: grid.rows.length,
        columns: columnsOf(grid),
        isPart: !whole,
        canMerge: !whole && chosen.length > 1,
        canSplit: chosen.some(isMerged),
        canMove: (axis, by) => !whole && movedLines(page, now, axis, by) !== page,
      };
    },
    /** A new row or column before or after the chosen cells; for the whole table at its end. */
    addLine(axis: TableAxis, isBefore = false): void {
      const now = part();
      if (now === undefined) return;
      const at = isBefore ? now[axis][0] : now[axis][1] + 1;
      const page = withLine(editor.page(), now, axis, at);
      change(page, { ...now, [axis]: [at, at] }, isWhole(now));
    },
    removeLines(axis: TableAxis): void {
      const now = part();
      if (now === undefined) return;
      const page = withoutLines(editor.page(), now, axis);
      const [from, to] = now[axis];
      const at = Math.max(0, Math.min(from, countOf(now, axis) - (to - from + 1) - 1));
      change(page, { ...now, [axis]: [at, at] }, isWhole(now));
    },
    moveLines(axis: TableAxis, by: 1 | -1): void {
      const now = part();
      if (now === undefined) return;
      const [from, to] = now[axis];
      const page = movedLines(editor.page(), now, axis, by);
      if (page !== editor.page()) change(page, { ...now, [axis]: [from + by, to + by] }, false);
    },
    /** As many rows or columns as this: more are put at the end, and the last ones go. */
    resizeTable(axis: TableAxis, count: number): void {
      const now = part();
      if (now === undefined) return;
      const { id } = now.grid.table;
      editor.edit(
        (page) => {
          let next = page;
          for (let i = countOf(now, axis); i < count; i += 1) {
            const all = partOf(next, [id]);
            if (all !== undefined) next = withLine(next, all, axis, i);
          }
          const all = partOf(next, [id]);
          const last = countOf(now, axis) - 1;
          return count > last || all === undefined || count < 1
            ? next
            : withoutLines(next, { ...all, [axis]: [count, last] }, axis);
        },
        { group: `${axis} ${id}` },
      );
    },
    mergeCells: (): void => {
      const now = part();
      const made = now === undefined ? undefined : merged(editor.page(), now);
      if (made !== undefined) editor.edit(() => made.page, { select: [made.id] });
    },
    splitCells: (): void => {
      const now = part();
      if (now !== undefined) change(split(editor.page(), now), now, isWhole(now));
    },
    /** All cells of the chosen rows or columns. */
    selectLines(axis: TableAxis): void {
      const now = part();
      if (now === undefined) return;
      const other = axis === 'row' ? 'column' : 'row';
      editor.select(cellsIn({ ...now, [other]: [0, countOf(now, other) - 1] }));
    },
    selectTable: (): void => {
      const now = part();
      if (now !== undefined) editor.select([now.grid.table.id]);
    },
    /** An arrow key goes to the next cell. `false` where no cell is chosen. */
    stepInTable(by: Point): boolean {
      const { family } = editor.scene();
      const last = editor.selection().at(-1);
      const spot = last === undefined ? undefined : spotOf(family, family.byId.get(last));
      if (last === undefined || spot === undefined) return false;
      const next = cellBeside(spot.grid, last, by);
      if (next !== undefined) editor.select([next]);
      return true;
    },
    /** Tab in a cell goes on in the next one, and after the last one in a new row. */
    typeNext(id: string, by: 1 | -1): void {
      const next = following(id, by);
      const { family } = editor.scene();
      const spot = spotOf(family, family.byId.get(id));
      if (spot?.column === undefined || (next === undefined && by === -1)) return;
      if (next !== undefined) {
        editor.select([next]);
        editor.set({ typing: next });
        return;
      }
      const page = withLine(editor.page(), spot, 'row', spot.grid.rows.length);
      const grid = partOf(page, [spot.grid.table.id])?.grid;
      const first = grid?.cells.at(-1)?.[0];
      if (first === undefined) return;
      editor.edit(() => page, { select: [first.id] });
      editor.set({ typing: first.id });
    },
  };
}
