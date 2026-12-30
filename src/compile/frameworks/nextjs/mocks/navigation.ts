/**
 * `next/navigation` for the catalog, and `@soroe/soroe/nextjs/navigation.mock` (Storybook's
 * `@storybook/nextjs-vite/navigation.mock`). Like Storybook, it works for stories with
 * `parameters.nextjs.appDirectory: true`; the route comes from `parameters.nextjs.navigation`:
 *
 * ```ts
 * parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/blog/hello', query: { tab: 'a' }, segments: [['slug', 'hello']] } } }
 * ```
 *
 * The router of `useRouter()` is made of named spies (`getRouter().push`), set up again before
 * every story (./preview.ts calls `createNavigation`). `redirect`, `notFound`... are spies too.
 */
import { fn, type MockInstance } from '../../../../story/testing/spy';
import { action } from '../../shared';
import { NextjsRouterMocksNotAvailableError, queryEntries, toQuery, type Query } from './state';

type Segment = string | [string, string];
type Route = { pathname: string; query: Query; segments: Segment[] };

const name = (method: string): string => `next/navigation::useRouter().${method}`;

const navigationAPI = {
  push: action<[href: string, options?: { scroll?: boolean }]>(name('push')),
  replace: action<[href: string, options?: { scroll?: boolean }]>(name('replace')),
  forward: action<[]>(name('forward')),
  back: action<[]>(name('back')),
  prefetch: action<[href: string, options?: unknown]>(name('prefetch')),
  refresh: action<[]>(name('refresh')),
};

export type AppRouterInstance = typeof navigationAPI;

const state: { route: Route | undefined } = { route: undefined };

function segmentsOf(value: unknown): Segment[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((s): Segment[] => {
    if (typeof s === 'string') return [s];
    return Array.isArray(s) && s.length === 2 ? [[String(s[0]), String(s[1])]] : [];
  });
}

/**
 * Sets up the App Router for a story (Storybook's `createNavigation`): `overrides` give the router
 * methods an implementation (`parameters.nextjs.router`), `navigation` is the route
 * (`parameters.nextjs.navigation`). Used internally, before every story.
 */
export function createNavigation(
  overrides: Record<string, unknown> = {},
  navigation: Record<string, unknown> = {},
): AppRouterInstance {
  const spies: Record<string, MockInstance> = navigationAPI;
  Object.entries(spies).forEach(([key, spy]) => {
    const impl = overrides[key];
    if (typeof impl === 'function') {
      spy.mockImplementation((...args: unknown[]): unknown => Reflect.apply(impl, undefined, args));
    }
  });
  const { pathname } = navigation;
  state.route = {
    pathname: typeof pathname === 'string' ? pathname : '/',
    query: toQuery(navigation['query']),
    segments: segmentsOf(navigation['segments']),
  };
  return navigationAPI;
}

/** Stories without `appDirectory`: the App Router is not mounted. Used internally. */
export function unmountNavigation(): void {
  state.route = undefined;
}

/** The router that `useRouter()` returns, for `play` and `beforeEach` (`getRouter().push`). */
export function getRouter(): AppRouterInstance {
  if (state.route === undefined) throw new NextjsRouterMocksNotAvailableError('next/navigation');
  return navigationAPI;
}

/** The App Router when the story has one (`appDirectory`), else `undefined`. Used internally. */
export function mountedAppRouter(): AppRouterInstance | undefined {
  return state.route === undefined ? undefined : navigationAPI;
}

/** Same API as `URLSearchParams`, but mutating it throws (like Next.js). */
export class ReadonlyURLSearchParams extends URLSearchParams {
  override append(): never {
    throw new Error('ReadonlyURLSearchParams cannot be modified');
  }

  override delete(): never {
    throw new Error('ReadonlyURLSearchParams cannot be modified');
  }

  override set(): never {
    throw new Error('ReadonlyURLSearchParams cannot be modified');
  }

