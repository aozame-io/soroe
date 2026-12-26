import { resetFrameArgs, updateFrameArgs } from './client/preview/embedded/frameArgs';
import {
  lazyFrame,
  type PlayEnd,
  type PlayStop,
  walkFrame,
} from './client/preview/embedded/storyFrames';
import type { LoadedStory } from './client/preview/embedded/storyParts';
/**
 * `@soroe/soroe/preview-api`: what addons (and stories) can use inside the canvas iframe.
 *
 *   import { emit, on, onStoryRendered } from '@soroe/soroe/preview-api';
 *
 * Events are plain names; prefix them with your addon id (`"msw/status"`) to avoid clashes.
 * Payloads cross `postMessage`, so they must be structured-cloneable (no functions or DOM nodes).
 */
import { emit, hub, off, on, onDocsRendered, onStory, type NavigateTarget } from './story/hub';
import type {
  Annotations,
  Args,
  Globals,
  GlobalType,
  IndexEntry,
  RenderResult,
  StoryContext,
} from './types';

export type { LoadedStory } from './client/preview/embedded/storyParts';
export { emit, off, on, onDocsRendered, type NavigateTarget } from './story/hub';
export type { PlayEnd, PlayStop } from './client/preview/embedded/storyFrames';
export { resetFrameArgs, updateFrameArgs } from './client/preview/embedded/frameArgs';
export { experimental_getStatusStore } from './client/preview/statuses';
export { makeDecorator, type MakeDecoratorOptions } from './story/makeDecorator';
export { simulateDOMContentLoaded, simulatePageLoad } from './story/simulatePageLoad';
export {
  useArgs,
  useCallback,
  useChannel,
  useEffect,
  useGlobals,
  useMemo,
  useParameter,
  useReducer,
  useRef,
  useState,
  useStoryContext,
} from './story/previewHooks';

type Listener = (...args: never[]) => void;

/** Same shape as Storybook's preview channel: events go to the manager and to the preview's own listeners. */
export type PreviewChannel = {
  emit: (event: string, ...args: unknown[]) => void;
  on: (event: string, listener: Listener) => void;
  off: (event: string, listener: Listener) => void;
  once: (event: string, listener: Listener) => void;
  addListener: (event: string, listener: Listener) => void;
  removeListener: (event: string, listener: Listener) => void;
};

const subscribe = (event: string, listener: Listener): void => {
  on(event, listener);
};

const channel: PreviewChannel = {
  emit,
  on: subscribe,
  off,
  once: (event, listener) => {
    const stop = on(event, (...args: never[]) => {
      stop();
      listener(...args);
    });
  },
  addListener: subscribe,
  removeListener: off,
};

/** Storybook's preview-side `addons` (`addons.getChannel()`). */
export const addons = { getChannel: (): PreviewChannel => channel };

/** After the story rendered (before `play`). Return value is awaited before `play` starts. */
export function onStoryRendered(fn: (context: StoryContext) => unknown): () => void {
  return onStory('rendered', fn);
}

/** After `play` finished (or right after rendering when there is none). */
export function onStoryFinished(fn: (context: StoryContext) => unknown): () => void {
  return onStory('finished', fn);
}

/** Before the story is unmounted or another story is shown. */
export function onStoryCleanup(fn: (context: StoryContext) => unknown): () => void {
  return onStory('cleanup', fn);
}

/** Shows another story in the manager (no-op when the canvas runs standalone). */
export function navigate(target: NavigateTarget): void {
  hub().bridge?.navigate(target);
}

/** Renders the current story again with the same args and globals. */
export function rerender(): void {
  hub().bridge?.rerender();
}

/** Context of the story currently shown, if any. */
export function currentContext(): StoryContext | undefined {
  return hub().bridge?.context();
}

/** Entries of the story index (stories and docs pages). */
export function indexEntries(): IndexEntry[] {
  return hub().bridge?.entries() ?? [];
}

const urlOf = (storyId: string): string =>
  hub().bridge?.storyUrl(storyId) ?? `iframe.html?viewMode=story&id=${storyId}`;

/**
 * An iframe that shows a story on its own, with the globals of the canvas. It loads when it comes near
 * the visible part of the page; stories with a play function load one after another. `until` stops the
 * play function for good after that many interactions (0: before the first). `args` take the place of the
 * story's own; `updateFrameArgs()` and `resetFrameArgs()` change them later.
 */
export function storyFrame(
  storyId: string,
  { until, args }: { until?: number | undefined; args?: Args | undefined } = {},
): HTMLIFrameElement {
  const entry = indexEntries().find((e) => e.id === storyId);
  const frame = lazyFrame(urlOf(storyId), entry?.tags.includes('play-fn') === true, until);
  if (args !== undefined) updateFrameArgs(frame, args);
  frame.title = entry === undefined ? storyId : `${entry.title}: ${entry.name}`;
  return frame;
}

/**
 * Plays a story in `frame`, an empty iframe on the page, and calls `visit` before the first interaction
 * and after each. Resolves when the walk is over, with whether the play function passed, and if not, why.
 */
export function walkPlay(
  frame: HTMLIFrameElement,
  storyId: string,
  visit: (stop: PlayStop) => void,
): Promise<PlayEnd> {
  return walkFrame(frame, urlOf(storyId), visit);
}

/**
 * Loads a story, to draw it as a part of another one: its component, args and arg types, and functions
 * that prepare and render it. `scope` is a name for this use of it, since the same story may be there twice.
 */
export function loadStory(id: string, scope = id): Promise<LoadedStory | undefined> {
  return hub().bridge?.parts?.loadStory(id, scope) ?? Promise.resolve(undefined);
}

/** Makes an element with the catalog's own JSX renderer (React, Preact or hono/jsx). `props` may hold a `key`. */
export function createElement(type: unknown, props: Args): RenderResult {
  const parts = hub().bridge?.parts;
  if (parts === undefined) throw new Error('createElement() is only available in the canvas.');
  return parts.createElement(type, props);
}

export type PreviewApi = {
  emit: typeof emit;
  on: typeof on;
  onStoryRendered: typeof onStoryRendered;
  onStoryFinished: typeof onStoryFinished;
  onStoryCleanup: typeof onStoryCleanup;
  onDocsRendered: typeof onDocsRendered;
  navigate: typeof navigate;
  rerender: typeof rerender;
  currentContext: typeof currentContext;
  indexEntries: typeof indexEntries;
  storyFrame: typeof storyFrame;
  updateFrameArgs: typeof updateFrameArgs;
  resetFrameArgs: typeof resetFrameArgs;
  walkPlay: typeof walkPlay;
  loadStory: typeof loadStory;
  createElement: typeof createElement;
};

export const previewApi: PreviewApi = {
  emit,
  on,
  onStoryRendered,
  onStoryFinished,
  onStoryCleanup,
  onDocsRendered,
  navigate,
  rerender,
  currentContext,
  indexEntries,
  storyFrame,
  updateFrameArgs,
  resetFrameArgs,
  walkPlay,
  loadStory,
  createElement,
};

/**
 * The preview half of an addon: the same annotations as a preview file, merged in before
 * the user's own preview (so the user's decorators wrap the addon's), plus a `setup` hook
 * that runs once when the canvas starts.
 */
export type PreviewAddon = Annotations & {
  globalTypes?: Record<string, GlobalType>;
  initialGlobals?: Globals;
  setup?: (api: PreviewApi) => void;
};
