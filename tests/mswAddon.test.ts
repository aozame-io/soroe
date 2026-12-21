/** The msw addon in a browser-like page: fetch / XHR interception, the preview half and the Network panel. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import { http, HttpResponse, passthrough } from '../src/addons/msw/index';
import type { NetworkLog } from '../src/addons/msw/interceptor';
// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は happy-dom を入れた後に import する）
import type * as Interceptor from '../src/addons/msw/interceptor';
import { REQUEST_EVENT, type RequestLog } from '../src/addons/msw/shared';
import {
  dispatchEvent,
  listen,
  visiblePanels,
  type ManagerContext,
} from '../src/client/manager/registry';
import { loadAddons } from '../src/client/manager/storybookApi';
import { STORY_CHANGED } from '../src/coreEvents';
import type { API } from '../src/manager';
import { on } from '../src/previewApi';
import type { StoryContext } from '../src/types';

// happy-dom replaces fetch, Response etc., so it is registered only while this file runs.
beforeAll(() => {
  GlobalRegistrator.register({ url: 'http://localhost:6006/' });
});
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const flush = async (): Promise<void> => Bun.sleep(20);

let net: typeof Interceptor;
const logs: Parameters<NetworkLog>[0][] = [];
const real: string[] = [];

beforeAll(async () => {
  // The "real network" behind the interceptor: records what got through.
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      real.push(new Request(input, init).url);
      return Response.json({ real: true });
    },
    { preconnect: () => undefined },
  );
  net = await import('../src/addons/msw/interceptor');
  net.installNetworkMocks((entry) => {
    logs.push(entry);
  });
  net.installNetworkMocks((entry) => {
    logs.push(entry);
  });
});
afterEach(() => {
  logs.length = 0;
  real.length = 0;
  net.applyNetworkMocks({});
});

const handlers = [
  http.get('/api/user', () => HttpResponse.json({ name: 'Aoki' }, { status: 201 })),
  http.get('/api/broken', () => HttpResponse.error()),
  http.get('/api/real', () => passthrough()),
  http.post('/api/echo', async ({ request }) => HttpResponse.text(await request.text())),
];

describe('fetch', () => {
  test('without handlers every call goes to the network', async () => {
    expect(net.applyNetworkMocks({})).toBe(0);
    const res = await fetch('/api/user');
    expect(await res.json()).toEqual({ real: true });
    expect(logs).toEqual([]);
  });

  test('mocked, network error, passthrough and unhandled requests', async () => {
    expect(net.applyNetworkMocks({ msw: { handlers, onUnhandledRequest: 'warn' } })).toBe(4);
    const res = await fetch('/api/user');
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ name: 'Aoki' });
    await expect(fetch('/api/broken')).rejects.toThrow('Failed to fetch');
    await flush();
    await fetch('/api/real');
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    await fetch('https://other.example/x?y=1');
    expect(warn).toHaveBeenCalledWith('[msw] No handler for GET https://other.example/x?y=1');
    warn.mockRestore();
    expect(real).toEqual([`${location.origin}/api/real`, 'https://other.example/x?y=1']);
    expect(logs.map((l) => `${String(l.status)} ${l.method} ${l.url}`)).toEqual([
      '201 GET /api/user',
      '0 GET /api/broken',
      'passthrough GET /api/real',
      'unhandled GET https://other.example/x?y=1',
    ]);
  });

  test("onUnhandledRequest: 'error' rejects the call", async () => {
    net.applyNetworkMocks({ msw: { handlers, onUnhandledRequest: 'error' } });
    await expect(fetch('/api/none')).rejects.toThrow('No handler for GET /api/none');
    await flush();
    expect(real).toEqual([]);
  });
});

/** Sends an XHR and resolves with it once it ends. */
async function xhr(
  method: string,
  url: string,
  o: { type?: XMLHttpRequestResponseType; body?: string } = {},
): Promise<{ req: XMLHttpRequest; events: string[]; response: unknown }> {
  const req = new XMLHttpRequest();
  const events: string[] = [];
  const done = Promise.withResolvers<undefined>();
  for (const type of ['load', 'error']) {
    req.addEventListener(type, () => {
      events.push(type);
    });
  }
  req.addEventListener('loadend', () => done.resolve(undefined));
  req.open(method, url);
  req.setRequestHeader('x-test', '1');
  if (o.type !== undefined) req.responseType = o.type;
  req.send(o.body);
  await done.promise;
  const response: unknown = req.response;
  return { req, events, response };
}

