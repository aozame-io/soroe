/* oxlint-disable max-lines -- next/* の差し替えは 1 つずつは小さいが数が多い。同じ happy-dom・React の準備を共有するので 1 ファイルにまとめる */
/**
 * The Next.js adapter in the browser (happy-dom + React): the renderer (server components,
 * `parameters.nextjs`) and every mocked `next/*` module.
 */
import { beforeAll, describe, expect, test } from 'bun:test';

import React, { type ReactNode } from 'react';

import type { ImageLoader } from '../src/frameworks/nextjs/mocks/image';
// oxlint-disable-next-line import/no-namespace -- アダプターのレンダラーはモジュールの名前空間のまま使う（生成コードと同じ形）
import * as next from '../src/frameworks/nextjs/renderer';
import type { Parameters, RenderResult, StoryContext } from '../src/types';
import { fakeWindow, flush, setupDom } from './dom';

// Scripts and font stylesheets are not fetched; they "load" at once. Links that the mocks leave to
// the browser (target="_blank", ⌘-click) do not navigate anywhere.
setupDom('', {
  disableJavaScriptFileLoading: true,
  handleDisabledFileLoadingAsSuccess: true,
  navigation: { disableMainFrameNavigation: true, disableChildPageNavigation: true },
});

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

beforeAll(() => {
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
});

/** Waits (up to 2 s) until `check` passes. */
async function until(check: () => boolean): Promise<void> {
  // oxlint-disable-next-line no-await-in-loop -- 待つのは 1 つずつ（ポーリング）
  for (let i = 0; i < 100 && !check(); i += 1) await flush();
  expect(check()).toBe(true);
}

/** A 1×1 GIF: an image happy-dom does not try to fetch. */
const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

const ctx = (el: HTMLElement, id: string, parameters: Parameters = {}): StoryContext =>
  ({ canvasElement: el, id, parameters }) as StoryContext;

/** Renders `fn` as story `id` with `parameters.nextjs = nextjs`, through the adapter's renderer. */
async function show(
  fn: () => RenderResult,
  nextjs: Record<string, unknown> = {},
  id = 'story--a',
): Promise<HTMLElement> {
  const el = document.createElement('div');
  document.body.append(el);
  await next.render(fn, el, ctx(el, id, { nextjs }));
  return el;
}

describe('next.js renderer', () => {
  test('renders async (server) components once they resolve, and their errors', async () => {
    async function Async({ name }: { name: string }): Promise<ReactNode> {
      await Bun.sleep(1);
      return React.createElement('b', null, `hi ${name}`);
    }
    const el = await show(() => next.defaultRender(Async, { name: 'server' }));
    await flush(30);
    expect(el.textContent).toBe('hi server');
    next.unmount(el);

    async function Failing(): Promise<ReactNode> {
      await Bun.sleep(1);
      throw new Error('server broke');
    }
    async function Rejecting(): Promise<ReactNode> {
      await Bun.sleep(1);
      // A server component may reject with anything.
      throw 'text' as unknown as Error;
    }
    class Boundary extends React.Component<{ children: ReactNode }, { error?: string }> {
      override state: { error?: string } = {};
      static getDerivedStateFromError(e: Error): { error: string } {
        return { error: e.message };
      }
      override render(): ReactNode {
        return this.state.error ?? this.props.children;
      }
    }
    /** What a boundary around the server component shows once it settled. */
    const settled = async (component: () => Promise<ReactNode>): Promise<string> => {
      const box = await show(() =>
        React.createElement(Boundary, null, next.defaultRender(component, {}) as ReactNode),
      );
      await flush(30);
      const text = box.textContent;
      next.unmount(box);
      return text;
    };
    const original = console.error;
    console.error = () => undefined;
    try {
      expect(await settled(Failing)).toBe('server broke');
      expect(await settled(Rejecting)).toBe('text');
      // Unmounted before it resolved: nothing is set any more.
      const gone = await show(() => next.defaultRender(Async, { name: 'late' }));
      next.unmount(gone);
      await flush(30);
    } finally {
      console.error = original;
    }
    // A plain component goes to the React renderer.
    const Plain = (): ReactNode => 'plain';
    expect(next.defaultRender(Plain, {})).toMatchObject({ type: Plain });
    expect(next.sourceSnippet?.(Plain, {}, '')).toBe('<Plain />');
  });
});

