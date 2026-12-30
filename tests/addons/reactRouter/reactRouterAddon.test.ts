/** The React Router addon, canvas side: `withRouter`, its parameters, and the events it sends. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import type { StoryContext } from '../../../src/shared/types';
import { EVENTS } from '../../../src/ui/addons/reactRouter/constants';
import { flush, setupDom } from '../../support/dom';

setupDom();

type Logged = { name: string; data: Record<string, unknown> };
const logged: Logged[] = [];

const react = await import('react');
const { act, createElement: el } = react;
const { createRoot } = await import('react-dom/client');
const rr = await import('react-router');
const addon = await import('../../../src/ui/addons/reactRouter/index');
const { addons } = await import('../../../src/previewApi');

beforeAll(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  Object.values(EVENTS).forEach((name) => {
    addons.getChannel().on(name, (data: never) => {
      logged.push({ name, data });
    });
  });
});
afterAll(() => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

const names = (): string[] => logged.map((l) => l.name.replace(/^.*\//u, ''));

/** Renders `Story` through `withRouter` with `parameters.reactRouter`; returns the host and an unmount. */
async function mount(
  Story: () => ReactNode,
  parameters?: unknown,
): Promise<{ host: HTMLElement; unmount: () => Promise<void> }> {
  logged.length = 0;
  const host = document.createElement('div');
  document.body.append(host);
  const context = {
    id: 'a--b',
    parameters: parameters === undefined ? {} : { reactRouter: parameters },
  } as unknown as StoryContext;
  const root = createRoot(host);
  await act(async () => {
    root.render(el(() => addon.withRouter(() => el(Story), context) as ReactNode));
  });
  await act(() => flush(30));
  return {
    host,
    unmount: async () => {
      await act(async () => {
        root.unmount();
      });
      host.remove();
    },
  };
}

function Where(): ReactNode {
  const location = rr.useLocation();
  const params = rr.useParams();
  return `${location.pathname}${location.search}|${JSON.stringify(params)}`;
}

