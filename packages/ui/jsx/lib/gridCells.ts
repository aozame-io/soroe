/** The cell the keys lead to in a grid, as a spreadsheet has it. */
export type CellAt = { row: number; column: number };

type Size = { rows: number; columns: number };

type Keys = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean };

const kept = (at: number, count: number): number => Math.min(Math.max(at, 0), count - 1);

/**
 * Arrows go to the cell beside, Home and End to the ends of the row, with Ctrl to the first and the
 * last cell of all, Page Up and Page Down ten rows on. Undefined for a key that is not the grid's.
 */
export function cellForKey(e: Keys, at: CellAt, size: Size, rtl: boolean): CellAt | undefined {
  const isAll = e.ctrlKey || e.metaKey;
  const aside = rtl ? -1 : 1;
  const by: Partial<Record<string, CellAt>> = {
    ArrowUp: { row: at.row - 1, column: at.column },
    ArrowDown: { row: at.row + 1, column: at.column },
    ArrowLeft: { row: at.row, column: at.column - aside },
    ArrowRight: { row: at.row, column: at.column + aside },
    Home: { row: isAll ? 0 : at.row, column: 0 },
    End: { row: isAll ? size.rows - 1 : at.row, column: size.columns - 1 },
    PageUp: { row: at.row - 10, column: at.column },
    PageDown: { row: at.row + 10, column: at.column },
  };
  const to = by[e.key];
  if (to === undefined || e.altKey || size.rows === 0 || size.columns === 0) return undefined;
  return { row: kept(to.row, size.rows), column: kept(to.column, size.columns) };
}

/** Whether a key writes a letter: it then starts the editing, with that letter. */
export const isTyped = (e: Keys): boolean =>
  // One sign, which may be two units long: `Enter` and `F2` are words
  /^.$/u.test(e.key) && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;

/** The cell after one that was edited: below after Enter, beside after Tab, where there is one. */
export function cellAfter(key: 'Enter' | 'Tab', back: boolean, at: CellAt, size: Size): CellAt {
  const by = back ? -1 : 1;
  return key === 'Enter'
    ? { row: kept(at.row + by, size.rows), column: at.column }
    : { row: at.row, column: kept(at.column + by, size.columns) };
}
