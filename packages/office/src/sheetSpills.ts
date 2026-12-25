/** Texts that go on over the empty cells beside them. */
import type { CellLook } from './cellStyles';
import type { Cell } from './sheet';
import type { Merge } from './sheetPlaces';
import { textWidth } from './sheetSizes';

/** More long texts than this, among those with room beside them, stay in their own cells. */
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
  let tries = 0;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every cell of the sheet, and gives up after `MOST_SPILLS`
  for (const [row, cells] of rows) {
    // oxlint-disable-next-line no-restricted-syntax -- as above
    for (const [column, { value, look: number }] of cells) {
      const look = looks[number];
      if (typeof value !== 'string' || look?.wrap === true) continue;
      if (!['general', 'left', undefined].includes(look?.align)) continue;
      let [room, end] = [width(column), column + 1];
      // Most texts have a neighbor or fit: they are not measured, or not held against the merged cells
      if (end >= columns || cells.has(end)) continue;
      const need = textWidth(value.slice(0, 500), look) + 8;
      if (need <= room) continue;
      tries += 1;
      if (tries > MOST_SPILLS) return spills;
      const areas = merges.filter(
        (area) =>
          area.row <= row && row < area.row + area.rows && column < area.column + area.columns,
      );
      // The first merged cells from here on; at or before the text itself there is no room at all
      const stop = areas.reduce((first, area) => Math.min(first, area.column), columns);
      // oxlint-disable-next-line no-restricted-syntax -- goes on to the right until the text fits or something is in the way
      while (room < need && end < stop && !cells.has(end)) {
        room += width(end);
        end += 1;
      }
      if (end > column + 1) spills.push({ row, column, rows: 1, columns: end - column });
    }
  }
  return spills;
}
