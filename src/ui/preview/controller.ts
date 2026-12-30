/** Selecting, rendering and re-rendering stories / docs pages inside the preview iframe. */
import type { Overrides, ToManager, ViewMode } from '../../shared/channel/channel';
import type { Args, Globals, IndexEntry } from '../../shared/types';
import { resetModuleMocks } from '../../story/mocking/runtime';
import { runAfterEach } from '../../story/run/afterEach';
import { runBeforeEach } from '../../story/run/beforeHooks';
import { createContext, withLoaders } from '../../story/run/compose';
import { cleanupRendered, storyFinished, storyRendered } from '../../story/run/hub';
import { createMounter, NoStoryMountedError } from '../../story/run/mountUtils';
import { cleanupHooks as resetPreviewHooks, runEffects } from '../../story/run/previewHooks';
import { showDocsRoot } from '../common/fonts';
import { createA11yReports } from './a11yReports';
import { createActions } from './actions';
import { cleanupSlot, docsDrawing, storyMessage, type ControllerOptions } from './controllerParts';
import { createDocsEdits } from './docsArgs';
import { isTranslated } from './docsTranslate';
import { applyGlobals, mustFind, showError, startPage, StoryNotFoundError } from './dom';
import { createEditing, prepareWritten } from './edited/prepare';
import { argEdits, editsOf, overriddenArgs, type Current } from './overrides';
import { createPlaySession, type PlayAction } from './play/session';
import { createRedraws, type Redraws } from './redraws';
import { watchUnhandledErrors } from './unhandledErrors';

export type Controller = ReturnType<typeof createController>;

