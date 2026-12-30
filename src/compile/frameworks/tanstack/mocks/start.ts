/**
 * `@tanstack/react-start` and its server modules for the catalog (Storybook's
 * `@storybook/tanstack-react/start`): what runs on Start's server is a named spy here, with
 * an implementation that keeps one request's headers, cookies and session in memory. A story sets
 * them up in `beforeEach` (`mocked(getCookie).mockReturnValue('dark')`) and asserts on them in `play`.
 */
// oxlint-disable require-await -- Start の関数と同じく、どれも Promise を返す
import { useCallback } from 'react';

import { isRecord } from '../../../../shared/guards';
import { Table } from '../../../../shared/model/lists';
import { readJson } from '../../../../shared/model/read';
import { fn } from '../../../../story/testing/spy';
import {
  type CookieOptions,
  getState,
  serializeCookie,
  toResponse,
  withRequestState,
} from './startState';

export * from '@tanstack/react-start';

const named = <T extends (...args: never[]) => unknown>(name: string, implementation: T) =>
  fn(implementation).mockName(`@tanstack/react-start/server::${name}`);

type Handler = (request: Request, options?: { context?: unknown }) => unknown;
type Session = {
  data: Record<string, unknown>;
  update: (update: unknown) => Promise<Session>;
  save: () => Promise<void>;
  clear: () => Promise<void>;
};

const globals: Record<string, unknown> = globalThis;
const mockResponse = (): Response => new Response('Catalog mock', { status: 200 });

function session(): Session {
  const state = getState();
  return {
    data: state.sessionData,
    update: async (update) => {
      const next: unknown =
        typeof update === 'function'
          ? Reflect.apply(update, undefined, [state.sessionData])
          : update;
      state.sessionData = { ...state.sessionData, ...(isRecord(next) ? next : {}) };
      return session();
    },
    save: async () => undefined,
    clear: async () => {
      state.sessionData = {};
    },
  };
}

export const HEADERS = { TSS_SHELL: 'X-TSS_SHELL' };
export const VIRTUAL_MODULES = {
  startManifest: 'tanstack-start-manifest:v',
  injectedHeadScripts: 'tanstack-start-injected-head-scripts:v',
  serverFnResolver: '#tanstack-start-server-fn-resolver',
};

export function StartServer(): null {
  return null;
}

export const defineHandlerCallback = named('defineHandlerCallback', <T>(handler: T): T => handler);
export const defaultStreamHandler = named('defaultStreamHandler', async () => mockResponse());
export const defaultRenderHandler = named('defaultRenderHandler', async () => mockResponse());
export const requestHandler = named(
  'requestHandler',
  (handler: Handler) => (request: Request, options?: { context?: unknown }) =>
    withRequestState(request, async () => toResponse(await handler(request, options))),
);
export const createRequestHandler = named('createRequestHandler', (handler: Handler) =>
  requestHandler(handler),
);
export const createStartHandler = named('createStartHandler', (given: unknown) => {
  const handler: unknown =
    typeof given === 'function' ? given : isRecord(given) ? given['handler'] : undefined;
  return requestHandler((request, options) =>
    typeof handler === 'function'
      ? Reflect.apply(handler, undefined, [
          {
            request,
            responseHeaders: getState().responseHeaders,
            router: globals['__TSR_ROUTER__'],
            context: options?.context,
            requestContext: options?.context,
          },
        ])
      : mockResponse(),
  );
});
export const attachRouterServerSsrUtils = named(
  'attachRouterServerSsrUtils',
  <T>(router: T) => router,
);
export const transformReadableStreamWithRouter = named(
  'transformReadableStreamWithRouter',
  <T>(stream: T): T => stream,
);
export const transformPipeableStreamWithRouter = named(
  'transformPipeableStreamWithRouter',
  <T>(stream: T): T => stream,
);

export const getRequest = named('getRequest', () => getState().request);
export const getRequestHeaders = named('getRequestHeaders', () => getState().request.headers);
export const getRequestHeader = named(
  'getRequestHeader',
  (name: string): string | undefined => getState().request.headers.get(name) ?? undefined,
);
export const getRequestIP = named('getRequestIP', (options?: { xForwardedFor?: boolean }) =>
  options?.xForwardedFor === true
    ? getRequestHeader('x-forwarded-for')?.split(',')[0]?.trim()
    : undefined,
);
export const getRequestUrl = named(
  'getRequestUrl',
  (options?: { xForwardedHost?: boolean; xForwardedProto?: boolean }) => {
    const url = new URL(getState().request.url);
    const host =
      options?.xForwardedHost === true ? getRequestHeader('x-forwarded-host') : undefined;
    const proto =
      options?.xForwardedProto === false ? undefined : getRequestHeader('x-forwarded-proto');
    if (host !== undefined) url.host = host;
    if (proto !== undefined) url.protocol = `${proto}:`;
    return url;
  },
);
export const getRequestHost = named(
  'getRequestHost',
  (options?: { xForwardedHost?: boolean }): string =>
    (options?.xForwardedHost === true
      ? getRequestHeader('x-forwarded-host')
      : getRequestHeader('host')) ?? new URL(getState().request.url).host,
);
export const getRequestProtocol = named(
  'getRequestProtocol',
  (options?: { xForwardedProto?: boolean }): string =>
    (options?.xForwardedProto === false ? undefined : getRequestHeader('x-forwarded-proto')) ??
    // Storybook's mock reads the forwarded header here even when it was told not to
    getRequestUrl({ xForwardedProto: false }).protocol.replace(/:$/u, ''),
);