describe('next/navigation', () => {
  test('route from parameters.nextjs.navigation; router calls are actions', async () => {
    const nav = await import('../src/frameworks/nextjs/mocks/navigation');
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
      navigation: {
        pathname: '/blog/hello',
        query: { tag: ['a', 'b'], page: 2, draft: true, skip: null },
        segments: ['blog', ['slug', 'hello'], ['bad'], 3],
      },
    });
    expect(seen).toEqual(['/blog/hello', ['a', 'b'], { slug: 'hello' }, ['blog', 'hello'], 'blog']);
    expect(nav.getRouter().push.mock.calls).toEqual([['/next']]);
    expect(actions()).toContain('nextNavigation.push');

    // Another story: defaults, and the spies start over.
    seen.length = 0;
    function Defaults(): ReactNode {
      seen.push(nav.usePathname(), nav.useSelectedLayoutSegment(), [...nav.useSearchParams()]);
      return null;
    }
    await show(() => React.createElement(Defaults), {}, 'story--b');
    expect(seen).toEqual(['/', null, [['page', '2']].slice(1)]);
    expect(nav.getRouter().push.mock.calls).toEqual([]);

    const params = new nav.ReadonlyURLSearchParams('a=1');
    expect(() => params.append()).toThrow('cannot be modified');
    expect(() => params.delete()).toThrow('cannot be modified');
    expect(() => params.set()).toThrow('cannot be modified');
    // oxlint-disable-next-line unicorn/no-array-sort -- URLSearchParams の sort（配列ではない）
    expect(() => params.sort()).toThrow('cannot be modified');
    expect(() => nav.redirect('/login')).toThrow('NEXT_REDIRECT;replace;/login');
    expect(() => nav.permanentRedirect('/new', nav.RedirectType.push)).toThrow(
      'NEXT_REDIRECT;push;/new;308',
    );
    expect(() => nav.notFound()).toThrow('404');
    expect(() => nav.forbidden()).toThrow('403');
    expect(() => nav.unauthorized()).toThrow('401');
    nav.unstable_rethrow(new Error('x'));
    expect(actions()).toContain('nextNavigation.unauthorized');
  });
});

describe('next/router', () => {
  test('Pages Router from parameters.nextjs.router, events, withRouter, the singleton', async () => {
    const {
      default: Router,
      getRouter,
      useRouter,
      withRouter,
    } = await import('../src/frameworks/nextjs/mocks/router');
    const routers: ReturnType<typeof useRouter>[] = [];
    function Probe(): ReactNode {
      routers.push(useRouter());
      return null;
    }
    await show(() => React.createElement(Probe), {
      router: { pathname: '/posts/[id]', query: { id: '1', tag: ['x', 'y'] } },
    });
    const [router] = routers;
    expect(router).toMatchObject({
      pathname: '/posts/[id]',
      route: '/posts/[id]',
      asPath: '/posts/[id]?id=1&tag=x&tag=y',
      isReady: true,
    });
    expect(await router?.push('/a')).toBe(true);
    expect(await router?.replace('/b')).toBe(true);
    expect(await router?.prefetch('/c')).toBeUndefined();
    expect(getRouter().push.mock.calls[0]?.[0]).toBe('/a');

    const calls: unknown[] = [];
    const handler = (...args: unknown[]): void => {
      calls.push(args);
    };
    Router.events.on('routeChangeStart', handler);
    Router.events.on('routeChangeStart', () => undefined);
    Router.events.emit('routeChangeStart', '/x');
    Router.events.off('routeChangeStart', handler);
    Router.events.emit('routeChangeStart', '/y');
    Router.events.emit('nobody-listens');
    Router.events.off('nobody-listens', handler);
    expect(calls).toEqual([['/x']]);

    const Shown = withRouter(({ router: r }) => r.asPath);
    const el = await show(() => React.createElement(Shown), {
      router: { pathname: '/p', asPath: '/p?from=param' },
    });
    expect(el.textContent).toBe('/p?from=param');
    expect(Router.router.pathname).toBe('/p');
    const bare = await show(() => React.createElement(Shown), {}, 'story--c');
    expect(bare.textContent).toBe('/');
  });
});

