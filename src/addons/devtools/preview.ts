/**
 * DevTools addon (preview): the parts of the browser's DevTools that help when looking at a
 * component, inside the canvas. They follow globals, so a link or a story can carry them.
 */
import { createInspector, emulatePage, type PageEmulator } from '#ui/inspect';

import { pageWords } from '../../client/pageWords';
import type { PreviewApi } from '../../previewApi';
import { definePreviewAddon } from '../../story/addon';
import type { StoryContext } from '../../types';
import { watchConsole } from './console';
import { CONSOLE_EVENT, INSPECT_GLOBAL, RENDERING_GLOBAL, renderingOf } from './shared';

/** Set up once the canvas starts; stays undefined when stories run without one (unit tests). */
let emulator: PageEmulator | undefined;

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
    const inspector = createInspector({
      matchMedia: globalThis.matchMedia.bind(globalThis),
      words: pageWords,
    });
    emulator = emulatePage();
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
