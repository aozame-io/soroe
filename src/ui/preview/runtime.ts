/** Runs inside the iframe: loads CSF modules lazily, composes stories and mounts them with the renderer. */
import { listenToManager, send, type ToManager } from '../../shared/channel/channel';
import { serializable, serializeArgs } from '../../shared/channel/serialize';
import { readAnnotations } from '../../shared/csf/annotations';
import { resolveStoryId } from '../../shared/csf/storyLinks';
import { buildArgsParam, parseArgsParam, urlGlobalsOver } from '../../shared/csf/urlArgs';
import { isRecord } from '../../shared/guards';
import { setHiddenFromAutodocs } from '../../shared/options/docsStories';
import type { Args, RendererModule, RendererSettings } from '../../shared/types';
import { runBeforeAll } from '../../story/run/beforeHooks';
import { storiesOf, type CsfModule } from '../../story/run/compose';
import { connectBridge, dispatch, renderedContext } from '../../story/run/hub';
import { globalTypesOf, initialGlobalsOf } from '../../story/run/previewAnnotations';
import { composeProjectAnnotations } from '../../story/run/projectAnnotations';
import { i18nConfigOf } from '../addons/i18n/shared';
import { showLocale } from '../common/fonts';
import { previewQuery } from '../common/urlQuery';
import { setUpAddons } from './addonSetup';
import { createConsoleCapture } from './consoleCapture';
import { createController } from './controller';
import { createDevice } from './device';
import { opensDocs, prepareDocs } from './docsEarly';
import { followCatalogLinks } from './docsLinks';
import { docsTheme } from './docsTheme';
import { forwardShortcuts, mustFind, setFeatures } from './dom';
import { withFrameArgs } from './embedded/frameArgs';
import { servePage } from './embedded/frameSize';
import { frameUrl } from './embedded/storyFrames';
import { storyParts } from './embedded/storyParts';
import { listenForHighlights } from './highlight/highlightsLater';
import { createLoader, embeddedIndex, entriesOf, fetchIndex } from './loader';
import { createRecorder, pageIsEmpty, resetPage } from './recorder';
import { revealing } from './reveal';
import { steadyScreen } from './steady';
import { editArgs, followStoryUpdates, reloadedFor, run } from './storyUpdates';
import { type PageSize, testViewport } from './testViewport';
import { unhandledDuring } from './unhandledErrors';
import { endCapture, prepareCapture, untilLoaded } from './visual';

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

export type Preview = {
  /** Called by the generated entry when Bun's dev server hot-updates story modules. */
  hotUpdate: (updated: Record<string, CsfModule>) => Promise<void>;
};

