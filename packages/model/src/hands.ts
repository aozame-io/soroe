/**
 * What hands do to the picture. One finger or the mouse turns the model, two fingers bring it nearer and
 * move it, the wheel brings it nearer.
 *
 * A model is mostly one thing on a longer page, which has to scroll past it. So the wheel, and a finger
 * that goes up or down, belong to the page until the model is pressed or reached with Tab. `touch-action`
 * in model.module.css is the other half of this.
 */

/** A movement in CSS pixels, or a place in the picture. */
type Place = { x: number; y: number };

export type HandOptions = {
  onTurn: (by: Place) => void;
  onMove: (by: Place) => void;
  /** Nearer with a factor above 1. */
  onZoom: (factor: number) => void;
  /** A place was pressed twice. */
  onPick: (at: Place) => void;
  /** A place was pressed, and the model stayed where it was. */
  onPress: (at: Place) => void;
  /** The last finger was lifted. */
  onRest: () => void;
};

/** A finger that is pressed moves this many pixels without meaning to. */
const STEADY = 5;

/** The middle of the fingers that are down, and how far they are apart. */
function held(places: readonly Place[]): Place & { apart: number } {
  const [a = { x: 0, y: 0 }, b = a] = places;
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.hypot(a.x - b.x, a.y - b.y) };
}

/** Pixels, also from a mouse that tells lines (Firefox) or pages. */
const pixelsOf = ({ deltaY, deltaMode }: WheelEvent): number =>
  deltaY * ([1, 16, 400][deltaMode] ?? 1);

/** Listens on the box of the picture. The answer takes the listeners away. */
export function watchHands(box: HTMLElement, options: HandOptions): () => void {
  const down = new Map<number, Place>();
  /** The right button, or Shift, moves the model in place of turning it. */
  let isMoving = false;
  let hasMoved = false;
  /** Where a finger went down, while this can still be a press. */
  let pressed: Place | undefined;

  const inBox = ({ x, y }: Place): Place => {
    const { left, top } = box.getBoundingClientRect();
    return { x: x - left, y: y - top };
  };
  const onDown = (event: PointerEvent): void => {
    if (down.size === 0) {
      isMoving = event.button !== 0 || event.shiftKey;
      hasMoved = false;
    }
    const at = { x: event.clientX, y: event.clientY };
    pressed = down.size === 0 && event.button === 0 && !event.shiftKey ? at : undefined;
    down.set(event.pointerId, at);
    box.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent): void => {
    if (!down.has(event.pointerId)) return;
    const before = held([...down.values()]);
    down.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const now = held([...down.values()]);
    const by = { x: now.x - before.x, y: now.y - before.y };
    if (by.x !== 0 || by.y !== 0) hasMoved = true;
    if (pressed !== undefined && Math.hypot(now.x - pressed.x, now.y - pressed.y) > STEADY)
      pressed = undefined;
    if (down.size === 1 && !isMoving) {
      options.onTurn(by);
      return;
    }
    options.onMove(by);
    if (before.apart > 0 && now.apart > 0) options.onZoom(now.apart / before.apart);
  };
  const onUp = (event: PointerEvent): void => {
    if (!down.delete(event.pointerId) || down.size > 0) return;
    options.onRest();
    if (pressed !== undefined && event.type === 'pointerup') options.onPress(inBox(pressed));
    pressed = undefined;
  };
  const onWheel = (event: WheelEvent): void => {
    // With Ctrl it is two fingers on a trackpad, which browsers else take for the whole page
    if (!event.ctrlKey && box.ownerDocument.activeElement !== box) return;
    event.preventDefault();
    options.onZoom(Math.exp(-pixelsOf(event) / (event.ctrlKey ? 100 : 500)));
    options.onRest();
  };
  const onDouble = (event: MouseEvent): void => {
    options.onPick(inBox({ x: event.clientX, y: event.clientY }));
  };
  const onMenu = (event: MouseEvent): void => {
    // The right button moved the model: it did not ask for the menu of the browser
    if (hasMoved) event.preventDefault();
  };

  const stop = new AbortController();
  const { signal } = stop;
  box.addEventListener('pointerdown', onDown, { signal });
  box.addEventListener('pointermove', onMove, { signal });
  box.addEventListener('pointerup', onUp, { signal });
  box.addEventListener('pointercancel', onUp, { signal });
  box.addEventListener('wheel', onWheel, { signal, passive: false });
  box.addEventListener('dblclick', onDouble, { signal });
  box.addEventListener('contextmenu', onMenu, { signal });
  return () => {
    stop.abort();
  };
}
