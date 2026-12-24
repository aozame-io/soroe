/** What part of an endless sheet is in sight: `x` and `y` are the point of the sheet at the top left corner. */
import { grow, type Box, type Point } from './geometry';

export type View = Point & { readonly scale: number };
export type Size = { readonly width: number; readonly height: number };

const MIN_SCALE = 0.1;
export const MAX_SCALE = 8;
/** The scales the zoom buttons stop at. */
const STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8];

const held = (scale: number): number => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

export const toSheet = (view: View, { x, y }: Point): Point => ({
  x: view.x + x / view.scale,
  y: view.y + y / view.scale,
});
export const toScreen = (view: View, { x, y }: Point): Point => ({
  x: (x - view.x) * view.scale,
  y: (y - view.y) * view.scale,
});

/** Another scale, with the point of the sheet under `at` (a place on the screen) staying there. */
export function zoomedAt(view: View, at: Point, wanted: number): View {
  const scale = held(wanted);
  const under = toSheet(view, at);
  return { scale, x: under.x - at.x / scale, y: under.y - at.y / scale };
}

/** Moved by a number of pixels on the screen, as a hand moves paper. */
export const pushed = (view: View, by: Point): View => ({
  ...view,
  x: view.x - by.x / view.scale,
  y: view.y - by.y / view.scale,
});

export function nextStep(scale: number, by: 1 | -1): number {
  const found =
    by === 1
      ? STEPS.find((step) => step > scale + 0.001)
      : STEPS.findLast((step) => step < scale - 0.001);
  return found ?? held(scale);
}

/** The box in the middle of the screen, as large as it fits, and not larger than `most`. */
export function fitted(box: Box, screen: Size, gap = 32, most = 1): View {
  const scale = held(
    Math.min(
      most,
      (screen.width - 2 * gap) / Math.max(1, box.width),
      (screen.height - 2 * gap) / Math.max(1, box.height),
    ),
  );
  return {
    scale,
    x: box.x + box.width / 2 - screen.width / scale / 2,
    y: box.y + box.height / 2 - screen.height / scale / 2,
  };
}

/** Where the sight begins on one axis, so that `size` from `start` is in it. */
const along = (from: number, size: number, start: number, sight: number): number => {
  if (start < from || size > sight) return start;
  return start + size > from + sight ? start + size - sight : from;
};

/** Moved just as far as is needed for the box to be in sight. */
export function reveal(view: View, box: Box, screen: Size, gap = 24): View {
  const { x, y, width, height } = grow(box, gap / view.scale);
  const [wide, high] = [screen.width / view.scale, screen.height / view.scale];
  return { ...view, x: along(view.x, width, x, wide), y: along(view.y, height, y, high) };
}
