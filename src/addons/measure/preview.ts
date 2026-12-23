import type { PreviewApi } from '../../previewApi';
/**
 * Measure addon (preview): while the `measureEnabled` global is on, hovering an element in the
 * canvas draws its margin, border, padding and content boxes with their sizes, and rulers stand along
 * the canvas (./rulers.ts).
 */
import { definePreviewAddon } from '../../story/addon';
import { type BoxSides, createHoverOverlay, formatSides, px } from './overlay';
import type { Rulers } from './rulers';
import { THICKNESS } from './rulerSize';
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
    let on = false;
    let rulers: Rulers | undefined;
    let loading: Promise<void> | undefined;
    const measure = createHoverOverlay({
      name: 'soroeMeasure',
      label: describe,
      inset: THICKNESS + 4,
      onDraw: (target) => rulers?.shade(target),
    });
    const load = async (): Promise<void> => {
      const { createRulers } = await import('./rulers');
      rulers = createRulers(measure.setPaused);
      if (on) rulers.enable();
    };
    const set = (next: boolean): void => {
      on = next;
      if (on) {
        measure.enable();
        loading ??= load();
        rulers?.enable();
      } else {
        measure.disable();
        rulers?.disable();
      }
    };
    api.onStoryRendered((ctx) => {
      set(ctx.globals[MEASURE_GLOBAL] === true && ctx.viewMode === 'story');
    });
    api.onStoryCleanup(() => {
      set(false);
    });
  },
});
