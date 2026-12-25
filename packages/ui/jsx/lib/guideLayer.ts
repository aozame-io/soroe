/**
 * Keeps something of ours over the page, also while a modal dialog is open: all behind one is inert,
 * also what is over it. So it goes into the dialog, and out again.
 */

export type GuideLayer = {
  /** Puts the parts where they belong now, and shows them. Costs nothing where they are already. */
  dock: () => void;
  letGo: () => void;
};

function layerFor(home: HTMLElement, target: Element | undefined): Element {
  const modal =
    target?.closest('dialog:modal') ?? [...document.querySelectorAll('dialog:modal')].at(-1);
  return modal === undefined || modal.contains(home) ? home : modal;
}

/** `home` is where the parts are unless a modal dialog is open. `target`: what they are about. */
export function holdLayer(
  home: HTMLElement,
  parts: readonly HTMLElement[],
  target: () => Element | undefined,
): GuideLayer {
  let isShown = false;
  /** What has the focus in the parts, if it is there. */
  let focused: HTMLElement | undefined;
  const dock = (): void => {
    const layer = layerFor(home, target());
    const away = parts.filter((el) => el.parentElement !== layer || !el.matches(':popover-open'));
    if (away.length === 0) return;
    away.forEach((el) => {
      // Only put back where it was: nobody should see it come in again
      el.toggleAttribute('data-still', isShown);
      layer.append(el);
      el.showPopover();
    });
    isShown = true;
    // Whoever moves an element takes the focus out of it
    if (focused?.isConnected === true && document.activeElement === document.body)
      focused.focus({ preventScroll: true });
  };
  const onFocus = (e: FocusEvent): void => {
    const { target: at } = e;
    focused = at instanceof HTMLElement && parts.some((part) => part.contains(at)) ? at : undefined;
  };
  // hono/jsx puts what it has drawn back where it was with every change of the app
  const drawn = new MutationObserver(() => {
    if (isShown && home.isConnected) dock();
  });
  drawn.observe(home, { childList: true });
  document.addEventListener('focusin', onFocus, true);
  return {
    dock,
    letGo: () => {
      drawn.disconnect();
      document.removeEventListener('focusin', onFocus, true);
      parts.forEach((el) => {
        if (el.isConnected && el.matches(':popover-open')) el.hidePopover();
      });
    },
  };
}

/** Between what is explained and the line around it. */
const ROOM = 4;
const px = (n: number): string => `${String(Math.round(n))}px`;

/** Written only when it changes: this runs in every frame. */
export function moveTo(
  el: HTMLElement,
  place: Record<'left' | 'top', number>,
  size?: DOMRect,
): void {
  const next: Record<string, string> = { left: px(place.left), top: px(place.top) };
  if (size !== undefined) {
    next['width'] = px(size.width + 2 * ROOM);
    next['height'] = px(size.height + 2 * ROOM);
  }
  Object.entries(next).forEach(([name, value]) => {
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
  });
}

/** Puts the line around something, or nowhere: then what it darkens is the whole window. */
export function ringAt(ring: HTMLElement, box: DOMRect | undefined): void {
  ring.toggleAttribute('data-around', box !== undefined);
  if (box === undefined)
    moveTo(ring, { left: document.documentElement.clientWidth / 2, top: innerHeight / 2 });
  else moveTo(ring, { left: box.left - ROOM, top: box.top - ROOM }, box);
}

/** Brings something into the window, if it is not there. */
export function showInWindow(el: Element): void {
  const { top, bottom, height } = el.getBoundingClientRect();
  const isInWindow = top >= 0 && bottom <= innerHeight;
  const large = height > innerHeight / 2 ? 'start' : 'center';
  el.scrollIntoView({ block: isInWindow ? 'nearest' : large, inline: 'nearest' });
}
