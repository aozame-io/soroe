/** How the line between the two parts of a `Splitter` moves: with the pointer and with the keys. */
import { holdDrag } from './holdDrag';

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
  return holdDrag(handle, {
    now: () => read().value,
    at: ({ x, y }, box, isRtl) => {
      const split = read();
      if (split.vertical) return shareAt(y, { start: box.top, size: box.height }, split);
      // From the right edge where the text runs that way
      return isRtl
        ? shareAt(box.right - x, { start: 0, size: box.width }, split)
        : shareAt(x, { start: box.left, size: box.width }, split);
    },
    key: (key, isRtl) => shareForKey(key, read(), isRtl),
    tell,
  });
}
