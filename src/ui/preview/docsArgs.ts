/**
 * Args edited on a docs page (`<Controls>`, or `useArgs` in a story), as in Storybook: every
 * rendering of the story on the page, its code and its other controls follow.
 */
import { RESET_STORY_ARGS, UPDATE_STORY_ARGS } from '../../coreEvents';
import { isRecord, stringOr } from '../../shared/guards';
import type { Args } from '../../shared/types';
import { on } from '../../story/run/hub';

/** `args` with a change; an arg changed to `undefined` goes away. */
export function patchArgs(args: Args, patch: Args): Args {
  return Object.fromEntries(
    Object.entries({ ...args, ...patch }).filter(([k, v]) => !(k in patch) || v !== undefined),
  );
}

/** `args` with all of them, or only `keys`, as they were at first. */
export const resetArgs = (args: Args, initial: Args, keys?: readonly string[]): Args =>
  keys === undefined
    ? { ...initial }
    : { ...args, ...Object.fromEntries(keys.map((k) => [k, initial[k]])) };

/** The args changed on a docs page, by story: the same map as long as the same page is asked for. */
export function createDocsEdits(): (pageId: string) => Map<string, Args> {
  let page: string | undefined;
  let edits = new Map<string, Args>();
  return (pageId) => {
    if (pageId !== page) edits = new Map();
    page = pageId;
    return edits;
  };
}

type Story = { id: string; initialArgs: Args };

export type DocsArgs = {
  of: (story: Story) => Args;
  update: (id: string, patch: Args) => void;
  reset: (id: string, keys?: readonly string[]) => void;
  onChange: (id: string, listener: () => void) => void;
  /**
   * Runs work that renders a story after the work before it: module and network mocks are
   * page-wide, so the stories of a page are set up one at a time.
   */
  inOrder: <T>(work: () => Promise<T>) => Promise<T>;
  /** The page goes away. */
  stop: () => void;
};

/** `edits` outlives the page: it is rendered again when a global changes or a file is saved. */
export function createDocsArgs(edits = new Map<string, Args>()): DocsArgs {
  const listeners = new Map<string, Set<() => void>>();
  const change = (id: string, patch: Args): void => {
    edits.set(id, patch);
    listeners.get(id)?.forEach((listener) => {
      listener();
    });
  };
  const update = (id: string, patch: Args): void => {
    change(id, { ...edits.get(id), ...patch });
  };
  const reset = (id: string, keys?: readonly string[]): void => {
    const kept = Object.entries(edits.get(id) ?? {}).filter(([k]) => keys?.includes(k) === false);
    change(id, Object.fromEntries(kept));
  };
  const stops = [
    on(UPDATE_STORY_ARGS, (payload: unknown) => {
      if (!isRecord(payload) || !isRecord(payload['updatedArgs'])) return;
      update(stringOr(payload['storyId'], ''), payload['updatedArgs']);
    }),
    on(RESET_STORY_ARGS, (payload: unknown) => {
      if (!isRecord(payload)) return;
      const { storyId, argNames } = payload;
      reset(stringOr(storyId, ''), Array.isArray(argNames) ? argNames.map(String) : undefined);
    }),
  ];
  let last: Promise<unknown> = Promise.resolve();
  return {
    of: (story) => patchArgs(story.initialArgs, edits.get(story.id) ?? {}),
    update,
    reset,
    onChange: (id, listener) => {
      const set = listeners.get(id) ?? new Set();
      listeners.set(id, set.add(listener));
    },
    inOrder: async (work) => {
      const before = last;
      const done = Promise.withResolvers<undefined>();
      last = done.promise;
      try {
        await before;
        return await work();
      } finally {
        done.resolve(undefined); // a failure is the caller's; the next in line goes on
      }
    },
    stop: () => {
      stops.forEach((stop) => {
        stop();
      });
      listeners.clear();
    },
  };
}
