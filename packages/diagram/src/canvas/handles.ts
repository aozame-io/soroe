/** Pulling a box larger or smaller by one of its eight handles, also when the box is turned. */
import { middle, minus, turned, type Box, type Point } from './geometry';

/** Which way each handle lies from the middle, on both axes. */
export const HANDLES = {
  nw: [-1, -1],
  n: [0, -1],
  ne: [1, -1],
  e: [1, 0],
  se: [1, 1],
  s: [0, 1],
  sw: [-1, 1],
  w: [-1, 0],
} as const satisfies Record<string, readonly [number, number]>;
export type Handle = keyof typeof HANDLES;

export const isHandle = (name: string): name is Handle => Object.hasOwn(HANDLES, name);

export const handleAt = (box: Box, handle: Handle): Point => {
  const [across, down] = HANDLES[handle];
  return {
    x: box.x + (box.width * (across + 1)) / 2,
    y: box.y + (box.height * (down + 1)) / 2,
  };
};

export type ResizeOptions = {
  /** How far the box is turned, in degrees. */
  rotation?: number;
  /** Width and height stay in the same proportion. */
  keepsRatio?: boolean;
  /** The middle stays where it is, and the opposite side moves as well. */
  fromMiddle?: boolean;
  /** Brings a length to the grid. */
  snap?: (length: number) => number;
};

const SMALLEST = 1;

/** The box after its handle was pulled by `by` on the sheet. The opposite handle keeps its place. */
export function resized(box: Box, handle: Handle, by: Point, options: ResizeOptions = {}): Box {
  const {
    rotation = 0,
    keepsRatio = false,
    fromMiddle = false,
    snap = (length) => length,
  } = options;
  const [across, down] = HANDLES[handle];
  const pull = turned(by, { x: 0, y: 0 }, -rotation);
  const both = fromMiddle ? 2 : 1;
  const size = (length: number, side: number, pulled: number): number =>
    side === 0 ? length : Math.max(SMALLEST, snap(length + side * pulled * both));
  let width = size(box.width, across, pull.x);
  let height = size(box.height, down, pull.y);
  if (keepsRatio && box.width > 0 && box.height > 0) {
    const [wider, higher] = [width / box.width, height / box.height];
    const scale = across === 0 ? higher : down === 0 ? wider : Math.max(wider, higher);
    width = box.width * scale;
    height = box.height * scale;
  }
  const center = middle(box);
  if (fromMiddle) return { x: center.x - width / 2, y: center.y - height / 2, width, height };
  // The middle moves half of what was added, in the direction of the handle as it is turned
  const shift = turned(
    { x: (across * (width - box.width)) / 2, y: (down * (height - box.height)) / 2 },
    { x: 0, y: 0 },
    rotation,
  );
  return {
    x: center.x + shift.x - width / 2,
    y: center.y + shift.y - height / 2,
    width,
    height,
  };
}

/** A box that lay in `from`, after that was pulled to `to`: for several things pulled at once. */
export function follows(box: Box, from: Box, to: Box): Box {
  const [wider, higher] = [
    from.width === 0 ? 1 : to.width / from.width,
    from.height === 0 ? 1 : to.height / from.height,
  ];
  const place = minus(box, from);
  return {
    x: to.x + place.x * wider,
    y: to.y + place.y * higher,
    width: box.width * wider,
    height: box.height * higher,
  };
}

const CURSORS = ['ns-resize', 'nesw-resize', 'ew-resize', 'nwse-resize'] as const;

/** The pointer over a handle, which points the way the turned box is pulled. */
export function cursorOf(handle: Handle, rotation: number): string {
  const [across, down] = HANDLES[handle];
  const angle = (Math.atan2(down, across) * 180) / Math.PI + 90 + rotation;
  return CURSORS[((Math.round(angle / 45) % 4) + 4) % 4] ?? 'move';
}
