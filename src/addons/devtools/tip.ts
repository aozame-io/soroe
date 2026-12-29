/**
 * When the box with the styles comes up beside the element under the pointer. Najimu's inspector shows it
 * at once and always, so it is held back here until Najimu can do that.
 */
import { elementAt } from '#ui/overlay';

import { TIP_DELAY, type TipDelay } from './shared';

export type Tip = {
  /** After the inspector was turned on. */
  start: () => void;
  stop: () => void;
  setDelay: (delay: TipDelay) => void;
};

/** The words of the inspector: the last thing in what it draws. */
const box = (): HTMLElement | undefined => {
  const last = document.querySelector('[data-soroe-inspect]')?.lastElementChild;
  return last instanceof HTMLElement ? last : undefined;
};

const show = (on: boolean): void => {
  const el = box();
  if (el !== undefined) el.style.visibility = on ? '' : 'hidden';
};

export function createTip(): Tip {
  let delay: TipDelay = TIP_DELAY;
  let listening: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let at: EventTarget | null | undefined;

  const wait = (): void => {
    clearTimeout(timer);
    show(delay === 0);
    if (typeof delay === 'number' && delay > 0) timer = setTimeout(show, delay, true);
  };
  const moved = (to: EventTarget | null | undefined): void => {
    if (to === at) return;
    at = to;
    wait();
  };
  return {
    start: () => {
      if (listening !== undefined) return;
      listening = new AbortController();
      const { signal } = listening;
      document.addEventListener('pointermove', (e) => moved(elementAt(e.clientX, e.clientY)), {
        signal,
      });
      document.addEventListener('focusin', (e) => moved(e.composedPath()[0]), { signal });
    },
    stop: () => {
      listening?.abort();
      listening = undefined;
      clearTimeout(timer);
      at = undefined;
    },
    setDelay: (next) => {
      delay = next;
      if (listening !== undefined) wait();
    },
  };
}
