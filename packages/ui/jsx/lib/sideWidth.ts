/** How wide a side of an `AppLayout` is: dragged at its inner edge, or moved with the keys. */
import { holdDrag } from './holdDrag';

const STEP = 16;

/** The pages are at the start of the window, the part beside the content at its end. */
export type Side = 'start' | 'end';
export type WidthLimits = { min: number; max: number };

/** Never under the least, also where the most is less than that: a narrow window. */
export const widthWithin = (width: number, { min, max }: WidthLimits): number =>
  Math.max(min, Math.min(Math.round(width), max));

/** Whether the side ends at the right edge of the window: the end one, or the start one in RTL. */
const isAtRight = (side: Side, isRtl: boolean): boolean => (side === 'end') !== isRtl;

/**
 * The width for a pointer at `point`. A side reaches from an edge of the window to its handle, so it
 * is as wide as the pointer is away from that edge.
 */
export function widthAt(
  point: number,
  box: { left: number; right: number },
  limits: WidthLimits,
  atRight: boolean,
): number {
  return widthWithin(atRight ? box.right - point : point - box.left, limits);
}

/** The width after a key, or undefined for a key that is not the handle's. */
export function widthForKey(
  key: string,
  width: number,
  limits: WidthLimits,
  atRight: boolean,
): number | undefined {
  // The handle is at the inner edge: moving it towards the content makes the side wider
  const [wider, narrower] = atRight ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
  if (key === wider) return widthWithin(width + STEP, limits);
  if (key === narrower) return widthWithin(width - STEP, limits);
  if (key === 'Home') return limits.min;
  return key === 'End' ? limits.max : undefined;
}

export type SideSize = WidthLimits & { width: number; side: Side };

/**
 * Lets the handle at the edge of a side be dragged and moved with the keys. `read` gives the width
 * as it is now, `tell` gets the new one when it differs. Returns what takes the listeners away.
 */
export function holdSideWidth(
  handle: HTMLElement,
  read: () => SideSize,
  tell: (width: number) => void,
): () => void {
  return holdDrag(handle, {
    now: () => read().width,
    at: ({ x }, box, isRtl) => widthAt(x, box, read(), isAtRight(read().side, isRtl)),
    key: (key, isRtl) => widthForKey(key, read().width, read(), isAtRight(read().side, isRtl)),
    tell,
  });
}
