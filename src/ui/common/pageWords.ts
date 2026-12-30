/**
 * What Najimu's tools over a page say (the rulers, Inspect, the color picker), in the language of
 * Soroe's UI. They ask by the English text, each time they say it.
 */
import type { PageWords } from '#ui/inspect';

import type { MessageKey } from '../locales/ja';
import { t } from './i18n';

const TEXTS = [
  'Horizontal ruler: add a vertical guide',
  'Vertical ruler: add a horizontal guide',
  'Click to add a guide, or drag one out',
  'Remove all guides',
  'Vertical guide',
  'Horizontal guide',
  'Drag or use the arrow keys. Delete removes the guide.',
  'Drag to measure. Hold {key} and move to another element for the gap. Click a ruler for a guide.',
  'Close',
  'Contrast',
  'Click to pick a color. Esc cancels.',
  'Text color',
  'Background color',
  'Fill color',
  'Stroke color',
] as const satisfies readonly (MessageKey & keyof PageWords)[];

export const pageWords: PageWords = {};
// The language can still change after a tool was made
TEXTS.forEach((text) => {
  Object.defineProperty(pageWords, text, { get: () => t(text) });
});
