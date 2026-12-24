/** The part of the frame that is on screen after zooming and moving. */
import type { Box } from './geo/shapes';

/** The view kept inside the frame, and not closer than `most` times. */
export function limited(view: Box, frame: Box, most: number): Box {
  const width = Math.max(frame.width / most, Math.min(frame.width, view.width));
  const height = (width * frame.height) / frame.width;
  return {
    x: Math.max(frame.x, Math.min(frame.x + frame.width - width, view.x)),
    y: Math.max(frame.y, Math.min(frame.y + frame.height - height, view.y)),
    width,
    height,
  };
}

/** The view `times` closer, with the place `[x, y]` of the sheet staying where it is on screen. */
export function zoomed(view: Box, times: number, [x, y]: readonly [number, number]): Box {
  return {
    x: x - (x - view.x) / times,
    y: y - (y - view.y) / times,
    width: view.width / times,
    height: view.height / times,
  };
}

/** The view moved so that the place `[x, y]` is in it, with some room to the edge. */
export function showing(view: Box, [x, y]: readonly [number, number]): Box {
  const [roomX, roomY] = [view.width * 0.1, view.height * 0.1];
  return {
    ...view,
    x: Math.min(x - roomX, Math.max(x + roomX - view.width, view.x)),
    y: Math.min(y - roomY, Math.max(y + roomY - view.height, view.y)),
  };
}

export const middleOf = (box: Box): [number, number] => [
  box.x + box.width / 2,
  box.y + box.height / 2,
];

export const isSame = (a: Box, b: Box): boolean =>
  Math.abs(a.width - b.width) < 1e-6 && Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
