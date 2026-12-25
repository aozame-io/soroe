/** Shows the words about something while the pointer or the focus is on it, as WCAG 1.4.13 asks. */
import { describe } from './guideTarget';
import { holdBeside } from './popup';

/** As for `Tooltip`: a pointer that only passes opens nothing, and one on its way to the words keeps them. */
const OPEN_AFTER = 400;
const CLOSE_AFTER = 150;

const matchOf = (at: Element, selector: string): Element | null => {
  try {
    return at.closest(selector);
  } catch {
    return null; // not a selector: the other tips still work
  }
};

type Open = { tip: HTMLElement; el: Element; letGo: () => void };

/** The children of `area` are the words, in the order of `targets`. */
export function holdGuideTips(area: HTMLElement, targets: () => readonly string[]): () => void {
  let open: Open | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const hide = (): void => {
    clearTimeout(timer);
    open?.letGo();
    open = undefined;
  };
  const show = (el: Element, tip: HTMLElement): void => {
    clearTimeout(timer);
    if (open?.el === el && open.tip === tip) return;
    hide();
    // A guide that runs says what there is to say
    if (document.querySelector('[data-guide]') !== null) return;
    describe(el, tip.id, true);
    tip.showPopover();
    const stopPlacing = holdBeside(tip, el, { side: 'above', align: 'start' });
    open = {
      tip,
      el,
      letGo: () => {
        stopPlacing();
        describe(el, tip.id, false);
        if (tip.isConnected) tip.hidePopover();
      },
    };
  };
  /** What an event is about, and the words for it. */
  const found = (e: Event): { el: Element; tip: HTMLElement } | undefined => {
    if (!(e.target instanceof Element)) return undefined;
    // oxlint-disable-next-line no-restricted-syntax -- runs for every move of the pointer: stops at the first one that matches
    for (const [i, selector] of targets().entries()) {
      const el = matchOf(e.target, selector);
      const tip = area.children[i];
      if (el !== null && tip instanceof HTMLElement) return { el, tip };
    }
    return undefined;
  };
  const listeners = {
    focusin: (e: Event) => {
      const at = found(e);
      if (at === undefined) hide();
      // At once, so that a screen reader reads it with the name of the field
      else show(at.el, at.tip);
    },
    focusout: () => {
      hide();
    },
    pointerover: (e: Event) => {
      const isOnTip = e.target instanceof Node && open?.tip.contains(e.target) === true;
      const at = found(e);
      clearTimeout(timer);
      if (isOnTip || (at !== undefined && at.el === open?.el)) return;
      if (at !== undefined)
        timer = setTimeout(() => {
          if (at.el.isConnected) show(at.el, at.tip);
        }, OPEN_AFTER);
      // What has the focus keeps its words
      else if (open?.el.contains(document.activeElement) === false)
        timer = setTimeout(hide, CLOSE_AFTER);
    },
    keydown: (e: Event) => {
      if (!(e instanceof KeyboardEvent) || e.key !== 'Escape' || open === undefined) return;
      // Only the words, not also the dialog they are in
      e.preventDefault();
      e.stopPropagation();
      hide();
    },
  };
  Object.entries(listeners).forEach(([type, run]) => {
    document.addEventListener(type, run, true);
  });
  return () => {
    Object.entries(listeners).forEach(([type, run]) => {
      document.removeEventListener(type, run, true);
    });
    hide();
  };
}
