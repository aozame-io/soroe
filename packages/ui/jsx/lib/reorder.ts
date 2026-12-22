/** The gap a pointer is at: how many rows have their middle above it. */
export const gapAt = (middles: readonly number[], y: number): number =>
  middles.filter((middle) => middle < y).length;

/** The items with one of them in another place. */
export function withMoved<T>(items: readonly T[], from: number, to: number): T[] {
  const others = items.filter((_, i) => i !== from);
  return [...others.slice(0, to), ...items.slice(from, from + 1), ...others.slice(to)];
}

/** How far the pointer goes before a press is a drag. */
const SLACK = 4;

/**
 * Follows a pointer that went down on a handle, until it comes up. On the window, because the rows
 * may be drawn again under it. Returns what stops it.
 */
export function followDrag(
  startY: number,
  on: { move: (y: number) => void; drop: (y: number) => void; stop: () => void },
): () => void {
  let isDrag = false;
  const move = (e: PointerEvent): void => {
    isDrag ||= Math.abs(e.clientY - startY) > SLACK;
    if (isDrag) on.move(e.clientY);
  };
  const stop = (): void => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', stop);
    removeEventListener('keydown', key, true);
    on.stop();
  };
  const up = (e: PointerEvent): void => {
    if (isDrag) on.drop(e.clientY);
    stop();
  };
  const key = (e: KeyboardEvent): void => {
    if (!isDrag || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    stop();
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', stop);
  addEventListener('keydown', key, true);
  return stop;
}
