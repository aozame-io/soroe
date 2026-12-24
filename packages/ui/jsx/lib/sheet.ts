/** What a `Drawer` at the bottom does more than one at the side: it is pulled down, and stays above the keyboard. */
import { followPointer } from './drag';

/** Pulled further than this part of its height, it closes. */
const FAR = 0.3;
/** Or flicked down faster than this, in px per ms. */
const FAST = 0.5;

/** Whether letting go here closes the sheet. */
export function closesAt(dy: number, vy: number, height: number): boolean {
  if (dy <= 0) return false;
  return dy > height * FAR || vy > FAST;
}

/**
 * The handle pulls the sheet down with the finger. Let go far or fast enough it closes, else it
 * goes back. The close button and Escape do the same without a pull.
 */
export function pullToClose(handle: HTMLElement, dialog: HTMLDialogElement): () => void {
  const back = (): void => {
    dialog.style.removeProperty('translate');
    dialog.style.removeProperty('transition');
  };
  return followPointer(handle, {
    onMove: ({ dy }) => {
      // It follows the finger at once, and never above where it lies
      dialog.style.setProperty('transition', 'none');
      dialog.style.setProperty('translate', `0 ${String(Math.max(0, dy))}px`);
    },
    onEnd: ({ dy, vy, cancelled }) => {
      const closes = !cancelled && closesAt(dy, vy, dialog.getBoundingClientRect().height);
      back();
      if (closes) dialog.close();
    },
  });
}

type Viewport = Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>;

/**
 * How much of the window's bottom the keyboard on the screen covers, in px. On a page zoomed with
 * two fingers the visible part is smaller without any keyboard, and the two cannot be told apart
 * for sure: the sheet then stays at the bottom.
 */
export function keyboardHeight(windowHeight: number, visual: Viewport): number {
  if (visual.scale > 1) return 0;
  return Math.max(0, Math.round(windowHeight - visual.height - visual.offsetTop));
}

/**
 * Safari on a phone lays the keyboard over the page and leaves the window as high as it was, so a
 * sheet at the bottom would be behind it. This keeps `--keyboard` on the sheet at the covered height.
 */
export function aboveKeyboard(dialog: HTMLDialogElement): () => void {
  // Not in every browser, whatever the types say
  const visual = 'visualViewport' in globalThis ? globalThis.visualViewport : null;
  if (visual === null) return () => undefined;
  const place = (): void => {
    dialog.style.setProperty(
      '--keyboard',
      `${String(keyboardHeight(globalThis.innerHeight, visual))}px`,
    );
  };
  place();
  visual.addEventListener('resize', place);
  visual.addEventListener('scroll', place);
  return () => {
    visual.removeEventListener('resize', place);
    visual.removeEventListener('scroll', place);
  };
}