export const setResponseHeaders = named('setResponseHeaders', (headers: HeadersInit) => {
  getState().responseHeaders = new Headers(headers);
});
export const getResponseHeaders = named('getResponseHeaders', () => getState().responseHeaders);
export const getResponseHeader = named(
  'getResponseHeader',
  (name: string): string | undefined => getState().responseHeaders.get(name) ?? undefined,
);
export const setResponseHeader = named(
  'setResponseHeader',
  (name: string, value: string | string[]) => {
    const headers = getState().responseHeaders;
    headers.delete(name);
    [value].flat().forEach((one) => {
      headers.append(name, one);
    });
  },
);
export const removeResponseHeader = named('removeResponseHeader', (name: string) => {
  getState().responseHeaders.delete(name);
});
export const clearResponseHeaders = named('clearResponseHeaders', (names?: string[]) => {
  if (names === undefined || names.length === 0) getState().responseHeaders = new Headers();
  else
    names.forEach((name) => {
      getState().responseHeaders.delete(name);
    });
});
export const getResponseStatus = named(
  'getResponseStatus',
  (): number => getState().responseStatus?.code ?? 200,
);
export const setResponseStatus = named('setResponseStatus', (code: number, text?: string) => {
  getState().responseStatus = { code, text };
});
export const getResponse = named('getResponse', () => ({
  status: getState().responseStatus?.code,
  statusText: getState().responseStatus?.text,
  get headers() {
    return getState().responseHeaders;
  },
}));

export const getCookies = named('getCookies', () => Object.fromEntries(getState().cookies));
export const getCookie = named('getCookie', (name: string) => getState().cookies.get(name));
export const setCookie = named(
  'setCookie',
  (name: string, value: string, options?: CookieOptions) => {
    const state = getState();
    state.cookies.set(name, value);
    state.responseHeaders.append('set-cookie', serializeCookie(name, value, options));
  },
);
export const deleteCookie = named('deleteCookie', (name: string, options?: CookieOptions) => {
  const state = getState();
  state.cookies.delete(name);
  state.responseHeaders.append('set-cookie', serializeCookie(name, '', { ...options, maxAge: 0 }));
});

export const useSession = named('useSession', async (_config?: unknown) => session());
export const getSession = named('getSession', async (_config?: unknown) => session());
export const updateSession = named('updateSession', async (_config: unknown, update: unknown) =>
  session().update(update),
);
export const sealSession = named('sealSession', async (_config?: unknown) =>
  JSON.stringify(getState().sessionData),
);
export const unsealSession = named(
  'unsealSession',
  async (_config: unknown, sealed: string): Promise<Record<string, unknown>> =>
    readJson(Table, sealed) ?? {},
);
export const clearSession = named('clearSession', async (_config?: unknown) => {
  getState().sessionData = {};
});

type Schema = {
  parse?: (value: unknown) => unknown;
  safeParse?: (value: unknown) => unknown;
  '~standard'?: { validate?: (value: unknown) => unknown };
};

export const getValidatedQuery = named('getValidatedQuery', async (schema?: Schema) => {
  const query = Object.fromEntries(getRequestUrl().searchParams.entries());
  if (typeof schema?.parse === 'function') return schema.parse(query);
  if (typeof schema?.safeParse === 'function') {
    const result = await schema.safeParse(query);
    return typeof result === 'object' && result !== null && 'data' in result ? result.data : result;
  }
  const validate = schema?.['~standard']?.validate;
  return typeof validate === 'function' ? validate(query) : query;
});

/** In the catalog a server function is called directly: there is no server to send it to. */
export function useServerFn<T extends (...args: never[]) => unknown>(serverFn: T): T {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同じ引数と戻り値の関数
  return useCallback((...args: Parameters<T>) => serverFn(...args), [serverFn]) as T;
}

type Builder = {
  (): Builder;
  options: (options: unknown) => Builder;
  middleware: () => Builder;
  inputValidator: () => Builder;
  validator: () => Builder;
  handler: (handler?: (options: unknown) => unknown) => unknown;
};

const NAME = '@tanstack/react-start::createServerFn().handler()';

function serverFnBuilder(): Builder {
  const builder: Builder = Object.assign(() => serverFnBuilder(), {
    options: () => builder,
    middleware: () => serverFnBuilder(),
    inputValidator: () => serverFnBuilder(),
    validator: () => serverFnBuilder(),
    // The handler's code was taken out while bundling (../serverCode.ts): what is left is a spy
    handler: (handler?: (options: unknown) => unknown) => {
      const mock = fn<(options: unknown) => unknown>().mockName(NAME);
      if (handler !== undefined)
        mock.mockImplementation(async (options: unknown) => handler(options));
      return mock;
    },
  });
  return builder;
}

export const createServerFn = (_options?: unknown): Builder => serverFnBuilder();

export function Hydrate({ children }: { children?: unknown }): unknown {
  return children ?? null;
}

export const notFound = (): never => {
  throw new Error('Not found');
};

export const createStart = (): Record<string, never> => ({});

export const clearCookieStore = (): void => {
  getState().cookies.clear();
};

const fetchHandler = async (): Promise<Response> => mockResponse();
export { fetchHandler as fetch };

export default { fetch: fetchHandler };
