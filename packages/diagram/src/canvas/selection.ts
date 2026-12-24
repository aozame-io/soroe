/** Which things are chosen, by their ids, in the order they were chosen. */
export type Selection = readonly string[];

/** A press on a thing: it alone, or with Shift added to the others and taken away again. */
export function picked(selection: Selection, id: string, adds: boolean): Selection {
  if (!adds) return selection.length === 1 && selection[0] === id ? selection : [id];
  return selection.includes(id) ? selection.filter((other) => other !== id) : [...selection, id];
}

/** The things inside a frame that was drawn, with Shift beside those that were chosen before. */
export const framed = (before: Selection, inside: readonly string[], adds: boolean): Selection =>
  adds ? [...new Set([...before, ...inside])] : inside;

/** The next thing in the order of the sheet, or the one before; none after the last. */
export function neighbor(
  order: readonly string[],
  selection: Selection,
  by: 1 | -1,
): string | undefined {
  const last = selection.at(-1);
  if (last === undefined) return by === 1 ? order[0] : order.at(-1);
  const at = order.indexOf(last) + by;
  return at < 0 ? undefined : order[at];
}
