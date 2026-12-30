/* oxlint-disable max-lines -- #app の差し替えは数が多く、同じ happy-dom・Vue の準備を共有するので 1 ファイルにまとめる */
/**
 * The Nuxt adapter in the browser (happy-dom + Vue): the renderer (stories inside `<Suspense>`,
 * `parameters.nuxt`) and the mocked `#app` composables and components.
 */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as VueModule from 'vue';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as AppModule from '../../../src/compile/frameworks/nuxt/mocks/app';
// oxlint-disable-next-line import/no-namespace -- 同上
import type * as NuxtRenderer from '../../../src/compile/frameworks/nuxt/renderer';
import type { Parameters, RenderResult, StoryContext } from '../../../src/shared/types';
import { fakeWindow, flush, setupDom } from '../../support/dom';

setupDom('', { navigation: { disableMainFrameNavigation: true } });

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

// Vue keeps the `document` it finds when it is loaded, so the modules are imported after setupDom().
let nuxt: typeof NuxtRenderer;
let app: typeof AppModule;
let vue: typeof VueModule;

beforeAll(async () => {
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
  nuxt = await import('../../../src/compile/frameworks/nuxt/renderer');
  app = await import('../../../src/compile/frameworks/nuxt/mocks/app');
  vue = await import('vue');
});

const ctx = (el: HTMLElement, id: string, parameters: Parameters): StoryContext =>
  ({ canvasElement: el, id, parameters }) as StoryContext;

async function show(
  fn: () => RenderResult,
  params: Record<string, unknown> = {},
  id = 'story--a',
): Promise<HTMLElement> {
  const el = document.createElement('div');
  document.body.append(el);
  await nuxt.render(fn, el, ctx(el, id, { nuxt: params }));
  await flush();
  return el;
}

describe('nuxt renderer', () => {
  test('stories render inside Suspense, so a top-level await useFetch works', async () => {
    const Products = vue.defineComponent({
      async setup() {
        const { data } = await app.useFetch<{ name: string }[]>('/api/products', {
          query: { page: 1 },
        });
        return () =>
          vue.h(
            'ul',
            (data.value ?? []).map((p) => vue.h('li', p.name)),
          );
      },
    });
    const el = await show(() => vue.h(Products), {
      fetch: { '/api/products': [{ name: 'Mug' }, { name: 'Cap' }] },
    });
    expect(el.textContent).toBe('MugCap');
    // A component (not a VNode) and something else entirely
    const viaComponent = await show(() => ({ render: () => vue.h('b', 'component') }));
    expect(viaComponent.textContent).toBe('component');
    const text = await show(() => '<i>html</i>');
    expect(text.innerHTML).toContain('<i>html</i>');
    nuxt.unmount(el);
    expect(nuxt.defaultRender('div', {})).toMatchObject({ type: 'div' });
    expect(nuxt.sourceSnippet('div', {})).toBe('<div />');
  });
});

describe('#app data fetching', () => {
  test('$fetch takes a base URL and a query, and has raw() and create()', async () => {
    const el = document.createElement('div');
    const fetch = { '/v1/a?x=1': 'with a query', '/v1/a': 'plain', 'https://o.test/a': 'other' };
    await nuxt.render(() => vue.h('p'), el, ctx(el, 'fetch-options', { nuxt: { fetch } }));
    const query = { x: 1, y: undefined };
    expect(await app.$fetch<string>('/a', { baseURL: '/v1/', query })).toBe('with a query');
    const api = app.$fetch.create({ baseURL: '/v1' });
    expect(await api('a')).toBe('plain');
    expect(await api('https://o.test/a')).toBe('other');
    expect(await api.raw('a', { params: query })).toMatchObject({
      _data: 'with a query',
      ok: true,
    });
    expect(api.create({ query })).toBeFunction();
  });

  test('$fetch, useAsyncData, useNuxtData, refresh and clear', async () => {
    await show(
      () => null,
      {
        fetch: { '/api/a': { n: 1 }, '/api/b?x=1': 'exact' },
      },
      'story--data',
    );
    expect(await app.$fetch('/api/a?ignored=1')).toEqual({ n: 1 });
    expect(await app.$fetch('/api/b?x=1')).toBe('exact');
    await expect(app.$fetch('/api/missing')).rejects.toThrow('no mocked response for /api/missing');

    const keyed = await app.useAsyncData('a', () => app.$fetch<{ n: number }>('/api/a'), {
      transform: (v) => ({ n: v.n + 1 }),
    });
    expect(keyed.data.value).toEqual({ n: 2 });
    expect(keyed.status.value).toBe('success');
    expect(app.useNuxtData('a').data.value).toEqual({ n: 2 });
    await keyed.refresh();
    keyed.clear();
    expect(keyed.status.value).toBe('idle');

    const failing = await app.useLazyAsyncData(() => app.$fetch('/api/missing'));
    expect(failing.status.value).toBe('error');
    expect(failing.error.value?.message).toContain('no mocked response');
    // oxlint-disable-next-line prefer-promise-reject-errors -- Error 以外で reject されたときの扱いを試す
    const throwsText = await app.useAsyncData(() => Promise.reject('plain'));
    expect(throwsText.error.value?.message).toBe('plain');
    const noHandler = await app.useAsyncData('none');
    expect(noHandler.data.value).toBeUndefined();
    const withDefault = app.useAsyncData('d', async () => undefined, { default: () => 'fallback' });
    expect(withDefault.data.value).toBe('fallback');
    await withDefault;

    const lazy = await app.useLazyFetch(() => '/api/a', { query: {} });
    expect(lazy.data.value).toEqual({ n: 1 });
    await app.refreshNuxtData('a');
    app.clearNuxtData();
    expect(actions()).toContain('nuxt.$fetch');
  });
});