describe('withRouter', () => {
  test('without parameters the story renders at / and announces itself', async () => {
    const { host, unmount } = await mount(Where);
    expect(host.textContent).toBe('/|{}');
    expect(names()).toEqual(['story-loaded']);
    const data = logged[0]?.data as { data: { url: string; routeMatches: unknown[] } };
    expect(data.data.url).toBe('/');
    expect(data.data.routeMatches).toEqual([{ path: '/' }]);
    await unmount();
  });

  test('location: path params, search params, hash and state', async () => {
    function Story(): ReactNode {
      const location = rr.useLocation();
      return `${location.pathname}${location.search}${location.hash}|${String(location.state)}`;
    }
    const { host, unmount } = await mount(
      Story,
      addon.reactRouterParameters({
        location: {
          pathParams: { userId: 42 },
          searchParams: { tab: 'a' },
          hash: 'top',
          state: 'st',
        },
        routing: { path: '/users/:userId' },
      }),
    );
    // As in the original addon, the initial entry's search and hash come without their ? and #.
    expect(host.textContent).toBe('/users/42tab=atop|st');
    const event = logged[0]?.data as { data: { routeParams: unknown; searchParams: unknown } };
    expect(event.data.routeParams).toEqual({ userId: '42' });
    expect(event.data.searchParams).toEqual({ tab: 'a' });
    await unmount();
  });

  test('a path function gets the inferred path; navigationHistory picks the initial entry', async () => {
    const one = await mount(Where, {
      location: { path: (inferred: string) => `${inferred}/x` },
      routing: { path: '/base/*' },
    });
    expect(one.host.textContent).toBe('/base/*/x|{"*":"*/x"}');
    await one.unmount();
    const two = await mount(Where, {
      navigationHistory: [{ path: '/a' }, { path: '/b', isInitialLocation: true }, { path: '/c' }],
      routing: ['/a', '/b', '/c'].map((path) => ({ path, useStoryElement: true })),
    });
    expect(two.host.textContent).toBe('/b|{}');
    await two.unmount();
    const three = await mount(Where, {
      navigationHistory: [{ path: (p: string) => `${p}x` }, { searchParams: 'q=1' }],
      routing: '/*',
    });
    expect(three.host.textContent).toBe('/q=1|{"*":""}');
    await three.unmount();
  });

  test('navigating logs Navigate and the new route matches', async () => {
    function Story(): ReactNode {
      const navigate = rr.useNavigate();
      return el(
        'div',
        null,
        el('button', { onClick: () => void navigate('/next?x=1&x=2#h') }, 'go'),
        el(rr.Outlet),
      );
    }
    const { host, unmount } = await mount(Story, {
      location: { path: '/' },
      routing: { path: '/', useStoryElement: true, children: [{ path: 'next', element: 'N' }] },
    });
    await act(async () => {
      host.querySelector('button')?.click();
      await flush(30);
    });
    expect(names()).toEqual(['story-loaded', 'navigation', 'route-matches']);
    const nav = logged[1]?.data as { data: Record<string, unknown> };
    expect(nav.data['navigationType']).toBe('PUSH');
    expect(nav.data['searchParams']).toEqual({ x: ['1', '2'] });
    expect(nav.data['url']).toBe('/next?x=1&x=2#h');
    await unmount();
  });

  test('loaders and actions are logged with their arguments and results', async () => {
    function Story(): ReactNode {
      const data = rr.useLoaderData<{ n: number }>();
      const fetcher = rr.useFetcher();
      return el(
        'div',
        null,
        `n=${String(data.n)}`,
        el('button', {
          onClick: () => {
            const form = new FormData();
            form.set('name', 'x');
            form.set('file', new File(['abc'], 'a.txt', { type: 'text/plain' }));
            void fetcher.submit(form, { method: 'post', encType: 'multipart/form-data' });
          },
        }),
        el('i', null, String(fetcher.data ?? '')),
      );
    }
    const { host, unmount } = await mount(Story, {
      routing: {
        loader: () => ({ n: 1 }),
        action: async ({ request }: { request: Request }) => {
          const form = await request.formData();
          return `ok:${form.get('name') as string}`;
        },
      },
    });
    await act(() => flush(50));
    expect(host.textContent).toContain('n=1');
    expect(names()).toContain('loader_invoked');
    expect(names()).toContain('loader_settled');
    const settled = logged.find((l) => l.name === EVENTS.LOADER_SETTLED)?.data;
    expect(settled?.['data']).toEqual({ n: 1 });
    logged.length = 0;
    await act(async () => {
      host.querySelector('button')?.click();
      await flush(80);
    });
    expect(host.querySelector('i')?.textContent).toBe('ok:x');
    const invoked = logged.find((l) => l.name === EVENTS.ACTION_INVOKED)?.data as {
      data: { request: { method: string; body: unknown } };
    };
    expect(invoked.data.request.method).toBe('POST');
    expect(invoked.data.request.body).toEqual({
      name: 'x',
      file: { filename: 'a.txt', filesize: 3, filetype: 'text/plain' },
    });
    expect(logged.find((l) => l.name === EVENTS.ACTION_SETTLED)?.data['data']).toBe('ok:x');
    await unmount();
  });

  test('a lazy route has its loader and action decorated too', async () => {
    function Story(): ReactNode {
      return `lazy:${String(rr.useLoaderData())}`;
    }
    const { host, unmount } = await mount(Story, {
      routing: { lazy: () => Promise.resolve({ loader: () => 'L', action: () => 'A' }) },
      fallback: el('p', null, 'wait'),
    });
    await act(() => flush(50));
    expect(host.textContent).toBe('lazy:L');
    expect(names()).toContain('loader_settled');
    await unmount();
  });

  test('hydrationData skips the first load; future flags are passed on', async () => {
    let calls = 0;
    function Story(): ReactNode {
      return String(rr.useLoaderData());
    }
    const { host, unmount } = await mount(Story, {
      routing: {
        id: 'r',
        loader: () => {
          calls += 1;
          return 'fresh';
        },
      },
      hydrationData: { loaderData: { r: 'hydrated' } },
      future: {},
    });
    expect(host.textContent).toBe('hydrated');
    expect(calls).toBe(0);
    await unmount();
  });

  test('descendant <Routes> report their deeper matches', async () => {
    function Story(): ReactNode {
      return el(
        rr.Routes,
        null,
        el(rr.Route, { path: 'inner/:id', element: el('b', null, 'deep') }),
      );
    }
    const { host, unmount } = await mount(Story, {
      location: { path: '/outer/inner/7' },
      routing: { path: '/outer/*' },
    });
    expect(host.textContent).toBe('deep');
    const loaded = logged.find((l) => l.name === EVENTS.STORY_LOADED)?.data as {
      data: { routeMatches: unknown[] };
    };
    expect(loaded.data.routeMatches).toEqual([
      { path: '/outer/*', params: { '*': 'inner/7' } },
      { path: 'inner/:id', params: { '*': 'inner/7', id: '7' } },
    ]);
    await unmount();
  });

  test('parameters.reactRouter.disable renders the story alone; withRouter() is the decorator', () => {
    const context = { parameters: { reactRouter: { disable: true } } } as unknown as StoryContext;
    expect(addon.withRouter(() => 'plain', context)).toBe('plain');
    const decorator = addon.withRouter();
    expect(decorator(() => 'plain', context)).toBe('plain');
    expect(addon.default()).toEqual({});
  });
});
