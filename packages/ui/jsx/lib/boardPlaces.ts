/** Where the cards of a board are, and where a key or a pointer takes one of them. */
import { gapAt } from './reorder';

/** A column, and how many cards of it are before. */
export type Place = { column: string; index: number };

type Card = { id: string; column: string };

/** Where a card is now. */
export function placeOf(items: readonly Card[], id: string): Place | undefined {
  const card = items.find((item) => item.id === id);
  if (card === undefined) return undefined;
  const before = items.slice(0, items.indexOf(card));
  return {
    column: card.column,
    index: before.filter(({ column }) => column === card.column).length,
  };
}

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

/**
 * Where a key takes a card: up and down in its column, Home and End to its ends, left and right to
 * the column beside it, as far down as it was or to its end. Undefined where there is nowhere to go.
 */
export function placeForKey(
  key: string,
  from: Place,
  columns: readonly string[],
  count: (column: string) => number,
  rtl: boolean,
): Place | undefined {
  const { column, index } = from;
  const last = count(column) - 1;
  const aside = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[key];
  if (aside !== undefined) {
    const next = columns[columns.indexOf(column) + aside];
    if (next === undefined || !columns.includes(column)) return undefined;
    return { column: next, index: Math.min(index, count(next)) };
  }
  const to = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: last }[key];
  if (to === undefined || to === index || to < 0 || to > last) return undefined;
  return { column, index: to };
}

/** A column as it is drawn: its sides, and the middles of its cards. */
export type ColumnBox = { id: string; left: number; right: number; middles: readonly number[] };

/** The column a pointer is over, or the nearest one, and the gap between its cards. */
export function placeAt(boxes: readonly ColumnBox[], x: number, y: number): Place | undefined {
  const far = ({ left, right }: ColumnBox): number => Math.max(left - x, x - right, 0);
  const [box] = boxes.toSorted((a, b) => far(a) - far(b));
  return box === undefined ? undefined : { column: box.id, index: gapAt(box.middles, y) };
}

/**
 * The place to hand to `withCard` for a gap: in its own column the card leaves a hole, so the gaps
 * after it count one less.
 */
export function placeForGap(from: Place, gap: Place): Place {
  const isAfter = gap.column === from.column && gap.index > from.index;
  return isAfter ? { ...gap, index: gap.index - 1 } : gap;
}