describe('XMLHttpRequest', () => {
  test('text, json, arraybuffer and blob responses with headers', async () => {
    net.applyNetworkMocks({ msw: handlers });
    const text = await xhr('GET', '/api/user');
    expect(text.events).toEqual(['load']);
    expect(text.req.status).toBe(201);
    expect(text.req.responseText).toBe('{"name":"Aoki"}');
    expect(text.req.responseURL).toBe(`${location.origin}/api/user`);
    expect(text.req.getResponseHeader('content-type')).toBe('application/json');
    expect(text.req.getAllResponseHeaders()).toContain('content-type: application/json');
    const json = await xhr('GET', '/api/user', { type: 'json' });
    expect(json.response).toEqual({ name: 'Aoki' });
    const buf = await xhr('GET', '/api/user', { type: 'arraybuffer' });
    expect(buf.response).toBeInstanceOf(ArrayBuffer);
    const blob = await xhr('GET', '/api/user', { type: 'blob' });
    expect(blob.response).toBeInstanceOf(Blob);
    const echo = await xhr('POST', '/api/echo', { body: 'hello' });
    expect(echo.req.responseText).toBe('hello');
  });

  test('a JSON response that does not parse gives null', async () => {
    net.applyNetworkMocks({ msw: [http.get('/bad', () => HttpResponse.text('{'))] });
    const bad = await xhr('GET', '/bad', { type: 'json' });
    expect(bad.response).toBeNull();
  });

  test('network errors and unhandled requests in error mode fail the request', async () => {
    net.applyNetworkMocks({ msw: { handlers, onUnhandledRequest: 'error' } });
    const broken = await xhr('GET', '/api/broken');
    expect(broken.events).toEqual(['error']);
    expect(broken.req.status).toBe(0);
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
    const none = await xhr('GET', '/api/none');
    quiet.mockRestore();
    expect(none.events).toEqual(['error']);
  });
});

test('preview: the loader activates the story handlers and requests are sent to the manager', async () => {
  const { default: addon } = await import('../src/addons/msw/preview');
  const sent: unknown[] = [];
  const stop = on(REQUEST_EVENT, (log: never) => {
    sent.push(log);
  });
  const loader = addon.loaders?.[0];
  const context = { id: 'a--b', parameters: { msw: handlers } } as unknown as StoryContext;
  expect(await loader?.(context)).toEqual({});
  await fetch('/api/user');
  stop();
  expect(sent).toEqual([expect.objectContaining({ storyId: 'a--b', method: 'GET', status: 201 })]);
});

function ctx(parameters: Record<string, unknown>, viewMode: 'story' | 'docs' = 'story') {
  return { storyId: 'a--b', viewMode, parameters } as unknown as ManagerContext;
}

describe('manager: Network panel', () => {
  const state = new Map<string, unknown>();
  const api = {
    getUrlState: () => ({ storyId: 'a--b', viewMode: 'story', path: '/story/a--b' }),
    getAddonState: (id: string) => state.get(id),
    setAddonState: async (id: string, s: unknown) => {
      state.set(id, s);
      return s;
    },
    on: (event: string, fn: (...a: never[]) => void) => listen(event, fn),
  } as unknown as API;

  beforeAll(async () => {
    await import('../src/addons/msw/manager');
    loadAddons(api);
  });

  const panel = () => visiblePanels(ctx({ msw: [] })).find((p) => p.id === 'web-catalog/msw/panel');
  const log = (over: Partial<RequestLog>): RequestLog => ({
    storyId: 'a--b',
    method: 'GET',
    url: '/api/user',
    status: 200,
    time: 0,
    ...over,
  });

  test('shows only on stories that use parameters.msw', () => {
    expect(panel()).toBeDefined();
    expect(visiblePanels(ctx({})).map((p) => p.id)).not.toContain('web-catalog/msw/panel');
    expect(visiblePanels(ctx({ msw: [] }, 'docs')).map((p) => p.id)).not.toContain(
      'web-catalog/msw/panel',
    );
  });

  test('lists the current story requests, newest first, and clears on story change', () => {
    const el = document.createElement('div');
    const render = (): string => {
      const out = panel()?.render(ctx({ msw: [] }), el);
      return out instanceof HTMLElement ? out.textContent : '';
    };
    expect(render()).toContain('No requests yet');
    dispatchEvent(REQUEST_EVENT, [log({ status: 200 })]);
    dispatchEvent(REQUEST_EVENT, [log({ status: 500, url: '/api/fail' })]);
    dispatchEvent(REQUEST_EVENT, [log({ status: 'passthrough' })]);
    dispatchEvent(REQUEST_EVENT, [log({ status: 'unhandled' })]);
    dispatchEvent(REQUEST_EVENT, [log({ storyId: 'other--story' })]);
    dispatchEvent(REQUEST_EVENT, [{ junk: true }]);
    const out = panel()?.render(ctx({ msw: [] }), el);
    if (!(out instanceof HTMLElement)) throw new Error('no list');
    expect([...out.querySelectorAll('.wc-net-status')].map((s) => s.className)).toEqual([
      'wc-net-status is-failed',
      'wc-net-status is-muted',
      'wc-net-status is-failed',
      'wc-net-status is-passed',
    ]);
    const title = panel()?.title;
    const label = typeof title === 'function' ? title() : title;
    expect(label instanceof HTMLElement ? label.textContent : label).toBe('Network4');
    dispatchEvent(STORY_CHANGED, ['a--c']);
    const empty = typeof title === 'function' ? title() : title;
    expect(empty instanceof HTMLElement ? empty.textContent : empty).toBe('Network');
  });
});
