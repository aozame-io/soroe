/**
 * Storybook's preview hooks (`storybook/preview-api`) for decorators and render functions:
 * `useArgs`, `useGlobals`, `useParameter`, `useStoryContext`, `useChannel`, `useEffect`,
 * `useState`, `useMemo`, `useCallback`, `useRef`, `useReducer`.
 *
 * Each decorator (and the story's render function) has its own hook slots, kept per story until
 * another story is shown. Effects run after the story rendered. Browser-safe.
 */
import { emit, hub, off, on } from './client/preview/hub';
import { RESET_STORY_ARGS, UPDATE_GLOBALS, UPDATE_STORY_ARGS } from './coreEvents';
import type { Args, Globals, StoryContext } from './types';

type Effect = {
  deps: unknown[] | undefined;
  run: (() => unknown) | undefined;
  cleanup: (() => void) | undefined;
};

type Frame = { key: string; index: number; context: StoryContext };

let frame: Frame | undefined;
let storyId: string | undefined;
const slots = new Map<string, unknown[]>();
const effects = new Map<string, Effect>();

function current(name: string): Frame {
  if (frame === undefined)
    throw new Error(`${name}() can only be used in a decorator or a story's render function.`);
  return frame;
}

/** Runs a decorator (or render function) with its hook slots. Used by `decorateStory`. */
export function withHooks<T>(key: string, context: StoryContext, fn: () => T): T {
  if (storyId !== context.id) cleanupHooks();
  storyId = context.id;
  const outer = frame;
  frame = { key, index: 0, context };
  try {
    return fn();
  } finally {
    frame = outer;
  }
}

function slot<T>(name: string, init: () => T): { get: () => T; set: (v: T) => void; id: string } {
  const f = current(name);
  const list = slots.get(f.key) ?? [];
  slots.set(f.key, list);
  const i = f.index;
  f.index += 1;
  if (i >= list.length) list.push(init());
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同じ呼び出し位置は同じ型の値を入れる（React のフックと同じ前提）
    get: () => list[i] as T,
    set: (v) => {
      list[i] = v;
    },
    id: `${f.key}#${i}`,
  };
}

const changed = (a: unknown[] | undefined, b: unknown[] | undefined): boolean =>
  a === undefined ||
  b === undefined ||
  a.length !== b.length ||
  a.some((v, i) => !Object.is(v, b[i]));

/** Runs the effects whose deps changed. Called by the runtime after the story rendered. */
export function runEffects(): void {
  for (const e of effects.values()) {
    if (e.run === undefined) continue;
    const { run } = e;
    e.run = undefined;
    e.cleanup?.();
    const out = run();
    e.cleanup =
      typeof out === 'function' ? () => void Reflect.apply(out, undefined, []) : undefined;
  }
}

/** Runs every effect cleanup and forgets the hook state (another story is shown). */
export function cleanupHooks(): void {
  for (const e of effects.values()) e.cleanup?.();
  effects.clear();
  slots.clear();
  storyId = undefined;
}

function effect(fn: () => unknown, deps?: unknown[]): void {
  const s = slot('useEffect', () => ({ deps: undefined as unknown[] | undefined }));
  const previous = effects.get(s.id);
  if (previous === undefined || changed(s.get().deps, deps)) {
    effects.set(s.id, { deps, run: fn, cleanup: previous?.cleanup });
    s.set({ deps });
  }
}

export const useEffect = effect;
export const useMemo = memo;

export function useRef<T>(initial: T): { current: T } {
  return slot('useRef', () => ({ current: initial })).get();
}

function memo<T>(fn: () => T, deps?: unknown[]): T {
  const s = slot('useMemo', () => ({ deps, value: fn() }));
  const { deps: before, value } = s.get();
  if (!changed(before, deps)) return value;
  const next = fn();
  s.set({ deps, value: next });
  return next;
}

export function useCallback<T extends (...args: never[]) => unknown>(fn: T, deps?: unknown[]): T {
  return memo(() => fn, deps);
}

/** Changing state renders the story again. */
export function useState<S>(initial: S | (() => S)): [S, (next: S | ((previous: S) => S)) => void] {
  const s = slot('useState', () =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 関数なら初期値を作る関数（React と同じ）
    typeof initial === 'function' ? (initial as () => S)() : initial,
  );
  const set = (next: S | ((previous: S) => S)): void => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同上
    s.set(typeof next === 'function' ? (next as (previous: S) => S)(s.get()) : next);
    hub().bridge?.rerender();
  };
  return [s.get(), set];
}

export function useReducer<S, A>(
  reducer: (state: S, action: A) => S,
  initial: S,
): [S, (action: A) => void] {
  const [state, setState] = useState(initial);
  return [
    state,
    (action) => {
      setState((s) => reducer(s, action));
    },
  ];
}

export function useStoryContext(): StoryContext {
  return current('useStoryContext').context;
}

export function useParameter<S>(key: string, defaultValue?: S): S | undefined {
  const value: unknown = useStoryContext().parameters[key];
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Storybook と同じ型。パラメーターの形はアドオンが知っている
  return value === undefined ? defaultValue : (value as S);
}

/** `[args, updateArgs, resetArgs]`. Updates go through the manager, as in Storybook. */
export function useArgs(): [Args, (args: Args) => void, (argNames?: string[]) => void] {
  const { id, args } = useStoryContext();
  return [
    args,
    (updatedArgs) => {
      emit(UPDATE_STORY_ARGS, { storyId: id, updatedArgs });
    },
    (argNames) => {
      emit(RESET_STORY_ARGS, { storyId: id, argNames });
    },
  ];
}

/** `[globals, updateGlobals]`. */
export function useGlobals(): [Globals, (globals: Globals) => void] {
  return [
    useStoryContext().globals,
    (globals) => {
      emit(UPDATE_GLOBALS, { globals });
    },
  ];
}

/** Listens while the story is shown; returns `emit`. */
export function useChannel(
  eventMap: Record<string, (...args: never[]) => void>,
  deps: unknown[] = [],
): (event: string, ...args: unknown[]) => void {
  effect(() => {
    const entries = Object.entries(eventMap);
    for (const [event, fn] of entries) on(event, fn);
    return () => {
      for (const [event, fn] of entries) off(event, fn);
    };
  }, deps);
  return emit;
}
