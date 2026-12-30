/**
 * Event hub of the preview iframe, shared by the runtime and every addon.
 *
 * It lives on `globalThis` so that an addon importing `@soroe/soroe/preview-api` from another
 * copy of the package (a nested `node_modules`) still talks to the same runtime.
 */
import { DOCS_RENDERED, STORY_FINISHED, STORY_RENDERED } from '../../coreEvents';
import type { IndexEntry, Parameters, StoryContext } from '../../shared/types';
import type { StoryParts } from '../../ui/preview/embedded/storyParts';

export type NavigateTarget =
  | { storyId: string; viewMode?: 'story' | 'docs' | undefined }
  | { title: string; name?: string | undefined };

export type Lifecycle = 'rendered' | 'finished' | 'cleanup';

type Listener = (...args: never[]) => void;
type StoryListener = (context: StoryContext) => unknown;
type DocsListener = (entry: IndexEntry, parameters: Parameters) => unknown;

/** What the runtime plugs in once it has started. */
type HubBridge = {
  post: (event: string, args: unknown[]) => void;
  navigate: (target: NavigateTarget) => void;
  rerender: () => void;
  context: () => StoryContext | undefined;
  entries: () => IndexEntry[];
  storyUrl: (id: string) => string;
  /** Loads and draws stories as parts of another (`loadStory`, `createElement`). */
  parts?: StoryParts;
};

export type Hub = {
  bridge: HubBridge | undefined;
  /** Events emitted before the canvas connected (e.g. while modules load); sent on connect. */
  queued: [string, unknown[]][];
  events: Map<string, Set<Listener>>;
  story: Record<Lifecycle, Set<StoryListener>>;
  docs: Set<DocsListener>;
};

const KEY = '__SOROE_HUB__';

function isHub(v: unknown): v is Hub {
  return typeof v === 'object' && v !== null && 'events' in v && 'story' in v;
}

export function hub(): Hub {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (isHub(existing)) return existing;
  const created: Hub = {
    bridge: undefined,
    queued: [],
    events: new Map(),
    story: { rendered: new Set(), finished: new Set(), cleanup: new Set() },
    docs: new Set(),
  };
  Reflect.set(globalThis, KEY, created);
  return created;
}

function subscribe<T>(set: Set<T>, fn: T): () => void {
  set.add(fn);
  return () => {
    set.delete(fn);
  };
}

export function on(event: string, handler: Listener): () => void {
  const { events } = hub();
  const set = events.get(event) ?? new Set<Listener>();
  events.set(event, set);
  return subscribe(set, handler);
}

export function off(event: string, handler: Listener): void {
  hub().events.get(event)?.delete(handler);
}

/** Calls the preview's own listeners of an event. */
export function dispatch(event: string, args: unknown[]): void {
  hub()
    .events.get(event)
    ?.forEach((fn) => {
      try {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じく、リスナーの引数の型は送る側と受ける側の約束
        (fn as (...a: unknown[]) => void)(...args);
      } catch (error) {
        console.error(`[soroe] listener for "${event}" failed`, error);
      }
    });
}

/**
 * Sends an event to the manager and to the preview's own listeners, like Storybook's channel.
 * The manager part is dropped when the canvas runs standalone.
 */
export function emit(event: string, ...args: unknown[]): void {
  const h = hub();
  if (h.bridge === undefined) h.queued.push([event, args]);
  else h.bridge.post(event, args);
  dispatch(event, args);
}

/** Connects the canvas to the manager, then sends what was emitted before (like Storybook's channel buffer). */
export function connectBridge(bridge: HubBridge): void {
  const h = hub();
  h.bridge = bridge;
  h.queued.splice(0).forEach(([event, args]) => {
    bridge.post(event, args);
  });
}

export function onStory(phase: Lifecycle, fn: StoryListener): () => void {
  return subscribe(hub().story[phase], fn);
}

export function onDocsRendered(fn: DocsListener): () => void {
  return subscribe(hub().docs, fn);
}

/** Called by the runtime at each lifecycle point. A failing addon hook is logged, not fatal. */
export async function runStoryHooks(phase: Lifecycle, context: StoryContext): Promise<void> {
  await Promise.all(
    [...hub().story[phase]].map(async (fn) => {
      try {
        await fn(context);
      } catch (error) {
        console.error(`[soroe] addon ${phase} hook failed`, error);
      }
    }),
  );
}

export function runDocsHooks(entry: IndexEntry, parameters: Parameters): void {
  dispatch(DOCS_RENDERED, [entry.id]);
  hub().docs.forEach((fn) => {
    try {
      void fn(entry, parameters);
    } catch (error) {
      console.error('[soroe] addon docs hook failed', error);
    }
  });
}

// Context of the last successful render: what the `cleanup` hooks receive later.
let rendered: StoryContext | undefined;

export function renderedContext(): StoryContext | undefined {
  return rendered;
}

/** Remembers the rendered story and runs the `rendered` hooks. */
export async function storyRendered(context: StoryContext): Promise<void> {
  rendered = context;
  dispatch(STORY_RENDERED, [context.id]);
  await runStoryHooks('rendered', context);
}

/** Runs the `cleanup` hooks for the story rendered last, once. */
export async function cleanupRendered(): Promise<void> {
  const context = rendered;
  rendered = undefined;
  if (context !== undefined) await runStoryHooks('cleanup', context);
}

/** Runs the `finished` hooks and tells listeners of `STORY_FINISHED`. */
export async function storyFinished(context: StoryContext, failed: boolean): Promise<void> {
  emit(STORY_FINISHED, { storyId: context.id, status: failed ? 'error' : 'success' });
  await runStoryHooks('finished', context);
}
