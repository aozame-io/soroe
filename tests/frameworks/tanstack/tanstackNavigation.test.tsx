/**
 * Navigation in a story of the TanStack framework: what would leave the story's route goes to the
 * `navigate` spy instead, as in Storybook's `@storybook/tanstack-react`.
 */
import { describe, expect, test } from 'bun:test';

import type { ReactNode } from 'react';

import {
  Link,
  useLocation,
  useNavigate,
} from '../../../src/compile/frameworks/tanstack/mocks/reactRouter';
import {
  keepNavigationOnStoryRoute,
  onNavigate,
} from '../../../src/compile/frameworks/tanstack/routing/navigation';
import { restoreAllMocks } from '../../../src/story/testing/spy';
import { flush } from '../../support/dom';
import { appTree, setupBrowser, show } from '../../support/tanstack';

setupBrowser();

describe('navigation', () => {
  test("leaving the story's route is reported, not done; the same route navigates", async () => {
    const app = appTree();
    const navigates: ReturnType<typeof useNavigate>[] = [];
    const places: string[] = [];
    const navigate = async (options: object): Promise<void> => {
      await navigates.at(-1)?.(options as never);
    };
    function Story(): ReactNode {
      navigates.push(useNavigate());
      places.push(useLocation().href);
      return (
        <p>
          <Link to="/">Home</Link>
          <Link to="/about" search={{ tab: 'b' }}>
            Tab
          </Link>
        </p>
      );
    }
    const { el, leave } = await show(
      () => <Story />,
      { route: app.about },
      { component: () => null },
    );
    const [home, tab] = el.querySelectorAll('a');
    expect(home?.getAttribute('href')).toBe('/');
    home?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    await flush();
    expect(onNavigate.mock.calls).toEqual([[{ to: '/', from: '/about' }]]);
    expect(places.at(-1)).toBe('/about');

    tab?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    await flush();
    // A change of the same route happens, and is reported too
    expect(places.at(-1)).toBe('/about?tab=b');
    expect(onNavigate.mock.calls.at(-1)).toEqual([{ to: '/about?tab=b', from: '/about' }]);

    await navigate({ to: '/users/$id', params: { id: '9' } });
    expect(onNavigate.mock.calls.at(-1)).toEqual([{ to: '/users/9', from: '/about?tab=b' }]);
    await navigate({ to: '/nowhere' });
    expect(onNavigate.mock.calls.at(-1)).toEqual([{ to: '/nowhere', from: '/about?tab=b' }]);
    await navigate({ href: 'https://example.com/x' });
    expect(onNavigate.mock.calls.at(-1)).toEqual([
      { to: 'https://example.com/x', from: '/about?tab=b' },
    ]);
    await navigate({ to: '/', reloadDocument: true });
    expect(onNavigate.mock.calls.at(-1)).toEqual([{ to: '/', from: '/about?tab=b' }]);
    expect(places.at(-1)).toBe('/about?tab=b');
    expect(onNavigate.getMockName()).toBe('navigate');
    await leave();
  });

  test('routers before 1.169 answer a match as an object; a catch-all is no route of the story', async () => {
    const places: Record<string, unknown> = {
      '/a': { routeParams: {}, foundRoute: { id: '/a' } },
      '/b': { routeParams: {}, foundRoute: { id: '/b' } },
      '/splat': { routeParams: { '**': 'splat' }, foundRoute: { id: '/a' } },
      '/odd': 'neither form',
    };
    const done: unknown[] = [];
    let block: { blockerFn: (places: unknown) => boolean; enableBeforeUnload: boolean } | undefined;
    const router = {
      latestLocation: { href: '/a?x=1', pathname: '/a' },
      navigate: async (options: unknown) => {
        done.push(options);
      },
      buildLocation: ({ to }: { to: string }) => ({ href: to, pathname: to.replace(/\?.*$/u, '') }),
      getMatchedRoutes: (pathname: string) => places[pathname],
      history: { block: (options: typeof block) => (block = options) },
    };
    restoreAllMocks();
    keepNavigationOnStoryRoute(router as never);
    await router.navigate({ to: '/a?x=2' });
    await router.navigate({ to: '/b' });
    await router.navigate({ to: '/splat' });
    await router.navigate({ to: '/odd' });
    await router.navigate({ to: '/b', ignoreBlocker: true });
    // A relative `href` is a place of the router's
    await router.navigate({ to: '/b', href: '/b' });
    expect(done).toEqual([{ to: '/a?x=2' }, { to: '/b', ignoreBlocker: true }]);
    expect(onNavigate.mock.calls.map(([call]) => call.to)).toEqual(['/b', '/splat', '/odd', '/b']);

    expect(block?.enableBeforeUnload).toBe(false);
    const place = (href: string) => ({ href, pathname: href.replace(/\?.*$/u, '') });
    expect(block?.blockerFn({ currentLocation: place('/a'), nextLocation: place('/a?x=3') })).toBe(
      false,
    );
    expect(block?.blockerFn({ currentLocation: place('/a'), nextLocation: place('/b') })).toBe(
      true,
    );
    expect(onNavigate.mock.calls.at(-1)).toEqual([{ to: '/b', from: '/a' }]);
  });
});
