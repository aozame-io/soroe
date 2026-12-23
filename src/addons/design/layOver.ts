/** Lays the image of a design over the component. Loaded when first used. */
import { followStory } from '../measure/follow';
import type { Overlay } from './shared';

const isBare = (el: Element): boolean => {
  const { backgroundColor, backgroundImage } = getComputedStyle(el);
  return (
    /^(?:|transparent|rgba\(0, 0, 0, 0\))$/u.test(backgroundColor) &&
    !/url|gradient/u.test(backgroundImage)
  );
};

/**
 * Colors blend with what the page itself paints. A story without a background shows the catalog behind
 * it, and the image would keep its colors there.
 */
function paintPage(): (() => void) | undefined {
  const { documentElement: page, body } = document;
  if (!isBare(page) || !isBare(body)) return undefined;
  const before = page.style.backgroundColor;
  page.style.backgroundColor = 'Canvas';
  return () => {
    page.style.backgroundColor = before;
  };
}

/** Shows the image until the returned function is called. It lets clicks through and scrolls along. */
export function layOver({ src, scale, opacity, difference, x, y }: Overlay): () => void {
  const img = document.createElement('img');
  img.dataset['soroeDesign'] = '';
  img.alt = ''; // the panel shows and names the design
  img.src = src;
  Object.assign(img.style, {
    position: 'fixed',
    zIndex: '2147483644',
    maxWidth: 'none',
    margin: '0',
    pointerEvents: 'none',
    opacity: String(opacity),
    mixBlendMode: difference ? 'difference' : 'normal',
  });
  const place = (): void => {
    // The wrapper of Soroe fills the canvas; the component is what is in it
    const box = document.querySelector('#storybook-root > *')?.getBoundingClientRect();
    Object.assign(img.style, {
      left: `${String((box?.left ?? 0) + x)}px`,
      top: `${String((box?.top ?? 0) + y)}px`,
      ...(img.naturalWidth === 0 ? {} : { width: `${String(img.naturalWidth / scale)}px` }),
    });
  };
  const unpaint = difference ? paintPage() : undefined;
  img.addEventListener('load', place);
  document.body.append(img);
  const stop = followStory(place);
  return () => {
    stop();
    unpaint?.();
    img.remove();
  };
}
