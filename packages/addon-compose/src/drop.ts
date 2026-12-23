/** Where a part goes when it is dropped among others. Plain numbers, apart from the page. */
export type Box = { left: number; top: number; right: number; bottom: number };
export type Flow = { sideBySide: boolean; rtl?: boolean };

const middle = (from: number, to: number): number => (from + to) / 2;

/** The number of boxes that the pointer has passed, in reading order. */
export function indexAt(
  boxes: readonly Box[],
  { x, y }: { x: number; y: number },
  { sideBySide, rtl = false }: Flow,
): number {
  const index = boxes.findIndex((box) => {
    if (!sideBySide) return y < middle(box.top, box.bottom);
    if (y > box.bottom) return false;
    const center = middle(box.left, box.right);
    return y < box.top || (rtl ? x > center : x < center);
  });
  return index === -1 ? boxes.length : index;
}

/** Whether the boxes stand next to each other; `undefined` when there are too few to say. */
export function standSideBySide([first, second]: readonly Box[]): boolean | undefined {
  if (first === undefined || second === undefined) return undefined;
  return second.top < first.bottom && first.top < second.bottom;
}

const THICK = 3;
const APART = 4;

/** The line that shows the place, next to the box it goes before (or after the last one). */
export function lineAt(
  boxes: readonly Box[],
  index: number,
  holder: Box,
  { sideBySide, rtl = false }: Flow,
): Box {
  const next = boxes[index];
  const near = next ?? boxes.at(-1);
  if (near === undefined) return { ...holder, bottom: holder.top + THICK };
  if (sideBySide) {
    const atLeft = (next !== undefined) !== rtl;
    const left = atLeft ? near.left - APART - THICK : near.right + APART;
    return { left, right: left + THICK, top: near.top, bottom: near.bottom };
  }
  const top = next === undefined ? near.bottom + APART : near.top - APART - THICK;
  return { left: holder.left, right: holder.right, top, bottom: top + THICK };
}
