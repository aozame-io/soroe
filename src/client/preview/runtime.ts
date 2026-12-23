/**
 * Preview runtime: runs inside the iframe, loads CSF modules lazily,
 * composes stories and mounts them with the configured renderer.
 */
import { i18nConfigOf } from '../../addons/i18n/shared';
import { readAnnotations } from '../../annotations';
import { runBeforeAll, storiesOf, type CsfModule } from '../../compose';
import { setHiddenFromAutodocs } from '../../docsStories';
import { isRecord } from '../../guards';
import { composeProjectAnnotations } from '../../projectAnnotations';
import { resolveStoryId } from '../../storyLinks';
import type { Args, RendererModule, RendererSettings, StoryIndex } from '../../types';
import { buildArgsParam, parseArgsParam, urlGlobalsOver } from '../../urlArgs';
import { listenToManager, send, type ToManager, type ViewMode } from '../channel';
import { showLocale } from '../fonts';
import { serializable, serializeArgs } from '../serialize';
import { setUpAddons } from './addonSetup';
import { createConsoleCapture } from './consoleCapture';
import { createController } from './controller';
import { followCatalogLinks } from './docsLinks';
import { docsTheme } from './docsTheme';
import { isTyping, mustFind, setFeatures } from './dom';
import { storyParts } from './embedded/storyParts';
import { installHighlights } from './highlights';
import { connectBridge, dispatch, renderedContext } from './hub';
import { createLoader, embeddedIndex, fetchIndex } from './loader';
import { globalTypesOf, initialGlobalsOf } from './previewAnnotations';
import { createRecorder, pageIsEmpty } from './recorder';
import { revealing } from './reveal';
import { shareScroll } from './scroll';
import { followStoryUpdates } from './storyUpdates';
import { type PageSize, testViewport } from './testViewport';
import { unhandledDuring } from './unhandledErrors';
import { endCapture, prepareCapture } from './visual';

