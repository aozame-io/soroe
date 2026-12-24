/** The rows of a diff in the places they are drawn in: one below the other, or in pairs. */
import { keyOfRow } from './diffKeys';
import { pairsOf } from './diffPairs';
import { runsOf, type Row } from './diffRows';
import { PART } from './lines';

/** What stands in one place: a line, or the two lines beside each other. */
export type Slot = {
  before?: Row | undefined;
  after?: Row | undefined;
  /** The rows that begin a run of changes: before these a screen reader hears what the lines are. */
  firsts: readonly (Row | undefined)[];
};

export const isSame = (row: Row): boolean => row.before !== undefined && row.after !== undefined;

/** Rows in the order they are drawn. In one column each has a place of its own. */
function slotsOf(rows: readonly Row[], isSplit: boolean): Slot[] {
  // oxlint-disable-next-line oxc/no-map-spread -- the arrays are new here: nothing is copied that somebody keeps
  return runsOf(rows).flatMap(({ same, removed, added }): Slot[] => {
    if (same !== undefined) return [{ before: same, after: same, firsts: [] }];
    const firsts = [removed[0], added[0]];
    if (isSplit)
      return pairsOf(removed, added).map(([before, after]) => ({
        before,
        after,
        firsts,
      }));
    return [
      ...removed.map((before) => ({ before, firsts })),
      ...added.map((after) => ({ after, firsts })),
    ];
  });
}

export type Part = { id: string; slots: readonly Slot[] };

/** The rows in parts, so that a long diff is drawn a part at a time. */
export const partsOf = (rows: readonly Row[], block: number, isSplit: boolean): Part[] => {
  const slots = slotsOf(rows, isSplit);
  return Array.from({ length: Math.ceil(slots.length / PART) }, (_, at) => ({
    id: `${block}.${at}`,
    slots: slots.slice(at * PART, (at + 1) * PART),
  }));
};

/** Whether one of these lines has to be drawn. */
export const hasAny = (rows: readonly Row[], at: number, wanted: ReadonlySet<string>): boolean =>
  rows.some((row) => wanted.has(keyOfRow(at, row)));
export const hasSlot = (
  { before, after }: Slot,
  at: number,
  wanted: ReadonlySet<string>,
): boolean =>
  hasAny(
    [before, after].filter((row) => row !== undefined),
    at,
    wanted,
  );
