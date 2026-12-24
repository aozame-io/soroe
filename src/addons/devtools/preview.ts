import { createEmulator, type Emulator } from '#ui/page/emulate';
import { createInspector } from '#ui/page/inspect';

/**
 * DevTools addon (preview): the parts of the browser's DevTools that help when looking at a
 * component, inside the canvas. They follow globals, so a link or a story can carry them.
 */
import { t } from '../../client/i18n';
import type { PreviewApi } from '../../previewApi';
import { definePreviewAddon } from '../../story/addon';
import type { StoryContext } from '../../types';
import { watchConsole } from './console';
import { CONSOLE_EVENT, INSPECT_GLOBAL, RENDERING_GLOBAL, renderingOf } from './shared';

/** Set up once the canvas starts; stays undefined when stories run without one (unit tests). */
let emulator: Emulator | undefined;

/** Only for a story on its own: on docs pages the stories share one page. */
const emulate = (context: StoryContext): void => {
  emulator?.apply(
    context.viewMode === 'story' ? renderingOf(context.globals[RENDERING_GLOBAL]) : {},
  );
};

export default definePreviewAddon({
  initialGlobals: { [INSPECT_GLOBAL]: false },
  decorators: [
    (Story, context) => {
      // Before the story renders, so that code reading `matchMedia` sees the emulated answer.
      emulate(context);
      const story: unknown = Story();
      return story;
    },
  ],
  setup(api: PreviewApi) {
    const inspector = createInspector(globalThis.matchMedia.bind(globalThis), t);
    emulator = createEmulator();
    const messages = watchConsole((list) => {
      api.emit(CONSOLE_EVENT, list);
    });
    api.onStoryRendered((context) => {
      emulate(context);
      if (context.globals[INSPECT_GLOBAL] === true && context.viewMode === 'story')
        inspector.enable();
      else inspector.disable();
    });
    api.onStoryCleanup(() => {
      inspector.disable();
      messages.clear();
    });
    api.onDocsRendered(() => {
      emulator?.apply({});
    });
  },
});