describe('#app route, navigation and state', () => {
  test('route from parameters.nuxt.route; navigateTo goes to the router spies', async () => {
    await show(
      () => null,
      {
        route: {
          path: '/products/1',
          name: 'product',
          query: { tab: 'info', tags: ['a', 1] },
          params: { id: 1 },
          hash: '#top',
          meta: { auth: true },
        },
      },
      'story--route',
    );
    const route = app.useRoute();
    expect(route).toMatchObject({
      path: '/products/1',
      fullPath: '/products/1?tab=info&tags=a&tags=1#top',
      name: 'product',
      params: { id: '1' },
      meta: { auth: true },
    });
    expect(app.useRequestURL().href).toBe(
      'http://localhost:6006/products/1?tab=info&tags=a&tags=1#top',
    );
    const router = app.useRouter();
    expect(app.getRouter()).toBe(router);
    await app.navigateTo('/a');
    await app.navigateTo({ path: '/b', query: { q: 1 }, hash: '#h' }, { replace: true });
    await app.navigateTo({ name: 'home' });
    expect(router.push.mock.calls.map((c) => c[0])).toEqual(['/a', { name: 'home' }]);
    expect(router.replace.mock.calls).toEqual([[{ path: '/b', query: { q: 1 }, hash: '#h' }]]);
    expect(router.resolve({ name: 'home' })).toEqual({ href: '{home}', path: '{home}' });
    expect(router.resolve({})).toEqual({ href: '', path: '' });
    router.back();
    router.forward();
    router.go(-1);
    [router.beforeEach, router.afterEach, router.beforeResolve, router.onError].forEach((hook) => {
      hook()();
    });
    await router.isReady();
    expect(router.getRoutes()).toEqual([]);
    expect(router.hasRoute()).toBe(false);
    expect(router.currentRoute.value).toBe(route);
    expect(app.abortNavigation()).toBe(false);
    expect(actions()).toContain('nuxt.navigateTo');

    // Another story: the route goes back to its defaults
    await show(() => null, {}, 'story--plain');
    expect(app.useRoute().fullPath).toBe('/');
  });

  test('useState, cookies, config, head, errors and the rest of #app', async () => {
    await show(
      () => null,
      {
        state: { counter: 5 },
        cookies: { theme: 'dark' },
        runtimeConfig: { apiBase: '/api', public: { site: 'x' } },
        appConfig: { brand: 'acme' },
      },
      'story--state',
    );
    expect(app.useState('counter', () => 0).value).toBe(5);
    const fresh = app.useState('fresh', () => 'init');
    expect(app.useState('fresh')).toBe(fresh);
    app.clearNuxtState('fresh');
    expect(app.useState('fresh', () => 'again').value).toBe('again');
    app.clearNuxtState(['fresh']);
    app.clearNuxtState();
    expect(app.useCookie('theme').value).toBe('dark');
    expect(app.useCookie('missing', { default: () => 'none' }).value).toBe('none');
    expect(app.useRuntimeConfig()).toMatchObject({
      apiBase: '/api',
      public: { site: 'x' },
      app: { baseURL: '/' },
    });
    expect(app.useAppConfig()).toEqual({ brand: 'acme' });

    app.useHead({ title: 'Head title' });
    expect(document.title).toBe('Head title');
    app.useHeadSafe({ meta: [] });
    app.useSeoMeta({ title: 'SEO title' });
    expect(document.title).toBe('SEO title');
    app.useServerSeoMeta({ description: 'd' });
    app.definePageMeta({ layout: 'x' });
    const middleware = (): void => undefined;
    expect(app.defineNuxtRouteMiddleware(middleware)).toBe(middleware);
    expect(app.defineNuxtPlugin(middleware)).toBe(middleware);

    expect(app.createError('plain')).toMatchObject({ message: 'plain', statusCode: 500 });
    expect(app.createError({ statusCode: 404, statusMessage: 'Not Found' })).toMatchObject({
      message: 'Not Found',
      statusCode: 404,
    });
    expect(app.createError({}).message).toBe('Error');
    app.showError({ statusCode: 403, message: 'nope' });
    expect(app.useError().value?.statusCode).toBe(403);
    await app.clearError();
    expect(app.useError().value).toBeUndefined();
    app.showError('again');
    await app.clearError({ redirect: '/home' });
    expect(app.getRouter().push.mock.calls.at(-1)?.[0]).toBe('/home');

    expect(app.useRequestHeaders()).toEqual({});
    app.useRequestEvent();
    let ready = false;
    app.onNuxtReady(() => {
      ready = true;
    });
    let once = 0;
    await app.callOnce(() => {
      once += 1;
    });
    await app.callOnce('key', () => {
      once += 1;
    });
    await app.callOnce('key');
    expect([ready, once]).toEqual([true, 2]);
    const nuxtApp = app.useNuxtApp();
    nuxtApp.hook();
    await nuxtApp.callHook();
    nuxtApp.provide();
    expect(nuxtApp.$config.public).toEqual({ site: 'x' });
    app.prerenderRoutes();
    expect(actions()).toContain('nuxt.showError');
  });
});

