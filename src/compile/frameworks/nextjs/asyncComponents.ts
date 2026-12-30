/**
 * Async (server) components in the browser, anywhere in the tree. React on the client can't render
 * an `async function` component, but it can suspend on `use(promise)` while the promise is cached.
 * So the JSX runtime of the project's files (./jsxRuntime.ts, swapped in by the Next.js plugin)
 * replaces each async component with a wrapper that calls it once per set of props and `use`s the
 * result. Storybook needs `experimentalRSC` and a `<Suspense>` around the story for this; here the
 * whole story suspends instead, so the renderer reports it rendered only once the async components
 * have (tests and snapshots see their output). The cache is emptied before every story.
 */
import { createElement, use, useEffect, useReducer, type ReactNode } from 'react';

import { bridgeFastRefresh, latestComponent } from '../../../story/run/refresh';

export type AsyncComponent = (props: Record<string, unknown>) => Promise<ReactNode>;

export function isAsyncComponent(type: unknown): type is AsyncComponent {
  return typeof type === 'function' && type.constructor.name === 'AsyncFunction';
}

const ids = new WeakMap<object, number>();
const counter = { next: 1 };

/** A key for props: values by JSON, functions and objects that aren't plain data by identity. */
function propsKey(props: Record<string, unknown>): string {
  return JSON.stringify(props, (_key, value: unknown) => {
    if (
      typeof value === 'function' ||
      (typeof value === 'object' && value !== null && '$$typeof' in value)
    ) {
      // Elements are new objects on every render; their type and key are what identifies them
      if (typeof value === 'object' && 'type' in value) {
        return { element: propsKey({ type: value.type, key: 'key' in value ? value.key : null }) };
      }
      const id = ids.get(value) ?? counter.next;
      counter.next += 1;
      ids.set(value, id);
      return { ref: id };
    }
    return value;
  });
}

const results = new Map<AsyncComponent, Map<string, Promise<ReactNode>>>();
const wrappers = new WeakMap<AsyncComponent, (props: Record<string, unknown>) => ReactNode>();

/**
 * On the dev server a saved component file is swapped in by Fast Refresh, which draws again what
 * React itself mounted. An async component is not among that: React has its wrapper. So the wrappers
 * on screen are told of each update, and call the newest version of their component.
 */
const mounted = new Set<() => void>();
const bridge = { on: false };
function followRefresh(): void {
  if (bridge.on) return;
  bridge.on = bridgeFastRefresh(() => {
    mounted.forEach((again) => {
      again();
    });
  });
}

const newest = (component: AsyncComponent): AsyncComponent => {
  const latest = latestComponent(component);
  return isAsyncComponent(latest) ? latest : component;
};

/** The component that renders `component`'s result (the same wrapper for the same component). */
function syncComponent(component: AsyncComponent): (props: Record<string, unknown>) => ReactNode {
  const wrapper = wrappers.get(component);
  if (wrapper !== undefined) return wrapper;
  followRefresh();
  function ServerComponent(props: Record<string, unknown>): ReactNode {
    const [, again] = useReducer((n: number) => n + 1, 0);
    useEffect(() => {
      mounted.add(again);
      return () => {
        mounted.delete(again);
      };
    }, []);
    const current = newest(component);
    const byProps = results.get(current) ?? new Map<string, Promise<ReactNode>>();
    results.set(current, byProps);
    const key = propsKey(props);
    const known = byProps.get(key);
    const result = known ?? current(props);
    // React reports the rejection as the story's error; this keeps it from also being "unhandled"
    // oxlint-disable-next-line promise/prefer-await-to-then -- 待たずに「処理済み」の印だけ付ける
    if (known === undefined) result.catch(() => undefined);
    byProps.set(key, result);
    return use(result);
  }
  ServerComponent.displayName = component.name;
  wrappers.set(component, ServerComponent);
  return ServerComponent;
}

/** `type` for React, with async components swapped for their wrapper. */
export function renderable<T>(type: T): T | ((props: Record<string, unknown>) => ReactNode) {
  return isAsyncComponent(type) ? syncComponent(type) : type;
}

/** Before every story: async components run again. */
export function clearAsyncComponents(): void {
  results.clear();
}

/** An element for an async `component` with `props` (the story's own component). */
export function asyncElement(component: AsyncComponent, props: Record<string, unknown>): ReactNode {
  return createElement(syncComponent(component), props);
}
