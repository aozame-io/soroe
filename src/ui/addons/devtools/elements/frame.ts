/** The line around an element on the canvas. It is outside of <body>, and lets the pointer through. */
import { followStory } from '../../measure/follow';

/** Keeps the element's own border in sight. */
const GAP = 2;

export function createFrame(): { on: (el: Element | undefined) => void } {
  let stop: (() => void) | undefined;
  let shown: Element | undefined;
  return {
    on: (el) => {
      if (el === shown) return;
      stop?.();
      stop = undefined;
      shown = el;
      if (el === undefined) return;
      const box = document.createElement('div');
      box.dataset['soroeChosen'] = '';
      box.ariaHidden = 'true';
      Object.assign(box.style, {
        position: 'fixed',
        zIndex: '2147483644',
        pointerEvents: 'none',
        outline: '2px solid #4f46e5',
        outlineOffset: `${String(GAP)}px`,
      });
      document.documentElement.append(box);
      const unfollow = followStory(() => {
        const { left, top, width, height } = el.getBoundingClientRect();
        Object.assign(box.style, {
          left: `${String(left)}px`,
          top: `${String(top)}px`,
          width: `${String(width)}px`,
          height: `${String(height)}px`,
        });
      });
      stop = () => {
        unfollow();
        box.remove();
      };
    },
  };
}
