import { holdLayer, moveTo, ringAt, showInWindow } from './guideLayer';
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

/** Shows one step. `tell` hears once it is shown, and whether what it points at was found. */
export function holdGuide(
  { home, card, ring }: GuideParts,
  step: () => { target?: GuideTarget | undefined; side?: GuideSide | undefined },
  tell: (isMissing: boolean) => void,
): GuideHold {
  let target: Element | undefined;
  let seenAt = performance.now();
  let isMissing: boolean | undefined;
  let frame = 0;
  let described: Element | undefined;
  const layer = holdLayer(home, [ring, card], () => target);
  const place = (): void => {
    const box = target?.getBoundingClientRect();
    const room = { width: document.documentElement.clientWidth, height: innerHeight };
    const isRtl = getComputedStyle(target ?? home).direction === 'rtl';
    ringAt(ring, box);
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    moveTo(card, placeGuide(box, size, room, { side: step().side, isRtl }));
  };
  const show = (isGone: boolean): void => {
    const isFirst = isMissing === undefined;
    if (isMissing === isGone) return;
    isMissing = isGone;
    tell(isGone);
    if (target !== undefined) showInWindow(target);
    layer.dock();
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
      layer.dock();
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
  document.addEventListener('keydown', onKey, true);
  look();
  return {
    target: () => target,
    letGo: () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey, true);
      if (described !== undefined) describe(described, card.id, false);
      layer.letGo();
    },
  };
}
