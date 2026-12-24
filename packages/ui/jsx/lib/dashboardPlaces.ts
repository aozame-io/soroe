/** Where the widgets of a dashboard are, and what a key or a pointer makes of their place and size. */

/** A dashboard is four columns wide where there is room, and a widget at most as many rows high. */
export const MOST = 4;

export type Size = { width: number; height: number };
type Sized = { width?: number | undefined; height?: number | undefined };

const whole = (value: number, most: number): number =>
  Number.isFinite(value) ? Math.min(most, Math.max(1, Math.round(value))) : 1;

/** The size of a widget, whatever was saved: whole numbers from 1 to 4. */
export const sizeOf = ({ width = 1, height = 1 }: Sized): Size => ({
  width: whole(width, MOST),
  height: whole(height, MOST),
});

/**
 * The size after a step, where `shown` columns fit. A widget that is wider than that is drawn over all
 * of them, so a step starts from what is seen. Undefined where nothing would change.
 */
export function sizeAfter(
  size: Size,
  by: { width?: number; height?: number },
  shown: number,
): Size | undefined {
  const seen = Math.min(size.width, shown);
  const width = whole(seen + (by.width ?? 0), shown);
  const height = whole(size.height + (by.height ?? 0), MOST);
  if (width === seen && height === size.height) return undefined;
  return { width: width === seen ? size.width : width, height };
}

export type Box = { left: number; right: number; top: number; bottom: number };

const far = (box: Box, x: number, y: number): number =>
  Math.hypot(Math.max(box.left - x, x - box.right, 0), Math.max(box.top - y, y - box.bottom, 0));

/**
 * The gap a pointer is at: before the first widget is 0, after the last is how many there are. It is
 * the near side of the nearest widget: the start or the end, and above or below for one that has the
 * line to itself.
 */
export function gapNear(boxes: readonly Box[], x: number, y: number, rtl: boolean): number {
  let nearest = 0;
  for (const [at, box] of boxes.entries()) {
    const best = boxes[nearest];
    if (best !== undefined && far(box, x, y) < far(best, x, y)) nearest = at;
  }
  const box = boxes[nearest];
  if (box === undefined) return 0;
  const isAlone = !boxes.some(
    (other) => other !== box && other.top < box.bottom && other.bottom > box.top,
  );
  const isPastMiddle = x > (box.left + box.right) / 2;
  const isAfter = isAlone ? y > (box.top + box.bottom) / 2 : isPastMiddle !== rtl;
  return isAfter ? nearest + 1 : nearest;
}

/** The place among the widgets an arrow key takes one of them to. */
export function placeForArrow(
  key: string,
  at: number,
  count: number,
  rtl: boolean,
): number | undefined {
  const aside = rtl ? -1 : 1;
  const to = {
    ArrowLeft: at - aside,
    ArrowRight: at + aside,
    ArrowUp: at - 1,
    ArrowDown: at + 1,
    Home: 0,
    End: count - 1,
  }[key];
  return to === undefined ? undefined : Math.min(count - 1, Math.max(0, to));
}

/** What an arrow key does to the size. */
export function stepForArrow(
  key: string,
  rtl: boolean,
): { width?: number; height?: number } | undefined {
  const aside = rtl ? -1 : 1;
  return {
    ArrowLeft: { width: -aside },
    ArrowRight: { width: aside },
    ArrowUp: { height: -1 },
    ArrowDown: { height: 1 },
  }[key];
}
