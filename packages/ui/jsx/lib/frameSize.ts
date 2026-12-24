/** The size of a frame: the box on the page, the iframe in it, and following the height of the page inside. */

/** What a browser gives an iframe that says nothing. */
const DEFAULT_FRAME_HEIGHT = 150;
/** That many growths in a row, each right after the frame followed the last one, is a loop. */
const LOOP_STEPS = 5;
/** A growth this soon after the frame was resized is taken as its result, in milliseconds. */
const LOOP_WINDOW = 500;

export type FrameSizing = {
  /** The height in pixels, or any CSS length. With `fit`: until the page inside has said its own. */
  height: number | string | undefined;
  ratio: number | undefined;
  fit: boolean;
  /** What the page inside said, in its own pixels. */
  measured: number | undefined;
  minHeight: number | undefined;
  maxHeight: number | undefined;
  /** The width the page inside is laid out at. */
  pageWidth: number | undefined;
  /** The width of the box on the page, once it is known. */
  boxWidth: number | undefined;
};

type Styles = Record<string, string | undefined>;

const length = (value: number | string): string =>
  typeof value === 'number' ? `${String(value)}px` : value;

/** How much smaller than life the page inside is shown: 1 when it has the room, or nothing is known. */
export function frameScale(pageWidth: number | undefined, boxWidth: number | undefined): number {
  if (pageWidth === undefined || boxWidth === undefined || pageWidth <= 0 || boxWidth <= 0)
    return 1;
  return Math.min(1, boxWidth / pageWidth);
}

/** The height of the page inside to show, between the two limits. The upper limit wins over the lower. */
export function clampHeight(
  height: number,
  min: number | undefined,
  max: number | undefined,
): number {
  return Math.min(Math.max(height, min ?? 0), max ?? Infinity);
}

/** The styles of the box on the page and of the iframe in it. */
export function frameStyles(sizing: FrameSizing): { box: Styles; frame: Styles } {
  const { height, ratio, fit, measured, minHeight, maxHeight, pageWidth, boxWidth } = sizing;
  const scale = frameScale(pageWidth, boxWidth);
  // Shown smaller, the iframe is larger than the box by as much, and shrunk from its corner
  const frame: Styles =
    scale < 1
      ? {
          width: `${String(100 / scale)}%`,
          height: `${String(100 / scale)}%`,
          transform: `scale(${String(scale)})`,
        }
      : {};
  if (fit && measured !== undefined)
    return {
      box: { height: length(clampHeight(measured, minHeight, maxHeight) * scale) },
      frame,
    };
  if (ratio !== undefined && !fit) return { box: { aspectRatio: String(ratio) }, frame };
  return { box: { height: length(height ?? DEFAULT_FRAME_HEIGHT) }, frame };
}

export type Following = {
  /** The height the frame has now. */
  height: number | undefined;
  /** When the frame last took a new height, in milliseconds. */
  at: number;
  /** Growths in a row, each soon after the last. */
  steps: number;
  /** The height the row of growths began from. */
  base: number | undefined;
  /** A height the page asked for and the frame has not taken yet: it looked like the page growing with the frame. */
  held: number | undefined;
  /** The frame took the held height after all, to see what the page does. */
  isTrying: boolean;
  /** The page grows with the frame: the frame no longer grows with the page. */
  isLoop: boolean;
};

export const NOT_FOLLOWING: Following = {
  height: undefined,
  at: 0,
  steps: 0,
  base: undefined,
  held: undefined,
  isTrying: false,
  isLoop: false,
};

/** How long the frame stands still before it takes a held height, in milliseconds. */
export const HOLD_TIME = LOOP_WINDOW;

/**
 * The next height of a frame that follows the page inside.
 *
 * A page whose height depends on the frame's (`min-height: 100vh` plus a margin, `height: 110%`) grows
 * each time the frame grows. To tell it from a page that grows by itself (text that streams in), the
 * frame stands still after a few growths in a row:
 *
 * - a page that asks for yet another height meanwhile grows by itself, and is followed again
 * - else the frame takes the held height after a moment (`release`). A page that answers that with more
 *   growth at once is growing with the frame: the frame goes back to where the row began, and from
 *   then on only shrinks with the page
 */
export function follow(state: Following, height: number, now: number): Following {
  const fresh: Following = { ...NOT_FOLLOWING, height, at: now, base: height };
  if (state.isLoop) return state.height !== undefined && height < state.height ? fresh : state;
  if (state.held !== undefined) return height === state.held ? state : fresh;
  if (height === state.height) return state;
  const isEcho =
    state.height !== undefined && height > state.height && now - state.at <= LOOP_WINDOW;
  if (!isEcho) return fresh;
  if (state.isTrying) return { ...fresh, height: state.base, base: state.base, isLoop: true };
  const steps = state.steps + 1;
  if (steps >= LOOP_STEPS) return { ...state, steps, held: height };
  return { ...fresh, steps, base: state.base };
}

/** After the frame has stood still for `HOLD_TIME`: it takes the height it held back, and watches what follows. */
export function release(state: Following, now: number): Following {
  if (state.held === undefined) return state;
  return { ...state, height: state.held, at: now, steps: 0, held: undefined, isTrying: true };
}
