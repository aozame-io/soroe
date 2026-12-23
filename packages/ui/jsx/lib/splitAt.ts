/** How the line between the two parts of a `Splitter` moves: with the pointer and with the keys. */

const STEP = 2;
const within = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** The share of the first part, in whole percent, for a point on a line from `start` over `size`. */
export function shareAt(
  point: number,
  { start, size }: { start: number; size: number },
  { min, max }: { min: number; max: number },
): number {
  return size <= 0 ? min : within(Math.round(((point - start) / size) * 100), min, max);
}

export type Split = { value: number; min: number; max: number; vertical: boolean };

/** The share after a key, or undefined for a key that is not the splitter's. */
export function shareForKey(key: string, split: Split, isRtl: boolean): number | undefined {
  const { value, min, max, vertical } = split;
  const [less, more] = vertical
    ? ['ArrowUp', 'ArrowDown']
    : isRtl
      ? ['ArrowRight', 'ArrowLeft']
      : ['ArrowLeft', 'ArrowRight'];
  if (key === less) return within(value - STEP, min, max);
  if (key === more) return within(value + STEP, min, max);
  if (key === 'Home') return min;
  return key === 'End' ? max : undefined;
}

/**
 * Lets the handle between two parts be dragged and moved with the keys. `read` gives the split as it
 * is now, `tell` gets the new share when it differs. Returns what takes the listeners away.
 */
export function holdSplitter(
  handle: HTMLElement,
  read: () => Split,
  tell: (value: number) => void,
): () => void {
  const isRtl = (): boolean => getComputedStyle(handle).direction === 'rtl';
  const change = (next: number | undefined): void => {
    if (next !== undefined && next !== read().value) tell(next);
  };
  let dragging: number | undefined;
  const onMove = (e: PointerEvent): void => {
    const box = handle.parentElement?.getBoundingClientRect();
    if (e.pointerId !== dragging || box === undefined) return;
    const split = read();
    if (split.vertical) change(shareAt(e.clientY, { start: box.top, size: box.height }, split));
    // From the right edge where the text runs that way
    else if (isRtl()) change(shareAt(box.right - e.clientX, { start: 0, size: box.width }, split));
    else change(shareAt(e.clientX, { start: box.left, size: box.width }, split));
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
    const next = shareForKey(e.key, read(), isRtl());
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