export function createController(o: ControllerOptions) {
  const { index, renderer, load, post, globals: initialGlobals } = o;
  const root = mustFind('#storybook-root');
  const docsRoot = mustFind('#docs-root');
  const errorEl = mustFind('#error-display');
  const actions = createActions((id, name, log) => {
    post({ type: 'action', id, name, ...log, time: Date.now() });
  });
  let globals = initialGlobals;
  let current: Current | undefined;
  let docsCleanup: (() => void) | undefined;
  let docsId: string | undefined;
  let resetPage: (() => void) | undefined;
  const docsEdits = createDocsEdits();
  let token = 0;
  let opening = false; // an entry is being loaded (it is drawn with what is set by then), the last is still on the page
  const a11y = createA11yReports(root, post, (mine) => mine === token);
  const beforeEachCleanup = cleanupSlot(); // what the story's beforeEach hooks returned
  const plays = createPlaySession();
  /** The first render of the story on screen, while it and its play function run. */
  let first: { token: number; redraws: Redraws } | undefined;

  const fail = (id: string, error: unknown) => {
    post({ type: 'storyError', id, ...showError(errorEl, error) });
  };

  function clear(): void {
    void cleanupRendered();
    plays.reset();
    void beforeEachCleanup.run();
    resetPreviewHooks();
    if (current !== undefined) {
      renderer.unmount(root);
      actions.reset();
      current = undefined;
    }
    resetPage?.();
    docsCleanup?.();
    docsCleanup = undefined;
    docsId = undefined;
    docsRoot.replaceChildren();
  }

  /** Takes the last story or docs page down. `false`: another one was asked for meanwhile. */
  async function makeRoom(mine: number, next: ViewMode): Promise<boolean> {
    await o.hold?.(next);
    if (mine !== token) return false;
    clear();
    opening = false;
    return true;
  }

  const tell = async (c: Current, type: 'storyPrepared' | 'argsUpdated'): Promise<void> => {
    post(await storyMessage(c, type, renderer, globals));
  };

  /** Something about the args changed that needs no drawing. */
  const retell = (): void => void (current && tell(current, 'argsUpdated'));

  /** The page is loaded again, to come back as another device. */
  const leaves = (story: Current['prepared']): boolean =>
    o.device?.leaves(globals, story, () => current && renderer.unmount(root)) === true;

  async function showDocs(entry: IndexEntry, mine: number): Promise<void> {
    if (o.device?.leaves() === true) return;
    const { drawDocs, loadDocs } = await docsDrawing(entry, load);
    await loadDocs(entry, o);
    if (!(await makeRoom(mine, 'docs'))) return;
    showDocsRoot(root, docsRoot);
    startPage('docs', entry.id, 'docs');
    docsId = entry.id;
    const cleanup = await drawDocs(entry, {
      ...o,
      globals,
      container: docsRoot,
      edits: docsEdits(entry.id),
      withActions: (prepared, args) => actions.withActions(prepared, args),
      isCurrent: () => mine === token,
    });
    if (cleanup !== undefined) docsCleanup = cleanup;
  }

  async function render(mine: number, withPlay: boolean, pauseAt?: number): Promise<void> {
    const c = current;
    if (c === undefined) return;
    const { prepared } = c;
    await plays.stop();
    if (mine !== token) return;
    applyGlobals({ ...globals, ...prepared.storyGlobals }, prepared.parameters);
    const contextNow = () =>
      createContext(prepared, actions.withActions(prepared, c.args), globals, root);
    const startOver = () => (mine === token ? rerender() : Promise.resolve());
    let redraw = startOver;
    const redraws = withPlay ? createRedraws(() => redraw()) : undefined;
    first = redraws === undefined ? undefined : { token: mine, redraws };
    try {
      const t0 = performance.now();
      resetModuleMocks(); // loaders / beforeEach set module mocks up again for each render
      await plays.prepare(prepared.parameters, c.args, withPlay && prepared.play !== undefined);
      const fullContext = await withLoaders(prepared, contextNow());
      await beforeEachCleanup.run();
      beforeEachCleanup.set(await runBeforeEach(prepared, fullContext));
      if (mine !== token) return;
      const play = withPlay ? prepared.play : undefined;
      const mounter = createMounter(
        prepared,
        fullContext,
        async (storyFn, ctx) => {
          const from = ctx === fullContext ? t0 : performance.now();
          await renderer.render(storyFn, root, ctx);
          if (mine !== token) return;
          runEffects();
          errorEl.hidden = true;
          const ms = Math.round(performance.now() - from);
          post({ type: 'storyRendered', id: prepared.id, ms });
          await storyRendered(ctx);
          if (ctx !== fullContext) return;
          redraws?.ready();
          await redraws?.settled();
        },
        root,
      );
      // Mocks and `beforeEach` stay as they are: `play` may have set up or checked them already
      redraw = async () => {
        if (mine !== token) return;
        try {
          applyGlobals({ ...globals, ...prepared.storyGlobals }, prepared.parameters);
          const next = await withLoaders(prepared, contextNow());
          if (mine === token) await mounter.redraw(next);
        } catch (error) {
          if (mine === token) fail(prepared.id, error);
        }
      };
      // A play that destructures `mount` renders the story itself, after its own setup.
      if (play === undefined || !prepared.usesMount) await mounter.renderStory();
      let failed = false;
      if (play === undefined) await runAfterEach(prepared, fullContext);
      else if (mine === token) {
        const unhandled = watchUnhandledErrors(() => prepared.parameters);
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
      redraws?.ready(); // also after a play that never called `mount`
      await redraws?.settled();
      if (mine !== token) return;
      await storyFinished(fullContext, failed);
      await a11y.report(mine, prepared);
    } catch (error) {
      if (mine === token) fail(prepared.id, error);
      redraw = startOver;
    } finally {
      if (first?.redraws === redraws) first = undefined;
      redraws?.ready();
    }
  }

  async function showStory(entry: IndexEntry, mine: number, over: Overrides): Promise<void> {
    if (current === undefined) o.device?.expect(globals);
    const mod = await load(entry.importPath);
    const { prepared, written, error } = await prepareWritten(entry, mod, o, over.storyCode);
    if (mine !== token || leaves(prepared)) return;
    if (current?.entry.id !== entry.id && !(await makeRoom(mine, 'story'))) return;
    opening = false;
    docsRoot.hidden = true;
    root.hidden = false;
    const c: Current = { entry, prepared, args: overriddenArgs(prepared, over, retell), written };
    current = c;
    startPage('story', entry.id, prepared.parameters['layout']);
    await tell(c, 'storyPrepared');
    if (mine !== token) return;
    if (over.storyCode !== undefined) post({ type: 'codeChecked', id: entry.id, error });
    const held = over.autoplay === false && prepared.play !== undefined;
    // A play that renders the story itself runs up to its first interaction
    if (!held || prepared.usesMount) return render(mine, true, held ? 0 : undefined);
    plays.hold(entry.id, post);
    return render(mine, false);
  }

  async function select(
    id: string,
    viewMode: ViewMode,
    overrides: Overrides = {},
    nextGlobals: Globals = {},
  ): Promise<void> {
    token += 1;
    const mine = token;
    opening = true;
    globals = { ...globals, ...nextGlobals };
    errorEl.hidden = true;
    const entry = index.entries[id];
    try {
      if (entry === undefined) throw new StoryNotFoundError(id);
      await (entry.type === 'docs' || viewMode === 'docs'
        ? showDocs(entry, mine)
        : showStory(entry, mine, overrides));
    } catch (error) {
      if (mine !== token) return;
      opening = false;
      fail(id, error);
    }
  }

  function rerender(): Promise<void> {
    if (opening || (current && leaves(current.prepared))) return Promise.resolve();
    if (first?.token === token) return first.redraws.ask();
    token += 1;
    return render(token, false);
  }

  /** The user, or the story itself, changes the args of the story on screen. */
  async function edit(change: (c: Current) => Args): Promise<void> {
    if (current === undefined) return;
    current.args = change(current);
    await tell(current, 'argsUpdated');
    await rerender();
  }

  return {
    select,
    ...argEdits(edit, retell),
    editCode: createEditing(o, {
      current: () => current,
      retell,
      show: async (next) => {
        current = next;
        await tell(next, 'storyPrepared');
        first = undefined; // a redraw of the story as it was first drawn has the code before
        if (current === next) await rerender();
      },
    }),
    async setGlobals(patch: Globals): Promise<void> {
      globals = { ...globals, ...patch };
      if (current && isTranslated(current.prepared.parameters)) await tell(current, 'argsUpdated');
      await (docsId === undefined || opening ? rerender() : select(docsId, 'docs'));
    },
    /** Render again with the same args and globals, without remounting or replaying `play`. */
    rerender,
    /** Show the current story or docs page again (after its module was hot-updated). */
    async refresh(): Promise<void> {
      if (docsId !== undefined) await select(docsId, 'docs');
      else if (current !== undefined) await select(current.entry.id, 'story');
    },
    async rerun(autoplay = true): Promise<void> {
      if (current) await select(current.entry.id, 'story', { ...editsOf(current), autoplay });
    },
    /** Interactions debugger (Storybook's ⏮ ◀ ▶ ⏭): replays the story and pauses before interaction N. */
    async playControl(action: PlayAction, at?: number): Promise<void> {
      const to = current && plays.control(action, at);
      if (to === undefined) return;
      token += 1;
      renderer.unmount(root);
      await render(token, true, to.pauseAt);
    },
    /** Turn checks on (and check the story on screen) or off. */
    setA11y: (enabled: boolean): Promise<void> =>
      a11y.turn(enabled, token, docsId === undefined ? current?.prepared : undefined),
    testing(reset: () => void): void {
      a11y.enabled = true;
      resetPage = reset;
    },
    globals: (): Globals => globals,
    get current(): Current | undefined {
      return current;
    },
  };
}
