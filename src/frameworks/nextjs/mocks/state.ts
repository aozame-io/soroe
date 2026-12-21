/** Router state shared by the App Router (`next/navigation`) and Pages Router (`next/router`) mocks. */
import { isRecord } from '../../../guards';
import { action, frameworkParameters, recordParam, stringParam } from '../../shared';

export type Query = Record<string, string | string[]>;

function toQuery(value: Record<string, unknown>): Query {
  const entries = Object.entries(value).flatMap(([k, v]): [string, string | string[]][] => {
    if (typeof v === 'string') return [[k, v]];
    if (Array.isArray(v)) return [[k, v.map(String)]];
    if (typeof v === 'number' || typeof v === 'boolean') return [[k, String(v)]];
    return [];
  });
  return Object.fromEntries(entries);
}

/** `parameters.nextjs.navigation` (App Router) and `parameters.nextjs.router` (Pages Router). */
export function navigationParams(kind: 'navigation' | 'router'): {
  pathname: string;
  query: Query;
  segments: (string | [string, string])[];
  asPath: string | undefined;
} {
  const params = recordParam(frameworkParameters('nextjs'), kind);
  const raw = params['segments'];
  const segments = Array.isArray(raw)
    ? raw.flatMap((s): (string | [string, string])[] => {
        if (typeof s === 'string') return [s];
        return Array.isArray(s) && s.length === 2 ? [[String(s[0]), String(s[1])]] : [];
      })
    : [];
  return {
    pathname: stringParam(params, 'pathname') ?? '/',
    query: toQuery(recordParam(params, 'query')),
    segments,
    asPath: stringParam(params, 'asPath'),
  };
}

export type Href = string | { pathname?: string | null; query?: unknown; hash?: string | null };

/** `href` of `<Link>` / `router.push` as a string (the object form is formatted like Next.js). */
export function formatHref(href: Href): string {
  if (typeof href === 'string') return href;
  const search = isRecord(href.query)
    ? new URLSearchParams(
        Object.entries(href.query).flatMap(([k, v]): [string, string][] =>
          Array.isArray(v) ? v.map((x): [string, string] => [k, String(x)]) : [[k, String(v)]],
        ),
      ).toString()
    : '';
  const hash = href.hash ?? '';
  return `${href.pathname ?? ''}${search === '' ? '' : `?${search}`}${hash === '' || hash.startsWith('#') ? hash : `#${hash}`}`;
}

/** The App Router instance (`useRouter` from `next/navigation`). Calls go to the Actions panel. */
export const appRouter = {
  push: action<[href: string, options?: { scroll?: boolean }]>('nextNavigation.push'),
  replace: action<[href: string, options?: { scroll?: boolean }]>('nextNavigation.replace'),
  refresh: action<[]>('nextNavigation.refresh'),
  back: action<[]>('nextNavigation.back'),
  forward: action<[]>('nextNavigation.forward'),
  prefetch: action<[href: string, options?: unknown]>('nextNavigation.prefetch'),
};
