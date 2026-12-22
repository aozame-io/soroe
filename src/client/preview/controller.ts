import { readAnnotations } from '../../annotations';
/** Selecting, rendering and re-rendering stories / docs pages inside the preview iframe. */
import {
  createContext,
  prepareStory,
  runAfterEach,
  runBeforeEach,
  withLoaders,
  type CsfModule,
  type PreparedStory,
} from '../../compose';
import { csfMeta, storyExportFor } from '../../factoryTags';
import { resetModuleMocks } from '../../mocking/runtime';
import { createMounter, NoStoryMountedError } from '../../mountUtils';
import { cleanupHooks as resetPreviewHooks, runEffects } from '../../previewHooks';
import { rendererOptions } from '../../rendererOptions';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../types';
import { mergeArgs } from '../../urlArgs';
import type { ToManager, ViewMode } from '../channel';
import { localeReady } from '../i18n';
import { a11yMode, checkA11y } from './a11y';
import { createActions } from './actions';
import { cleanupSlot, markdownArticle, storyMessage } from './controllerParts';
import { renderDocs } from './docs';
import { applyDocsTheme, applyGlobals, mustFind, setLayout, showError } from './dom';
import { cleanupRendered, runDocsHooks, storyFinished, storyRendered } from './hub';
import { loadTitleModules } from './loader';
import { docsPage, isMdxEntry, renderMdxDocs } from './mdxDocs';
import { createPlaySession, type PlayAction } from './play';
import { watchUnhandledErrors } from './unhandledErrors';

export type ControllerOptions = {
  index: StoryIndex;
  renderer: RendererModule;
  preview: unknown;
  globals: Globals;
  load: (importPath: string) => Promise<CsfModule>;
  post: (msg: ToManager) => void;
};

