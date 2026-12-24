/** Dragging something from the list of shapes onto the page with a mouse. */
import type { Stamp } from './editor/commands';
import type { Stage } from './editor/stage';
import type { PressEvent } from './events';

/** Beside every drawing: takes what was dragged away again. */
const NOWHERE = { clientX: -1e6, clientY: -1e6 };

export function dragIn(
  { button, pointerType, clientX, clientY }: PressEvent,
  stage: () => Stage | undefined,
  what: Stamp,
): void {
  // A finger scrolls the list
  if (button !== 0 || pointerType === 'touch') return;
  const stop = new AbortController();
  const { signal } = stop;
  let isDragging = false;
  const end = (at: PointerEvent, drops: boolean): void => {
    stop.abort();
    if (isDragging) stage()?.place(what, drops ? at : NOWHERE, drops);
  };
  document.addEventListener(
    'pointermove',
    (at) => {
      isDragging ||= Math.hypot(at.clientX - clientX, at.clientY - clientY) > 4;
      if (isDragging) stage()?.place(what, at, false);
    },
    { signal },
  );
  document.addEventListener('pointerup', (at) => end(at, true), { signal });
  document.addEventListener('pointercancel', (at) => end(at, false), { signal });
}
