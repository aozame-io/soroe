/**
 * One finger or the mouse moves the picture behind a frame, two fingers make it larger and turn it,
 * the wheel makes it larger. Every one of these is a shortcut: the buttons and sliders of
 * `ImageCrop` do the same without them.
 */
import type { Point } from './cropMath';

export type Follow = {
  /** In widths of the frame. */
  moveBy: (x: number, y: number) => void;
  /** Around a point of the frame, from its middle, in widths of the frame. */
  zoomBy: (times: number, at?: Point) => void;
  turnBy: (degrees: number, at?: Point) => void;
};

/** Two fingers that spread also turn a little: only a clear turn is meant as one. */
const MEANT_TURN = 10;
/** How much a line of the wheel, a pixel of it, and a pixel of a pinch on a touchpad change the size. */
const PER_LINE = 0.05;
const PER_PIXEL = 0.0015;
const PER_PINCH = 0.01;

const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const apart = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y);
const slope = (a: Point, b: Point): number => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

/** Lets the picture in the frame be moved, made larger and turned. Returns what takes the listeners away. */
export function followFingers(frame: HTMLElement, get: () => Follow): () => void {
  const fingers = new Map<number, Point>();
  let turned = 0;
  /** A point of the window as the frame counts: from its middle, in its widths. */
  const inFrame = (point: Point): Point => {
    const box = frame.getBoundingClientRect();
    const wide = box.width === 0 ? 1 : box.width;
    return {
      x: (point.x - box.left - box.width / 2) / wide,
      y: (point.y - box.top - box.height / 2) / wide,
    };
  };
  const first = (): [Point, Point] | undefined => {
    const [a, b] = [...fingers.values()];
    return a === undefined || b === undefined ? undefined : [a, b];
  };
  const onDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Not a selection of the text around it, and not a drag of the page
    e.preventDefault();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    turned = 0;
    try {
      // The finger is followed when it leaves the frame
      frame.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser does not know, as a script makes one: it is followed while it is over the frame
    }
  };
  const onMove = (e: PointerEvent): void => {
    const was = fingers.get(e.pointerId);
    if (was === undefined) return;
    const to = get();
    const before = first();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = first();
    const wide = frame.getBoundingClientRect().width;
    const scale = wide === 0 ? 1 : wide;
    if (before === undefined || after === undefined) {
      to.moveBy((e.clientX - was.x) / scale, (e.clientY - was.y) / scale);
      return;
    }
    const [from, middle] = [between(...before), between(...after)];
    to.moveBy((middle.x - from.x) / scale, (middle.y - from.y) / scale);
    const at = inFrame(middle);
    const [far, wasFar] = [apart(...after), apart(...before)];
    if (wasFar > 0 && far > 0) to.zoomBy(far / wasFar, at);
    const turn = ((slope(...after) - slope(...before) + 540) % 360) - 180;
    const isMeant = Math.abs(turned) >= MEANT_TURN;
    turned += turn;
    if (isMeant) to.turnBy(turn, at);
  };
  const onUp = (e: PointerEvent): void => {
    fingers.delete(e.pointerId);
    turned = 0;
  };
  const onWheel = (e: WheelEvent): void => {
    // Not also a scroll of the page, or the browser's own zoom
    e.preventDefault();
    const per = e.ctrlKey ? PER_PINCH : e.deltaMode === 1 ? PER_LINE : PER_PIXEL;
    get().zoomBy(Math.exp(-e.deltaY * per), inFrame({ x: e.clientX, y: e.clientY }));
  };
  frame.addEventListener('pointerdown', onDown);
  frame.addEventListener('pointermove', onMove);
  frame.addEventListener('pointerup', onUp);
  frame.addEventListener('pointercancel', onUp);
  frame.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    frame.removeEventListener('pointerdown', onDown);
    frame.removeEventListener('pointermove', onMove);
    frame.removeEventListener('pointerup', onUp);
    frame.removeEventListener('pointercancel', onUp);
    frame.removeEventListener('wheel', onWheel);
  };
}
