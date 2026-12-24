/** A row that a finger pushes aside to show the actions behind it. The button in the row does the same. */
import { followPointer } from './drag';

/** A move is a swipe from here on, in px: less is a press with a shaky finger. */
const SLOP = 8;
/** Flicked faster than this, in px per ms, the way of the flick decides. */
const FAST = 0.3;

/**
 * How much of the actions shows, in px, when the pointer is `dx` from where it went down. They are at
 * the end of the row: a move towards the start shows them. `towardsStart` is -1 where lines go from
 * left to right, and 1 where they go from right to left.
 */
export function shownAt(dx: number, wasOpen: boolean, width: number, towardsStart: -1 | 1): number {
  const shown = (wasOpen ? width : 0) + dx * towardsStart;
  return Math.min(width, Math.max(0, shown));
}

/** Whether letting go here leaves the actions shown. `speed` is positive towards showing them. */
export function staysOpen(shown: number, speed: number, width: number): boolean {
  if (speed > FAST) return true;
  if (speed < -FAST) return false;
  return shown > width / 2;
}

type Row = {
  /** What moves. */
  content: HTMLElement;
  /** What is behind it. */
  actions: HTMLElement;
  isOpen: () => boolean;
  setOpen: (open: boolean) => void;
};

function stop(e: Event): void {
  e.stopPropagation();
  e.preventDefault();
}
/** The press that ends a swipe is not a press on what is in the row. */
export function swallowClick(el: HTMLElement): void {
  el.addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => el.removeEventListener('click', stop, { capture: true }));
}

/** Starts listening on the row; the function it returns stops it. */
export function swipeToShow({ content, actions, isOpen, setOpen }: Row): () => void {
  let swiping = false;
  let wasOpen = false;
  let shown = 0;
  const towardsStart = (): -1 | 1 => (getComputedStyle(content).direction === 'rtl' ? 1 : -1);
  const rest = (): void => {
    swiping = false;
    content.style.removeProperty('translate');
    content.style.removeProperty('transition');
    actions.style.removeProperty('visibility');
    content.parentElement?.style.removeProperty('user-select');
  };
  return followPointer(content, {
    capture: false,
    onStart: () => {
      wasOpen = isOpen();
      return true;
    },
    onMove: ({ dx, dy }, e) => {
      if (!swiping) {
        // Up and down is the page scrolling
        if (Math.abs(dx) < SLOP || Math.abs(dx) < Math.abs(dy)) return;
        swiping = true;
        if ('setPointerCapture' in content) content.setPointerCapture(e.pointerId);
        content.style.setProperty('transition', 'none');
        actions.style.setProperty('visibility', 'visible');
        // A mouse that drags would select the words it passes
        content.parentElement?.style.setProperty('user-select', 'none');
        getSelection()?.removeAllRanges();
      }
      shown = shownAt(dx, wasOpen, actions.offsetWidth, towardsStart());
      content.style.setProperty('translate', `${String(shown * towardsStart())}px 0`);
    },
    onEnd: ({ vx, cancelled }) => {
      if (!swiping) return;
      const open = cancelled ? wasOpen : staysOpen(shown, vx * towardsStart(), actions.offsetWidth);
      rest();
      if (!cancelled) swallowClick(content);
      setOpen(open);
    },
  });
}
