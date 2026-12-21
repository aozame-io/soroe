/** Selecting, rendering and re-rendering stories / docs pages inside the preview iframe. */
import {
  createContext,
  prepareStory,
  runBeforeEach,
  withLoaders,
  type CsfModule,
  type PreparedStory,
} from '../../compose';
import { docsStories } from '../../docsStories';
import { isRecord } from '../../guards';
import type { Args, Globals, IndexEntry, RendererModule, StoryIndex } from '../../types';
import { mergeArgs } from '../../urlArgs';
import type { ToManager, ViewMode } from '../channel';
import { serializeArgTypes, serializeArgs } from '../serialize';
import { a11yMode, checkA11y } from './a11y';
import { createActions } from './actions';
import { renderDocs } from './docs';
import { applyGlobals, mustFind, setLayout, showError } from './dom';
import { isMdxEntry, renderMdxDocs } from './mdxDocs';
import { createPlaySession, type PlayAction } from './play';
import { sourceFor } from './previewAnnotations';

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
  // axe runs only when the manager's Accessibility tab is open, or for `web-catalog test`.
  let a11yEnabled = false;
  // Cleanup returned by the current story's beforeEach hooks.
  let hooksCleanup: (() => Promise<void>) | undefined;
  const plays = createPlaySession();

  async function cleanupHooks(): Promise<void> {
    const cleanup = hooksCleanup;
    hooksCleanup = undefined;
    await cleanup?.();
  }

  const fail = (id: string, error: unknown) => {
    const err = showError(errorEl, error);
    post({ type: 'storyError', id, message: err.message, stack: err.stack ?? '' });
  };

  function clear(): void {
    plays.cancel();
    void cleanupHooks();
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

  async function showDocs(entry: IndexEntry, mine: number): Promise<void> {
    clear();
    root.hidden = true;
    docsRoot.hidden = false;
    setLayout('docs');
    docsId = entry.id;
    if (isMdxEntry(entry)) {
      docsCleanup = await renderMdxDocs({
        entry,
        index,
        preview,
        renderer,
        globals,
        load,
        container: docsRoot,
        withActions: (prepared, args) => actions.withActions(prepared, args),
        onNavigate: (id) => post({ type: 'navigate', id }),
      });
    } else if (entry.html === undefined) {
      // Every CSF file of this component (same title and meta id) contributes stories to the page (the first one owns the meta).
      const paths = [entry.importPath, ...docsStories(index, entry).map((e) => e.importPath)];
      const unique = [...new Set(paths)];
      const loaded = await Promise.all(unique.map((p) => load(p)));
      if (mine !== token) return;
      const modules = new Map(unique.map((p, i) => [p, loaded[i] ?? {}]));
      const mod = modules.get(entry.importPath) ?? {};
      const meta = isRecord(mod['default']) ? mod['default'] : {};
      applyGlobals(globals, isRecord(meta['parameters']) ? meta['parameters'] : {});
      docsCleanup = await renderDocs({
        mod,
        modules,
        entry,
        index,
        preview,
        renderer,
        globals,
        container: docsRoot,
        withActions: (prepared, args) => actions.withActions(prepared, args),
        onNavigate: (id) => post({ type: 'navigate', id }),
      });
    } else {
      // Standalone Markdown page, pre-rendered on the server by Bun.markdown.
      const article = document.createElement('article');
      article.className = 'wc-docs wc-markdown';
      article.innerHTML = entry.html;
      docsRoot.append(article);
    }
    post({ type: 'docsRendered', id: entry.id });
  }

  function announce(c: Current, type: 'storyPrepared' | 'argsUpdated'): void {
    const source = sourceFor(c.prepared, c.entry, c.args, renderer) ?? '';
    if (type === 'argsUpdated') {
      post({ type, id: c.entry.id, args: serializeArgs(c.args), source });
      return;
    }
    post({
      type,
      id: c.entry.id,
      args: serializeArgs(c.args),
      initialArgs: serializeArgs(c.prepared.initialArgs),
      argTypes: serializeArgTypes(c.prepared.argTypes),
      parameters: serializeArgs(c.prepared.parameters),
      storyGlobals: serializeArgs(c.prepared.storyGlobals),
      source,
    });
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
      await plays.prepare(prepared.parameters, c.args, withPlay && prepared.play !== undefined);
      const fullContext = await withLoaders(prepared, context);
      await cleanupHooks();
      hooksCleanup = await runBeforeEach(prepared, fullContext);
      await renderer.render(() => prepared.unboundStoryFn(fullContext), root, fullContext);
      if (mine !== token) return;
      errorEl.hidden = true;
      post({ type: 'storyRendered', id: prepared.id, ms: Math.round(performance.now() - t0) });
      if (withPlay && prepared.play !== undefined) {
        const send = (msg: ToManager) => {
          if (mine === token) post(msg);
        };
        await plays.start(prepared.id, prepared.play, fullContext, send, pauseAt);
        if (mine !== token) return;
      }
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
      mod[entry.exportName],
      mod['default'],
      preview,
      entry.title,
      {
        defaultRender: renderer.defaultRender,
      },
    );
    const c: Current = {
      entry,
      prepared: { ...prepared, id: entry.id, name: entry.name === '' ? prepared.name : entry.name },
      args: mergeArgs(prepared.initialArgs, overrides),
    };
    current = c;
    setLayout(prepared.parameters['layout']);
    announce(c, 'storyPrepared');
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
      announce(current, 'argsUpdated');
      await rerender();
    },
    async resetArgs(keys?: string[]): Promise<void> {
      if (current === undefined) return;
      const init = current.prepared.initialArgs;
      current.args =
        keys === undefined
          ? { ...init }
          : { ...current.args, ...Object.fromEntries(keys.map((k) => [k, init[k]])) };
      announce(current, 'argsUpdated');
      await rerender();
    },
    async setGlobals(patch: Globals): Promise<void> {
      globals = { ...globals, ...patch };
      await (docsId === undefined ? rerender() : select(docsId, 'docs'));
    },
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
