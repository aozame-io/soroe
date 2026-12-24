/** The lines of a diff as places for comments: each is in one of the two texts of a file. */
import { keyIn, keyOfRow, type DiffPlace } from './diffKeys';
import type { FileDiff, Side } from './diffRows';
import { sheetOf, type Sheet } from './places';
import type { Ground } from './useNotes';

export function diffGround(
  diffs: readonly FileDiff[],
  name: string | undefined,
): Ground<DiffPlace> {
  const names = diffs.map((diff) => diff.name ?? name);
  const sheets = diffs.map(({ scraps }): Record<Side, Sheet> => ({
    before: sheetOf(scraps.filter(({ side }) => side === 'before')),
    after: sheetOf(scraps.filter(({ side }) => side === 'after')),
  }));
  /** The key of a line of either text → that of its row, and where the row stands. */
  const rows = new Map<string, { key: string; order: number }>();
  for (const [file, { blocks }] of diffs.entries())
    for (const block of blocks)
      for (const row of block.kind === 'gap' ? [] : block.rows) {
        const drawn = { key: keyOfRow(file, row), order: rows.size };
        for (const side of ['before', 'after'] as const) {
          const line = row[side];
          if (line !== undefined) rows.set(keyIn(file, side, line), drawn);
        }
      }
  const fileOf = (place: DiffPlace): number =>
    place.file === undefined ? 0 : names.indexOf(place.file);
  return {
    sheetOf: (place) => sheets[fileOf(place)]?.[place.side],
    keyOf: (place, line) => rows.get(keyIn(fileOf(place), place.side, line))?.key,
    placeOf: (key) => {
      const [at = '', side = '', line = ''] = key.split(' ');
      const file = names[Number(at)];
      return {
        side: side === 'before' ? 'before' : 'after',
        line: Number(line),
        ...(file === undefined ? {} : { file }),
      };
    },
    orderOf: (key) => rows.get(key)?.order ?? 0,
  };
}
