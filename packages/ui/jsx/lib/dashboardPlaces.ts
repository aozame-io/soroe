/** The sizes of the widgets of a dashboard, and what a key or a pointer makes of them. */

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
