/**
 * The Next.js adapter's routers in the browser (happy-dom + React), set up per story by the
 * framework's preview loader as in Storybook: `next/navigation` (App Router, with
 * `appDirectory`) and `next/router` (Pages Router).
 */
import { describe, expect, test } from 'bun:test';

import React, { type ReactNode } from 'react';

// oxlint-disable-next-line import/no-namespace -- next/navigation のモックをモジュールの形のまま確かめる
import * as nav from '../../../src/compile/frameworks/nextjs/mocks/navigation';
// oxlint-disable-next-line import/no-namespace -- next/router のモックをモジュールの形のまま確かめる
import * as pages from '../../../src/compile/frameworks/nextjs/mocks/router';
import { loaders } from '../../../src/compile/frameworks/nextjs/preview';
import type { HookContext } from '../../../src/shared/types';
import { restoreAllMocks } from '../../../src/story/testing/spy';
import { actions, enter, show } from '../../support/nextjs';

describe('next/navigation (App Router)', () => {
  test('route from parameters.nextjs.navigation; router methods are named spies', async () => {
    const seen: unknown[] = [];
    function Probe(): ReactNode {
      seen.push(
        nav.usePathname(),
        nav.useSearchParams().getAll('tag'),
        nav.useParams(),
        nav.useSelectedLayoutSegments(),
        nav.useSelectedLayoutSegment(),
      );
      nav.useRouter().push('/next');
      return null;
    }
    await show(() => React.createElement(Probe), {
      appDirectory: true,
      navigation: {
        pathname: '/blog/hello',
        query: { tag: ['a', 'b'], page: 2, draft: true, skip: null },
        segments: ['blog', ['slug', 'hello'], ['bad'], 3],
      },
    });
    expect(seen).toEqual(['/blog/hello', ['a', 'b'], { slug: 'hello' }, ['blog', 'hello'], 'blog']);
    expect(nav.getRouter().push.mock.calls).toEqual([['/next']]);
    expect(nav.getRouter().push.getMockName()).toBe('next/navigation::useRouter().push');
    expect(nav.usePathname.getMockName()).toBe('next/navigation::usePathname');
    expect(actions()).toContain('next/navigation::useRouter().push');

    // The next story: defaults, the spies start over, and `parameters.nextjs.router` overrides methods
    const pushed: unknown[] = [];
    enter({ appDirectory: true, router: { push: (href: string) => pushed.push(href) } });
    expect(nav.getRouter().push.mock.calls).toEqual([]);
    expect([nav.usePathname(), nav.useSelectedLayoutSegment(), [...nav.useSearchParams()]]).toEqual(
      ['/', null, []],
    );
    nav.getRouter().push('/x');
    expect(pushed).toEqual(['/x']);
    enter({ appDirectory: true });
    nav.getRouter().push('/y');
    expect(pushed).toEqual(['/x']);
  });

  test('without appDirectory there is no App Router, as in Next.js and Storybook', () => {
    enter({});
    expect(() => nav.getRouter()).toThrow('Tried to access router mocks from "next/navigation"');
    expect(() => nav.useRouter()).toThrow('invariant expected app router to be mounted');
    const hooks: unknown[] = [nav.usePathname(), nav.useSearchParams(), nav.useParams()];
    expect(hooks).toEqual([null, null, null]);
    expect([nav.useSelectedLayoutSegments(), nav.useSelectedLayoutSegment()]).toEqual([null, null]);
    expect(nav.mountedAppRouter()).toBeUndefined();
  });

  test('redirect, notFound... throw Next.js errors; RedirectBoundary navigates instead', async () => {
    const params = new nav.ReadonlyURLSearchParams('a=1');
    expect(() => params.append()).toThrow('cannot be modified');
    expect(() => params.delete()).toThrow('cannot be modified');
    expect(() => params.set()).toThrow('cannot be modified');
    // oxlint-disable-next-line unicorn/no-array-sort -- URLSearchParams の sort（配列ではない）
    expect(() => params.sort()).toThrow('cannot be modified');
    const digest = (f: () => unknown): unknown => {
      try {
        f();
        return undefined;
      } catch (error) {
        return nav.isNextRouterError(error) ? error.digest : error;
      }
    };
    expect(digest(() => nav.redirect('/login'))).toBe('NEXT_REDIRECT;push;/login;303;');
    expect(digest(() => nav.permanentRedirect('/new', nav.RedirectType.replace))).toBe(
      'NEXT_REDIRECT;replace;/new;303;',
    );
    expect(digest(() => nav.notFound())).toBe('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(digest(() => nav.forbidden())).toBe('NEXT_HTTP_ERROR_FALLBACK;403');
    expect(digest(() => nav.unauthorized())).toBe('NEXT_HTTP_ERROR_FALLBACK;401');
    expect(nav.isNextRouterError(new Error('x'))).toBe(false);
    expect(nav.isNextRouterError({ digest: 1 })).toBe(false);
    expect(nav.isNextRouterError({ digest: 'OTHER;' })).toBe(false);
    expect(() => nav.unstable_rethrow(new Error('x'))).not.toThrow();
    expect(() => {
      nav.unstable_rethrow(
        Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;push;/a;303;' }),
      );
    }).toThrow('NEXT_REDIRECT');
    nav.useServerInsertedHTML(() => null);

    function Redirecting(): ReactNode {
      return nav.redirect('/login', nav.RedirectType.replace);
    }
    const errors: unknown[] = [];
    const original = console.error;
    console.error = (...args: unknown[]) => {
      errors.push(args[0]);
    };
    try {
      const el = await show(() => React.createElement(Redirecting), { appDirectory: true });
      expect(el.textContent).toBe('');
      expect(nav.getRouter().replace.mock.calls).toEqual([['/login']]);
      expect(nav.redirect.mock.lastCall).toEqual(['/login', 'replace']); // React renders again before giving up
      // Other errors still reach the story's error display
      const Missing = (): ReactNode => nav.notFound();
      await expect(
        show(() => React.createElement(Missing), { appDirectory: true }),
      ).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK');
      // Without appDirectory there is no boundary
      const plain = await show(() => 'plain', {});
      expect(plain.textContent).toBe('plain');
    } finally {
      console.error = original;
    }
    // Next.js's own errors stay out of the console
    console.error(Object.assign(new Error('x'), { digest: 'NEXT_REDIRECT;push;/a;303;' }));
    const event = new ErrorEvent('error', {
      cancelable: true,
      error: { digest: 'NEXT_HTTP_ERROR_FALLBACK;404' },
    });
    globalThis.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('next/router (Pages Router)', () => {
  test("Storybook's default router merged with parameters.nextjs.router and the locale global", async () => {
    const routers: pages.NextRouter[] = [];
    function Probe(): ReactNode {
      routers.push(pages.useRouter());
      return null;
    }
    await show(() => React.createElement(Probe), {
      router: { pathname: '/posts/[id]', asPath: '/posts/1', query: { id: '1' } },
    });
    const [router] = routers;
    expect(router).toMatchObject({
      pathname: '/posts/[id]',
      route: '/',
      asPath: '/posts/1',
      basePath: '/',
      query: { id: '1' },
      isReady: true,
    });
    expect(await router?.push('/a')).toBe(true);
    expect(await router?.replace('/b')).toBe(true);
    expect(await router?.prefetch('/c')).toBeUndefined();
    router?.events.on('routeChangeStart', () => undefined);
    expect(pages.getRouter().push.mock.calls[0]?.[0]).toBe('/a');
    expect(pages.getRouter().events.on.getMockName()).toBe('next/router::useRouter().events.on');
    expect(actions()).toContain('next/router::useRouter().push');

    restoreAllMocks();
    const emitted: unknown[] = [];
    loaders.forEach((loader) => {
      loader({
        globals: { locale: 'ja' },
        parameters: {
          nextjs: {
            router: {
              back: () => {
                emitted.push('back');
              },
              events: {
                emit: (e: string) => {
                  emitted.push(e);
                },
              },
            },
          },
        },
      } as unknown as HookContext);
    });
    const r = pages.getRouter();
    expect(r.locale).toBe('ja');
    r.back();
    r.events.emit('x');
    expect(emitted).toEqual(['back', 'x']);
    expect(pages.default.router).toBe(r);

    const Shown = pages.withRouter(
      ({ router: inner }: { router: pages.NextRouter }) => inner.pathname,
    );
    const el = await show(() => React.createElement(Shown), { router: { pathname: '/p' } });
    expect(el.textContent).toBe('/p');
    const ready: string[] = [];
    pages.default.ready(() => {
      ready.push('now');
    });
    expect(ready).toEqual(['now']);
  });

  test('with appDirectory there is no Pages Router', () => {
    enter({ appDirectory: true });
    expect(() => pages.getRouter()).toThrow('Tried to access router mocks from "next/router"');
    expect(() => pages.useRouter()).toThrow('NextRouter was not mounted');
    const later: string[] = [];
    pages.default.ready(() => {
      later.push('ready');
    });
    expect(later).toEqual([]);
    enter({});
    expect(later).toEqual(['ready']);
  });
});
