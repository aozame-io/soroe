/**
 * Measure addon (preview): while the `measureEnabled` global is on, hovering an element in the
 * canvas draws its margin, border, padding and content boxes with their sizes.
 */
import { definePreviewAddon } from '../../addon';
import type { PreviewApi } from '../../previewApi';
import { type BoxSides, createHoverOverlay, formatSides, px } from './overlay';
import { MEASURE_GLOBAL } from './shared';

function describe(target: Element, { margin, border, padding }: BoxSides): string {
  const r = target.getBoundingClientRect();
  return [
    `${target.tagName.toLowerCase()}  ${px(r.width)} × ${px(r.height)}`,
    `margin ${formatSides(margin)}  border ${formatSides(border)}  padding ${formatSides(padding)}`,
  ].join('\n');
}

export default definePreviewAddon({
  initialGlobals: { [MEASURE_GLOBAL]: false },
  setup(api: PreviewApi) {
    const measure = createHoverOverlay({ name: 'soroeMeasure', label: describe });
    api.onStoryRendered((ctx) => {
      if (ctx.globals[MEASURE_GLOBAL] === true && ctx.viewMode === 'story') measure.enable();
      else measure.disable();
    });
    api.onStoryCleanup(() => {
      measure.disable();
    });
  },
});
