import { describe, expect, test } from 'bun:test';

import { delay, graphql, http, HttpResponse, passthrough } from '../src/addons/msw/index';
import { matchPath, mswConfigOf, resolveRequest } from '../src/addons/msw/resolve';

const BASE = 'http://localhost:6006/iframe.html';

async function run(
  request: Request,
  handlers: Parameters<typeof resolveRequest>[1],
  used?: Set<never>,
) {
  return resolveRequest(request, handlers, BASE, used);
}

describe('matchPath', () => {
  const url = (s: string) => new URL(s, BASE);
  test('relative paths match the page origin and capture params', () => {
    expect(matchPath('/api/users/:id', url('/api/users/42?x=1'), BASE)).toEqual({ id: '42' });
    expect(matchPath('/api/users/:id', url('/api/users/42/posts'), BASE)).toBeUndefined();
    expect(matchPath('/api/*', url('/api/a/b'), BASE)).toEqual({});
  });
  test('absolute URLs and RegExp', () => {
    expect(
      matchPath('https://api.example.com/v1/:x', url('https://api.example.com/v1/a'), BASE),
    ).toEqual({ x: 'a' });
    expect(matchPath('/api/x', url('https://other.example/api/x'), BASE)).toBeUndefined();
    expect(matchPath(/\/items\/(?<n>\d+)$/u, url('/items/7'), BASE)).toEqual({ n: '7' });
  });
});

describe('resolveRequest', () => {
  test('first matching handler that returns a response wins; method must match', async () => {
    const handlers = [
      http.post('/api/user', () => HttpResponse.text('post')),
      http.get('/api/user', () => undefined),
      http.get('/api/user', ({ request }) =>
        HttpResponse.json({ url: new URL(request.url).pathname }),
      ),
    ];
    const out = await run(new Request('http://localhost:6006/api/user'), handlers);
    expect(out.type).toBe('mocked');
    if (out.type !== 'mocked') return;
    expect(out.response.headers.get('content-type')).toBe('application/json');
    expect(await out.response.json()).toEqual({ url: '/api/user' });
  });

  test('unhandled and passthrough', async () => {
    const req = new Request('http://localhost:6006/api/none');
    expect(await run(req, [http.get('/api/user', () => HttpResponse.text(''))])).toMatchObject({
      type: 'unhandled',
    });
    expect(await run(req, [http.all('/api/*', () => passthrough())])).toMatchObject({
      type: 'passthrough',
    });
  });

  test('once handlers answer a single time per story', async () => {
    const used = new Set<never>();
    const handlers = [
      http.get('/a', () => HttpResponse.text('first'), { once: true }),
      http.get('/a', () => HttpResponse.text('later')),
    ];
    const text = async (): Promise<string> => {
      const out = await run(new Request('http://localhost:6006/a'), handlers, used);
      return out.type === 'mocked' ? out.response.text() : out.type;
    };
    expect(await text()).toBe('first');
    expect(await text()).toBe('later');
  });

  test('graphql: operation name and type, variables', async () => {
    const handlers = [
      graphql.mutation('GetUser', () => HttpResponse.json({ data: 'mutation' })),
      graphql.query('GetUser', ({ variables }) =>
        HttpResponse.json({ data: { id: variables['id'] } }),
      ),
    ];
    const request = new Request('http://localhost:6006/graphql', {
      method: 'POST',
      body: JSON.stringify({
        query: 'query GetUser($id: ID!) { user(id: $id) { id } }',
        variables: { id: 'u1' },
      }),
    });
    const out = await run(request, handlers);
    if (out.type !== 'mocked') throw new Error(out.type);
    expect(await out.response.json()).toEqual({ data: { id: 'u1' } });
    const get = new Request(
      `http://localhost:6006/graphql?query=${encodeURIComponent('{ me { id } }')}`,
    );
    expect(await run(get, [graphql.operation(() => HttpResponse.json({ data: 1 }))])).toMatchObject(
      {
        type: 'mocked',
      },
    );
  });
});

