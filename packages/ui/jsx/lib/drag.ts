/**
 * Follows one finger or the mouse from where it went down on an element until it is lifted. For what
 * can also be done with a button: nothing here knows keys.
 */

export type DragMove = {
  /** How far the pointer is from where it went down, in px. */
  dx: number;
  dy: number;
};

export type DragEnd = DragMove & {
  /** Its speed when it was lifted, in px per ms: positive to the right and down. */
  vx: number;
  vy: number;
  /** The browser took the pointer away, for scrolling or a system gesture. */
  cancelled: boolean;
};

export type DragHandlers = {
  /**
   * `false` does not take the pointer when it goes down: a press on a button or a link inside still
   * reaches it. Take it yourself with `setPointerCapture` once the pointer has moved far enough.
   */
  capture?: boolean;
  /** `false` leaves this pointer alone. */
  onStart?: (e: PointerEvent) => boolean | undefined;
  onMove: (move: DragMove, e: PointerEvent) => void;
  onEnd: (end: DragEnd) => void;
};

/** A flick counts by the last moves only: how it began says nothing about how it was let go. */
const SPEED_WINDOW = 100;

/**
 * Starts listening on the element; the function it returns stops it. The element needs
 * `touch-action: none`, or the one direction it leaves to the page, else the browser scrolls and
 * cancels the drag.
 */
export function followPointer(el: HTMLElement, handlers: DragHandlers): () => void {
  let id: number | undefined;
  let start = { x: 0, y: 0 };
  let trail: { x: number; y: number; t: number }[] = [];

  const offset = (e: PointerEvent): DragMove => ({
    dx: e.clientX - start.x,
    dy: e.clientY - start.y,
  });
  const onMove = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    trail = [...trail.filter((p) => e.timeStamp - p.t <= SPEED_WINDOW), point(e)];
    handlers.onMove(offset(e), e);
  };
  const finish = (e: PointerEvent, cancelled: boolean): void => {
    if (e.pointerId !== id) return;
    id = undefined;
    const [first] = trail;
    const last = point(e);
    const time = first === undefined ? 0 : last.t - first.t;
    handlers.onEnd({
      ...offset(e),
      vx: first === undefined || time <= 0 ? 0 : (last.x - first.x) / time,
      vy: first === undefined || time <= 0 ? 0 : (last.y - first.y) / time,
      cancelled,
    });
  };
  const onUp = (e: PointerEvent): void => finish(e, false);
  const onCancel = (e: PointerEvent): void => finish(e, true);
  const onDown = (e: PointerEvent): void => {
    // One pointer at a time, and only the main button of a mouse
    if (id !== undefined || e.button !== 0) return;
    if (handlers.onStart?.(e) === false) return;
    id = e.pointerId;
    start = { x: e.clientX, y: e.clientY };
    trail = [point(e)];
    // The moves keep coming when the pointer leaves the element. Not everywhere: a test page has none
    if (handlers.capture !== false && 'setPointerCapture' in el) el.setPointerCapture(e.pointerId);
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  return () => {
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', onUp);
    el.removeEventListener('pointercancel', onCancel);
  };
}

function point(e: PointerEvent): { x: number; y: number; t: number } {
  return { x: e.clientX, y: e.clientY, t: e.timeStamp };
}
