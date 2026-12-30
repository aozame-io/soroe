/** The React Router addon in the canvas: nested routes, the first load, and routes loaded later. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import type { StoryContext } from '../../../src/shared/types';
import { EVENTS } from '../../../src/ui/addons/reactRouter/constants';
import type { RouterRoute } from '../../../src/ui/addons/reactRouter/types';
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

describe('routes', () => {
  test('nested routes: the loaders of children are logged, and the path goes down to the story', async () => {
    const { host, unmount } = await mount(Where, {
      location: { pathParams: { id: 3 } },
      routing: {
        path: '/users',
        children: [{ path: ':id', useStoryElement: true, loader: () => 'child', children: [] }],
      },
    });
    await act(() => flush(50));
    expect(host.textContent).toBe('/users/3|{"id":"3"}');
    const settled = logged.filter((l) => l.name === EVENTS.LOADER_SETTLED);
    expect(settled.map((l) => l.data['data'])).toEqual(['child']);
    await unmount();

    // With two routes there is no telling which one is meant
    const two = await mount(Where, {
      routing: [
        { path: '/', useStoryElement: true },
        { path: '/b', element: 'B' },
      ],
    });
    expect(two.host.textContent).toBe('/|{}');
    await two.unmount();
  });

  test('the first load shows the fallback: its own text, the story’s, or that of the route', async () => {
    const wait = Promise.withResolvers<string>();
    const routing = { path: '/', loader: () => wait.promise };
    const text = async (parameters: Record<string, unknown>): Promise<string> => {
      const { host, unmount } = await mount(() => 'story', parameters);
      const shown = host.textContent;
      await unmount();
      return shown;
    };
    expect(await text({ routing })).toBe('Performing initial data load');
    expect(await text({ routing, fallback: 'mine' })).toBe('mine');
    const own = { ...routing, hydrateFallbackElement: 'of the route' };
    expect(await text({ routing: own, fallback: 'mine' })).toBe('of the route');
    wait.resolve('done');
  });

  test('each event has a key of its own, which the panel’s list needs', async () => {
    const { unmount } = await mount(() => 'story', { routing: { loader: () => 1 } });
    await act(() => flush(50));
    const keys = logged.map((l) => l.data['key']);
    expect(keys.length).toBeGreaterThan(2);
    expect(keys.every((k) => typeof k === 'string' && /_\d+$/u.test(k))).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
    await unmount();
  });

  test('a lazy route with only a component is left with neither loader nor action', async () => {
    const { useRouteObjectsDecorator } =
      await import('../../../src/ui/addons/reactRouter/hooks/useRouteObjectsDecorator');
    const routes: RouterRoute[] = [];
    function Probe(): ReactNode {
      const decorate = useRouteObjectsDecorator();
      react.useEffect(() => {
        routes.push(...decorate([{ path: 'x', lazy: () => Promise.resolve({ handle: 1 }) }]));
      }, [decorate]);
      return null;
    }
    const { unmount } = await mount(Probe);
    const [route] = routes;
    expect(Object.keys(route ?? {})).toEqual(['path', 'lazy']);
    const lazy = route?.lazy;
    expect(typeof lazy === 'function' ? await lazy() : undefined).toEqual({ handle: 1 });
    await unmount();
  });
});
