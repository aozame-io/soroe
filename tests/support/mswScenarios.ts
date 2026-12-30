/**
 * The bundled msw addon answers stories' requests as msw-storybook-addon does: the same scenarios run
 * on both, intercepting `fetch` instead of using a Service Worker. Run once per MSW version, each in its
 * own file, because `msw/browser` and `msw` are replaced for the whole file.
 */
import { describe, expect, mock, test } from 'bun:test';

import { type AnyHandler, http, HttpResponse } from 'msw';

import type { LoaderFunction, Preview } from '../../src/shared/types';
import { runBeforeEach } from '../../src/story/run/beforeHooks';
import { prepareStory } from '../../src/story/run/compose';
import { definePreview } from '../../src/story/run/csfFactories';
import { createContext, withLoaders } from '../../src/story/run/storyContext';

const ENDPOINT = 'http://api.test/user';
type StartOptions = {
  onUnhandledRequest?: unknown;
  onUnhandledFrame?: unknown;
  serviceWorker?: { url: string };
};
const started: StartOptions[] = [];
/** So many starts after the first get no answer: a worker that is on its way out. */
let unanswered = 0;
/** The addon looks at whether a worker answers for this page; here one does, unless a test says otherwise. */
const serviceWorker: { controller: object | null; registered: string | undefined } & object = {
  controller: {},
  registered: undefined,
};
Object.assign(serviceWorker, {
  getRegistration: () =>
    Promise.resolve(
      serviceWorker.registered === undefined
        ? undefined
        : { active: { scriptURL: serviceWorker.registered } },
    ),
});
Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: serviceWorker });
/** The lock that all canvases share: one after another. */
let lock: Promise<unknown> = Promise.resolve();
Object.defineProperty(navigator, 'locks', {
  configurable: true,
  value: {
    request: async (_name: string, held: () => Promise<unknown>) => {
      const before = lock;
      const mine = (async () => {
        await before;
        return held();
      })();
      lock = mine;
      return mine;
    },
  },
});

const says = (name: string): AnyHandler => http.get(ENDPOINT, () => HttpResponse.json({ name }));

/** Loaders and beforeEach, as before a render; then what the story's `fetch` gets; then the cleanup. */
async function run(preview: Preview, story: Record<string, unknown>): Promise<string> {
  const prepared = prepareStory('Story', { ...story, render: () => '' }, { title: 'A' }, preview);
  const context = await withLoaders(
    prepared,
    createContext(prepared, {}, {}, undefined as unknown as HTMLElement),
  );
  const cleanup = await runBeforeEach(prepared, context);
  try {
    const res = await fetch(ENDPOINT);
    const body = (await res.json()) as { name: string };
    return body.name;
  } catch {
    return 'not mocked';
  } finally {
    await cleanup();
  }
}

