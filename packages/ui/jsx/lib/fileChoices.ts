/** Which files are chosen after a press or a key, and where the keys lead. */

/** How a press or a key chooses: only this one, this one too or no longer, or all up to it. */
export type Choosing = 'only' | 'toggle' | 'range';

export type Chosen = {
  selected: readonly string[];
  /** Where a range starts: the file that was chosen last without Shift. */
  anchor: string | undefined;
};

/** What Ctrl, Cmd and Shift make of a press. */
export function choosingOf(e: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }): Choosing {
  if (e.shiftKey) return 'range';
  return e.ctrlKey || e.metaKey ? 'toggle' : 'only';
}

/**
 * What is chosen after `id` was. `order` holds the ids as they are shown. A range takes the place of
 * what was chosen, from the anchor to `id` in the order shown; without an anchor in sight it is `id`.
 */
export function choose(
  order: readonly string[],
  { selected, anchor }: Chosen,
  id: string,
  how: Choosing,
): Chosen {
  if (how === 'toggle') {
    const others = selected.filter((other) => other !== id);
    return { selected: selected.includes(id) ? others : [...others, id], anchor: id };
  }
  const from = anchor === undefined ? -1 : order.indexOf(anchor);
  if (how === 'only' || from === -1) return { selected: [id], anchor: id };
  const to = order.indexOf(id);
  return { selected: order.slice(Math.min(from, to), Math.max(from, to) + 1), anchor };
}

/**
 * The place a key leads to among `count` files with `columns` beside each other. The ends stop it.
 * Down from the row before the last goes to the last file, also where the last row is shorter.
 */
export function placeForKey(
  key: string,
  at: number,
  { count, columns, rtl }: { count: number; columns: number; rtl: boolean },
): number | undefined {
  const last = count - 1;
  if (key === 'Home') return 0;
  if (key === 'End') return last;
  if (key === 'ArrowUp') return at >= columns ? at - columns : at;
  if (key === 'ArrowDown') {
    const isInLastRow = Math.floor(at / columns) === Math.floor(last / columns);
    return isInLastRow ? at : Math.min(at + columns, last);
  }
  if (columns === 1 || (key !== 'ArrowLeft' && key !== 'ArrowRight')) return undefined;
  const by = (key === 'ArrowRight') === rtl ? -1 : 1;
  return Math.min(Math.max(at + by, 0), last);
}
