/** The arithmetic of a freely sized viewport: limits and the ratio that is kept. */
import { MAX_SIDE, MIN_SIDE } from '../../../shared/viewport/options';

export type Size = { w: number; h: number };
/** The side that the user changes: the width, the height, or both from the corner. */
export type Side = 'w' | 'h' | 'both';

const clampSide = (n: number): number => Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(n)));

/** The ratios to choose from, landscape and upright. */
export const RATIOS = [
  '16:9',
  '16:10',
  '4:3',
  '3:2',
  '21:9',
  '1:1',
  '9:16',
  '10:16',
  '3:4',
  '2:3',
  '9:21',
] as const;

/** Width divided by height of `16:9`. */
export function ratioOf(id: string): number {
  const [w = 1, h = 1] = id.split(':').map(Number);
  return w / h;
}

/** `16:9` lies down as `9:16` stands up; a name such as `keep` stays. */
export const turnedRatio = (id: string): string => id.split(':').toReversed().join(':');

/** The size after `side` was changed to what `size` says, with the other side following `ratio`. */
export function fitSize(size: Size, side: Side, ratio?: number): Size {
  if (ratio === undefined) return { w: clampSide(size.w), h: clampSide(size.h) };
  // From the corner, the side that was pulled further leads
  const wanted =
    side === 'w' ? size.w : side === 'h' ? size.h * ratio : Math.max(size.w, size.h * ratio);
  // Both sides stay within the limits, so the ratio holds there too
  const w = Math.min(
    MAX_SIDE * Math.min(1, ratio),
    Math.max(MIN_SIDE * Math.max(1, ratio), wanted),
  );
  return { w: clampSide(w), h: clampSide(w / ratio) };
}
