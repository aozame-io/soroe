import { useEffect, useState } from '#jsx';

/** Whether the browser can keep one box over another by itself (CSS anchor positioning). */
export function anchors(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('anchor-name', '--a');
}

/** Whether at least half of the slot is on the screen. Without a slot it is not. */
export function useOnScreen(slot: HTMLElement | undefined): boolean {
  const [seen, setSeen] = useState<{ slot: HTMLElement | undefined; is: boolean }>({
    slot,
    is: true,
  });
  useEffect(() => {
    if (slot === undefined || typeof IntersectionObserver === 'undefined') return undefined;
    const watch = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1);
        if (last === undefined) return;
        // A slot taller than the screen never shows half of itself: filling half the screen counts too
        const fills =
          last.rootBounds !== null &&
          last.intersectionRect.height >= last.rootBounds.height / 2 &&
          last.intersectionRect.width > 0;
        setSeen({ slot, is: last.intersectionRatio >= 0.5 || fills });
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    watch.observe(slot);
    return () => watch.disconnect();
  }, [slot]);
  return slot !== undefined && (seen.slot === slot ? seen.is : true);
}

function clear(box: HTMLElement): void {
  ['top', 'left', 'width', 'height'].forEach((one) => {
    box.style.removeProperty(one);
  });
}

function follow(box: HTMLElement, slot: HTMLElement): () => void {
  let frame = 0;
  const put = (): void => {
    frame = 0;
    const at = slot.getBoundingClientRect();
    box.style.top = `${at.top}px`;
    box.style.left = `${at.left}px`;
    box.style.width = `${at.width}px`;
    box.style.height = `${at.height}px`;
  };
  const ask = (): void => {
    if (frame === 0) frame = requestAnimationFrame(put);
  };
  put();
  const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(ask);
  sizes?.observe(slot);
  sizes?.observe(document.documentElement);
  // Captured: a slot inside a scrolling part of the page moves without the window scrolling
  document.addEventListener('scroll', ask, { capture: true, passive: true });
  window.addEventListener('resize', ask);
  return () => {
    cancelAnimationFrame(frame);
    sizes?.disconnect();
    document.removeEventListener('scroll', ask, { capture: true });
    window.removeEventListener('resize', ask);
  };
}

/**
 * Keeps the box over the slot while `over` is true. The box is never moved in the document, so what plays
 * in it goes on. Where the browser has CSS anchor positioning it follows by itself, also while scrolling.
 */
export function useOver(
  box: HTMLElement | null,
  slot: HTMLElement | undefined,
  over: boolean,
): void {
  useEffect(() => {
    if (box === null || slot === undefined || !over) return undefined;
    // With anchor positioning the style sheet does it all
    if (anchors()) return undefined;
    const stop = follow(box, slot);
    return () => {
      stop();
      clear(box);
    };
  }, [box, slot, over]);
}

export type Drag = { x: number; y: number };

/** Moves the box with the pointer, and says where its middle was when it is let go. */
export function dragBox(
  box: HTMLElement,
  start: { pointerId: number; clientX: number; clientY: number },
  onDrop: (middle: Drag) => void,
): void {
  const move = (event: Event): void => {
    if (!(event instanceof MouseEvent)) return;
    const { clientX, clientY } = event;
    box.style.translate = `${clientX - start.clientX}px ${clientY - start.clientY}px`;
  };
  const end = (event: Event): void => {
    box.removeEventListener('pointermove', move);
    box.removeEventListener('pointerup', end);
    box.removeEventListener('pointercancel', end);
    const at = box.getBoundingClientRect();
    box.style.removeProperty('translate');
    if (event.type === 'pointerup')
      onDrop({ x: at.left + at.width / 2, y: at.top + at.height / 2 });
  };
  box.setPointerCapture(start.pointerId);
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
}
