/**
 * `next/router` (Pages Router) for the catalog. Set the route per story:
 *
 * ```ts
 * parameters: { nextjs: { router: { pathname: '/posts/[id]', asPath: '/posts/1', query: { id: '1' } } } }
 * ```
 */
import { createElement, type ComponentType } from 'react';

import { action } from '../../shared';
import { navigationParams, type Href, type Query } from './state';

type Handler = (...args: unknown[]) => void;
const handlers = new Map<string, Set<Handler>>();

const events = {
  on: (event: string, handler: Handler): void => {
    const set = handlers.get(event) ?? new Set();
    set.add(handler);
    handlers.set(event, set);
  },
  off: (event: string, handler: Handler): void => {
    handlers.get(event)?.delete(handler);
  },
  emit: (event: string, ...args: unknown[]): void => {
    for (const handler of handlers.get(event) ?? []) handler(...args);
  },
};

const methods = {
  push: action('nextRouter.push', (_url: Href, _as?: Href, _options?: unknown) =>
    Promise.resolve(true),
  ),
  replace: action('nextRouter.replace', (_url: Href, _as?: Href, _options?: unknown) =>
    Promise.resolve(true),
  ),
  reload: action<[]>('nextRouter.reload'),
  back: action<[]>('nextRouter.back'),
  forward: action<[]>('nextRouter.forward'),
  prefetch: action('nextRouter.prefetch', (_url: string) => Promise.resolve()),
  beforePopState: action<[cb: unknown]>('nextRouter.beforePopState'),
};

export type NextRouter = typeof methods & {
  route: string;
  pathname: string;
  query: Query;
  asPath: string;
  basePath: string;
  locale: string | undefined;
  isReady: boolean;
  isFallback: boolean;
  isPreview: boolean;
  isLocaleDomain: boolean;
  events: typeof events;
};

function current(): NextRouter {
  const { pathname, query, asPath } = navigationParams('router');
  const search = new URLSearchParams(
    Object.entries(query).flatMap(([k, v]): [string, string][] =>
      Array.isArray(v) ? v.map((x): [string, string] => [k, x]) : [[k, v]],
    ),
  ).toString();
  return {
    ...methods,
    route: pathname,
    pathname,
    query,
    asPath: asPath ?? `${pathname}${search === '' ? '' : `?${search}`}`,
    basePath: '',
    locale: undefined,
    isReady: true,
    isFallback: false,
    isPreview: false,
    isLocaleDomain: false,
    events,
  };
}

export function useRouter(): NextRouter {
  return current();
}

/** The router of the current story, for assertions in `play` (`getRouter().push`). */
export function getRouter(): NextRouter {
  return current();
}

export function withRouter<P extends object>(
  Component: ComponentType<P & { router: NextRouter }>,
): ComponentType<P> {
  function WithRouter(props: P) {
    return createElement(Component, { ...props, router: current() });
  }
  return WithRouter;
}

/** `import Router from 'next/router'` (the singleton). */
const Router = {
  ...methods,
  events,
  get router() {
    return current();
  },
};
export default Router;
