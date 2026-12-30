/** Helpers shared by the App Router (`next/navigation`) and Pages Router (`next/router`) mocks. */
import { isRecord } from '../../../../shared/guards';

export type Query = Record<string, string | string[]>;

/** `query` of the parameters, keeping only strings, arrays and numbers / booleans (as strings). */
export function toQuery(value: unknown): Query {
  if (!isRecord(value)) return {};
  const entries = Object.entries(value).flatMap(([k, v]): [string, string | string[]][] => {
    if (typeof v === 'string') return [[k, v]];
    if (Array.isArray(v)) return [[k, v.map(String)]];
    if (typeof v === 'number' || typeof v === 'boolean') return [[k, String(v)]];
    return [];
  });
  return Object.fromEntries(entries);
}

/** `{ a: ['1', '2'], b: '3' }` → `[['a', '1'], ['a', '2'], ['b', '3']]`, for `URLSearchParams`. */
export function queryEntries(query: Record<string, unknown>): [string, string][] {
  return Object.entries(query).flatMap(([k, v]): [string, string][] =>
    Array.isArray(v) ? v.map((x): [string, string] => [k, String(x)]) : [[k, String(v)]],
  );
}

export type Href = string | { pathname?: string | null; query?: unknown; hash?: string | null };

/** `href` of `<Link>` / `router.push` as a string (the object form is formatted like Next.js). */
export function formatHref(href: Href): string {
  if (typeof href === 'string') return href;
  const search = isRecord(href.query)
    ? new URLSearchParams(queryEntries(href.query)).toString()
    : '';
  const hash = href.hash ?? '';
  return `${href.pathname ?? ''}${search === '' ? '' : `?${search}`}${hash === '' || hash.startsWith('#') ? hash : `#${hash}`}`;
}

/** Storybook's `NextjsRouterMocksNotAvailable`: `getRouter()` before the router was created. */
export class NextjsRouterMocksNotAvailableError extends Error {
  constructor(importType: string) {
    super(
      `Tried to access router mocks from "${importType}" but they were not created yet. ` +
        'You might be running code in an unsupported environment.',
    );
    // oxlint-disable-next-line unicorn/custom-error-definition -- Storybook のエラーと同じ名前
    this.name = 'NextjsRouterMocksNotAvailable';
  }
}
