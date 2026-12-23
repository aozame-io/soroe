/** The numbered pins on the elements that have notes. They let clicks through to the story. */
import { followStory } from '../measure/follow';
import { canvasScale } from '../measure/overlay';
import { find } from './selector';
import type { Pin } from './shared';

const SIZE = 20;
/** How far the pins of one element are apart, in pins: they overlap a little, and each number shows. */
const STEP = 0.8;

function marker(number: number): HTMLElement {
  const el = document.createElement('div');
  el.dataset['soroePin'] = String(number);
  el.textContent = String(number);
  Object.assign(el.style, {
    position: 'absolute',
    boxSizing: 'border-box',
    display: 'grid',
    placeItems: 'center',
    font: '600 11px/1 system-ui, sans-serif',
    color: '#fff',
    background: '#4f46e5',
    border: '2px solid #fff',
    borderRadius: '50% 50% 50% 0',
    boxShadow: '0 1px 4px rgb(0 0 0 / 40%)',
  });
  return el;
}

/** Shows the pins until the returned function is called. They follow their elements. */
export function showPins(pins: readonly Pin[]): () => void {
  const layer = document.createElement('div');
  layer.dataset['soroePins'] = '';
  layer.ariaHidden = 'true'; // the panel lists the notes
  Object.assign(layer.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483645',
    overflow: 'hidden',
    pointerEvents: 'none',
  });
  const markers = pins.map(({ number, selector }) => ({ el: marker(number), selector }));
  layer.append(...markers.map(({ el }) => el));

  const place = (): void => {
    const size = SIZE / canvasScale(); // as large in a small canvas
    /** How many pins each element has so far: the next one goes beside them, or it would cover them. */
    const pinned = new Map<Element, number>();
    for (const { el, selector } of markers) {
      const target = find(selector);
      el.style.display = target === undefined ? 'none' : 'grid';
      if (target === undefined) continue;
      const before = pinned.get(target) ?? 0;
      pinned.set(target, before + 1);
      const { right, top } = target.getBoundingClientRect();
      const corner = right - size / 2 - before * size * STEP;
      Object.assign(el.style, {
        width: `${String(size)}px`,
        height: `${String(size)}px`,
        fontSize: `${String((11 * size) / SIZE)}px`,
        left: `${String(Math.max(0, Math.min(corner, innerWidth - size)))}px`,
        top: `${String(Math.max(0, top - size / 2))}px`,
      });
    }
  };
  document.body.append(layer);
  const stop = followStory(place);
  return () => {
    stop();
    layer.remove();
  };
}
