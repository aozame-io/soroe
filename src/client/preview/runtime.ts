/**
 * Preview runtime: runs inside the iframe, loads CSF modules lazily,
 * composes stories and mounts them with the configured renderer.
 */
import { storiesOf, type CsfModule } from '../../compose';
import { previewApi, type PreviewAddon } from '../../previewApi';
import { composeProjectAnnotations } from '../../projectAnnotations';
import { resolveStoryId } from '../../storyLinks';
import type { Args, RendererModule } from '../../types';
import { listenToManager, send, type ToManager, type ViewMode } from '../channel';
import { serializable, serializeArgs } from '../serialize';
import { createController } from './controller';
import { setFeatures } from './dom';
import { dispatch, hub, renderedContext } from './hub';
import { createLoader, fetchIndex } from './loader';
import { globalTypesOf, initialGlobalsOf, parseJsonParam } from './previewAnnotations';
import { createRecorder } from './recorder';

export type PreviewOptions = {
  renderer: RendererModule;
  preview: unknown;
  /** Default exports of the addons' preview halves, in config order. */
  addons?: unknown[];
  /** `features` from the config. */
  features?: Record<string, boolean>;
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

function setupOf(addon: unknown): PreviewAddon['setup'] {
  if (typeof addon !== 'object' || addon === null) return undefined;
  const setup: unknown = Reflect.get(addon, 'setup');
  return typeof setup === 'function'
    ? (api) => {
        Reflect.apply(setup, addon, [api]);
      }
    : undefined;
}

export async function start(options: PreviewOptions): Promise<void> {
  const { renderer } = options;
  const addons = options.addons ?? [];
  setFeatures(options.features ?? {});
  // Addon annotations come first, so the user's preview can override them and its decorators wrap theirs.
  const preview = composeProjectAnnotations([...addons, options.preview]);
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

  const entries = Object.values(index.entries);
  hub().bridge = {
    post: (event, args) => {
      post({ type: 'addonEvent', event, args });
    },
    navigate: (target) => {
      const id = resolveStoryId(entries, target);
      if (id === undefined) console.warn('[web-catalog] no story matches', target);
      else post({ type: 'navigate', id });
    },
    rerender: () => void run(() => controller.rerender()),
    context: renderedContext,
    entries: () => entries,
  };
  for (const addon of addons) {
    try {
      setupOf(addon)?.(previewApi);
    } catch (error) {
      console.error('[web-catalog] addon setup failed', error);
    }
  }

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
      case 'addonEvent': {
        dispatch(msg.event, msg.args);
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
      code: e.code,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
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
    },
  });
}
