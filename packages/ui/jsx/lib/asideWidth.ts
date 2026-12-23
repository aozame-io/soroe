/** How wide the part at the end of an `AppLayout` is: dragged at its edge, or moved with the keys. */

const STEP = 16;

export type AsideLimits = { min: number; max: number };

/** Never under the least, also where the most is less than that: a narrow window. */
export const widthWithin = (width: number, { min, max }: AsideLimits): number =>
  Math.max(min, Math.min(Math.round(width), max));

/**
 * The width for a pointer at `point`. The part ends at the far edge of the window, so it is as wide
 * as the pointer is away from that edge: the right one, or the left one where the text runs to the
 * left.
 */
export function widthAt(
  point: number,
  box: { left: number; right: number },
  limits: AsideLimits,
  isRtl: boolean,
): number {
  return widthWithin(isRtl ? point - box.left : box.right - point, limits);
}

/** The width after a key, or undefined for a key that is not the handle's. */
export function widthForKey(
  key: string,
  width: number,
  limits: AsideLimits,
  isRtl: boolean,
): number | undefined {
  // The handle is at the start of the part: moving it towards the start makes the part wider
  const [wider, narrower] = isRtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  if (key === wider) return widthWithin(width + STEP, limits);
  if (key === narrower) return widthWithin(width - STEP, limits);
  if (key === 'Home') return limits.min;
  return key === 'End' ? limits.max : undefined;
}

export type AsideSize = AsideLimits & { width: number };

/**
 * Lets the handle at the edge of the part be dragged and moved with the keys. `read` gives the width
 * as it is now, `tell` gets the new one when it differs. Returns what takes the listeners away.
 */
export function holdAsideWidth(
  handle: HTMLElement,
  read: () => AsideSize,
  tell: (width: number) => void,
): () => void {
  const isRtl = (): boolean => getComputedStyle(handle).direction === 'rtl';
  const change = (next: number | undefined): void => {
    if (next !== undefined && next !== read().width) tell(next);
  };
  let dragging: number | undefined;
  const onMove = (e: PointerEvent): void => {
    const box = handle.parentElement?.getBoundingClientRect();
    if (e.pointerId !== dragging || box === undefined) return;
    change(widthAt(e.clientX, box, read(), isRtl()));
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
    const size = read();
    const next = widthForKey(e.key, size.width, size, isRtl());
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
