/**
 * Event hub of the preview iframe, shared by the runtime and every addon.
 *
 * It lives on `globalThis` so that an addon importing `web-catalog/preview-api` from another
 * copy of the package (a nested `node_modules`) still talks to the same runtime.
 */
import type { IndexEntry, StoryContext } from '../../types';

export type NavigateTarget =
  | { storyId: string; viewMode?: 'story' | 'docs' | undefined }
  | { title: string; name?: string | undefined };

export type Lifecycle = 'rendered' | 'finished' | 'cleanup';

type Listener = (payload: unknown) => void;
type StoryListener = (context: StoryContext) => unknown;
type DocsListener = (entry: IndexEntry) => unknown;

/** What the runtime plugs in once it has started. */
type HubBridge = {
  post: (event: string, payload: unknown) => void;
  navigate: (target: NavigateTarget) => void;
  rerender: () => void;
  context: () => StoryContext | undefined;
  entries: () => IndexEntry[];
};

export type Hub = {
  bridge: HubBridge | undefined;
  events: Map<string, Set<Listener>>;
  story: Record<Lifecycle, Set<StoryListener>>;
  docs: Set<DocsListener>;
};

const KEY = '__WEB_CATALOG_HUB__';

function isHub(v: unknown): v is Hub {
  return typeof v === 'object' && v !== null && 'events' in v && 'story' in v;
}

export function hub(): Hub {
  const existing: unknown = Reflect.get(globalThis, KEY);
  if (isHub(existing)) return existing;
  const created: Hub = {
    bridge: undefined,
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

/** Sends an event to the manager. Dropped when the canvas runs standalone (no manager). */
export function emit(event: string, payload?: unknown): void {
  hub().bridge?.post(event, payload);
}

export function onStory(phase: Lifecycle, fn: StoryListener): () => void {
  return subscribe(hub().story[phase], fn);
}

export function onDocsRendered(fn: DocsListener): () => void {
  return subscribe(hub().docs, fn);
}

/** Called by the runtime when the manager sent an addon event. */
export function dispatch(event: string, payload: unknown): void {
  for (const fn of hub().events.get(event) ?? []) fn(payload);
}

/** Called by the runtime at each lifecycle point. A failing addon hook is logged, not fatal. */
export async function runStoryHooks(phase: Lifecycle, context: StoryContext): Promise<void> {
  await Promise.all(
    [...hub().story[phase]].map(async (fn) => {
      try {
        await fn(context);
      } catch (error) {
        console.error(`[web-catalog] addon ${phase} hook failed`, error);
      }
    }),
  );
}

export function runDocsHooks(entry: IndexEntry): void {
  for (const fn of hub().docs) {
    try {
      void fn(entry);
    } catch (error) {
      console.error('[web-catalog] addon docs hook failed', error);
    }
  }
}

// Context of the last successful render: what the `cleanup` hooks receive later.
let rendered: StoryContext | undefined;

export function renderedContext(): StoryContext | undefined {
  return rendered;
}

/** Remembers the rendered story and runs the `rendered` hooks. */
export async function storyRendered(context: StoryContext): Promise<void> {
  rendered = context;
  await runStoryHooks('rendered', context);
}

/** Runs the `cleanup` hooks for the story rendered last, once. */
export async function cleanupRendered(): Promise<void> {
  const context = rendered;
  rendered = undefined;
  if (context !== undefined) await runStoryHooks('cleanup', context);
}
