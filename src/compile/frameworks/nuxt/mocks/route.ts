/** The route of the current story (`parameters.nuxt.route`) and the mocked router. */
import { reactive } from 'vue';

import { isRecord } from '../../../../shared/guards';
import {
  action,
  frameworkParameters,
  onEnterStory,
  recordParam,
  reportAction,
  stringParam,
} from '../../shared';

export type RouteLocation = {
  path: string;
  fullPath: string;
  name: string | undefined;
  params: Record<string, string | string[]>;
  query: Record<string, string | string[]>;
  hash: string;
  meta: Record<string, unknown>;
  matched: unknown[];
  redirectedFrom: undefined;
};

function strings(value: Record<string, unknown>): Record<string, string | string[]> {
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, Array.isArray(v) ? v.map(String) : String(v)]),
  );
}

function fromParameters(): RouteLocation {
  const params = recordParam(frameworkParameters('nuxt'), 'route');
  const path = stringParam(params, 'path') ?? '/';
  const query = strings(recordParam(params, 'query'));
  const search = new URLSearchParams(
    Object.entries(query).flatMap(([k, v]): [string, string][] =>
      Array.isArray(v) ? v.map((x): [string, string] => [k, x]) : [[k, v]],
    ),
  ).toString();
  const hash = stringParam(params, 'hash') ?? '';
  return {
    path,
    fullPath: `${path}${search === '' ? '' : `?${search}`}${hash}`,
    name: stringParam(params, 'name'),
    params: strings(recordParam(params, 'params')),
    query,
    hash,
    meta: recordParam(params, 'meta'),
    matched: [],
    redirectedFrom: undefined,
  };
}

/** Reactive, so components re-render when another story sets a different route. */
export const route: RouteLocation = reactive(fromParameters());
onEnterStory(() => {
  Object.assign(route, fromParameters());
});

export type RouteTarget = string | { path?: string; name?: string; query?: unknown; hash?: string };

export function targetPath(to: RouteTarget): string {
  if (typeof to === 'string') return to;
  const query = isRecord(to.query)
    ? new URLSearchParams(
        Object.entries(to.query).map(([k, v]): [string, string] => [k, String(v)]),
      ).toString()
    : '';
  return `${to.path ?? (to.name === undefined ? '' : `{${to.name}}`)}${query === '' ? '' : `?${query}`}${to.hash ?? ''}`;
}

const noop = (): void => undefined;

export const router = {
  push: action('nuxtRouter.push', (_to: RouteTarget) => Promise.resolve()),
  replace: action('nuxtRouter.replace', (_to: RouteTarget) => Promise.resolve()),
  back: action<[]>('nuxtRouter.back'),
  forward: action<[]>('nuxtRouter.forward'),
  go: action<[delta: number]>('nuxtRouter.go'),
  resolve: (to: RouteTarget) => ({ href: targetPath(to), path: targetPath(to) }),
  beforeEach: () => noop,
  afterEach: () => noop,
  beforeResolve: () => noop,
  onError: () => noop,
  isReady: () => Promise.resolve(),
  getRoutes: () => [],
  hasRoute: () => false,
  currentRoute: {
    get value() {
      return route;
    },
  },
};

export function navigateTo(
  to: RouteTarget,
  options: { replace?: boolean; external?: boolean } = {},
) {
  reportAction('nuxt.navigateTo', [targetPath(to), options]);
  return options.replace === true ? router.replace(to) : router.push(to);
}
