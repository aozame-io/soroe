/** Choosing an element on the canvas, with the pointer or with Tab and Enter. */
import { elementAt } from '#ui/overlay';

export type PointOptions = {
  signal: AbortSignal;
  /** Otherwise the story gets everything as usual. */
  isPointing: () => boolean;
  over: (el: Element) => void;
  chosen: (el: Element) => void;
};

function take(e: Event): void {
  e.preventDefault();
  e.stopImmediatePropagation();
}

const inStory = (el: EventTarget | null | undefined): el is Element =>
  el instanceof Element && el !== document.documentElement && el !== document.body;

export function pointAt({ signal, isPointing, over, chosen }: PointOptions): void {
  const capture = { capture: true, signal };
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = isPointing() ? elementAt(e.clientX, e.clientY) : null;
      if (inStory(el)) over(el);
    },
    { ...capture, passive: true },
  );
  // The story does not see the click that chooses
  (['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const).forEach((type) => {
    document.addEventListener(
      type,
      (e) => {
        if (isPointing()) take(e);
      },
      capture,
    );
  });
  document.addEventListener(
    'click',
    (e) => {
      if (!isPointing()) return;
      take(e);
      const el = elementAt(e.clientX, e.clientY);
      if (inStory(el)) chosen(el);
    },
    capture,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      const [focused] = e.composedPath();
      if (e.key !== 'Enter' || !isPointing() || !inStory(focused)) return;
      take(e);
      chosen(focused);
    },
    capture,
  );
}
