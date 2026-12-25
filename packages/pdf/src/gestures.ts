/**
 * Zooming with the hand: two fingers that move apart or together on a touch screen, and the same on a
 * trackpad, which browsers report as a wheel with Ctrl. Both zoom the pages only, where the fingers
 * are; the rest of the app keeps its size.
 */

/** A place in the window of the pages, in pixels from its top left. */
export type Place = { x: number; y: number };

export type GestureOptions = {
  /** The scale of now, or nothing while no file is open. */
  scale: () => number | undefined;
  /** Asks for a scale, with the place that should stay where it is. */
  onZoom: (scale: number, at: Place) => void;
};

/** Hundredths: a finger that trembles does not ask for a new scale every time. */
const rounded = (scale: number): number => Math.round(scale * 100) / 100;

/** How far apart two fingers are, and the place between them. */
function held(touches: TouchList): { apart: number; x: number; y: number } | undefined {
  const [first, second] = [touches[0], touches[1]];
  if (touches.length !== 2 || first === undefined || second === undefined) return undefined;
  return {
    apart: Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY),
    x: (first.clientX + second.clientX) / 2,
    y: (first.clientY + second.clientY) / 2,
  };
}

/** What a finger is on is an element of the page. */
const isElement = (target: EventTarget): target is HTMLElement => 'style' in target;

/** Listens on the window of the pages. The answer takes the listeners away. */
export function watchGestures(scroller: HTMLElement, options: GestureOptions): () => void {
  /** The two fingers as they came down, and the scale then. */
  let from: { apart: number; scale: number } | undefined;

  const within = (x: number, y: number): Place => {
    const box = scroller.getBoundingClientRect();
    return { x: x - box.left, y: y - box.top };
  };

  /**
   * What the fingers touched. A touch keeps telling the element it began on, also when that is taken
   * off the page meanwhile, as the text of a page is when the page is painted anew at the new scale:
   * nothing reaches the window of the pages from there, so the fingers are followed on those elements.
   */
  const touched = new Set<HTMLElement>();
  const letGo = (): void => {
    touched.forEach((target) => {
      target.removeEventListener('touchmove', onMove);
      target.removeEventListener('touchend', onEnd);
      target.removeEventListener('touchcancel', onEnd);
    });
    touched.clear();
    from = undefined;
  };

  function onStart(event: TouchEvent): void {
    letGo();
    const [now, scale] = [held(event.touches), options.scale()];
    if (now === undefined || scale === undefined || now.apart === 0) return;
    from = { apart: now.apart, scale };
    [...event.touches].forEach(({ target }) => {
      if (!isElement(target)) return;
      touched.add(target);
      target.addEventListener('touchmove', onMove, { passive: false });
      target.addEventListener('touchend', onEnd);
      target.addEventListener('touchcancel', onEnd);
    });
  }
  function onMove(event: TouchEvent): void {
    const now = held(event.touches);
    if (from === undefined || now === undefined) return;
    // Else the browser would zoom the whole page as well
    event.preventDefault();
    options.onZoom(rounded(from.scale * (now.apart / from.apart)), within(now.x, now.y));
  }
  function onEnd(): void {
    // A finger was lifted: the other one scrolls again
    letGo();
  }
  const onWheel = (event: WheelEvent): void => {
    const scale = options.scale();
    if (!event.ctrlKey || scale === undefined) return;
    event.preventDefault();
    options.onZoom(
      rounded(scale * Math.exp(-event.deltaY / 200)),
      within(event.clientX, event.clientY),
    );
  };

  scroller.addEventListener('touchstart', onStart, { passive: true });
  scroller.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    scroller.removeEventListener('touchstart', onStart);
    letGo();
    scroller.removeEventListener('wheel', onWheel);
  };
}
