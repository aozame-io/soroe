/* oxlint-disable no-underscore-dangle -- Nuxt の API の名前（`_appConfig` など） */
/**
 * Stories in a Nuxt app of the project (src/compile/frameworks/nuxt/app/): what goes into the app from
 * `nuxt.config` and `parameters.nuxt`, and what is taken away again. Nuxt's own modules are
 * stand-ins that record the calls; the real ones are checked by scripts/projects/nuxtProject.ts.
 */
import { beforeAll, expect, mock, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as VueModule from 'vue';

// oxlint-disable-next-line import/no-namespace -- 同上
import type * as NuxtAppModule from '../../../src/compile/frameworks/nuxt/app/nuxtApp';
// oxlint-disable-next-line import/no-namespace -- 同上
import type * as AppRenderer from '../../../src/compile/frameworks/nuxt/app/renderer';
import type { Parameters, RenderResult, StoryContext } from '../../../src/shared/types';
import { fakeWindow, setupDom, waitFor } from '../../support/dom';

setupDom('', { navigation: { disableMainFrameNavigation: true } });

type Payload = { path: string; config: Record<string, unknown>; state: Record<string, unknown> };
type FakeNuxt = {
  _id: string;
  _appConfig: Record<string, unknown>;
  isHydrating: boolean;
  payload: Payload;
  stopped: boolean;
  called: string[];
  $router: { push: (to: string) => unknown; currentRoute: { value: Record<string, unknown> } };
};

const created: FakeNuxt[] = [];
const contexts = new Map<string, unknown>();
const ran: string[] = [];
const heads: unknown[] = [];
/** What the next app's plugin waits for. */
let gate: Promise<unknown> = Promise.resolve();

const createNuxtApp = (options: { id: string; payload: Payload }): FakeNuxt => {
  const nuxt = {
    _id: options.id,
    _appConfig: {},
    _route: { sync: () => nuxt.called.push('route.sync') },
    _scope: {
      stop: () => {
        nuxt.stopped = true;
      },
    },
    isHydrating: true,
    payload: options.payload,
    stopped: false,
    called: [] as string[],
    hooks: {
      callHook: (name: string): Promise<void> => {
        nuxt.called.push(name);
        return Promise.resolve();
      },
    },
    runWithContext: <T>(fn: () => T): T => fn(),
    $router: {
      push: (_to: string): unknown => 'the real router',
      currentRoute: { value: { name: 'from-pages', params: { a: '1' }, meta: { m: 1 } } },
    },
  };
  created.push(nuxt);
  return nuxt;
};

const parent = fakeWindow();
const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

let vue: typeof VueModule;
let renderer: typeof AppRenderer;
let nuxtApp: typeof NuxtAppModule;

beforeAll(async () => {
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
  await mock.module('#app/nuxt', () => ({
    createNuxtApp,
    applyPlugins: async (_nuxt: unknown, plugins: { name: string }[]) => {
      await gate;
      ran.push(...plugins.map((p) => p.name));
    },
    getNuxtAppCtx: (id: string) => ({
      set: (nuxt: unknown) => contexts.set(id, nuxt),
      unset: () => contexts.delete(id),
      tryUse: () => contexts.get(id),
    }),
  }));
  await mock.module('#app/components/injections', () => ({ PageRouteSymbol: Symbol('route') }));
  await mock.module('#app/composables/head', () => ({
    useHead: (head: unknown) => heads.push(head),
  }));
  await mock.module('#build/css', () => ({}));
  await mock.module('#build/app.config.mjs', () => ({
    default: { theme: { color: 'green', radius: 4 } },
  }));
  await mock.module('#build/plugins', () => ({
    default: [{ name: 'pinia' }, { name: 'analytics', env: { storybook: false } }],
  }));
  await mock.module('#build/soroe', () => ({
    catalog: {
      runtimeConfig: { public: { api: 'https://api.test', key: 'k' }, app: { baseURL: '/' } },
      head: { htmlAttrs: { lang: 'ja' } },
    },
  }));
  vue = await import('vue');
  renderer = await import('../../../src/compile/frameworks/nuxt/app/renderer');
  nuxtApp = await import('../../../src/compile/frameworks/nuxt/app/nuxtApp');
});

function story(id: string, own?: unknown): { el: HTMLElement; context: StoryContext } {
  const el = document.createElement('div');
  document.body.append(el);
  const parameters: Parameters = own === undefined ? {} : { nuxt: own };
  return { el, context: { canvasElement: el, id, parameters } as unknown as StoryContext };
}
const text = (value: string) => (): RenderResult => vue.h('p', null, value);
const last = (): FakeNuxt => {
  const nuxt = created.at(-1);
  if (nuxt === undefined) throw new Error('no app');
  return nuxt;
};

test('the story runs in a Nuxt app with nuxt.config, app.config and parameters.nuxt', async () => {
  const { el, context } = story('a', {
    route: { path: '/shop/2', query: { tag: ['x', 'y'] }, hash: '#top', params: { id: '2' } },
    runtimeConfig: { public: { key: 'story' } },
    appConfig: { theme: { color: 'red' }, extra: true },
    state: { count: 3 },
  });
  await renderer.render(text('hello'), el, context);
  expect(el.innerHTML).toContain('<p>hello</p>');

  const nuxt = last();
  expect(nuxt.payload.path).toBe('/shop/2?tag=x&tag=y#top');
  expect(nuxt.payload.config).toEqual({
    public: { api: 'https://api.test', key: 'story' },
    app: { baseURL: '/' },
  });
  expect(nuxt.payload.state).toEqual({ $scount: 3 });
  expect(nuxt._appConfig).toEqual({ theme: { color: 'red', radius: 4 }, extra: true });
  expect(nuxt.$router.currentRoute.value).toEqual({
    name: 'from-pages',
    params: { a: '1', id: '2' },
    meta: { m: 1 },
  });
  // a plugin with `env.storybook: false` stays out
  expect(ran).toEqual(['pinia']);
  expect(heads).toEqual([{ htmlAttrs: { lang: 'ja' } }]);
  expect(nuxt.called).toEqual([
    'app:created',
    'route.sync',
    'app:beforeMount',
    'app:mounted',
    'app:suspense:resolve',
  ]);
  expect(nuxt.isHydrating).toBe(false);
  expect(contexts.get('nuxt-app')).toBe(nuxt);

  // the story stays where it is
  await nuxt.$router.push('/elsewhere');
  expect(actions()).toContain('nuxtRouter.push');

  renderer.unmount(el);
  expect(el.innerHTML).toBe('');
  expect(nuxt.stopped).toBe(true);
  expect(contexts.has('nuxt-app')).toBe(false);
});

test('without parameters, the app is at / with the values of the project', async () => {
  const { el, context } = story('b');
  await renderer.render(text('plain'), el, context);
  expect(last().payload.path).toBe('/?');
  expect(last()._appConfig).toEqual({ theme: { color: 'green', radius: 4 } });
  renderer.unmount(el);
});

test('links to other sites are logged, not followed', async () => {
  const { el, context } = story('c');
  await renderer.render(
    () =>
      vue.h('div', [
        vue.h('a', { class: 'out', href: 'https://other.test/' }, 'out'),
        vue.h('a', { class: 'window', href: 'https://other.test/', target: '_blank' }, 'window'),
        vue.h('a', { class: 'mail', href: 'mailto:a@b.test' }, 'mail'),
        vue.h('b', 'text'),
      ]),
    el,
    context,
  );
  const stopped = (selector: string): boolean => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    let prevented = false;
    // Checked and then cancelled, so that happy-dom does not follow the link itself
    const check = (e: Event): void => {
      prevented = e.defaultPrevented;
      e.preventDefault();
    };
    document.addEventListener('click', check, { once: true });
    el.querySelector(selector)?.dispatchEvent(event);
    return prevented;
  };
  parent.posted.length = 0;
  expect(stopped('.out')).toBe(true);
  expect(actions()).toContain('nuxt.navigateTo');
  expect(stopped('.window')).toBe(false);
  expect(stopped('.mail')).toBe(false);
  expect(stopped('b')).toBe(false);
  renderer.unmount(el);
});

