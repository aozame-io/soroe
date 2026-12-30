/**
 * `next/router` (Pages Router) for the catalog, and `@soroe/soroe/nextjs/router.mock` (Storybook's
 * `@storybook/nextjs-vite/router.mock`). For stories without `parameters.nextjs.appDirectory`, the
 * router is Storybook's default router shallowly merged with `parameters.nextjs.router`:
 *
 * ```ts
 * parameters: { nextjs: { router: { pathname: '/posts/[id]', asPath: '/posts/1', query: { id: '1' } } } }
 * ```
 *
 * Its methods and `events` are named spies (`getRouter().push`), set up again before every story
 * (./preview.ts calls `createRouter`).
 */
import { createElement, type ComponentType } from 'react';

import { fn, type MockInstance } from '../../../../story/testing/spy';
import { action } from '../../shared';
import { NextjsRouterMocksNotAvailableError, type Href, type Query } from './state';

const EMPTY_QUERY: Query = {};

const defaultRouterState = {
  route: '/',
  asPath: '/',
  basePath: '/',
  pathname: '/',
  query: EMPTY_QUERY,
  isFallback: false,
  isLocaleDomain: false,
  isReady: true,
  isPreview: false,
};

const name = (method: string): string => `next/router::useRouter().${method}`;

const routerActions = {
  push: action(name('push'), (_url: Href, _as?: Href, _options?: unknown) => Promise.resolve(true)),
  replace: action(name('replace'), (_url: Href, _as?: Href, _options?: unknown) =>
    Promise.resolve(true),
  ),
  reload: action<[]>(name('reload')),
  back: action<[]>(name('back')),
  forward: action<[]>(name('forward')),
  prefetch: action(name('prefetch'), (_url: string, _as?: string, _options?: unknown) =>
    Promise.resolve(),
  ),
  beforePopState: action<[callback: unknown]>(name('beforePopState')),
};

const routerEvents = {
  on: action<[event: string, handler: (...args: unknown[]) => void]>(name('events.on')),
  off: action<[event: string, handler: (...args: unknown[]) => void]>(name('events.off')),
  emit: action<[event: string, ...args: unknown[]]>(name('events.emit')),
};

export type NextRouter = typeof defaultRouterState &
  typeof routerActions & { locale?: string | undefined; events: typeof routerEvents };

const state: { router: NextRouter | undefined } = { router: undefined };

/** `import Router from 'next/router'`: the singleton, pointing at the current story's router. */
type Singleton = {
  router: NextRouter | null;
  readyCallbacks: (() => void)[];
  ready: (onReady: () => void) => void;
};

const singletonRouter: Singleton & typeof routerActions & { events: typeof routerEvents } = {
  router: null,
  readyCallbacks: [],
  ready(onReady) {
    if (singletonRouter.router === null) singletonRouter.readyCallbacks.push(onReady);
    else onReady();
  },
  ...routerActions,
  events: routerEvents,
};

function overrideSpies(spies: Record<string, MockInstance>, overrides: unknown): void {
  if (typeof overrides !== 'object' || overrides === null) return;
  Object.entries(spies).forEach(([key, spy]) => {
    const impl: unknown = Reflect.get(overrides, key);
    if (typeof impl === 'function') {
      spy.mockImplementation((...args: unknown[]): unknown => Reflect.apply(impl, undefined, args));
    }
  });
}

/**
 * Sets up the Pages Router for a story (Storybook's `createRouter`): the default state, then
 * `overrides` (`parameters.nextjs.router`, plus `locale` from the globals). Methods and `events`
 * given in `overrides` become the spies' implementations. Used internally, before every story.
 */
export function createRouter(overrides: Record<string, unknown> = {}): NextRouter {
  overrideSpies(routerActions, overrides);
  overrideSpies(routerEvents, overrides['events']);
  const router: NextRouter = {
    ...defaultRouterState,
    ...(overrides as Partial<NextRouter>),
    ...routerActions,
    events: routerEvents,
  };
  state.router = router;
  singletonRouter.router = router;
  singletonRouter.readyCallbacks.forEach((onReady) => {
    onReady();
  });
  singletonRouter.readyCallbacks = [];
  return router;
}

/** Stories with `appDirectory`: no Pages Router. Used internally. */
export function unmountRouter(): void {
  state.router = undefined;
  singletonRouter.router = null;
}

/** The Pages Router when the story has one, else `undefined`. Used internally. */
export function mountedPagesRouter(): NextRouter | undefined {
  return state.router;
}

/** The router of the current story, for `play` and `beforeEach` (`getRouter().push`). */
export function getRouter(): NextRouter {
  if (state.router === undefined) throw new NextjsRouterMocksNotAvailableError('next/router');
  return state.router;
}

export const useRouter = fn((): NextRouter => {
  if (state.router === undefined)
    throw new Error(
      'NextRouter was not mounted. https://nextjs.org/docs/messages/next-router-not-mounted',
    );
  return state.router;
}).mockName('next/router::useRouter');

export const withRouter = fn(
  <P extends object>(Component: ComponentType<P & { router: NextRouter }>): ComponentType<P> => {
    function WithRouter(props: P) {
      return createElement(Component, { ...props, router: useRouter() });
    }
    return WithRouter;
  },
).mockName('next/router::withRouter');

export default singletonRouter;
