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
import type { Session } from './elements/session';
import {
  ACT,
  CONSOLE_EVENT,
  type ElementsAction,
  HTML,
  INSPECT_GLOBAL,
  RENDERING_GLOBAL,
  renderingOf,
  TIP,
  type TipDelay,
  VIEW,
  WATCH,
} from './shared';
import { createTip } from './tip';

/** Set up once the canvas starts; stays undefined when stories run without one (unit tests). */
let emulator: PageEmulator | undefined;

/** Only for a story on its own: on docs pages the stories share one page. */
const emulate = (context: StoryContext): void => {
  emulator?.apply(
    context.viewMode === 'story' ? renderingOf(context.globals[RENDERING_GLOBAL]) : {},
  );
};

/** What the Elements panel works with. It starts when the panel is first shown. */
function elementsOf(
  api: PreviewApi,
  matchMedia: (query: string) => MediaQueryList,
  onPinned: () => void,
): () => Session | undefined {
  let session: Session | undefined;
  let loading: Promise<Session> | undefined;
  const load = async (): Promise<Session> => {
    const { createSession } = await import('./elements/session');
    session = createSession({
      matchMedia,
      onPinned,
      send: (view) => api.emit(VIEW, view),
      sendHtml: (node, html) => api.emit(HTML, node, html),
    });
    const context = api.currentContext();
    if (context !== undefined) {
      session.inspect(context.globals[INSPECT_GLOBAL] === true);
      if (context.viewMode === 'story') session.rendered(context);
    }
    return session;
  };
  const watch = async (on: boolean): Promise<void> => {
    if (!on && loading === undefined) return;
    loading ??= load();
    const started = await loading;
    started.watch(on);
  };
  const act = async (action: ElementsAction): Promise<void> => {
    const started = await loading;
    started?.act(action);
  };
  api.on(WATCH, (on: never) => void watch(on));
  api.on(ACT, (action: never) => void act(action));
  return () => session;
}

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
    const matchMedia = globalThis.matchMedia.bind(globalThis);
    const inspector = createInspector({ matchMedia, words: pageWords });
    const tip = createTip();
    api.on(TIP, (delay: TipDelay) => tip.setDelay(delay));
    let inspecting = false;
    // A chosen element is in the panel: the box at the pointer would only be in the way of using the story
    const showBox = (): void => {
      if (inspecting && elements()?.isPinned() !== true) {
        inspector.enable();
        tip.start();
      } else {
        tip.stop();
        inspector.disable();
      }
    };
    const elements = elementsOf(api, matchMedia, showBox);
    emulator = emulatePage();
    const messages = watchConsole((list) => {
      api.emit(CONSOLE_EVENT, list);
    });
    api.onStoryRendered((context) => {
      emulate(context);
      inspecting = context.globals[INSPECT_GLOBAL] === true && context.viewMode === 'story';
      elements()?.inspect(inspecting);
      if (context.viewMode === 'story') elements()?.rendered(context);
      showBox();
    });
    api.onStoryCleanup(() => {
      inspecting = false;
      tip.stop();
      inspector.disable();
      elements()?.leave();
      messages.clear();
    });
    api.onDocsRendered(() => {
      emulator?.apply({});
    });
  },
});
