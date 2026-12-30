/**
 * Measure addon (preview): while the `measureEnabled` global is on, hovering an element in the
 * canvas draws its margin, border, padding and content boxes with their sizes, and rulers stand along
 * the canvas.
 */
import type { HoverOverlay } from '#ui/overlay';
import type { Rulers } from '#ui/rulers';

import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { pageWords } from '../../common/pageWords';
import { MEASURE_GLOBAL } from './shared';

async function loadRulers(): Promise<(boxes: HoverOverlay) => Rulers> {
  const { createRulers } = await import('#ui/rulers');
  return (boxes) => createRulers({ onPause: boxes.setPaused, words: pageWords });
}

export default definePreviewAddon({
  initialGlobals: { [MEASURE_GLOBAL]: false },
  setup(api: PreviewApi) {
    let on = false;
    let tools: { boxes: HoverOverlay; rulers: Rulers } | undefined;
    let loading: Promise<void> | undefined;
    const apply = (): void => {
      if (on) {
        tools?.boxes.enable();
        tools?.rulers.enable();
      } else {
        tools?.boxes.disable();
        tools?.rulers.disable();
      }
    };
    const loadBoxes = async (): Promise<HoverOverlay> => {
      const { createHoverOverlay, describeBoxes, RULER_SIZE } = await import('#ui/overlay');
      return createHoverOverlay({
        name: 'soroeMeasure',
        label: describeBoxes,
        inset: RULER_SIZE + 4,
        onDraw: (target) => tools?.rulers.shade(target),
      });
    };
    /** What draws the boxes and the rulers is read when the tool is first turned on. */
    const load = async (): Promise<void> => {
      const [boxes, rulersFor] = await Promise.all([loadBoxes(), loadRulers()]);
      tools = { boxes, rulers: rulersFor(boxes) };
      apply();
    };
    const set = (next: boolean): void => {
      on = next;
      if (on) loading ??= load();
      apply();
    };
    api.onStoryRendered((ctx) => {
      set(ctx.globals[MEASURE_GLOBAL] === true && ctx.viewMode === 'story');
    });
    api.onStoryCleanup(() => {
      set(false);
    });
  },
});
