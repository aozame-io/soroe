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

/** How long a finger rests before it has lifted what is under it, in milliseconds. */
const HOLD = 400;

/**
 * Waits for a finger that went down to rest: then it has lifted what is under it, and `lift` is
 * called. A finger that moves first, or goes up, scrolls or presses as usual. Returns what stops
 * the wait.
 */
export function afterHold(start: { x: number; y: number }, lift: () => void): () => void {
  const stop = (): void => {
    clearTimeout(timer);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', stop);
    removeEventListener('pointercancel', stop);
  };
  const move = (e: PointerEvent): void => {
    if (Math.max(Math.abs(e.clientX - start.x), Math.abs(e.clientY - start.y)) > SLACK) stop();
  };
  const timer = setTimeout(() => {
    stop();
    lift();
  }, HOLD);
  addEventListener('pointermove', move);
  addEventListener('pointerup', stop);
  addEventListener('pointercancel', stop);
  return stop;
}

/**
 * Follows a pointer that went down on a handle, until it comes up. On the window, because the rows
 * may be drawn again under it. Returns what stops it. With `startX`, a move to the side is a drag
 * too: for cards that go from one column to another.
 */
export function followDrag(
  startY: number,
  on: {
    move: (y: number, x: number) => void;
    drop: (y: number, x: number) => void;
    stop: () => void;
  },
  startX?: number,
): () => void {
  let isDrag = false;
  const move = (e: PointerEvent): void => {
    const aside = startX === undefined ? 0 : Math.abs(e.clientX - startX);
    isDrag ||= Math.max(Math.abs(e.clientY - startY), aside) > SLACK;
    if (isDrag) on.move(e.clientY, e.clientX);
  };
  const stop = (): void => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', stop);
    removeEventListener('keydown', key, true);
    on.stop();
  };
  const up = (e: PointerEvent): void => {
    if (isDrag) on.drop(e.clientY, e.clientX);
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