  override sort(): never {
    throw new Error('ReadonlyURLSearchParams cannot be modified');
  }
}

const hook = <T extends (...args: never[]) => unknown>(hookName: string, impl: T) =>
  fn(impl).mockName(`next/navigation::${hookName}`);

/**
 * What a hook returns outside the App Router: like Next.js it reads no context and returns `null`,
 * which Next.js's types leave out.
 */
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- 戻り値の型は呼ぶ側のフックの型（Next.js と同じ）
function noContext<T>(): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Next.js も型に無い null を返す
  return null as T;
}

// Like Next.js outside the App Router: useRouter throws, the other hooks return null
export const useRouter = hook('useRouter', (): AppRouterInstance => {
  if (state.route === undefined) throw new Error('invariant expected app router to be mounted');
  return navigationAPI;
});
export const usePathname = hook(
  'usePathname',
  (): string => state.route?.pathname ?? noContext<string>(),
);
export const useSearchParams = hook('useSearchParams', (): ReadonlyURLSearchParams =>
  state.route === undefined
    ? noContext<ReadonlyURLSearchParams>()
    : new ReadonlyURLSearchParams(queryEntries(state.route.query)),
);
/** Dynamic route params: the `[key, value]` pairs of `segments`. */
export const useParams = hook('useParams', (): Record<string, string | string[]> =>
  state.route === undefined
    ? noContext<Record<string, string | string[]>>()
    : Object.fromEntries(state.route.segments.filter((s) => Array.isArray(s))),
);
export const useSelectedLayoutSegments = hook('useSelectedLayoutSegments', (): string[] =>
  state.route === undefined
    ? noContext<string[]>()
    : state.route.segments.map((s) => (Array.isArray(s) ? s[1] : s)),
);
export const useSelectedLayoutSegment = hook('useSelectedLayoutSegment', (): string | null =>
  state.route === undefined ? null : (useSelectedLayoutSegments()[0] ?? null),
);
export const useServerInsertedHTML = hook('useServerInsertedHTML', (_callback: () => unknown) => {
  // Nothing is rendered on a server in the catalog
});

export const RedirectType = { push: 'push', replace: 'replace' } as const;
type RedirectKind = (typeof RedirectType)[keyof typeof RedirectType];

/** The errors Next.js throws for its control flow: the message and `digest` Next.js gives them. */
function nextError(digest: string): Error & { digest: string } {
  return Object.assign(new Error(digest.split(';')[0]), { digest });
}

/** Thrown like Next.js (`digest` `NEXT_REDIRECT;<type>;<url>;303;`, as in Storybook's mock). */
export const redirect = action(
  'next/navigation::redirect',
  (url: string, type: RedirectKind = RedirectType.push): never => {
    throw nextError(`NEXT_REDIRECT;${type};${url};303;`);
  },
);

export const permanentRedirect = hook(
  'permanentRedirect',
  (url: string, type: RedirectKind = RedirectType.push): never => {
    throw nextError(`NEXT_REDIRECT;${type};${url};303;`);
  },
);

const fallback = (status: number) => (): never => {
  throw nextError(`NEXT_HTTP_ERROR_FALLBACK;${String(status)}`);
};
export const notFound = hook('notFound', fallback(404));
export const forbidden = hook('forbidden', fallback(403));
export const unauthorized = hook('unauthorized', fallback(401));

/** Whether `error` is one of Next.js's control-flow errors (redirect, notFound...). */
export function isNextRouterError(error: unknown): error is Error & { digest: string } {
  if (typeof error !== 'object' || error === null || !('digest' in error)) return false;
  const { digest } = error;
  return (
    typeof digest === 'string' &&
    (digest.startsWith('NEXT_REDIRECT;') || digest.startsWith('NEXT_HTTP_ERROR_FALLBACK;'))
  );
}

/** Next.js rethrows its own control-flow errors so a `catch` doesn't swallow them. */
export function unstable_rethrow(error: unknown): void {
  if (isNextRouterError(error)) throw error;
}