type Current = { entry: IndexEntry; prepared: PreparedStory; args: Args };
export function createController(o: ControllerOptions) {
  const { index, renderer, preview, load, post, globals: initialGlobals } = o;
  const root = mustFind('#storybook-root');
  const docsRoot = mustFind('#docs-root');
  const errorEl = mustFind('#error-display');
  const actions = createActions((id, name, args) => {
    post({ type: 'action', id, name, args, time: Date.now() });
  });
  let globals = initialGlobals;
  let current: Current | undefined;
  let docsCleanup: (() => void) | undefined;
  let docsId: string | undefined;
  let token = 0;
  // axe runs only when the manager's Accessibility tab is open, or for `soroe test`.
  let a11yEnabled = false;
  // Cleanup returned by the current story's beforeEach hooks.
  const beforeEachCleanup = cleanupSlot();
  const plays = createPlaySession();

  const fail = (id: string, error: unknown) => {
    const err = showError(errorEl, error);
    post({ type: 'storyError', id, message: err.message, stack: err.stack ?? '' });
  };

  function clear(): void {
    void cleanupRendered();
    plays.cancel();
    void beforeEachCleanup.run();
    resetPreviewHooks();
    if (current !== undefined) {
      renderer.unmount(root);
      actions.reset();
      current = undefined;
    }
    docsCleanup?.();
    docsCleanup = undefined;
    docsId = undefined;
    docsRoot.replaceChildren();
  }

  const docsOptions = (entry: IndexEntry) => ({
    entry,
    index,
    preview,
    renderer,
    globals,
    load,
    container: docsRoot,
    withActions: (prepared: PreparedStory, args: Args) => actions.withActions(prepared, args),
    onNavigate: (id: string) => {
      post({ type: 'navigate', id });
    },
  });

  async function showDocs(entry: IndexEntry, mine: number): Promise<void> {
    clear();
    root.hidden = true;
    docsRoot.hidden = false;
    setLayout('docs');
    applyDocsTheme(docsRoot, preview);
    docsId = entry.id;
    if (isMdxEntry(entry)) {
      docsCleanup = await renderMdxDocs(docsOptions(entry));
    } else if (entry.html === undefined) {
      const [modules] = await Promise.all([loadTitleModules(index, entry, load), localeReady()]);
      if (mine !== token) return;
      const mod = modules.get(entry.importPath) ?? {};
      const meta = csfMeta(mod);
      applyGlobals(globals, readAnnotations(meta).parameters);
      applyDocsTheme(docsRoot, preview, meta);
      // Storybook's `parameters.docs.page`: the project's own autodocs page
      const page = docsPage(preview, meta);
      docsCleanup = await (page === undefined
        ? renderDocs({ ...docsOptions(entry), mod, modules })
        : renderMdxDocs({ ...docsOptions(entry), page }));
    } else docsRoot.append(markdownArticle(entry.html));
    runDocsHooks(entry);
    post({ type: 'docsRendered', id: entry.id });
  }

  async function render(mine: number, withPlay: boolean, pauseAt?: number): Promise<void> {
    const c = current;
    if (c === undefined) return;
    const { prepared } = c;
    plays.cancel();
    applyGlobals({ ...globals, ...prepared.storyGlobals }, prepared.parameters);
    const context = createContext(prepared, actions.withActions(prepared, c.args), globals, root);
    try {
      const t0 = performance.now();
      resetModuleMocks(); // loaders / beforeEach set module mocks up again for each render
      await plays.prepare(prepared.parameters, c.args, withPlay && prepared.play !== undefined);
      const fullContext = await withLoaders(prepared, context);
      await beforeEachCleanup.run();
      beforeEachCleanup.set(await runBeforeEach(prepared, fullContext));
      if (mine !== token) return;
      const play = withPlay ? prepared.play : undefined;
      const mounter = createMounter(
        prepared,
        fullContext,
        async (storyFn) => {
          await renderer.render(storyFn, root, fullContext);
          if (mine !== token) return;
          runEffects();
          errorEl.hidden = true;
          post({ type: 'storyRendered', id: prepared.id, ms: Math.round(performance.now() - t0) });
          await storyRendered(fullContext);
        },
        root,
      );
      // A play that destructures `mount` renders the story itself, after its own setup.
      if (play === undefined || !prepared.usesMount) await mounter.renderStory();
      let failed = false;
      if (play === undefined) await runAfterEach(prepared, fullContext);
      else if (mine === token) {
        const unhandled = watchUnhandledErrors(prepared.parameters);
        const send = (msg: ToManager) => {
          if (msg.type === 'playStatus') failed = msg.status === 'failed';
          if (mine === token) post(unhandled.addTo(msg));
        };
        const ctx = prepared.usesMount ? { ...fullContext, mount: mounter.mount } : fullContext;
        await plays.start(prepared.id, play, ctx, send, pauseAt, async () => {
          if (!mounter.mounted) throw new NoStoryMountedError();
          unhandled.check();
          await runAfterEach(prepared, fullContext);
        });
        unhandled.stop();
      }
      if (mine !== token) return;
      await storyFinished(fullContext, failed);
      await reportA11y(mine, prepared);
    } catch (error) {
      if (mine === token) fail(prepared.id, error);
    }
  }

  async function reportA11y(mine: number, prepared: PreparedStory): Promise<void> {
    const mode = a11yMode(prepared.parameters);
    if (mine !== token) return;
    if (mode === 'off') {
      post({ type: 'a11yResults', id: prepared.id, mode, violations: [] });
      return;
    }
    if (!a11yEnabled) return;
    const violations = await checkA11y(root, prepared.parameters);
    if (mine === token) post({ type: 'a11yResults', id: prepared.id, mode, violations });
  }

  async function showStory(entry: IndexEntry, mine: number, overrides: Args): Promise<void> {
    const mod = await load(entry.importPath);
    if (mine !== token) return;
    if (current?.entry.id !== entry.id) clear();
    docsRoot.hidden = true;
    root.hidden = false;
    const prepared = prepareStory(
      entry.exportName,
      storyExportFor(mod, entry),
      csfMeta(mod),
      preview,
      entry.title,
      rendererOptions(renderer),
    );
    const c: Current = {
      entry,
      prepared: { ...prepared, id: entry.id, name: entry.name === '' ? prepared.name : entry.name },
      args: mergeArgs(prepared.initialArgs, overrides),
    };
    current = c;
    setLayout(prepared.parameters['layout']);
    post(await storyMessage(c, 'storyPrepared', renderer));
    if (mine !== token) return;
    await render(mine, true);
  }

  async function select(
    id: string,
    viewMode: ViewMode,
    overrides: Args = {},
    nextGlobals: Globals = {},
  ): Promise<void> {
    token += 1;
    const mine = token;
    globals = { ...globals, ...nextGlobals };
    errorEl.hidden = true;
    const entry = index.entries[id];
    try {
      if (entry === undefined)
        throw new Error(`Story "${id}" not found. It may have been renamed or removed.`);
      await (entry.type === 'docs' || viewMode === 'docs'
        ? showDocs(entry, mine)
        : showStory(entry, mine, overrides));
    } catch (error) {
      if (mine === token) fail(id, error);
    }
  }

  async function rerender(): Promise<void> {
    token += 1;
    await render(token, false);
  }

  return {
    select,
    async updateArgs(patch: Args): Promise<void> {
      if (current === undefined) return;
      const next: Args = { ...current.args, ...patch };
      current.args = Object.fromEntries(
        Object.entries(next).filter(([k]) => !(k in patch) || patch[k] !== undefined),
      );
      post(await storyMessage(current, 'argsUpdated', renderer));
      await rerender();
    },
    async resetArgs(keys?: string[]): Promise<void> {
      if (current === undefined) return;
      const init = current.prepared.initialArgs;
      current.args =
        keys === undefined
          ? { ...init }
          : { ...current.args, ...Object.fromEntries(keys.map((k) => [k, init[k]])) };
      post(await storyMessage(current, 'argsUpdated', renderer));
      await rerender();
    },
    async setGlobals(patch: Globals): Promise<void> {
      globals = { ...globals, ...patch };
      await (docsId === undefined ? rerender() : select(docsId, 'docs'));
    },
    /** Render again with the same args and globals, without remounting or replaying `play`. */
    rerender,
    /** Show the current story or docs page again (after its module was hot-updated). */
    async refresh(): Promise<void> {
      if (docsId !== undefined) await select(docsId, 'docs');
      else if (current !== undefined) await select(current.entry.id, 'story');
    },
    async rerun(): Promise<void> {
      if (current !== undefined) await select(current.entry.id, 'story', current.args);
    },
    /** Interactions debugger (Storybook's ⏮ ◀ ▶ ⏭): replays the story and pauses before interaction N. */
    async playControl(action: PlayAction, at?: number): Promise<void> {
      if (current === undefined) return;
      const pauseAt = plays.control(action, at);
      if (pauseAt === undefined) return;
      token += 1;
      const mine = token;
      renderer.unmount(root);
      await render(mine, true, pauseAt);
    },
    /** Turn checks on (and check the story on screen) or off. */
    async setA11y(enabled: boolean): Promise<void> {
      a11yEnabled = enabled;
      if (enabled && current !== undefined && docsId === undefined)
        await reportA11y(token, current.prepared);
    },
    a11yOn(): void {
      a11yEnabled = true;
    },
    get current(): Current | undefined {
      return current;
    },
  };
}
