/**
 * The pointer, the wheel and two fingers on a sheet that can be moved and zoomed. What a drag does to the things on
 * the sheet is not known here: `press` gets the first touch and may answer with a `Drag`, which then gets the rest.
 */
import { between, distance, type Point } from './geometry';
import { pushed, zoomedAt, type View } from './view';

export type Pressed = {
  /** The place on the screen, from the top left corner of the canvas. */
  readonly at: Point;
  readonly target: EventTarget | null;
  readonly shift: boolean;
  /** Ctrl, or ⌘ on a Mac. */
  readonly mod: boolean;
  readonly alt: boolean;
  readonly touch: boolean;
};
export type Drag = {
  move: (to: Pressed) => void;
  /** Let go. `moved` is false when it was only a click. */
  end: (at: Pressed, moved: boolean) => void;
  /** Escape, a second finger, or the browser took the pointer: nothing may stay of the drag. */
  cancel: () => void;
};

export type GestureOptions = {
  view: () => View;
  setView: (view: View) => void;
  /** What a press begins: a drag, or moving the sheet, which may still do something when it was only a tap. */
  press: (at: Pressed) => Drag | { pan: true; tap?: () => void } | undefined;
  hover: (at: Pressed) => void;
};
export type Gestures = {
  /** Takes back the drag that is going on; `false` when there is none. */
  cancel: () => boolean;
  destroy: () => void;
};

/** Less than this is a click by an unsteady hand; a finger is less steady than a mouse. */
const [STILL, STILL_TOUCH] = [3, 8];

type Held = { drag: Drag; from: Point; moved: boolean; pointer: number };

export function holdGestures(element: HTMLElement, options: GestureOptions): Gestures {
  const { view, setView } = options;
  const fingers = new Map<number, Point>();
  let held: Held | undefined;
  let pinch: { apart: number; at: Point } | undefined;
  let isSpaceDown = false;

  const placeOf = (event: MouseEvent): Point => {
    const box = element.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const pressedOf = (event: PointerEvent): Pressed => ({
    at: placeOf(event),
    target: event.target,
    shift: event.shiftKey,
    mod: event.ctrlKey || event.metaKey,
    alt: event.altKey,
    touch: event.pointerType === 'touch',
  });
  const panning = (from: Point, tap?: () => void): Drag => {
    let last = from;
    element.dataset['panning'] = '';
    const stop = (): void => {
      delete element.dataset['panning'];
    };
    return {
      move({ at }) {
        setView(pushed(view(), { x: at.x - last.x, y: at.y - last.y }));
        last = at;
      },
      end(_, moved) {
        stop();
        if (!moved) tap?.();
      },
      cancel: stop,
    };
  };
  const cancel = (): boolean => {
    if (held === undefined) return false;
    const { drag } = held;
    held = undefined;
    drag.cancel();
    return true;
  };
  const spread = (): { apart: number; at: Point } | undefined => {
    const [a, b] = [...fingers.values()];
    return a === undefined || b === undefined
      ? undefined
      : { apart: distance(a, b), at: between(a, b) };
  };

  const down = (event: PointerEvent): void => {
    const pressed = pressedOf(event);
    if (pressed.touch) {
      fingers.set(event.pointerId, pressed.at);
      if (fingers.size === 2) {
        cancel();
        pinch = spread();
        return;
      }
      if (fingers.size > 2) return;
    }
    if (held !== undefined || event.button > 1) return;
    const hand = event.button === 1 || isSpaceDown;
    const answer = hand ? ({ pan: true } as const) : options.press(pressed);
    if (event.button === 1) event.preventDefault();
    if (answer === undefined) return;
    const drag =
      'pan' in answer ? panning(pressed.at, 'tap' in answer ? answer.tap : undefined) : answer;
    held = { drag, from: pressed.at, moved: false, pointer: event.pointerId };
    element.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent): void => {
    const pressed = pressedOf(event);
    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, pressed.at);
    if (pinch !== undefined) {
      const now = spread();
      if (now === undefined) return;
      const zoomed = zoomedAt(
        view(),
        pinch.at,
        (view().scale * now.apart) / Math.max(1, pinch.apart),
      );
      setView(pushed(zoomed, { x: now.at.x - pinch.at.x, y: now.at.y - pinch.at.y }));
      pinch = now;
      return;
    }
    if (held === undefined) {
      options.hover(pressed);
      return;
    }
    if (event.pointerId !== held.pointer) return;
    held.moved ||= distance(held.from, pressed.at) > (pressed.touch ? STILL_TOUCH : STILL);
    if (held.moved) held.drag.move(pressed);
  };
  const up = (event: PointerEvent): void => {
    fingers.delete(event.pointerId);
    // The finger that stays on the glass after a pinch does nothing until it is lifted
    if (fingers.size < 2) pinch = undefined;
    if (held === undefined || event.pointerId !== held.pointer) return;
    const { drag, moved } = held;
    held = undefined;
    drag.end(pressedOf(event), moved);
  };
  const lost = (event: PointerEvent): void => {
    fingers.delete(event.pointerId);
    pinch = undefined;
    if (held?.pointer === event.pointerId) cancel();
  };
  const wheel = (event: WheelEvent): void => {
    event.preventDefault();
    // A mouse says lines or pages where a trackpad says pixels
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
    const [x, y] = [event.deltaX * unit, event.deltaY * unit];
    if (event.ctrlKey || event.metaKey) {
      // One notch of a wheel is 100 and more; a pinch on a trackpad sends small steps
      const by = Math.exp(-Math.min(50, Math.max(-50, y)) / 100);
      setView(zoomedAt(view(), placeOf(event), view().scale * by));
    } else setView(pushed(view(), event.shiftKey && x === 0 ? { x: -y, y: 0 } : { x: -x, y: -y }));
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key !== ' ' || event.target !== element) return;
    isSpaceDown = event.type === 'keydown';
    element.toggleAttribute('data-hand', isSpaceDown);
    event.preventDefault();
  };
  const blur = (): void => {
    isSpaceDown = false;
    delete element.dataset['hand'];
  };

  const stop = new AbortController();
  const { signal } = stop;
  element.addEventListener('pointerdown', down, { signal });
  element.addEventListener('pointermove', move, { signal });
  element.addEventListener('pointerup', up, { signal });
  element.addEventListener('pointercancel', lost, { signal });
  element.addEventListener('wheel', wheel, { signal, passive: false });
  element.addEventListener('keydown', key, { signal });
  element.addEventListener('keyup', key, { signal });
  element.addEventListener('blur', blur, { signal });
  return {
    cancel,
    destroy() {
      cancel();
      stop.abort();
    },
  };
}
