/**
 * Network mocking with an MSW-compatible surface (`http`, `graphql`, `HttpResponse`, `delay`).
 * Stories list handlers in `parameters.msw`; the preview answers matching `fetch` / XHR calls
 * with them instead of the network. No Service Worker and no dependency: the preview patches
 * `fetch` and `XMLHttpRequest` in its own window.
 *
 * This module is DOM-free (it only uses Fetch API classes), so it also runs under `bun test`.
 *
 * Register the addon with `addons: ['web-catalog/addons/msw']` (loads `./manager` and `./preview`);
 * write handlers with `import { http, HttpResponse } from 'web-catalog/msw'` (this module).
 */
import { PASSTHROUGH } from './resolve';

export type { MswParameters } from './resolve';

export type PathParams = Record<string, string>;

export type HttpResolverInfo = {
  request: Request;
  params: PathParams;
  cookies: Record<string, string>;
};

export type GraphQLResolverInfo = {
  request: Request;
  query: string;
  operationName: string;
  variables: Record<string, unknown>;
  cookies: Record<string, string>;
};

export type Resolved = Response | undefined;
export type HttpResolver = (info: HttpResolverInfo) => Resolved | Promise<Resolved>;
export type GraphQLResolver = (info: GraphQLResolverInfo) => Resolved | Promise<Resolved>;

export type HandlerOptions = {
  /** Use the handler for the first matching request only. */
  once?: boolean;
};

export type HttpHandler = {
  readonly kind: 'http';
  readonly method: string;
  readonly path: string | RegExp;
  readonly resolver: HttpResolver;
  readonly once: boolean;
  /** Human-readable `GET /api/user`, shown in logs. */
  readonly info: string;
};

export type GraphQLHandler = {
  readonly kind: 'graphql';
  readonly operationType: 'query' | 'mutation' | 'all';
  readonly operationName: string | RegExp;
  readonly resolver: GraphQLResolver;
  readonly once: boolean;
  readonly info: string;
};

export type RequestHandler = HttpHandler | GraphQLHandler;

// ---- builders -----------------------------------------------------------------

function httpMethod(method: string) {
  return (path: string | RegExp, resolver: HttpResolver, options: HandlerOptions = {}) =>
    ({
      kind: 'http',
      method,
      path,
      resolver,
      once: options.once === true,
      info: `${method} ${String(path)}`,
    }) satisfies HttpHandler;
}

/** `http.get('/api/user/:id', ({ params }) => HttpResponse.json({ id: params.id }))` */
export const http = {
  all: httpMethod('*'),
  get: httpMethod('GET'),
  post: httpMethod('POST'),
  put: httpMethod('PUT'),
  patch: httpMethod('PATCH'),
  delete: httpMethod('DELETE'),
  head: httpMethod('HEAD'),
  options: httpMethod('OPTIONS'),
};

function graphqlOperation(operationType: GraphQLHandler['operationType']) {
  return (
    operationName: string | RegExp,
    resolver: GraphQLResolver,
    options: HandlerOptions = {},
  ) =>
    ({
      kind: 'graphql',
      operationType,
      operationName,
      resolver,
      once: options.once === true,
      info: `${operationType} ${String(operationName)}`,
    }) satisfies GraphQLHandler;
}

/** `graphql.query('GetUser', ({ variables }) => HttpResponse.json({ data: { user } }))` */
export const graphql = {
  query: graphqlOperation('query'),
  mutation: graphqlOperation('mutation'),
  /** Any operation, whatever its name. */
  operation: (resolver: GraphQLResolver, options: HandlerOptions = {}) =>
    graphqlOperation('all')(/.*/u, resolver, options),
};

/**
 * MSW's `HttpResponse`: a `Response` (so `new HttpResponse(null, { status: 500 })` works, as in
 * MSW's docs) with shortcuts that set the content type.
 */
export class HttpResponse extends Response {
  static override json(body: unknown, init: ResponseInit = {}): HttpResponse {
    return withType(JSON.stringify(body), init, 'application/json');
  }

  static text(body: string, init: ResponseInit = {}): HttpResponse {
    return withType(body, init, 'text/plain');
  }

  static html(body: string, init: ResponseInit = {}): HttpResponse {
    return withType(body, init, 'text/html');
  }

  static xml(body: string, init: ResponseInit = {}): HttpResponse {
    return withType(body, init, 'text/xml');
  }

  static arrayBuffer(body: ArrayBuffer, init: ResponseInit = {}): HttpResponse {
    return withType(body, init, 'application/octet-stream');
  }

  static formData(body: FormData, init: ResponseInit = {}): HttpResponse {
    return new HttpResponse(body, init);
  }

  /** A network error: `fetch` rejects with a `TypeError`. */
  static override error(): Response {
    return Response.error();
  }
}

function withType(body: BodyInit, init: ResponseInit, type: string): HttpResponse {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type')) headers.set('content-type', type);
  return new HttpResponse(body, { ...init, headers });
}

/** Let the request through to the real network (from inside a resolver). */
export function passthrough(): Response {
  return new Response(null, { status: 302, headers: { [PASSTHROUGH]: '1' } });
}

/**
 * Wait inside a resolver. No argument = a realistic 100–400 ms, `'infinite'` never resolves
 * (for loading states).
 */
export function delay(ms?: number | 'real' | 'infinite'): Promise<void> {
  if (ms === 'infinite') {
    return new Promise<void>(() => {
      // never settles: keeps the component in its loading state
    });
  }
  const wait = typeof ms === 'number' ? ms : 100 + Math.floor(Math.random() * 300);
  return new Promise((resolve) => {
    setTimeout(resolve, wait);
  });
}