describe('#components', () => {
  test('NuxtLink, ClientOnly, NuxtImg, NuxtPage and the empty ones', async () => {
    const c = await import('../../../src/compile/frameworks/nuxt/mocks/components');
    const el = await show(
      () =>
        vue.h('div', [
          vue.h(c.NuxtLink, { to: '/products', id: 'active' }, () => 'products'),
          vue.h(c.NuxtLink, { to: '/products/1', id: 'exact', replace: true }, () => 'exact'),
          vue.h(c.NuxtLink, { href: { path: '/about' }, id: 'other' }, () => 'about'),
          vue.h(c.NuxtLink, { to: 'https://nuxt.com', id: 'ext' }, () => 'ext'),
          vue.h(c.NuxtLink, { id: 'home' }),
          vue.h(
            c.NuxtLink,
            { to: '/custom', custom: true },
            {
              default: ({
                href,
                navigate,
                isActive,
              }: {
                href: string;
                navigate: () => void;
                isActive: boolean;
              }) =>
                vue.h('button', {
                  id: 'custom',
                  'data-href': href,
                  'data-active': String(isActive),
                  onClick: () => navigate(),
                }),
            },
          ),
          vue.h(c.NuxtLink, { to: '/x', custom: true }),
          vue.h(c.ClientOnly, () => vue.h('i', 'client')),
          vue.h(c.DevOnly),
          vue.h(c.NuxtImg, { src: 'data:,', width: 10, alt: 'img' }),
          vue.h(c.NuxtPicture, { src: 'data:,' }),
          vue.h(c.NuxtPage, () => vue.h('i', 'page')),
          vue.h(c.NuxtPage),
          vue.h(c.NuxtLayout),
          vue.h(c.NuxtLoadingIndicator),
          vue.h(c.NuxtRouteAnnouncer),
        ]),
      { route: { path: '/products/1' } },
      'story--components',
    );
    const link = (id: string): HTMLElement => el.querySelector(`#${id}`) as HTMLElement;
    expect(link('active').className).toBe('router-link-active');
    expect(link('exact').getAttribute('aria-current')).toBe('page');
    expect(link('other').className).toBe('');
    expect(link('ext').getAttribute('rel')).toBe('noopener noreferrer');
    expect(link('home').getAttribute('href')).toBe('/');
    expect(link('custom').dataset['href']).toBe('/custom');
    const router = app.getRouter();
    const before = router.push.mock.calls.length;
    link('active').click();
    link('exact').click();
    link('ext').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    link('other').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true }),
    );
    link('other').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
    );
    link('other').dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: true }),
    );
    link('custom').click();
    expect(router.push.mock.calls.slice(before).map((call) => call[0])).toEqual([
      '/products',
      '/custom',
    ]);
    expect(router.replace.mock.calls.at(-1)?.[0]).toBe('/products/1');
    expect(el.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(el.querySelector('[data-nuxt-page]')).not.toBeNull();
    expect(el.textContent).toContain('client');
    expect(el.textContent).toContain('page');
  });
});
