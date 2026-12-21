/**
 * Preview runtime: runs inside the iframe, loads CSF modules lazily,
 * composes stories and mounts them with the configured renderer.
 */
import { storiesOf, type CsfModule } from '../../compose';
import type { Args, RendererModule } from '../../types';
import { listenToManager, send, type ToManager, type ViewMode } from '../channel';
import { serializable, serializeArgs } from '../serialize';
import { createController } from './controller';
import { createLoader, fetchIndex } from './loader';
import { globalTypesOf, initialGlobalsOf, parseJsonParam } from './previewAnnotations';
import { createRecorder } from './recorder';
import { endCapture, prepareCapture } from './visual';

export type PreviewOptions = {
  renderer: RendererModule;
  preview: unknown;
  importers: Record<string, () => Promise<CsfModule>>;
};

/** Fire-and-forget for message handlers: failures are already shown in the canvas, log the rest. */
async function run(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    console.error(error);
  }
}

const TYPING = /^(?:INPUT|TEXTAREA|SELECT)$/u;

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || TYPING.test(target.tagName));
}

export async function start(options: PreviewOptions): Promise<void> {
  const { renderer, preview } = options;
  const embedded = globalThis.parent !== globalThis.window;
  const recorder = createRecorder();
  const post = (msg: ToManager) => {
    recorder.record(msg);
    if (embedded) send(globalThis.parent, msg);
  };
  const index = await fetchIndex();
  const globals = {
    backgrounds: undefined,
    outline: undefined,
    grid: undefined,
    ...initialGlobalsOf(preview),
  };
  const controller = createController({
    index,
    renderer,
    preview,
    globals,
    load: createLoader(options.importers),
    post,
  });

  listenToManager((msg) => {
    switch (msg.type) {
      case 'selectStory': {
        void run(() => controller.select(msg.id, msg.viewMode, msg.args ?? {}, msg.globals ?? {}));
        break;
      }
      case 'updateArgs': {
        void run(() => controller.updateArgs(msg.args));
        break;
      }
      case 'resetArgs': {
        void run(() => controller.resetArgs(msg.keys));
        break;
      }
      case 'setGlobals': {
        void run(() => controller.setGlobals(msg.globals));
        break;
      }
      case 'rerun': {
        void run(() => controller.rerun());
        break;
      }
      case 'setA11y': {
        void run(() => controller.setA11y(msg.enabled));
        break;
      }
      default: {
        break;
      }
    }
  });

  // Forward keyboard shortcuts to the manager when focus is inside the iframe.
  document.addEventListener('keydown', (e) => {
    if (isTyping(e.target)) return;
    post({
      type: 'shortcut',
      key: e.key,
      shift: e.shiftKey,
      alt: e.altKey,
      meta: e.metaKey || e.ctrlKey,
    });
  });

  post({
    type: 'previewReady',
    globalTypes: globalTypesOf(preview),
    initialGlobals: serializeArgs(globals),
  });

  // Standalone mode: iframe.html?id=button--primary&args=...
  const params = new URLSearchParams(globalThis.location.search);
  const id = params.get('id');
  if (id !== null) {
    const viewMode: ViewMode = params.get('viewMode') === 'docs' ? 'docs' : 'story';
    const args: Args = parseJsonParam(params.get('args')) ?? {};
    await controller.select(id, viewMode, args, parseJsonParam(params.get('globals')) ?? {});
  }

  // Expose for automation / test runners.
  Object.assign(globalThis, {
    __WEB_CATALOG__: {
      index,
      controller,
      storiesOf,
      serializable,
      /** Render one story (loaders, beforeEach, play, a11y) and report what happened. */
      test: async (storyId: string) => {
        controller.a11yOn();
        recorder.reset(storyId);
        await controller.select(storyId, 'story', {}, {});
        return recorder.result(storyId);
      },
      /** For `web-catalog test --visual`: `parameters.visual` of the story on screen. */
      visualParameters: () => serializable(controller.current?.prepared.parameters['visual']),
      prepareCapture,
      endCapture,
    },
  });
}
