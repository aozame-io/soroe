/** Follows one pointer from where it went down until it comes up. */
import type { Point } from './boxes';

/** How far the pointer goes before a press is a drag. */
const SLACK = 4;
/** How long a finger rests before it has lifted what is under it, in milliseconds. */
const HOLD = 400;

export type Press = Point & {
  /** Which pointer: another finger moves nothing. Left out, any. */
  id?: number | undefined;
};

/**
 * Waits for a finger that went down to rest: then it has lifted what is under it, and `lift` is
 * called. A finger that moves first, or goes up, scrolls or presses as usual. Returns what stops
 * the wait.
 */
export function afterHold(start: Point, lift: () => void): () => void {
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

const at = (e: PointerEvent): Point => ({ x: e.clientX, y: e.clientY });

export type Follow = {
  move: (at: Point) => void;
  /** It was let go after a drag. `stop` is called after. */
  drop: (at: Point) => void;
  /** It is over, however it ended. */
  stop: () => void;
};

/**
 * On the window, because what was pressed may be drawn again under the pointer. Escape ends it, and
 * so does a browser that takes the pointer away. With `lifted`, it is a drag from the start. Returns
 * what stops it.
 */
export function follow(start: Press, on: Follow, lifted = false): () => void {
  let isDrag = lifted;
  let isPressed = false;
  const isOther = (e: PointerEvent): boolean => start.id !== undefined && e.pointerId !== start.id;
  const move = (e: PointerEvent): void => {
    if (isOther(e)) return;
    // Let go outside of the window, where nobody could tell
    if (isPressed && e.buttons === 0) {
      stop();
      return;
    }
    // Not every test says which button is down
    isPressed = e.pointerType === 'mouse' && e.buttons > 0;
    isDrag ||= Math.abs(e.clientY - start.y) > SLACK || Math.abs(e.clientX - start.x) > SLACK;
    if (isDrag) on.move(at(e));
  };
  const up = (e: PointerEvent): void => {
    if (isOther(e)) return;
    if (isDrag) on.drop(at(e));
    stop();
  };
  const cancel = (e: PointerEvent): void => {
    if (!isOther(e)) stop();
  };
  const key = (e: KeyboardEvent): void => {
    if (!isDrag || e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    stop();
  };
  function stop(): void {
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    removeEventListener('keydown', key, true);
    on.stop();
  }
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);
  addEventListener('keydown', key, true);
  return stop;
}
