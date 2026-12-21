/**
 * Bun's dev server applies React Fast Refresh to every JSX module, also when the components are
 * Preact or hono/jsx ones. Such a module then accepts its own updates: the story file that imports
 * it is not run again, so the story would keep the old component and nothing changes on screen.
 *
 * For renderers that are not React, this registers with the Fast Refresh runtime the way a React
 * renderer does (through the devtools hook it patches): after an update it tells us, and hands us
 * the function that maps a component to its newest version, which the default render uses.
 */
type Family = { current: unknown };
type Hook = {
  inject?: (renderer: Record<string, unknown>) => number;
  onCommitFiberRoot?: (id: number, root: unknown) => void;
};

const LATEST = Symbol.for('web-catalog.latestComponent');

/** The newest version of `component` after Fast Refresh updates (itself outside the dev server). */
export function latestComponent(component: unknown): unknown {
  const latest: unknown = Reflect.get(globalThis, LATEST);
  return typeof latest === 'function' ? Reflect.apply(latest, undefined, [component]) : component;
}

/** Calls `onRefresh` after every Fast Refresh update. Returns false when there is no runtime. */
export function bridgeFastRefresh(onRefresh: () => void): boolean {
  const hook: unknown = Reflect.get(globalThis, '__REACT_DEVTOOLS_GLOBAL_HOOK__');
  if (typeof hook !== 'object' || hook === null) return false;
  const { inject, onCommitFiberRoot }: Hook = hook;
  if (typeof inject !== 'function' || typeof onCommitFiberRoot !== 'function') return false;
  let resolve: ((type: unknown) => Family | undefined) | undefined;
  const id = inject.call(hook, {
    scheduleRefresh: onRefresh,
    setRefreshHandler: (handler: typeof resolve) => {
      resolve = handler;
    },
    scheduleRoot: () => undefined,
    findHostInstancesForRefresh: () => new Set(),
  });
  // One mounted "root", so the runtime calls scheduleRefresh for it.
  onCommitFiberRoot.call(hook, id, {
    current: { memoizedState: { element: {} }, alternate: null },
  });
  Reflect.set(globalThis, LATEST, (c: unknown) => resolve?.(c)?.current ?? c);
  return true;
}
