/** A handle that is dragged or moved with the keys, to change one number: a share, a width. */

export type Drag = {
  /** The number as it is now. */
  now: () => number;
  /** The number for a pointer, where the handle's parent has `box`. */
  at: (point: { x: number; y: number }, box: DOMRect, isRtl: boolean) => number;
  /** The number after a key, or undefined for a key that is not the handle's. */
  key: (key: string, isRtl: boolean) => number | undefined;
  /** Gets the new number, only when it differs. */
  tell: (value: number) => void;
};

/** Lets the handle be dragged and moved with the keys. Returns what takes the listeners away. */
export function holdDrag(handle: HTMLElement, drag: Drag): () => void {
  const isRtl = (): boolean => getComputedStyle(handle).direction === 'rtl';
  const change = (next: number): void => {
    if (next !== drag.now()) drag.tell(next);
  };
  let dragging: number | undefined;
  const onMove = (e: PointerEvent): void => {
    const box = handle.parentElement?.getBoundingClientRect();
    if (e.pointerId !== dragging || box === undefined) return;
    change(drag.at({ x: e.clientX, y: e.clientY }, box, isRtl()));
  };
  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    // Not a selection of the text beside it
    e.preventDefault();
    dragging = e.pointerId;
    handle.setPointerCapture(e.pointerId);
    handle.focus();
  };
  const onUp = (e: PointerEvent): void => {
    if (e.pointerId === dragging) dragging = undefined;
  };
  const onKey = (e: KeyboardEvent): void => {
    const next = drag.key(e.key, isRtl());
    if (next === undefined) return;
    // Not also a scroll of the page
    e.preventDefault();
    change(next);
  };
  handle.addEventListener('pointerdown', onDown);
  handle.addEventListener('pointermove', onMove);
  handle.addEventListener('pointerup', onUp);
  handle.addEventListener('pointercancel', onUp);
  handle.addEventListener('keydown', onKey);
  return () => {
    handle.removeEventListener('pointerdown', onDown);
    handle.removeEventListener('pointermove', onMove);
    handle.removeEventListener('pointerup', onUp);
    handle.removeEventListener('pointercancel', onUp);
    handle.removeEventListener('keydown', onKey);
  };
}
