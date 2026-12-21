/**
 * `next/navigation` for the catalog. Set the current route per story:
 *
 * ```ts
 * parameters: { nextjs: { navigation: { pathname: '/blog/hello', query: { tab: 'a' }, segments: [['slug', 'hello']] } } }
 * ```
 *
 * `useRouter()` calls (`push`, `replace`, `back`...) are spies: they show up in the Actions
 * panel and can be asserted in `play` through `getRouter()`.
 */
import { reportAction } from '../../shared';
import { appRouter, navigationParams } from './state';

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

export function useRouter(): typeof appRouter {
  return appRouter;
}

/** The router that `useRouter()` returns, for assertions in `play` (`getRouter().push.mock.calls`). */
export function getRouter(): typeof appRouter {
  return appRouter;
}

export function usePathname(): string {
  return navigationParams('navigation').pathname;
}

export function useSearchParams(): ReadonlyURLSearchParams {
  const { query } = navigationParams('navigation');
  return new ReadonlyURLSearchParams(
    Object.entries(query).flatMap(([k, v]): [string, string][] =>
      Array.isArray(v) ? v.map((x): [string, string] => [k, x]) : [[k, v]],
    ),
  );
}

/** Dynamic route params: the `[key, value]` pairs of `segments`. */
export function useParams(): Record<string, string | string[]> {
  const pairs = navigationParams('navigation').segments.filter((s) => Array.isArray(s));
  return Object.fromEntries(pairs);
}

export function useSelectedLayoutSegments(): string[] {
  return navigationParams('navigation').segments.map((s) => (Array.isArray(s) ? s[1] : s));
}

export function useSelectedLayoutSegment(): string | null {
  return useSelectedLayoutSegments()[0] ?? null;
}

export const RedirectType = { push: 'push', replace: 'replace' } as const;

/** Throws like Next.js (the story shows the error); the call is logged in Actions. */
export function redirect(url: string, type: 'push' | 'replace' = 'replace'): never {
  reportAction('nextNavigation.redirect', [url, type]);
  throw new Error(`NEXT_REDIRECT;${type};${url}`);
}

export function permanentRedirect(url: string, type: 'push' | 'replace' = 'replace'): never {
  reportAction('nextNavigation.permanentRedirect', [url, type]);
  throw new Error(`NEXT_REDIRECT;${type};${url};308`);
}

export function notFound(): never {
  reportAction('nextNavigation.notFound', []);
  throw new Error('NEXT_HTTP_ERROR_FALLBACK;404');
}

export function forbidden(): never {
  reportAction('nextNavigation.forbidden', []);
  throw new Error('NEXT_HTTP_ERROR_FALLBACK;403');
}

export function unauthorized(): never {
  reportAction('nextNavigation.unauthorized', []);
  throw new Error('NEXT_HTTP_ERROR_FALLBACK;401');
}

/** Next.js rethrows its own control-flow errors; the catalog has none to rethrow. */
export function unstable_rethrow(_error: unknown): void {
  // Nothing to do in the catalog.
}
