/**
 * TanStack Start's server modules in the catalog (src/compile/frameworks/tanstack/mocks): named spies over
 * one request's headers, cookies and session, kept in memory and reset before each story.
 */
import { beforeEach, describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';

// oxlint-disable-next-line import/no-namespace -- モックをモジュールの形のまま確かめる
import * as start from '../../../src/compile/frameworks/tanstack/mocks/start';
import {
  getState,
  resetState,
  serializeCookie,
  toResponse,
  withRequestState,
} from '../../../src/compile/frameworks/tanstack/mocks/startState';
import {
  getStartContext,
  runWithStartContext,
} from '../../../src/compile/frameworks/tanstack/mocks/startStorageContext';
import { restoreAllMocks } from '../../../src/story/testing/spy';

beforeEach(() => {
  restoreAllMocks();
  resetState();
});

/** The body of a response that may still be on its way. */
async function text(response: Response | Promise<Response>): Promise<string> {
  const settled = await response;
  return settled.text();
}

const request = (headers: Record<string, string> = {}, url = 'https://app.test/users?page=2&q=a') =>
  new Request(url, { headers });

describe('the request', () => {
  test('headers, URL, host and protocol, with the forwarded ones when asked', async () => {
    expect(start.getRequest().url).toBe('http://localhost/');
    expect(start.getRequestHost()).toBe('localhost');
    expect(start.getRequestProtocol()).toBe('http');
    expect(start.getRequestIP()).toBeUndefined();
    await withRequestState(
      request({
        host: 'inner.test',
        'x-forwarded-host': 'outer.test',
        'x-forwarded-proto': 'http',
        'x-forwarded-for': '10.0.0.1, 10.0.0.2',
        accept: 'text/html',
      }),
      () => {
        expect(start.getRequestHeader('accept')).toBe('text/html');
        expect(start.getRequestHeader('missing')).toBeUndefined();
        expect(start.getRequestHeaders().get('accept')).toBe('text/html');
        expect(start.getRequestIP({ xForwardedFor: true })).toBe('10.0.0.1');
        expect(start.getRequestIP()).toBeUndefined();
        expect(start.getRequestUrl().href).toBe('http://app.test/users?page=2&q=a');
        expect(start.getRequestUrl({ xForwardedHost: true }).host).toBe('outer.test');
        expect(start.getRequestUrl({ xForwardedProto: false }).protocol).toBe('https:');
        expect(start.getRequestHost()).toBe('inner.test');
        expect(start.getRequestHost({ xForwardedHost: true })).toBe('outer.test');
        expect(start.getRequestProtocol()).toBe('http');
        expect(start.getRequestProtocol({ xForwardedProto: false })).toBe('https');
      },
    );
    // Afterwards the request before is back
    expect(start.getRequest().url).toBe('http://localhost/');
    expect(start.getRequest.getMockName()).toBe('@tanstack/react-start/server::getRequest');
  });

  test('the query, through a schema of any of the three kinds', async () => {
    await withRequestState(request(), async () => {
      expect(await start.getValidatedQuery()).toEqual({ page: '2', q: 'a' });
      expect(await start.getValidatedQuery({ parse: (q) => ({ parsed: q }) })).toEqual({
        parsed: { page: '2', q: 'a' },
      });
      expect(
        await start.getValidatedQuery({ safeParse: (q) => ({ success: true, data: q }) }),
      ).toEqual({
        page: '2',
        q: 'a',
      });
      expect(await start.getValidatedQuery({ safeParse: () => 'plain' })).toBe('plain');
      expect(
        await start.getValidatedQuery({ '~standard': { validate: (q) => ({ value: q }) } }),
      ).toEqual({ value: { page: '2', q: 'a' } });
    });
  });
});

describe('the response', () => {
  test('headers and status', () => {
    expect(start.getResponseStatus()).toBe(200);
    start.setResponseHeader('x-one', '1');
    start.setResponseHeader('x-many', ['a', 'b']);
    expect(start.getResponseHeader('x-one')).toBe('1');
    expect(start.getResponseHeader('x-many')).toBe('a, b');
    expect(start.getResponseHeader('x-none')).toBeUndefined();
    expect([...start.getResponseHeaders().keys()]).toEqual(['x-many', 'x-one']);
    start.removeResponseHeader('x-one');
    expect(start.getResponseHeader('x-one')).toBeUndefined();
    start.clearResponseHeaders(['x-many']);
    expect([...start.getResponseHeaders().keys()]).toEqual([]);
    start.setResponseHeaders({ 'x-a': '1', 'x-b': '2' });
    start.clearResponseHeaders();
    expect([...start.getResponseHeaders().keys()]).toEqual([]);
    start.setResponseHeaders({ 'x-a': '1' });
    start.clearResponseHeaders([]);
    expect([...start.getResponseHeaders().keys()]).toEqual([]);
    start.setResponseStatus(404, 'Nope');
    expect(start.getResponseStatus()).toBe(404);
    expect(start.getResponse()).toMatchObject({ status: 404, statusText: 'Nope' });
    expect(start.getResponse().headers).toBe(getState().responseHeaders);
  });

  test('what a handler returned becomes the response, with the headers and status set meanwhile', async () => {
    const handle = start.createRequestHandler(async () => {
      start.setResponseHeader('x-made', 'yes');
      start.setCookie('theme', 'dark', { path: '/' });
      start.setCookie('lang', 'ja');
      start.setResponseStatus(201, 'Made');
      return { ok: true };
    });
    const response = await handle(request());
    expect(response.status).toBe(201);
    expect(response.statusText).toBe('Made');
    expect(response.headers.get('x-made')).toBe('yes');
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(response.headers.getSetCookie()).toEqual(['theme=dark; Path=/', 'lang=ja']);
    expect(await response.json()).toEqual({ ok: true });

    expect(await toResponse('text').text()).toBe('text');
    expect(toResponse(undefined).status).toBe(200);
    expect(await toResponse(null).text()).toBe('');
    const given = toResponse(new Response('given', { status: 418, statusText: 'Teapot' }));
    expect([given.status, given.statusText, await given.text()]).toEqual([418, 'Teapot', 'given']);
  });

  test("Start's handlers", async () => {
    const seen: unknown[] = [];
    const fromFunction = start.createStartHandler(
      (options: { request: Request; context: unknown }) => {
        seen.push(options.request.url, options.context);
        return 'handled';
      },
    );
    expect(await text(fromFunction(request(), { context: { user: 1 } }))).toBe('handled');
    expect(seen).toEqual(['https://app.test/users?page=2&q=a', { user: 1 }]);
    const fromObject = start.createStartHandler({ handler: () => new Response('object') });
    expect(await text(fromObject(request()))).toBe('object');
    expect(await text(start.createStartHandler(undefined)(request()))).toBe('Catalog mock');
    expect(await text(start.defaultStreamHandler())).toBe('Catalog mock');
    expect(await text(start.defaultRenderHandler())).toBe('Catalog mock');
    expect(await text(start.fetch())).toBe('Catalog mock');
    expect(await text(start.default.fetch())).toBe('Catalog mock');
    const same = {};
    expect(start.defineHandlerCallback(same)).toBe(same);
    expect(start.attachRouterServerSsrUtils(same)).toBe(same);
    expect(start.transformReadableStreamWithRouter(same)).toBe(same);
    expect(start.transformPipeableStreamWithRouter(same)).toBe(same);
    expect(start.StartServer()).toBeNull();
    expect(start.HEADERS.TSS_SHELL).toBe('X-TSS_SHELL');
    expect(start.VIRTUAL_MODULES.startManifest).toBe('tanstack-start-manifest:v');
    expect(start.createStart()).toEqual({});
    expect(start.Hydrate({ children: 'kept' })).toBe('kept');
    expect(start.Hydrate({})).toBeNull();
    expect(() => start.notFound()).toThrow('Not found');
  });
});

describe('cookies and the session', () => {
  test('cookies come from the request, and changes go to the response', async () => {
    await withRequestState(
      request({ cookie: 'theme=dark; name=A%20B; empty; =skipped; eq=a=b' }),
      () => {
        expect(start.getCookies()).toEqual({ theme: 'dark', name: 'A B', empty: '', eq: 'a=b' });
        expect(start.getCookie('theme')).toBe('dark');
        start.deleteCookie('theme', { path: '/' });
        expect(start.getCookie('theme')).toBeUndefined();
        expect(start.getResponseHeader('set-cookie')).toBe('theme=; Path=/; Max-Age=0');
        start.clearCookieStore();
        expect(start.getCookies()).toEqual({});
      },
    );
    expect(
      serializeCookie('a', 'b c', {
        path: '/x',
        domain: 'app.test',
        maxAge: 60,
        expires: new Date(0),
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
      }),
    ).toBe(
      'a=b%20c; Path=/x; Domain=app.test; Max-Age=60; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=lax',
    );
  });

  test('the session is kept for the story', async () => {
    const session = await start.useSession({ password: 'x' });
    expect(session.data).toEqual({});
    const updated = await session.update({ user: 'Ada' });
    expect(updated.data).toEqual({ user: 'Ada' });
    const again = await start.getSession();
    const counted = await again.update((old: { user: string }) => ({ n: old.user.length }));
    expect(counted.data).toEqual({ user: 'Ada', n: 3 });
    const more = await start.updateSession({}, { more: true });
    expect(more.data).toEqual({ user: 'Ada', n: 3, more: true });
    const sealed = await start.sealSession();
    expect(await start.unsealSession({}, sealed)).toEqual({ user: 'Ada', n: 3, more: true });
    expect(await start.unsealSession({}, 'not json')).toEqual({});
    await session.save();
    await session.clear();
    const cleared = await start.getSession();
    expect(cleared.data).toEqual({});
    await start.updateSession({}, { again: 1 });
    await start.clearSession();
    const empty = await start.getSession();
    expect(empty.data).toEqual({});
    // A story can give its own answer
    start.getCookie.mockReturnValue('mocked');
    expect(start.getCookie('any')).toBe('mocked');
  });
});

describe('server functions', () => {
  test('a handler that the bundler left runs; the chain before it changes nothing', async () => {
    const getUser = start
      .createServerFn({ method: 'GET' })
      .middleware()
      .inputValidator()
      .validator()
      .options({})
      .handler((options) => ({ got: options }));
    const called = getUser as (options: unknown) => Promise<unknown>;
    expect(await called({ data: 1 })).toEqual({ got: { data: 1 } });
    const spy = start.createServerFn()().handler() as {
      getMockName: () => string;
    } & (() => unknown);
    expect(spy.getMockName()).toBe('@tanstack/react-start::createServerFn().handler()');
    expect(spy()).toBeUndefined();
  });

  test('useServerFn calls the function directly', () => {
    let result: unknown;
    function Probe(): ReactNode {
      result = start.useServerFn((a: number, b: number) => a + b)(1, 2);
      return null;
    }
    renderToString(<Probe />);
    expect(result).toBe(3);
  });
});

describe('the Start context', () => {
  const globals = globalThis as Record<string, unknown>;

  test('one context at a time; without one, the router that the page has', async () => {
    // A router that another test file started leaves itself here
    delete globals['__TSR_ROUTER__'];
    delete globals['__TSS_START_OPTIONS__'];
    expect(() => getStartContext()).toThrow('No Start context found in the catalog.');
    expect(getStartContext({ throwIfNotFound: false })).toBeUndefined();
    const result = await runWithStartContext({ outer: true }, async () => {
      expect(getStartContext()).toEqual({ outer: true });
      await runWithStartContext({ inner: true }, () => {
        expect(getStartContext()).toEqual({ inner: true });
      });
      expect(getStartContext()).toEqual({ outer: true });
      return 'done';
    });
    expect(result).toBe('done');
    expect(getStartContext({ throwIfNotFound: false })).toBeUndefined();

    globals['__TSR_ROUTER__'] = { router: true };
    try {
      const fallback = getStartContext() as { getRouter: () => unknown; request: Request };
      expect(fallback.getRouter()).toEqual({ router: true });
      expect(fallback.request.url).toBe('http://localhost/');
    } finally {
      delete globals['__TSR_ROUTER__'];
    }
  });
});
