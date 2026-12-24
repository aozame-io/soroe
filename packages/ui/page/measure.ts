import { createHoverOverlay, describeBoxes } from './overlay';
import { createRulers } from './rulers';
import { THICKNESS } from './rulerSize';
import { sayWith, type PageToolOptions } from './say';

/**
 * Measures the page: the margin, border, padding and size of the element under the pointer, rulers
 * with guide lines, distances by dragging, and gaps between two elements while Alt is held. Returns
 * what ends it.
 */
export function measurePage({ words }: PageToolOptions = {}): () => void {
  const boxes = createHoverOverlay({
    name: 'soroeMeasure',
    label: describeBoxes,
    inset: THICKNESS + 4,
    onDraw: (target) => rulers.shade(target),
  });
  const rulers = createRulers(boxes.setPaused, sayWith(words));
  boxes.enable();
  rulers.enable();
  return () => {
    boxes.disable();
    rulers.disable();
  };
}