describe('next/link and next/form', () => {
  test('clicks and submits go to the mocked router', async () => {
    const { default: Link, useLinkStatus } = await import('../src/frameworks/nextjs/mocks/link');
    const { default: Form } = await import('../src/frameworks/nextjs/mocks/form');
    const { appRouter, formatHref } = await import('../src/frameworks/nextjs/mocks/state');
    const prevented: string[] = [];
    const el = await show(
      () =>
        React.createElement(
          'div',
          null,
          React.createElement(Link, { href: '/plain', id: 'plain' }, 'plain'),
          React.createElement(
            Link,
            {
              href: { pathname: '/obj', query: { q: ['1', '2'] }, hash: 'top' },
              replace: true,
              scroll: false,
              id: 'obj',
            },
            'object',
          ),
          React.createElement(Link, { href: '/blank', target: '_blank', id: 'blank' }, 'blank'),
          React.createElement(
            Link,
            {
              href: '/stop',
              id: 'stop',
              onNavigate: (e: { preventDefault: () => void }) => {
                prevented.push('stop');
                e.preventDefault();
              },
            },
            'stop',
          ),
          React.createElement(
            Link,
            {
              href: '/clicked',
              id: 'clicked',
              onClick: (e: { preventDefault: () => void }) => {
                e.preventDefault();
              },
            },
            'own click',
          ),
          React.createElement(
            Link,
            { href: '/legacy', legacyBehavior: true },
            React.createElement('a', { id: 'legacy' }, 'legacy'),
          ),
          React.createElement(
            Form,
            { action: '/search', id: 'get' },
            React.createElement('input', { name: 'q', defaultValue: 'shoes' }),
          ),
          React.createElement(Form, {
            action: '/swap',
            id: 'replace',
            replace: true,
            scroll: true,
          }),
          React.createElement(Form, {
            action: '/own',
            id: 'own',
            onSubmit: (e: { preventDefault: () => void }) => {
              e.preventDefault();
            },
          }),
          React.createElement(Form, { action: () => undefined, id: 'fn' }),
        ),
      {},
      'story--links',
    );
    const click = (sel: string, init: MouseEventInit = {}): void => {
      el.querySelector(sel)?.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }),
      );
    };
    click('#plain');
    click('#plain', { metaKey: true });
    click('#obj');
    click('#blank');
    click('#stop');
    click('#clicked');
    click('#legacy');
    const submit = (sel: string): void => {
      el.querySelector(sel)?.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      );
    };
    submit('#get');
    submit('#replace');
    submit('#own');
    await flush();
    expect(appRouter.push.mock.calls.map(([href, options]) => [href, options])).toEqual([
      ['/plain', undefined],
      ['/legacy', undefined],
      ['/search?q=shoes', undefined],
    ]);
    expect(appRouter.replace.mock.calls).toEqual([
      ['/obj?q=1&q=2#top', { scroll: false }],
      ['/swap?', { scroll: true }],
    ]);
    expect(prevented).toEqual(['stop']);
    expect(el.querySelector('#legacy')?.getAttribute('href')).toBe('/legacy');
    expect(el.querySelector('#fn')).not.toBeNull();
    expect(useLinkStatus()).toEqual({ pending: false });
    expect(formatHref({ pathname: null, hash: '#x' })).toBe('#x');
    expect(formatHref({})).toBe('');
  });
});