describe('mswConfigOf', () => {
  const a = http.get('/a', () => HttpResponse.text('a'));
  const b = http.get('/b', () => HttpResponse.text('b'));
  test('array, handlers array, named groups (null removes a group), disable', () => {
    expect(mswConfigOf({ msw: [a] }).handlers).toEqual([a]);
    expect(mswConfigOf({ msw: { handlers: [a, 'junk'] } }).handlers).toEqual([a]);
    expect(mswConfigOf({ msw: { handlers: { x: [a], y: null, z: [b] } } }).handlers).toEqual([
      a,
      b,
    ]);
    expect(mswConfigOf({ msw: { handlers: [a], disable: true } }).handlers).toEqual([]);
    expect(mswConfigOf({}).onUnhandledRequest).toBe('bypass');
    expect(mswConfigOf({ msw: { onUnhandledRequest: 'error' } }).onUnhandledRequest).toBe('error');
  });
});

test('HttpResponse helpers and delay', async () => {
  expect(HttpResponse.html('<p>').headers.get('content-type')).toBe('text/html');
  expect(
    HttpResponse.text('x', { headers: { 'content-type': 'text/csv' } }).headers.get('content-type'),
  ).toBe('text/csv');
  expect(HttpResponse.error().type).toBe('error');
  const t0 = performance.now();
  await delay(5);
  expect(performance.now() - t0).toBeGreaterThanOrEqual(4);
});

test('more response helpers, and delay without a time', async () => {
  expect(HttpResponse.xml('<a/>').headers.get('content-type')).toBe('text/xml');
  const bin = HttpResponse.arrayBuffer(new Uint8Array([1, 2]).buffer);
  expect(bin.headers.get('content-type')).toBe('application/octet-stream');
  expect(new Uint8Array(await bin.arrayBuffer())).toEqual(new Uint8Array([1, 2]));
  const t0 = performance.now();
  await delay();
  expect(performance.now() - t0).toBeGreaterThanOrEqual(90);
});

test('graphql: GET variables, and requests that are not GraphQL', async () => {
  const handler = graphql.query('Me', ({ variables }) => HttpResponse.json({ variables }));
  const get = (vars: string) =>
    new Request(
      `http://localhost:6006/graphql?query=${encodeURIComponent('query Me { me { id } }')}&variables=${encodeURIComponent(vars)}`,
    );
  const out = await run(get('{"id":1}'), [handler]);
  if (out.type !== 'mocked') throw new Error(out.type);
  expect(await out.response.json()).toEqual({ variables: { id: 1 } });
  const broken = await run(get('{'), [handler]);
  if (broken.type !== 'mocked') throw new Error(broken.type);
  expect(await broken.response.json()).toEqual({ variables: {} });
  const notJson = new Request('http://localhost:6006/graphql', { method: 'POST', body: 'x' });
  expect(await run(notJson, [handler])).toMatchObject({ type: 'unhandled' });
  const noQuery = new Request('http://localhost:6006/graphql', { method: 'POST', body: '{}' });
  expect(await run(noQuery, [handler])).toMatchObject({ type: 'unhandled' });
});

test('HttpResponse is a Response class, as in MSW: `new HttpResponse(body, init)` and formData', async () => {
  const res = new HttpResponse(null, { status: 500, statusText: 'Server Error' });
  expect(res).toBeInstanceOf(Response);
  expect(res.status).toBe(500);
  expect(HttpResponse.json({ a: 1 })).toBeInstanceOf(HttpResponse);
  const form = new FormData();
  form.set('name', 'Aiko');
  const sent = await HttpResponse.formData(form).formData();
  expect(sent.get('name')).toBe('Aiko');
  expect(
    await run(new Request(`${BASE.replace('iframe.html', '')}api/x`), [
      http.get('/api/x', () => new HttpResponse('nope', { status: 404 })),
    ]),
  ).toMatchObject({ type: 'mocked', response: { status: 404 } });
});
