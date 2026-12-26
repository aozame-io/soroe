import { createHoverOverlay, elementAt } from '#ui/overlay';

/** Points at an element to pin a note to. Loaded when first used. */
import { t } from '../../client/i18n';
import { nameOf, selectorOf, textOf } from './selector';
import type { Target } from './shared';

function take(e: Event): void {
  e.preventDefault();
  e.stopImmediatePropagation();
}

const px = (n: number): string => String(Math.round(n * 100) / 100);

const inStory = (el: Element | null): el is Element =>
  el !== null && el !== document.documentElement && el !== document.body;

const targetOf = (el: Element): Target => ({
  selector: selectorOf(el),
  name: nameOf(el),
  text: textOf(el),
  width: innerWidth,
  height: innerHeight,
});

/** Starts pointing. `done` gets the element, or nothing on Escape. Returns what stops it. */
export function pickElement(done: (target?: Target) => void): () => void {
  const overlay = createHoverOverlay({
    name: 'soroePinNotes',
    label: (el) => {
      const { width, height } = el.getBoundingClientRect();
      return `${nameOf(el)}  ${px(width)} × ${px(height)}\n${t('Click to add a note. Esc cancels.')}`;
    },
  });
  const cursor = document.createElement('style');
  cursor.textContent = '* { cursor: crosshair !important }';
  const stopping = new AbortController();
  const options = { capture: true, signal: stopping.signal };

  const stop = (): void => {
    stopping.abort();
    overlay.disable();
    cursor.remove();
  };
  const finish = (el?: Element): void => {
    const target = el === undefined ? undefined : targetOf(el);
    stop();
    done(target);
  };

  overlay.enable();
  document.head.append(cursor);
  // The story does not see the click that picks
  (['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const).forEach((type) => {
    document.addEventListener(type, take, options);
  });
  document.addEventListener(
    'click',
    (e) => {
      take(e);
      const el = elementAt(e.clientX, e.clientY);
      // Next to the story there is nothing to write about: keep pointing
      if (inStory(el)) finish(el);
    },
    options,
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' && e.key !== 'Enter') return;
      const [focused] = e.composedPath();
      if (e.key === 'Enter' && !(focused instanceof Element && inStory(focused))) return;
      take(e);
      finish(e.key === 'Enter' && focused instanceof Element ? focused : undefined);
    },
    options,
  );
  return stop;
}