describe('next/image', () => {
  test('a plain img with Next.js props', async () => {
    const { default: Image, getImageProps } = await import('../src/frameworks/nextjs/mocks/image');
    const el = await show(() =>
      React.createElement(Image, { src: { src: PIXEL, width: 10, height: 20 }, alt: 'a' }),
    );
    const img = el.querySelector('img');
    expect(img?.getAttribute('src')).toBe(PIXEL);
    expect(img?.getAttribute('width')).toBe('10');
    expect(img?.getAttribute('loading')).toBe('lazy');
    expect(img?.getAttribute('alt')).toBe('a');
    const loader: ImageLoader = ({ src, width, quality }) =>
      `${src}?w=${String(width)}&q=${String(quality)}`;
    expect(
      getImageProps({
        src: '/b.png',
        alt: '',
        width: '30',
        height: 40,
        loader,
        quality: 50,
        priority: true,
      }).props,
    ).toMatchObject({ src: '/b.png?w=30&q=50', width: 30, height: 40, loading: 'eager' });
    expect(
      getImageProps({
        src: { default: { src: '/c.png' } },
        alt: '',
        fill: true,
        loader,
        unoptimized: true,
        style: { opacity: 0 },
      }).props,
    ).toMatchObject({ src: '/c.png', style: { position: 'absolute', opacity: 0 } });
    expect(
      getImageProps({
        src: '/d.png',
        alt: '',
        loader,
        overrideSrc: '/o.png',
        preload: true,
        loading: 'lazy',
      }).props,
    ).toMatchObject({ src: '/o.png', loading: 'eager' });
    expect(getImageProps({ src: '/e.png', alt: '', loading: 'eager' }).props.loading).toBe('eager');
  });
});

describe('next/script, next/head, next/dynamic', () => {
  test('scripts load once per src; head passes children; dynamic shows the loading fallback', async () => {
    const { default: Script } = await import('../src/frameworks/nextjs/mocks/script');
    const { default: Head } = await import('../src/frameworks/nextjs/mocks/head');
    const { default: dynamic } = await import('../src/frameworks/nextjs/mocks/dynamic');
    const events: string[] = [];
    const scriptProps = {
      src: 'https://example.test/a.js',
      onLoad: () => events.push('load'),
      onReady: () => events.push('ready'),
      onError: () => events.push('error'),
    };
    await show(() => React.createElement(Script, scriptProps));
    await flush();
    const script = document.querySelector('script[src="https://example.test/a.js"]');
    script?.dispatchEvent(new Event('error'));
    await show(() => React.createElement(Script, scriptProps));
    await show(() => React.createElement(Script, { id: 'inline' }, 'window.inlineRan = true'));
    await show(() => React.createElement(Script, {}));
    expect(events).toEqual(['load', 'ready', 'error', 'ready']);
    expect(document.querySelector('script#inline')?.textContent).toBe('window.inlineRan = true');

    const head = await show(() =>
      React.createElement(Head, null, React.createElement('i', null, 'in head')),
    );
    expect(head.textContent).toBe('in head');

    const gate = Promise.withResolvers<{ default: () => ReactNode }>();
    const Lazy = dynamic(async () => gate.promise, { loading: () => 'loading…' });
    const el = await show(() => React.createElement(Lazy));
    expect(el.textContent).toBe('loading…');
    gate.resolve({ default: () => 'loaded' });
    // React holds a shown fallback for a moment (its Suspense throttle) before revealing.
    await until(() => el.textContent === 'loaded');
    const Bare = dynamic(async () => () => 'bare component');
    const bare = await show(() => React.createElement(Bare));
    await until(() => bare.textContent === 'bare component');
  });
});