test('apps start one after another, and one left while it starts is not mounted', async () => {
  let open: () => void = () => undefined;
  gate = new Promise<void>((resolve) => {
    open = resolve;
  });
  const before = created.length;
  const first = story('d');
  const second = story('e');
  const firstRender = renderer.render(text('first'), first.el, first.context);
  const secondRender = renderer.render(text('second'), second.el, second.context);
  await waitFor(() => created.length === before + 1);
  await Bun.sleep(5);
  expect(created).toHaveLength(before + 1);

  renderer.unmount(first.el);
  open();
  await Promise.all([firstRender, secondRender]);
  expect(first.el.innerHTML).toBe('');
  expect(created.at(before)?.stopped).toBe(true);
  expect(second.el.innerHTML).toContain('second');
  renderer.unmount(second.el);
});

test('a plugin that throws fails the story, and the next story still starts', async () => {
  gate = Promise.reject(new Error('plugin needs a server'));
  const { el, context } = story('f');
  let message = '';
  try {
    await renderer.render(text('never'), el, context);
  } catch (error) {
    message = String(error);
  }
  expect(message).toContain('plugin needs a server');
  gate = Promise.resolve();
  await renderer.render(text('again'), el, context);
  expect(el.innerHTML).toContain('again');
  renderer.unmount(el);
});

test('merged() copies objects and replaces everything else', () => {
  const base = { a: { b: 1, c: [1] }, d: { e: 1 } };
  const out = nuxtApp.merged(base, { a: { b: 2 }, d: 'text', f: { g: 1 } });
  expect(out).toEqual({ a: { b: 2, c: [1] }, d: 'text', f: { g: 1 } });
  expect(base).toEqual({ a: { b: 1, c: [1] }, d: { e: 1 } });
});

test("the router's history is kept in memory", async () => {
  await mock.module('vue-router', () => ({
    createMemoryHistory: (base: string) => ({ memory: base }),
  }));
  const options = await import('../../../src/compile/frameworks/nuxt/app/routerOptions');
  expect(options.default.history('/base/')).toEqual({ memory: '/base/' });
});
