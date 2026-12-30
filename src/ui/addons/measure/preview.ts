/**
 * Measure addon (preview): while the `measureEnabled` global is on, hovering an element in the
 * canvas draws its margin, border, padding and content boxes with their sizes, and rulers stand along
 * the canvas.
 */
import { createHoverOverlay, describeBoxes, RULER_SIZE } from '#ui/overlay';
import type { Rulers } from '#ui/rulers';

import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { pageWords } from '../../common/pageWords';
import { MEASURE_GLOBAL } from './shared';

export default definePreviewAddon({
  initialGlobals: { [MEASURE_GLOBAL]: false },
  setup(api: PreviewApi) {
    let on = false;
    let rulers: Rulers | undefined;
    let loading: Promise<void> | undefined;
    const measure = createHoverOverlay({
      name: 'soroeMeasure',
      label: describeBoxes,
      inset: RULER_SIZE + 4,
      onDraw: (target) => rulers?.shade(target),
    });
    const load = async (): Promise<void> => {
      const { createRulers } = await import('#ui/rulers');
      rulers = createRulers({ onPause: measure.setPaused, words: pageWords });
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