export async function start(options: PreviewOptions): Promise<Preview> {
  const { renderer, addons = [] } = options;
  renderer.configure?.(options.settings ?? {});
  setFeatures(options.features ?? {});
  setHiddenFromAutodocs(options.hideFromAutodocs ?? []);
  // Addon annotations come first, so the user's preview can override them and its decorators wrap theirs.
  const preview = composeProjectAnnotations([...addons, options.preview]);
  const embedded = globalThis.parent !== globalThis.window;
  const asked = previewQuery(globalThis.location.search);
  if (opensDocs(asked)) void prepareDocs();
  if (embedded) servePage(globalThis.parent);
  // Globals that a story changes itself; `test` puts them back before the next story, as it does a mode's
  const modeKeys = new Set<string>();
  const recorder = createRecorder();
  // What the page holds before any story: anything a story adds to <body> later counts as its output.
  const initialBody = new Set(document.body.children);
  const steady = steadyScreen(embedded);
  const post = (msg: ToManager) => {
    recorder.record(msg);
    if (embedded) send(globalThis.parent, msg);
    steady.heard(msg);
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
  const refresh = async (): Promise<void> => {
    if (embedded) post({ type: 'storiesUpdated' });
    else await controller.refresh();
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
    hold: steady.hold,
    device:
      options.features?.['viewport'] === false
        ? undefined
        : createDevice(embedded && asked.id === undefined, readAnnotations(preview).parameters),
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
    storyUrl: (storyId) => frameUrl(storyId, buildArgsParam(globals, controller.globals())),
    parts: storyParts({ entries: () => index.entries, load: loader.load, renderer }),
  });
  if (options.features?.['highlight'] !== false) listenForHighlights();
  followCatalogLinks(mustFind('#docs-root'), post);
  setUpAddons(addons);
  if (!embedded) followStoryUpdates(controller, modeKeys);

  const select = revealing(controller);
  listenToManager((msg) => {
    switch (msg.type) {
      case 'selectStory': {
        showLocale(msg.locale ?? 'en');
        docsTheme.follow(msg.colorMode ?? 'light', msg.colorTheme, msg.colorShade);
        void run(() => select(msg));
        break;
      }
      case 'updateArgs':
      case 'setCode':
      case 'resetArgs': {
        void run(() => editArgs(controller, msg));
        break;
      }
      case 'editCode': {
        void run(() => controller.editCode(msg.id, msg.code));
        break;
      }
      case 'setGlobals': {
        void run(() => controller.setGlobals(msg.globals));
        break;
      }
      case 'setColorMode': {
        docsTheme.follow(msg.mode, msg.theme, msg.shade);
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

  forwardShortcuts(post);

  post({
    type: 'previewReady',
    globalTypes: globalTypesOf(preview),
    initialGlobals: serializeArgs(globals),
    locales: i18nConfigOf(preview)?.locales ?? {},
    ...(embedded ? { parameters: serializeArgs(readAnnotations(preview).parameters) } : {}),
  });

  // Standalone mode: iframe.html?id=button--primary&args=...
  const { id, viewMode = 'story' } = asked;
  if (asked.navigator !== undefined) {
    const { showNavigator } = await import('./navigator');
    showNavigator(entries, id ?? null);
  }
  if (id !== undefined) {
    const urlArgs = parseArgsParam(asked.args);
    const urlGlobals = urlGlobalsOver(globals, parseArgsParam(asked.globals));
    // As in Storybook, an embedded story does not play
    const over = withFrameArgs({ urlArgs, autoplay: asked.embed === undefined });
    const show = () => controller.select(id, viewMode, over, urlGlobals);
    const parameters = () => controller.current?.prepared.parameters ?? {};
    recorder.unhandled(id, await unhandledDuring(show, parameters));
    // As `test` below; a story meant to be empty has the `!test` tag, and can still be opened
    const tested = viewMode === 'story' && index.entries[id]?.tags.includes('test') === true;
    if (tested && pageIsEmpty(document, initialBody)) recorder.renderedNothing(id);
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
      /** What happened to the story of the URL, once it is done (`@soroe/soroe/playwright` waits for it). */
      opened: id === undefined ? undefined : recorder.result(id),
      /**
       * Render one story (loaders, beforeEach, play, a11y) and report what happened. Every story
       * starts from the preview's initial globals; `modeGlobals` (a visual test mode) go on top.
       * `args` override the story's args (`soroe tools inspect`).
       */
      test: async (storyId: string, modeGlobals: Record<string, unknown> = {}, args: Args = {}) => {
        controller.testing(resetPage);
        recorder.reset(storyId);
        const written = captureConsole();
        // Globals merge, so keys an earlier mode added are cleared before the new ones go on.
        const cleared = Object.fromEntries([...modeKeys].map((k) => [k, undefined]));
        Object.keys(modeGlobals).forEach((key) => {
          modeKeys.add(key);
        });
        testGlobals = { ...cleared, ...globals, ...modeGlobals };
        const parameters = () => controller.current?.prepared.parameters ?? {};
        const show = () => controller.select(storyId, 'story', { args }, testGlobals);
        recorder.unhandled(storyId, await unhandledDuring(show, parameters));
        if (pageIsEmpty(document, initialBody)) recorder.renderedNothing(storyId);
        return { ...recorder.result(storyId), console: [...written] };
      },
      /**
       * For `soroe test --visual`: `parameters.visual` of the story on screen. The
       * `!visual` tag is read here: combined tags only say which tags are left, not which were removed.
       */
      visualParameters: () => {
        const prepared = controller.current?.prepared;
        const visual: unknown = serializable(prepared?.parameters['visual']);
        const chromatic: unknown = serializable(prepared?.parameters['chromatic']);
        if (prepared?.tagsOff.includes('visual') !== true) return { visual, chromatic };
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
      untilLoaded,
      endCapture,
    },
  });

  return {
    async hotUpdate(updated) {
      if (reloadedFor(renderer)) return;
      const paths = new Set(Object.keys(updated));
      Object.entries(updated).forEach(([path, mod]) => {
        loader.replace(path, mod);
      });
      // Render the new code right away; the index (names, source snippets) follows from the server.
      const mounted = document.querySelector<HTMLElement>('#storybook-root');
      if (renderer.remountOnUpdate === true && mounted !== null) renderer.unmount(mounted);
      await refresh();
      await reindex(paths);
    },
  };
}
