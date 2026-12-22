/** How many items are drawn past each edge, so that a quick scroll does not show a gap. */
const SPARE = 4;

/** The first item to draw, and the one after the last. */
export function visibleRange(list: {
  /** How far it is scrolled. Past an end when the browser lets it bounce. */
  top: number;
  height: number;
  itemHeight: number;
  count: number;
}): [number, number] {
  const { top, height, itemHeight, count } = list;
  // A list that got shorter may still be scrolled past its new end
  const start = Math.max(0, Math.min(top, count * itemHeight - height));
  return [
    Math.max(0, Math.floor(start / itemHeight) - SPARE),
    Math.min(count, Math.ceil((start + height) / itemHeight) + SPARE),
  ];
}