/** `start` begins answering requests (until `stop()`), and gives what stories get as `msw`. */
export async function testMswAddon(
  start: (handlers: AnyHandler[]) => Promise<{ stop: () => void }>,
): Promise<void> {
  // A page has one Service Worker, so every `setupWorker()` answers through the same instance here
  const shared = await start([]);
  await mock.module('msw/browser', () => ({
    setupWorker: () =>
      Object.assign(shared, {
        start: (options: StartOptions) => {
          started.push(options);
          if (unanswered === 0 || started.length === 1) return Promise.resolve(undefined);
          unanswered -= 1;
          return new Promise<undefined>(() => {});
        },
      }),
  }));

  const bundled = {
    csf3: await import('../../src/ui/addons/msw/csf3'),
    preview: await import('../../src/ui/addons/msw/preview'),
  };
  const original = {
    csf3: await import('msw-storybook-addon/csf3'),
    preview: await import('msw-storybook-addon/preview'),
  };

  describe.each([
    ['bundled', bundled],
    ['msw-storybook-addon', original],
  ] as const)('%s', (_name, addon) => {
    const loaders: LoaderFunction[] = [addon.csf3.mswLoader()];

    test('mswLoader: every form of parameters.msw, and none left over for the next story', async () => {
      const preview: Preview = { loaders };
      const story = (msw: unknown): Record<string, unknown> => ({ parameters: { msw } });
      expect(await run(preview, story([says('list')]))).toBe('list');
      expect(await run(preview, story({ handlers: [says('handlers')] }))).toBe('handlers');
      expect(await run(preview, story({ handlers: { a: says('one'), b: null } }))).toBe('one');
      expect(await run(preview, story({ handlers: { a: [says('group')] } }))).toBe('group');
      expect(await run(preview, story({}))).toBe('not mocked');
      expect(await run(preview, {})).toBe('not mocked');
    });

    const use = {
      beforeEach: ({ msw }: { msw: { use: (...h: AnyHandler[]) => void } }) => {
        msw.use(says('beforeEach'));
      },
    };

    test('the preview entry gives beforeEach({ msw }), and drops the handlers after the story', async () => {
      const preview = addon.preview.default as Preview;
      expect(await run(preview, use)).toBe('beforeEach');
      expect(await run(preview, {})).toBe('not mocked');
    });

    test('both together (the addon listed, and mswLoader in the preview file)', async () => {
      const annotations = addon.preview.default as Preview;
      const preview: Preview = { ...annotations, loaders };
      expect(await run(preview, { ...use, parameters: { msw: [says('parameters')] } })).toBe(
        'beforeEach',
      );
      expect(await run(preview, { parameters: { msw: [says('parameters')] } })).toBe('parameters');
    });
  });

  test('addonMsw(setup) in definePreview uses the given instance', async () => {
    const { default: addonMsw } = await import('../../src/ui/addons/msw/index');
    shared.stop();
    const mine = await start([says('mine')]);
    const preview = definePreview({ addons: [addonMsw(() => mine as never)] }).composed;
    expect(await run(preview, {})).toBe('mine');
  });

  test("unhandled requests are reported (MSW 2 and 3), except assets and the catalog's own", async () => {
    started.length = 0;
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    await defaultSetup();
    const [options] = started;
    const paths = ['api/user', 'iframe.html', 'Button.stories.tsx', 'logo.png'];
    const warned: string[] = [];
    paths.forEach((path) => {
      const request = new Request(`http://localhost/${path}`);
      const warn = (): number => warned.push(path);
      Reflect.apply(options?.onUnhandledRequest as () => void, undefined, [
        request,
        { warning: warn },
      ]);
      Reflect.apply(options?.onUnhandledFrame as () => void, undefined, [
        { frame: { data: { request } }, defaults: { warn } },
      ]);
    });
    expect(warned).toEqual(['api/user', 'api/user']);
  });

  test('the worker is the one next to the preview page (sub-paths), and at the root elsewhere', async () => {
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    const before = Object.getOwnPropertyDescriptor(globalThis, 'location');
    started.length = 0;
    try {
      // oxlint-disable-next-line no-restricted-syntax -- `location` を 1 つずつ差し替えて見る
      for (const pathname of ['/iframe.html', '/ui/iframe.html', '/ui/iframe', '/vitest/a.html']) {
        Object.defineProperty(globalThis, 'location', { value: { pathname }, configurable: true });
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await defaultSetup();
      }
    } finally {
      if (before === undefined) Reflect.deleteProperty(globalThis, 'location');
      else Object.defineProperty(globalThis, 'location', before);
    }
    const next = './mockServiceWorker.js';
    expect(started.map((options) => options.serviceWorker?.url)).toEqual([
      next,
      next,
      next,
      '/mockServiceWorker.js',
    ]);
  });

  test('a page that got the worker of the page before it, which left, starts a new one', async () => {
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    const urls = (): (string | undefined)[] => started.map((o) => o.serviceWorker?.url);
    started.length = 0;
    await defaultSetup();
    expect(urls()).toEqual(['/mockServiceWorker.js']);
    started.length = 0;
    serviceWorker.controller = null;
    const { stop } = shared;
    const order: string[] = [];
    shared.stop = () => {
      order.push(`stopped after ${String(started.length)}`);
    };
    try {
      await defaultSetup();
    } finally {
      serviceWorker.controller = {};
      shared.stop = stop;
    }
    expect(order).toEqual(['stopped after 1']);
    // Another address: the browser gives the old worker back for the same one
    expect(urls()).toEqual(['/mockServiceWorker.js', '/mockServiceWorker.js?new']);
    expect(started[1]?.onUnhandledFrame).toBe(started[0]?.onUnhandledFrame);
  });

  test('a page takes the worker that another canvas has registered, whichever address it has', async () => {
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    const before = Object.getOwnPropertyDescriptor(globalThis, 'location');
    const at = 'http://localhost:6006/ui';
    const startedAt = async (registered: string): Promise<(string | undefined)[]> => {
      started.length = 0;
      serviceWorker.registered = registered;
      await defaultSetup();
      return started.map((o) => o.serviceWorker?.url);
    };
    Object.defineProperty(globalThis, 'location', {
      value: new URL(`${at}/iframe.html?id=a--b`),
      configurable: true,
    });
    try {
      const renewed = `${at}/mockServiceWorker.js?new`;
      expect(await startedAt(renewed)).toEqual([renewed]);
      // Reloaded past the worker: another canvas may use it, so it is not replaced
      serviceWorker.controller = null;
      expect(await startedAt(renewed)).toEqual([renewed]);
      serviceWorker.controller = {};
      // Not MSW's: the site's own worker
      expect(await startedAt(`${at}/sw.js`)).toEqual(['./mockServiceWorker.js']);
    } finally {
      serviceWorker.controller = {};
      serviceWorker.registered = undefined;
      if (before === undefined) Reflect.deleteProperty(globalThis, 'location');
      else Object.defineProperty(globalThis, 'location', before);
    }
  });

  test('a start that gets no answer is given up, and a worker at an unused address is started', async () => {
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    started.length = 0;
    unanswered = 2;
    serviceWorker.controller = null;
    let stops = 0;
    const { stop } = shared;
    shared.stop = () => {
      stops += 1;
    };
    try {
      await defaultSetup();
    } finally {
      unanswered = 0;
      serviceWorker.controller = {};
      shared.stop = stop;
    }
    const urls = started.map((o) => o.serviceWorker?.url ?? '');
    expect(urls.slice(0, 2)).toEqual(['/mockServiceWorker.js', '/mockServiceWorker.js?new']);
    expect(urls.slice(2).every((url) => /^\/mockServiceWorker\.js\?new\d+$/u.test(url))).toBe(true);
    expect(new Set(urls).size).toBe(4);
    expect(stops).toBe(3);
  });

  test('two that start at once take turns', async () => {
    const { defaultSetup } = await import('../../src/ui/addons/msw/annotations');
    started.length = 0;
    serviceWorker.controller = null;
    const { stop } = shared;
    // The first gets a new worker, which takes over the second page too
    shared.stop = () => {
      serviceWorker.controller = {};
    };
    try {
      await Promise.all([defaultSetup(), defaultSetup()]);
    } finally {
      serviceWorker.controller = {};
      shared.stop = stop;
    }
    const plain = '/mockServiceWorker.js';
    expect(started.map((o) => o.serviceWorker?.url)).toEqual([plain, `${plain}?new`, plain]);
  });
}
