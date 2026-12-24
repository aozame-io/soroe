/** Texts that go on over the empty cells beside them. */
import type { CellLook } from './cellStyles';
import type { Cell } from './sheet';
import type { Merge } from './sheetPlaces';
import { textWidth } from './sheetSizes';

const isIn = (areas: readonly Merge[], column: number): boolean =>
  areas.some((area) => area.column <= column && column < area.column + area.columns);

/** More long texts than this stay in their own cells. */
const MOST_SPILLS = 2000;

/**
 * A text that is wider than its cell goes on over the empty cells beside it, as in Excel, where the title of
 * a sheet often does. Those cells are given to it, as if they were merged.
 */
export function spillsOf(
  rows: ReadonlyMap<number, ReadonlyMap<number, Cell>>,
  merges: readonly Merge[],
  sizes: { looks: readonly CellLook[]; width: (column: number) => number; columns: number },
): Merge[] {
  const { looks, width, columns } = sizes;
  const spills: Merge[] = [];
  for (const [row, cells] of rows) {
    // Only the merged areas that reach into this row, and those only once a text asks for room
    let areas: Merge[] | undefined;
    for (const [column, { value, look: number }] of cells) {
      const look = looks[number];
      if (typeof value !== 'string' || look?.wrap === true) continue;
      if (!['general', 'left', undefined].includes(look?.align)) continue;
      const need = textWidth(value.slice(0, 500), look) + 8;
      let [room, end] = [width(column), column + 1];
      if (need <= room) continue;
      areas ??= merges.filter((area) => area.row <= row && row < area.row + area.rows);
      if (isIn(areas, column)) continue;
      while (room < need && end < columns && !cells.has(end) && !isIn(areas, end)) {
        room += width(end);
        end += 1;
      }
      if (end > column + 1) spills.push({ row, column, rows: 1, columns: end - column });
      if (spills.length >= MOST_SPILLS) return spills;
    }
  }
  return spills;
}
