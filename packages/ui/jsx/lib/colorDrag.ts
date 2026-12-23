/** Lets a place be chosen on a shape with a mouse, a pen or a finger, pressed or dragged. */
import type { Point } from './colorShapes';

/**
 * `tell` gets each place of the pointer, from 0 to 1 across the element, also outside of it while
 * it is held. `takes` says whether a press at a place is for this shape. Returns what lets it go.
 */
export function holdFace(
  face: HTMLElement,
  tell: (point: Point) => void,
  takes: (point: Point) => boolean = () => true,
): () => void {
  let dragging: number | undefined;
  const at = (e: PointerEvent): Point => {
    const box = face.getBoundingClientRect();
    return {
      x: box.width === 0 ? 0 : (e.clientX - box.left) / box.width,
      y: box.height === 0 ? 0 : (e.clientY - box.top) / box.height,
    };
  };
  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0 || !takes(at(e))) return;
    // Not a selection of the text beside it
    e.preventDefault();
    dragging = e.pointerId;
    face.setPointerCapture(e.pointerId);
    // The keys go on from where the pointer left it
    face.parentElement?.querySelector('input')?.focus({ preventScroll: true });
    tell(at(e));
  };
  const onMove = (e: PointerEvent): void => {
    if (e.pointerId === dragging) tell(at(e));
  };
  const onUp = (e: PointerEvent): void => {
    if (e.pointerId === dragging) dragging = undefined;
  };
  face.addEventListener('pointerdown', onDown);
  face.addEventListener('pointermove', onMove);
  face.addEventListener('pointerup', onUp);
  face.addEventListener('pointercancel', onUp);
  return () => {
    face.removeEventListener('pointerdown', onDown);
    face.removeEventListener('pointermove', onMove);
    face.removeEventListener('pointerup', onUp);
    face.removeEventListener('pointercancel', onUp);
  };
}

const STEPS: Record<string, readonly [0 | 1, number]> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowDown: [1, -1],
  ArrowUp: [1, 1],
};

/**
 * What an arrow key changes on a shape with two values: left and right the first, up and down the
 * second, whichever of the two has the focus. With Shift ten at once. Undefined for other keys.
 */
export function stepFor(key: string, isShift: boolean): { axis: 0 | 1; by: number } | undefined {
  const step = STEPS[key];
  return step === undefined ? undefined : { axis: step[0], by: step[1] * (isShift ? 10 : 1) };
}
