/** The commands that bring several things in order: lined up, in groups, locked. */
import type { Box } from '../canvas/geometry';
import type { Page, Thing } from '../model';
import { familyOf } from '../shapes/place';
import { topmost } from './copies';
import type { Editor } from './editor';
import { patched } from './edits';
import { grouped, isGroup, ungrouped } from './groups';
import { canBeLaidOut, laidOut, type LayoutName } from './layouts';
import { aligned, sameSize, spreadOut, type AlignTo, type Axis } from './lineUp';

const withLock = (page: Page, ids: Iterable<string>, locked: boolean): Page =>
  patched(page, ids, (thing): Thing => (thing.locked === locked ? thing : { ...thing, locked }));
/** Layers are locked and opened in their own list. */
const lockedIn = (page: Page): string[] =>
  page.things.flatMap((thing) => (thing.locked && thing.kind !== 'layer' ? [thing.id] : []));

export function arranging(editor: Editor) {
  /** The chosen shapes with their boxes: as they are seen, or before their turn. */
  const boxes = (turned: boolean): Map<string, Box> => {
    const { placed } = editor.scene();
    return new Map(
      topmost(editor.page(), editor.selection()).flatMap((id): [string, Box][] => {
        const box = turned ? editor.bounds([id]) : placed.get(id)?.box;
        return placed.has(id) && box !== undefined ? [[id, box]] : [];
      }),
    );
  };
  /** What a layout finds places for: the chosen ones, what lies in one chosen container, or all of the layer. */
  const forLayout = (): string[] => {
    const page = editor.page();
    const { byId, within } = familyOf(page.things);
    const chosen = topmost(page, editor.selection()).filter((id) => canBeLaidOut(byId.get(id)));
    if (chosen.length > 1) return chosen;
    const inside = within.get(chosen[0] ?? editor.layer()) ?? [];
    return inside.flatMap((thing) => (canBeLaidOut(thing) ? [thing.id] : []));
  };
  return {
    inLayout: (): number => forLayout().length,
    layOut(name: LayoutName): void {
      const { placed } = editor.scene();
      const seen = forLayout().flatMap((id): [string, Box][] => {
        const box = placed.has(id) ? editor.bounds([id]) : undefined;
        return box === undefined ? [] : [[id, box]];
      });
      editor.edit((page) => laidOut(page, new Map(seen), name));
    },
    /** How many shapes would be lined up. */
    inRow: (): number => boxes(true).size,
    align(to: AlignTo): void {
      editor.edit((page) => aligned(page, boxes(true), to));
    },
    spread(axis: Axis): void {
      editor.edit((page) => spreadOut(page, boxes(true), axis));
    },
    sameSize(axis: Axis): void {
      editor.edit((page) => sameSize(page, boxes(false), axis));
    },
    group(): void {
      const made = grouped(editor.page(), editor.selection(), editor.layer());
      if (made !== undefined) editor.edit(() => made.page, { select: made.ids });
    },
    ungroup(): void {
      const made = ungrouped(editor.page(), editor.selection());
      if (made !== undefined) editor.edit(() => made.page, { select: made.ids });
    },
    hasGroup: (): boolean => editor.chosen().some(isGroup),
    /** What is locked cannot be chosen, so it is not chosen any more. */
    lock(): void {
      const ids = editor.selection();
      editor.edit((page) => withLock(page, ids, true), { select: [] });
    },
    unlockAll(): void {
      editor.edit((page) => withLock(page, lockedIn(page), false));
    },
    hasLocked: (): boolean => lockedIn(editor.page()).length > 0,
  };
}
