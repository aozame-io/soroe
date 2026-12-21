/** Matching requests against `parameters.msw` handlers (DOM-free, shared by the preview and tests). */
import { isRecord } from '../guards';
import type { PathParams, RequestHandler, Resolved } from './msw';

/** Header of the response `passthrough()` returns: "send this request to the real network". */
export const PASSTHROUGH = 'x-web-catalog-passthrough';

// ---- matching -----------------------------------------------------------------

function escapeRegExp(s: string): string {
  return s.replaceAll(/[.+?^${}()|[\]\\]/gu, String.raw`\$&`);
}

/** `/users/:id/*` -> RegExp with named groups. Relative paths match on the path name only. */
function pathPattern(path: string): RegExp {
  const source = path
    .split(/(:[A-Za-z_$][\w$]*|\*)/u)
    .map((part) => {
      if (part === '*') return '.*';
      if (part.startsWith(':')) return `(?<${part.slice(1)}>[^/?#]+)`;
      return escapeRegExp(part);
    })
    .join('');
  return new RegExp(`^${source}/?$`, 'u');
}

const ABSOLUTE = /^[a-z][a-z\d+.-]*:\/\//iu;

export function matchPath(path: string | RegExp, url: URL, base: string): PathParams | undefined {
  if (path instanceof RegExp) {
    const m = path.exec(url.href);
    return m === null ? undefined : { ...m.groups };
  }
  const target = `${url.origin}${url.pathname}`;
  const pattern = ABSOLUTE.test(path)
    ? path
    : `${new URL(base).origin}${path.startsWith('/') ? '' : '/'}${path}`;
  const m = pathPattern(pattern).exec(target);
  return m === null ? undefined : { ...m.groups };
}

function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get('cookie') ?? '';
  return Object.fromEntries(
    header
      .split(';')
      .map((c) => c.trim().split('='))
      .filter((kv): kv is [string, string] => kv.length === 2 && kv[0] !== '')
      .map(([k, v]) => [k, decodeURIComponent(v)]),
  );
}

type GraphQLRequest = {
  query: string;
  operationName: string;
  operationType: 'query' | 'mutation' | 'subscription';
  variables: Record<string, unknown>;
};

const OPERATION = /\b(?<type>query|mutation|subscription)\b\s*(?<name>[A-Za-z_]\w*)?/u;

async function readGraphQL(request: Request): Promise<GraphQLRequest | undefined> {
  const url = new URL(request.url);
  let body: unknown;
  if (request.method === 'GET') {
    const variables = url.searchParams.get('variables');
    body = {
      query: url.searchParams.get('query'),
      operationName: url.searchParams.get('operationName'),
      variables: variables === null ? {} : parseJson(variables),
    };
  } else {
    try {
      body = await request.clone().json();
    } catch {
      return undefined;
    }
  }
  if (!isRecord(body) || typeof body['query'] !== 'string') return undefined;
  const { query } = body;
  const op = OPERATION.exec(query)?.groups;
  const type = op?.['type'];
  const operationType = type === 'mutation' || type === 'subscription' ? type : 'query';
  const operationName =
    typeof body['operationName'] === 'string' ? body['operationName'] : (op?.['name'] ?? '');
  const variables = isRecord(body['variables']) ? body['variables'] : {};
  return { query, operationName, operationType, variables };
}

function parseJson(text: string): unknown {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed;
  } catch {
    return undefined;
  }
}

function nameMatches(pattern: string | RegExp, name: string): boolean {
  return pattern instanceof RegExp ? pattern.test(name) : pattern === name;
}

export type MockOutcome =
  | { type: 'mocked'; response: Response; handler: RequestHandler }
  | { type: 'passthrough'; handler?: RequestHandler }
  | { type: 'unhandled' };

/**
 * Runs `request` through `handlers` in order. The first handler that matches and returns a
 * response wins; a resolver that returns nothing lets the next handler try. `once` handlers are
 * removed from `used` after answering.
 */
export async function resolveRequest(
  request: Request,
  handlers: readonly RequestHandler[],
  base: string,
  used = new Set<RequestHandler>(),
): Promise<MockOutcome> {
  const url = new URL(request.url);
  const cookies = parseCookies(request);
  let gql: GraphQLRequest | undefined | null = null;
  for (const handler of handlers) {
    if (handler.once && used.has(handler)) continue;
    let response: Resolved;
    if (handler.kind === 'http') {
      if (handler.method !== '*' && handler.method !== request.method) continue;
      const params = matchPath(handler.path, url, base);
      if (params === undefined) continue;
      // oxlint-disable-next-line no-await-in-loop -- 順に試し、最初に答えた handler で止める（MSW と同じ）
      response = await handler.resolver({ request: request.clone(), params, cookies });
    } else {
      // oxlint-disable-next-line no-await-in-loop -- 本文を読むのは GraphQL の handler に初めて当たったときの 1 回だけ
      gql ??= await readGraphQL(request);
      if (gql === undefined) continue;
      const typeOk = handler.operationType === 'all' || handler.operationType === gql.operationType;
      if (!typeOk || !nameMatches(handler.operationName, gql.operationName)) continue;
      // oxlint-disable-next-line no-await-in-loop -- 順に試し、最初に答えた handler で止める（MSW と同じ）
      response = await handler.resolver({ request: request.clone(), ...gql, cookies });
    }
    if (response === undefined) continue;
    if (handler.once) used.add(handler);
    if (response.headers.get(PASSTHROUGH) === '1') return { type: 'passthrough', handler };
    return { type: 'mocked', response, handler };
  }
  return { type: 'unhandled' };
}

// ---- parameters.msw ---------------------------------------------------------------

export type UnhandledRequestStrategy = 'bypass' | 'warn' | 'error';

export type MswParameters =
  | readonly RequestHandler[]
  | {
      /** An array, or named groups so a story can replace one group: `{ user: [...], cart: null }`. */
      handlers?: readonly RequestHandler[] | Record<string, readonly RequestHandler[] | null>;
      /** What to do with requests no handler answers. Default: `'bypass'`. */
      onUnhandledRequest?: UnhandledRequestStrategy;
      disable?: boolean;
    };

export function isRequestHandler(v: unknown): v is RequestHandler {
  return (
    isRecord(v) &&
    (v['kind'] === 'http' || v['kind'] === 'graphql') &&
    typeof v['resolver'] === 'function'
  );
}

function handlerList(v: unknown): RequestHandler[] {
  return Array.isArray(v) ? v.filter((h) => isRequestHandler(h)) : [];
}

export type MswConfig = {
  handlers: RequestHandler[];
  onUnhandledRequest: UnhandledRequestStrategy;
};

/** Reads `parameters.msw` without trusting its shape. */
export function mswConfigOf(parameters: Record<string, unknown>): MswConfig {
  const raw = parameters['msw'];
  if (Array.isArray(raw)) return { handlers: handlerList(raw), onUnhandledRequest: 'bypass' };
  if (!isRecord(raw) || raw['disable'] === true)
    return { handlers: [], onUnhandledRequest: 'bypass' };
  const strategy = raw['onUnhandledRequest'];
  const onUnhandledRequest = strategy === 'warn' || strategy === 'error' ? strategy : 'bypass';
  const { handlers } = raw;
  const list = isRecord(handlers)
    ? Object.values(handlers).flatMap((group) => handlerList(group))
    : handlerList(handlers);
  return { handlers: list, onUnhandledRequest };
}