describe('next/headers, next/cache, server-only', () => {
  test('headers and cookies come from parameters.nextjs', async () => {
    const headersMod = await import('../src/frameworks/nextjs/mocks/headers');
    const cache = await import('../src/frameworks/nextjs/mocks/cache');
    const { marker } = await import('../src/frameworks/nextjs/mocks/empty');
    let result: unknown[] = [];
    function Probe(): ReactNode {
      result = [];
      void (async () => {
        const jar = await headersMod.cookies();
        const h = await headersMod.headers();
        const draft = await headersMod.draftMode();
        jar.set('added', 1);
        jar.set({ name: 'ignored' });
        jar.delete('theme');
        draft.enable();
        result.push(
          jar.get('added'),
          jar.get('missing'),
          jar.getAll().length,
          jar.getAll('lang'),
          jar.has('theme'),
          jar.size,
          jar.toString(),
          h.get('accept-language'),
          draft.isEnabled,
        );
      })();
      return null;
    }
    await show(() => React.createElement(Probe), {
      headers: { 'accept-language': 'ja' },
      cookies: { theme: 'dark', lang: 'ja' },
      draftMode: true,
    });
    await flush();
    expect(result).toEqual([
      { name: 'added', value: '1' },
      undefined,
      2,
      [{ name: 'lang', value: 'ja' }],
      false,
      2,
      'lang=ja; added=1',
      'ja',
      true,
    ]);
    expect(actions()).toContain('nextHeaders.cookies.delete');
    expect(actions()).toContain('nextHeaders.draftMode.enable');

    cache.revalidatePath('/a');
    cache.revalidateTag('t');
    cache.updateTag('t');
    cache.refresh();
    const f = (): number => 1;
    expect(cache.unstable_cache(f)).toBe(f);
    // No-ops in the catalog
    cache.unstable_noStore();
    cache.cacheLife('hours');
    cache.cacheTag('a', 'b');
    expect(actions()).toContain('nextCache.revalidatePath');
    expect(marker).toBe(true);
  });
});

describe('next/font', () => {
  test('google and local fonts: class names, CSS, the css2 URL', async () => {
    const font = await import('../src/frameworks/nextjs/mocks/font');
    const inter = font.googleFont(
      'Inter',
      { weight: '400', style: 'italic', variable: '--font-sans' },
      true,
    );
    expect(inter).toEqual({
      className: '__className_inter',
      style: { fontFamily: "'Inter', system-ui, sans-serif", fontWeight: 400, fontStyle: 'italic' },
      variable: '__variable_inter',
    });
    font.googleFont('Inter', { weight: '400', style: 'italic', variable: '--font-sans' }, true);
    expect(document.querySelectorAll('link[href*="family=Inter"]')).toHaveLength(1);
    expect(document.querySelector('style[data-web-catalog-font]')?.textContent).toContain(
      '--font-sans',
    );
    const mono = font.googleFont(
      'Roboto Mono',
      { weight: ['400', '700'], fallback: ['monospace'] },
      false,
    );
    expect(mono.style).toEqual({ fontFamily: "'Roboto Mono', monospace" });
    expect(font.googleFontsUrl('Roboto Mono', { weight: ['400', '700'], style: ['italic'] })).toBe(
      'https://fonts.googleapis.com/css2?family=Roboto+Mono:ital,wght@0,400;1,400;0,700;1,700&display=swap',
    );
    expect(font.googleFontsUrl('A', { weight: ['400', 'variable'] })).toContain(':wght@400&');
    expect(font.googleFontsUrl('A', { style: 'italic', display: 'block' })).toBe(
      'https://fonts.googleapis.com/css2?family=A:ital@0;1&display=block',
    );
    expect(font.googleFontsUrl('A', {})).toBe(
      'https://fonts.googleapis.com/css2?family=A&display=swap',
    );

    const local = font.localFont(
      {
        src: [
          { path: './a.woff2', weight: '700' },
          { path: './b.woff2', style: 'italic' },
        ],
        weight: '400',
        style: 'normal',
      },
      { './a.woff2': '/assets/a.woff2' },
    );
    expect(local.className).toMatch(/^__className_local_font_\d+$/u);
    const css = [...document.querySelectorAll('style[data-web-catalog-font]')]
      .map((s) => s.textContent)
      .join('\n');
    expect(css).toContain('src:url("/assets/a.woff2")');
    expect(css).toContain('font-weight:700');
    expect(css).toContain('src:url("./b.woff2")');
    expect(css).toContain('font-style:italic');
    const single = font.localFont(
      { src: './c.woff2', display: 'optional', fallback: ['serif'] },
      {},
    );
    expect(single.style.fontFamily).toEndWith(', serif');
  });
});
