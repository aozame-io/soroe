/** The React Router addon's route helpers, the first-version parameters, and the deep matches. */
import { describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import type { StoryContext } from '../../../src/shared/types';
import { getHumanReadableBody } from '../../../src/ui/addons/reactRouter/utils/getHumanReadableBody';
import { flush, setupDom } from '../../support/dom';

setupDom();

const { act, createElement: el, StrictMode } = await import('react');
const { createRoot } = await import('react-dom/client');
const addon = await import('../../../src/ui/addons/reactRouter/index');
const { castParametersV2 } =
  await import('../../../src/ui/addons/reactRouter/utils/castParametersV2');
const { injectStory } = await import('../../../src/ui/addons/reactRouter/utils/injectStory');
const { searchParamsToRecord } =
  await import('../../../src/ui/addons/reactRouter/utils/searchParamsToRecord');
const { useStory } = await import('../../../src/ui/addons/reactRouter/hooks/useStory');
const { interceptContext, useRouteContextMatches } =
  await import('../../../src/ui/addons/reactRouter/hooks/useRouteContextMatches');

const story = el('i', null, 'story');
const NO_ELEMENT =
  'The story definition cannot contain the `element` property because the story element will be used';

describe('route helpers', () => {
  test('reactRouterOutlet: the story route with one index outlet', () => {
    expect(addon.reactRouterOutlet(el('b'))).toEqual([
      { useStoryElement: true, children: [{ element: el('b'), index: true }] },
    ]);
    expect(addon.reactRouterOutlet('/users', { path: 'x' })).toEqual([
      { path: '/users', useStoryElement: true, children: [{ path: 'x', index: true }] },
    ]);
    expect(() => addon.reactRouterOutlet({ element: story } as never, el('b'))).toThrow(NO_ELEMENT);
  });

  test('reactRouterOutlets: several outlets under the story route', () => {
    expect(addon.reactRouterOutlets([{ path: 'a' }, { path: 'b' }])).toEqual([
      { useStoryElement: true, children: [{ path: 'a' }, { path: 'b' }] },
    ]);
    expect(addon.reactRouterOutlets({ path: '/s' }, [{ index: true }])).toEqual([
      { path: '/s', useStoryElement: true, children: [{ index: true }] },
    ]);
  });

  test('reactRouterNestedOutlets: each outlet inside the previous one', () => {
    expect(addon.reactRouterNestedOutlets([el('b'), { path: 'x', element: el('u') }])).toEqual([
      {
        useStoryElement: true,
        children: [
          {
            children: [{ element: el('b'), path: '', children: [{ path: 'x', element: el('u') }] }],
          },
        ],
      },
    ]);
    expect(addon.reactRouterNestedOutlets('/s', [el('b')])[0].path).toBe('/s');
  });

  test('reactRouterNestedAncestors: the story is the deepest index route', () => {
    expect(addon.reactRouterNestedAncestors(el('b'))).toEqual([
      {
        path: '/',
        children: [
          { element: el('b'), path: '', children: [{ index: true, useStoryElement: true }] },
        ],
      },
    ]);
    expect(addon.reactRouterNestedAncestors({ id: 's' }, [{ path: 'p' }])).toEqual([
      {
        path: '/',
        children: [{ path: 'p', children: [{ id: 's', index: true, useStoryElement: true }] }],
      },
    ]);
    expect(() => addon.reactRouterNestedAncestors({ element: story } as never, [])).toThrow(
      NO_ELEMENT,
    );
  });

  test('castRouterRoute: an element becomes a route; a route stays', () => {
    expect(addon.castRouterRoute(story)).toEqual({ element: story });
    expect(addon.castRouterRoute({ path: 'p' })).toEqual({ path: 'p' });
  });

  test('injectStory: into the marked route, else into the children', () => {
    expect(injectStory([{ path: 'a' }], story)).toEqual([{ path: 'a', element: story }]);
    expect(injectStory([{ path: 'a' }, { path: 'b', useStoryElement: true }], story)).toEqual([
      { path: 'a' },
      { path: 'b', useStoryElement: true, element: story },
    ]);
    expect(
      injectStory(
        [{ path: 'a', children: [{ path: 'b', useStoryElement: true }] }, { path: 'c' }],
        story,
      ),
    ).toEqual([
      { path: 'a', children: [{ path: 'b', useStoryElement: true, element: story }] },
      { path: 'c' },
    ]);
  });

  test('searchParamsToRecord: repeated keys become arrays', () => {
    expect(searchParamsToRecord(new URLSearchParams('a=1&a=2&a=3&b=x'))).toEqual({
      a: ['1', '2', '3'],
      b: 'x',
    });
  });
});

describe('the body of a request, for the panel', () => {
  const shown = async (type: string, body: string): Promise<unknown> =>
    getHumanReadableBody(
      new Request('http://x/', { method: 'POST', headers: { 'content-type': type }, body }),
    );
  test('JSON of any kind is shown as its value, and what only claims to be JSON as its text', async () => {
    expect(await shown('application/json', '{"a":[1]}')).toEqual({ a: [1] });
    expect(await shown('application/json', 'null')).toBeNull();
    expect(await shown('application/json', '{"a":')).toBe('{"a":');
    expect(await shown('text/plain', 'hi')).toBe('hi');
    expect(await shown('application/x-www-form-urlencoded', 'a=1')).toEqual({ a: '1' });
    expect(await shown('image/png', 'x')).toBeUndefined();
  });
});

describe('first-version parameters', () => {
  test('are turned into location and routing', () => {
    const loader = (): null => null;
    const action = (): null => null;
    const shouldRevalidate = (): boolean => false;
    expect(
      castParametersV2({
        routePath: '/users/:id',
        routeParams: { id: 1 },
        routeState: 's',
        routeHandle: 'h',
        searchParams: { q: '1' },
        loader,
        action,
        errorElement: 'err',
        shouldRevalidate,
        routeId: 'r',
        outlet: el('b'),
        hydrationData: { loaderData: {} },
      }),
    ).toEqual({
      location: { path: '/users/:id', pathParams: { id: 1 }, state: 's', searchParams: { q: '1' } },
      routing: {
        path: '/users/:id',
        handle: 'h',
        loader,
        action,
        errorElement: 'err',
        shouldRevalidate,
        id: 'r',
        children: [{ element: el('b'), path: '' }],
        useStoryElement: true,
      },
      hydrationData: { loaderData: {} },
    });
    expect(castParametersV2({ routePath: '/a', browserPath: '/a?x' }).location).toEqual({
      path: '/a?x',
    });
    expect(castParametersV2()).toEqual({ location: {}, routing: { useStoryElement: true } });
    ['location', 'navigationHistory', 'routing', 'future'].forEach((key) => {
      const current = { [key]: {} };
      expect(castParametersV2(current)).toBe(current);
    });
  });
});

describe('deep route matches', () => {
  test('useStory needs the decorator around it', () => {
    function Probe(): ReactNode {
      useStory();
      return null;
    }
    const root = createRoot(document.createElement('div'));
    const { error } = console;
    console.error = () => undefined;
    expect(() => {
      act(() => {
        root.render(el(Probe));
      });
    }).toThrow('useStory should be used inside <StoryContext>');
    console.error = error;
  });

  test('values written to an intercepted context reach the mounted observers', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    function Probe(): ReactNode {
      return String(useRouteContextMatches().length);
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    await act(async () => {
      root.render(el(StrictMode, null, el(Probe)));
    });
    expect(host.textContent).toBe('0');

    // React 19: the context holds its own value (here behind another copy's accessor).
    let forwarded: unknown;
    let inner: unknown;
    const modern = {};
    Object.defineProperty(modern, '_currentValue', {
      configurable: true,
      get: () => inner,
      set: (v: unknown) => {
        inner = v;
        forwarded = v;
      },
    });
    interceptContext(modern);
    const two = { matches: [1, 2] };
    await act(async () => {
      Reflect.set(modern, '_currentValue', undefined);
      Reflect.set(modern, '_currentValue', two);
      await flush(5);
    });
    expect(Reflect.get(modern, '_currentValue')).toBe(two);
    expect(forwarded).toBe(two);
    expect(host.textContent).toBe('2');

    // React 18: the value lands on the Provider's back-reference to the context.
    const legacy = { Provider: { _context: { _currentValue: undefined as unknown } } };
    interceptContext(legacy);
    await act(async () => {
      const target = Reflect.get(legacy.Provider, '_context') as object;
      Reflect.set(target, '_currentValue', { matches: [1, 2, 3] });
      Reflect.set(target, '_currentValue', { matches: [1] });
      Reflect.set(target, 'other', 1);
      await flush(5);
    });
    expect(host.textContent).toBe('3');
    await act(async () => {
      root.unmount();
    });
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });

  test('a route that brings its own hydration fallback keeps it', async () => {
    Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.createElement('div');
    const root = createRoot(host);
    const context = {
      parameters: {
        reactRouter: {
          routing: {
            loader: () => new Promise<never>(() => {}),
            hydrateFallbackElement: el('p', null, 'own'),
          },
        },
      },
    } as unknown as StoryContext;
    await act(async () => {
      root.render(el(() => addon.withRouter(() => story, context) as ReactNode));
      await flush(10);
    });
    expect(host.textContent).toBe('own');
    await act(async () => {
      root.unmount();
    });
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
  });
});