export type PreviewOptions = {
  renderer: RendererModule;
  /** `framework.options` from the config. */
  settings?: RendererSettings;
  preview: unknown;
  /** Default exports of the addons' preview halves, in config order. */
  addons?: unknown[];
  /** `features` from the config. */
  features?: Record<string, boolean>;
  /** Tags whose stories stay off docs pages (`hideFromAutodocs` in the config's `tags`). */
  hideFromAutodocs?: string[];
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

export type Preview = {
  /** Called by the generated entry when Bun's dev server hot-updates story modules. */
  hotUpdate: (updated: Record<string, CsfModule>) => Promise<void>;
};

const entriesOf = (index: StoryIndex, paths?: Set<string>): string =>
  JSON.stringify(Object.values(index.entries).filter((e) => paths?.has(e.importPath) !== false));

export async function start(options: PreviewOptions): Promise<Preview> {
  const { renderer } = options;
  renderer.configure?.(options.settings ?? {});
  const addons = options.addons ?? [];
  setFeatures(options.features ?? {});
  setHiddenFromAutodocs(options.hideFromAutodocs ?? []);
  // Addon annotations come first, so the user's preview can override them and its decorators wrap theirs.
  const preview = composeProjectAnnotations([...addons, options.preview]);
  const embedded = globalThis.parent !== globalThis.window;
  if (embedded) shareScroll(globalThis.parent);
  // Globals that a story changes itself; `test` puts them back before the next story, as it does a mode's
  const modeKeys = new Set<string>();
  const recorder = createRecorder();
  // What the page holds before any story: anything a story adds to <body> later counts as its output.
  const initialBody = new Set(document.body.children);
  const post = (msg: ToManager) => {
    recorder.record(msg);
    if (embedded) send(globalThis.parent, msg);
  };
  // Storybook's `beforeAll`: once, before the first story renders. A failure is logged and the
  // catalog still starts, so the story that depends on it shows its own error.
  try {
    await runBeforeAll(readAnnotations(preview).beforeAll);
  } catch (error) {
    console.error('[soroe] Error in beforeAll hook:', error);
  }
  const index = await embeddedIndex();
  const loader = createLoader(options.importers);
  // Embedded: the manager re-sends the selection with the args the user changed, as after a reload.
  const refresh = (): Promise<void> => {
    if (!embedded) return controller.refresh();
    post({ type: 'storiesUpdated' });
    return Promise.resolve();
  };
  /** Reads the index again, and shows the story again when what it says about `paths` changed. */
  const reindex = async (paths?: Set<string>): Promise<void> => {
    const before = entriesOf(index, paths);
    const next = await fetchIndex();
    index.entries = next.entries;
    if (entriesOf(index, paths) !== before) await refresh();
  };
  const globals = {
    backgrounds: undefined,
    outline: undefined,
    viewport: undefined,
    ...initialGlobalsOf(preview),
  };
  const controller = createController({
    index,
    renderer,
    preview,
    globals,
    load: loader.load,
    post,
  });

  const entries = Object.values(index.entries);
  connectBridge({
    post: (event, args) => {
      post({ type: 'addonEvent', event, args });
    },
    navigate: (target) => {
      const id = resolveStoryId(entries, target);
      if (id === undefined) console.warn('[soroe] no story matches', target);
      else post({ type: 'navigate', id });
    },
    rerender: () => void run(() => controller.rerender()),
    context: renderedContext,
    entries: () => entries,
    storyUrl: (storyId) => {
      const over = buildArgsParam(globals, controller.globals());
      const id = encodeURIComponent(storyId);
      return `iframe.html?viewMode=story&id=${id}${over === '' ? '' : `&globals=${over}`}`;
    },
    parts: storyParts({ entries: () => index.entries, load: loader.load, renderer }),
  });
  if (options.features?.['highlight'] !== false) installHighlights();
  followCatalogLinks(mustFind('#docs-root'), post);
  setUpAddons(addons);
  if (!embedded) followStoryUpdates(controller, run, modeKeys);

  const select = revealing(controller);
  listenToManager((msg) => {
    switch (msg.type) {
      case 'selectStory': {
        showLocale(msg.locale ?? 'en');
        docsTheme.follow(msg.colorMode ?? 'light');
        void run(() => select(msg));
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
      case 'setColorMode': {
        docsTheme.follow(msg.mode);
        break;
      }
      case 'indexChanged': {
        void run(reindex);
        break;
      }
      case 'rerun': {
        void run(() => controller.rerun(msg.autoplay));
        break;
      }
      case 'addonEvent': {
        dispatch(msg.event, msg.args);
        break;
      }
      case 'playControl': {
        void run(() => controller.playControl(msg.action, msg.index));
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
      shift: e.shiftKey,
      alt: e.altKey,
      meta: e.metaKey || e.ctrlKey,
    });
  });

  post({
    type: 'previewReady',
    globalTypes: globalTypesOf(preview),
    initialGlobals: serializeArgs(globals),
    locales: i18nConfigOf(preview)?.locales ?? {},
  });

  // Standalone mode: iframe.html?id=button--primary&args=...
  const params = new URLSearchParams(globalThis.location.search);
  const id = params.get('id');
  if (params.get('navigator') === 'true') {
    const { showNavigator } = await import('./navigator');
    showNavigator(entries, id);
  }
  if (id !== null) {
    const viewMode: ViewMode = params.get('viewMode') === 'docs' ? 'docs' : 'story';
    const urlArgs = parseArgsParam(params.get('args'));
    const urlGlobals = urlGlobalsOver(globals, parseArgsParam(params.get('globals')));
    // As in Storybook, an embedded story does not play
    const autoplay = params.get('embed') !== 'true';
    await controller.select(id, viewMode, { urlArgs, autoplay }, urlGlobals);
  }

  // Expose for automation / test runners.
  let testGlobals: Record<string, unknown> = globals;
  const captureConsole = createConsoleCapture();
  Object.assign(globalThis, {
    __SOROE__: {
      index,
      controller,
      storiesOf,
      serializable,
      /**
       * Render one story (loaders, beforeEach, play, a11y) and report what happened. Every story
       * starts from the preview's initial globals; `modeGlobals` (a visual test mode) go on top.
       * `args` override the story's args (`soroe tools inspect`).
       */
      test: async (storyId: string, modeGlobals: Record<string, unknown> = {}, args: Args = {}) => {
        controller.a11yOn();
        recorder.reset(storyId);
        const written = captureConsole();
        // Globals merge, so keys an earlier mode added are cleared before the new ones go on.
        const cleared = Object.fromEntries([...modeKeys].map((k) => [k, undefined]));
        for (const key of Object.keys(modeGlobals)) modeKeys.add(key);
        testGlobals = { ...cleared, ...globals, ...modeGlobals };
        const parameters = () => controller.current?.prepared.parameters ?? {};
        const show = () => controller.select(storyId, 'story', { args }, testGlobals);
        recorder.unhandled(storyId, await unhandledDuring(show, parameters));
        if (pageIsEmpty(document, initialBody)) recorder.renderedNothing(storyId);
        return { ...recorder.result(storyId), console: [...written] };
      },
      /**
       * For `soroe test --visual`: `parameters.visual` of the story on screen. The
       * `!visual` tag is read here, because the index's tags have their `!` entries combined away.
       */
      visualParameters: () => {
        const prepared = controller.current?.prepared;
        const visual: unknown = serializable(prepared?.parameters['visual']);
        const chromatic: unknown = serializable(prepared?.parameters['chromatic']);
        if (prepared?.tags.includes('!visual') !== true) return { visual, chromatic };
        return { visual: { ...(isRecord(visual) ? visual : {}), disable: true }, chromatic };
      },
      /** The story's own globals win, as on screen; then the mode's; then the preview's. */
      visualViewport: (
        modeGlobals: Record<string, unknown> = {},
        own?: PageSize | null,
        plain?: PageSize,
      ) => {
        const prepared = controller.current?.prepared;
        if (prepared === undefined) return null;
        const all = { ...testGlobals, ...modeGlobals, ...prepared.storyGlobals };
        return testViewport(all, prepared.parameters, own, plain);
      },
      prepareCapture,
      endCapture,
    },
  });

  return {
    async hotUpdate(updated) {
      const paths = new Set(Object.keys(updated));
      for (const [path, mod] of Object.entries(updated)) loader.replace(path, mod);
      // Render the new code right away; the index (names, source snippets) follows from the server.
      const mounted = document.querySelector<HTMLElement>('#storybook-root');
      if (renderer.remountOnUpdate === true && mounted !== null) renderer.unmount(mounted);
      await refresh();
      await reindex(paths);
    },
  };
}
