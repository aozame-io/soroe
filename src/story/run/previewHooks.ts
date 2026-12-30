/**
 * Storybook's preview hooks (`storybook/preview-api`) for decorators and render functions:
 * `useArgs`, `useGlobals`, `useParameter`, `useStoryContext`, `useChannel`, `useEffect`,
 * `useState`, `useMemo`, `useCallback`, `useRef`, `useReducer`.
 *
 * Each decorator (and the story's render function) has its own hook slots, kept for the place the
 * story is drawn in (the canvas, or one story of a docs page) until another story is drawn there.
 * Effects run after the story rendered. Browser-safe.
 */
import { RESET_STORY_ARGS, UPDATE_GLOBALS, UPDATE_STORY_ARGS } from '../../coreEvents';
import type { Args, Globals, StoryContext } from '../../shared/types';
import { emit, hub, off, on } from './hub';

type Effect = {
  deps: unknown[] | undefined;
  run: (() => unknown) | undefined;
  cleanup: (() => void) | undefined;
};

/** The hooks of the story drawn in one place. */
type Scope = { id: string; slots: Map<string, unknown[]>; effects: Map<string, Effect> };
type Frame = { key: string; index: number; context: StoryContext; scope: Scope };

let frame: Frame | undefined;
/** By the element the story is drawn in (`canvasElement`). */
const scopes = new Map<unknown, Scope>();
/** How to draw the story of a place again, where that is not the canvas. */
const redraws = new WeakMap<object, () => void>();

function current(name: string): Frame {
  if (frame === undefined)
    throw new Error(`${name}() can only be used in a decorator or a story's render function.`);
  return frame;
}

function end(scope: Scope): void {
  scope.effects.forEach((e) => {
    e.cleanup?.();
  });
  scope.effects.clear();
  scope.slots.clear();
}

/** The scope of the place `context` draws in. Another story there starts over. */
function scopeOf(context: StoryContext): Scope {
  const place: unknown = context.canvasElement;
  const found = scopes.get(place);
  if (found?.id === context.id) return found;
  if (found !== undefined) end(found);
  const scope: Scope = { id: context.id, slots: new Map(), effects: new Map() };
  scopes.set(place, scope);
  return scope;
}

/** Runs a decorator (or render function) with its hook slots. Used by `decorateStory`. */
export function withHooks<T>(key: string, context: StoryContext, fn: () => T): T {
  const outer = frame;
  frame = { key, index: 0, context, scope: scopeOf(context) };
  try {
    return fn();
  } finally {
    frame = outer;
  }
}

/** A story drawn outside the canvas: `useState` draws it again with `redraw`. */
export function redrawWith(place: HTMLElement, redraw: () => void): void {
  redraws.set(place, redraw);
}

type Slot<T> = { get: () => T; set: (v: T) => void; id: string; frame: Frame };

function slot<T>(name: string, init: () => T): Slot<T> {
  const f = current(name);
  const list = f.scope.slots.get(f.key) ?? [];
  f.scope.slots.set(f.key, list);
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
    frame: f,
  };
}

const changed = (a: unknown[] | undefined, b: unknown[] | undefined): boolean =>
  a === undefined ||
  b === undefined ||
  a.length !== b.length ||
  a.some((v, i) => !Object.is(v, b[i]));

const scopesOf = (place?: HTMLElement): Scope[] => {
  if (place === undefined) return [...scopes.values()];
  const scope = scopes.get(place);
  return scope === undefined ? [] : [scope];
};

/**
 * Runs the effects whose deps changed: those of the story drawn in `place`, or all. Called after
 * the story rendered.
 */
export function runEffects(place?: HTMLElement): void {
  scopesOf(place).forEach((scope) => {
    scope.effects.forEach((e) => {
      runEffect(e);
    });
  });
}

function runEffect(e: Effect): void {
  if (e.run === undefined) return;
  const { run } = e;
  e.run = undefined;
  e.cleanup?.();
  const out = run();
  e.cleanup = typeof out === 'function' ? () => void Reflect.apply(out, undefined, []) : undefined;
}

/**
 * Runs the effect cleanups and forgets the hook state of the story drawn in `place`, or of all
 * (another story is shown).
 */
export function cleanupHooks(place?: HTMLElement): void {
  scopesOf(place).forEach((scope) => {
    end(scope);
  });
  if (place === undefined) scopes.clear();
  else scopes.delete(place);
}

function effect(fn: () => unknown, deps?: unknown[]): void {
  const s = slot('useEffect', () => ({ deps: undefined as unknown[] | undefined }));
  const { effects } = s.frame.scope;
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
    const place: unknown = s.frame.context.canvasElement;
    const redraw = typeof place === 'object' && place !== null ? redraws.get(place) : undefined;
    if (redraw === undefined) hub().bridge?.rerender();
    else redraw();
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
    entries.forEach(([event, fn]) => {
      on(event, fn);
    });
    return () => {
      entries.forEach(([event, fn]) => {
        off(event, fn);
      });
    };
  }, deps);
  return emit;
}
