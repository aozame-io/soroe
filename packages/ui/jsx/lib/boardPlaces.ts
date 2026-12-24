/** The cards of a board after one of them moved. */

/** A column, and how many of its other cards are before. */
export type Place = { column: string; index: number };

type Card = { id: string; column: string };

/**
 * The cards with one of them at another place. The cards of the other columns keep their order, and
 * the one that moved stands right before the card it pushed down.
 */
export function withCard<T extends Card>(items: readonly T[], id: string, to: Place): T[] {
  const card = items.find((item) => item.id === id);
  if (card === undefined) return [...items];
  const others = items.filter((item) => item !== card);
  const column = others.filter((item) => item.column === to.column);
  const next = column[Math.max(to.index, 0)];
  const last = column.at(-1);
  let at = others.length;
  if (next !== undefined) at = others.indexOf(next);
  else if (last !== undefined) at = others.indexOf(last) + 1;
  return [...others.slice(0, at), { ...card, column: to.column }, ...others.slice(at)];
}
