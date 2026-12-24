import { placeGuide, type GuideSide } from './guidePlace';
/**
 * Keeps the card of a guide beside what it explains, and the line around that, as long as a step is
 * shown. It looks at the page once a frame: things move there without telling anyone.
 */
import {
  describe,
  findTarget,
  holdsOpen,
  isSeen,
  stopFrom,
  stopsIn,
  type GuideTarget,
} from './guideTarget';

/** How long something may take to appear, after a press or on a new page, before the card says it is missing. */
const WAIT = 2000;
/** Between what is explained and the line around it. */
const ROOM = 4;

export type GuideParts = {
  /** Where the card and the line are, unless a modal dialog is open. */
  home: HTMLElement;
  card: HTMLElement;
  ring: HTMLElement;
};

export type GuideHold = {
  /** What the step is about, if it is on the screen now. */
  target: () => Element | undefined;
  letGo: () => void;
};

const px = (n: number): string => `${String(Math.round(n))}px`;

/** Written only when it changes: this runs in every frame. */
function moveTo(el: HTMLElement, place: Record<'left' | 'top', number>, size?: DOMRect): void {
  const next: Record<string, string> = { left: px(place.left), top: px(place.top) };
  if (size !== undefined) {
    next['width'] = px(size.width + 2 * ROOM);
    next['height'] = px(size.height + 2 * ROOM);
  }
  for (const [name, value] of Object.entries(next))
    if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
}

/** All behind a modal dialog is inert, also a card over it. So the card goes into the dialog. */
function layerFor(home: HTMLElement, target: Element | undefined): Element {
  const modal =
    target?.closest('dialog:modal') ?? [...document.querySelectorAll('dialog:modal')].at(-1);
  return modal === undefined || modal.contains(home) ? home : modal;
}

/** Shows one step. `tell` hears once it is shown, and whether what it points at was found. */
export function holdGuide(
  { home, card, ring }: GuideParts,
  step: () => { target?: GuideTarget | undefined; side?: GuideSide | undefined },
  tell: (isMissing: boolean) => void,
): GuideHold {
  let target: Element | undefined;
  let seenAt = performance.now();
  let isMissing: boolean | undefined;
  let isShown = false;
  let frame = 0;
  let described: Element | undefined;
  /** What has the focus in the card, if it is there. */
  let focused: HTMLElement | undefined;

  const dock = (): void => {
    const layer = layerFor(home, target);
    const away = [ring, card].filter(
      (el) => el.parentElement !== layer || !el.matches(':popover-open'),
    );
    if (away.length === 0) return;
    // Only put back where it was: nobody should see it come in again
    card.toggleAttribute('data-still', isShown);
    isShown = true;
    for (const el of away) {
      layer.append(el);
      el.showPopover();
    }
    // Whoever moves an element takes the focus out of it
    if (focused?.isConnected === true && document.activeElement === document.body)
      focused.focus({ preventScroll: true });
  };
  const place = (): void => {
    const box = target?.getBoundingClientRect();
    const room = { width: document.documentElement.clientWidth, height: innerHeight };
    const isRtl = getComputedStyle(target ?? home).direction === 'rtl';
    ring.toggleAttribute('data-around', box !== undefined);
    if (box === undefined) moveTo(ring, { left: room.width / 2, top: room.height / 2 });
    else moveTo(ring, { left: box.left - ROOM, top: box.top - ROOM }, box);
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    moveTo(card, placeGuide(box, size, room, { side: step().side, isRtl }));
  };
  const show = (isGone: boolean): void => {
    const isFirst = isMissing === undefined;
    if (isMissing === isGone) return;
    isMissing = isGone;
    tell(isGone);
    if (target !== undefined) {
      const { top, bottom, height } = target.getBoundingClientRect();
      const isInWindow = top >= 0 && bottom <= innerHeight;
      const large = height > innerHeight / 2 ? 'start' : 'center';
      target.scrollIntoView({ block: isInWindow ? 'nearest' : large, inline: 'nearest' });
    }
    dock();
    place();
    if (!isFirst) return;
    if (target === undefined || !holdsOpen(target)) card.focus({ preventScroll: true });
    else {
      // The card does not get the focus, so a screen reader reads it at the item instead
      described = target;
      describe(target, card.id, true);
    }
  };
  const look = (): void => {
    frame = requestAnimationFrame(look);
    // Not on the page yet (hono/jsx says so before it is), or just taken off it
    if (!home.isConnected) return;
    const { target: wanted } = step();
    if (wanted === undefined) show(false);
    else {
      if (target === undefined || !isSeen(target)) target = findTarget(wanted);
      if (target !== undefined) {
        seenAt = performance.now();
        show(false);
      } else if (performance.now() - seenAt > WAIT) show(true);
    }
    if (isMissing !== undefined) {
      dock();
      // Gone a moment ago: the card stays where it is until something is there again
      if (target !== undefined || wanted === undefined || isMissing) place();
    }
  };
  // Tab goes from the card to what it explains, and Shift+Tab back
  const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Tab' || target === undefined || !(e.target instanceof Element)) return;
    const own = stopsIn(card);
    let next: HTMLElement | undefined;
    if (!e.shiftKey && e.target === own.at(-1)) next = stopFrom(target, card);
    else if (e.shiftKey && e.target === stopsIn(target)[0]) next = own.at(-1);
    if (next === undefined) return;
    e.preventDefault();
    next.focus();
  };
  const onFocus = (e: FocusEvent): void => {
    focused = e.target instanceof HTMLElement && card.contains(e.target) ? e.target : undefined;
  };
  // hono/jsx puts what it has drawn back where it was with every change of the app
  const drawn = new MutationObserver(() => {
    if (isMissing !== undefined && home.isConnected) dock();
  });
  drawn.observe(home, { childList: true });
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('focusin', onFocus, true);
  look();
  return {
    target: () => target,
    letGo: () => {
      cancelAnimationFrame(frame);
      drawn.disconnect();
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocus, true);
      if (described !== undefined) describe(described, card.id, false);
      for (const el of [ring, card])
        if (el.isConnected && el.matches(':popover-open')) el.hidePopover();
    },
  };
}
