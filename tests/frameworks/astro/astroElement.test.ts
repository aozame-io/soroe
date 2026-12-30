/**
 * The Astro adapter in the browser (happy-dom): `<soroe-astro>` fetching server-rendered HTML,
 * and the renderers that combine it with React / Preact / Vue / vanilla islands.
 */
import { afterAll, beforeAll, describe, expect, mock, test } from 'bun:test';
import { join } from 'node:path';

import type { AstroElement as AstroElementClass } from '../../../src/compile/frameworks/astro/element';
import type { AstroStub } from '../../../src/compile/frameworks/astro/key';
import type { StoryContext } from '../../../src/shared/types';
import { flush, setupDom, urlOf } from '../../support/dom';

setupDom();

const stub = (id: string, name = 'Card'): AstroStub => ({ __soroeAstro: true, id, name });
const ctx = (el: HTMLElement): StoryContext =>
  ({ canvasElement: el, id: 'astro--card', parameters: {} }) as StoryContext;

/** `element.ts` loaded under another name (`?query`), which Bun treats as a separate module. */
type ElementModule = { AstroElement: typeof AstroElementClass };

const ELEMENT = '../../../src/compile/frameworks/astro/element.ts';
const elementCopy = async (name: string): Promise<ElementModule> =>
  (await import(`${ELEMENT}?${name}`)) as ElementModule;

type Route = (url: string, init?: RequestInit) => Response | Promise<Response>;
let route: Route = () => new Response('', { status: 404 });
const requests: { url: string; body?: unknown }[] = [];
const originalFetch = globalThis.fetch;

beforeAll(() => {
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
      const url = urlOf(input);
      requests.push({ url, body: init?.body });
      return route(url, init);
    },
    { preconnect: () => undefined },
  );
});
afterAll(() => {
  globalThis.fetch = originalFetch;
});

/** The dev server's render endpoint: echoes the props it was given. */
const devServer: Route = (url, init) => {
  if (url.endsWith('/index.json')) return new Response('', { status: 404 });
  const body = typeof init?.body === 'string' ? init.body : '{}';
  const req = JSON.parse(body) as { id: string; props: Record<string, unknown> };
  if (req.props['fail'] === true) return new Response('component threw', { status: 500 });
  if (req.props['odd'] === true) return Response.json({ nope: 1 });
  return Response.json({
    html: `<p>${req.id} ${JSON.stringify(req.props)}</p>`,
    css: ['p{color:red}'],
  });
};

describe('<soroe-astro> under the dev server', () => {
  test('component and props set one after the other make one request', async () => {
    route = devServer;
    const { AstroElement } = await elementCopy('one-request');
    customElements.define('soroe-astro-once', class extends AstroElement {});
    const el = document.createElement('soroe-astro-once') as AstroElementClass;
    requests.length = 0;
    el.component = stub('once');
    el.props = { a: 1 };
    await el.ready;
    expect(el.innerHTML).toContain('once {"a":1}');
    expect(requests.filter(({ body }) => body !== undefined)).toHaveLength(1);
  });

  test('after a save of an .astro file the same request is made again', async () => {
    route = devServer;
    const { AstroElement } = await elementCopy('saved');
    const { SAVES } = await import('../../../src/compile/frameworks/astro/key');
    customElements.define('soroe-astro-saved', class extends AstroElement {});
    const el = document.createElement('soroe-astro-saved') as AstroElementClass;
    const card = stub('saved');
    const posts = (): number => requests.filter(({ body }) => body !== undefined).length;
    requests.length = 0;
    el.component = card;
    await el.ready;
    // The story drawn again with nothing new: no request
    el.component = card;
    await el.ready;
    expect(posts()).toBe(1);
    // The stand-in of a saved file (this one, or one inside it) runs again and counts
    const count: unknown = Reflect.get(globalThis, Symbol.for(SAVES));
    Reflect.set(globalThis, Symbol.for(SAVES), (typeof count === 'number' ? count : 0) + 1);
    el.component = card;
    await el.ready;
    expect(posts()).toBe(2);
  });

  test('renders on demand, applies CSS once, reports errors', async () => {
    route = devServer;
    const { render, unmount, defaultRender, sourceSnippet } =
      await import('../../../src/compile/frameworks/astro/renderers/vanilla');
    const el = document.createElement('div');
    document.body.append(el);
    await render(() => defaultRender?.(stub('src/Card.astro'), { title: 'Hi' }), el, ctx(el));
    expect(el.textContent).toBe('src/Card.astro {"title":"Hi"}');
    expect(document.head.querySelectorAll('style[data-soroe-astro-style]')).toHaveLength(1);
    const astro = el.querySelector('soroe-astro') as HTMLElement & {
      props: Record<string, unknown>;
      component: AstroStub | undefined;
      ready: Promise<void>;
    };
    expect(astro.component?.id).toBe('src/Card.astro');
    expect(astro.props).toEqual({ title: 'Hi' });
    // Same props again: no new request.
    const count = requests.length;
    astro.props = { title: 'Hi' };
    expect(requests.length).toBe(count);
    // Two changes in a row: only the last one lands.
    astro.props = { title: 'first' };
    astro.props = { title: 'second' };
    await astro.ready;
    await flush();
    expect(el.textContent).toContain('second');

    astro.props = { fail: true };
    await expect(astro.ready).rejects.toThrow('astro: render failed (500)\ncomponent threw');
    astro.props = { odd: true };
    await expect(astro.ready).rejects.toThrow('unexpected response');
    unmount(el);

    const bare = document.createElement('soroe-astro') as typeof astro;
    bare.props = { ignored: true };
    expect(bare.component).toBeUndefined();

    expect(
      sourceSnippet?.(stub('x', 'Card'), { title: 'Hi', n: 1, on: () => 1, slots: {} }, 'S'),
    ).toBe('<Card title="Hi" n={1} />');
    expect(sourceSnippet?.(stub('x', 'Empty'), {}, 'S')).toBe('<Empty />');
    expect(sourceSnippet?.(() => document.createElement('p'), {}, 'S')).toBeUndefined();
  });
});

describe('<soroe-astro> in a static build', () => {
  test('only prerendered keys are shown; others explain why', async () => {
    // A second copy of the module: its manifest cache starts empty.
    const { AstroElement } = await elementCopy('static');
    const { requestKey, toRequest } = await import('../../../src/compile/frameworks/astro/key');
    customElements.define('soroe-astro-static', AstroElement);
    const key = requestKey(toRequest('src/Card.astro', { title: 'Hi' }));
    route = (url) => {
      if (url === './astro/index.json') return Response.json([key, 42]);
      if (url === `./astro/${key}.json`) return Response.json({ html: '<b>static</b>', css: [] });
      return new Response('', { status: 404 });
    };
    const el = document.createElement('soroe-astro-static') as InstanceType<typeof AstroElement>;
    document.body.append(el);
    // Props first: a component without them would ask for a key that was not prerendered.
    el.props = { title: 'Hi' };
    el.component = stub('src/Card.astro');
    await el.ready;
    expect(el.innerHTML).toBe('<b>static</b>');
    el.props = { title: 'changed' };
    await expect(el.ready).rejects.toThrow("a static build only has each story's initial args");
  });

  test('stories that the build could not read are named', async () => {
    const { AstroElement } = await elementCopy('unread');
    customElements.define('soroe-astro-unread', AstroElement);
    route = (url) => {
      if (url === './astro/index.json') return Response.json([]);
      if (url === './astro/unread.json')
        return Response.json(['src/Post.stories.ts: "astro:content" needs the whole Astro site']);
      return new Response('', { status: 404 });
    };
    const el = document.createElement('soroe-astro-unread') as InstanceType<typeof AstroElement>;
    document.body.append(el);
    el.component = stub('src/Post.astro');
    await expect(el.ready).rejects.toThrow(
      'astro: the build could not read these stories.\nsrc/Post.stories.ts: "astro:content"',
    );
  });

  test('a story that threw while the build drew it shows that error', async () => {
    const { AstroElement } = await elementCopy('failed');
    const { requestKey, toRequest } = await import('../../../src/compile/frameworks/astro/key');
    customElements.define('soroe-astro-failed', AstroElement);
    const key = requestKey(toRequest('src/Card.astro', {}));
    route = (url) => {
      if (url === './astro/index.json') return Response.json([key]);
      if (url === `./astro/${key}.json`) return Response.json({ error: 'no such author' });
      return new Response('', { status: 404 });
    };
    const el = document.createElement('soroe-astro-failed') as InstanceType<typeof AstroElement>;
    document.body.append(el);
    el.component = stub('src/Card.astro');
    await expect(el.ready).rejects.toThrow('no such author');
  });

  test('a broken or missing manifest means the dev server', async () => {
    const cases = [
      {
        tag: 'soroe-astro-list',
        load: async () => elementCopy('not-a-list'),
        manifest: () => Response.json({ not: 'a list' }),
      },
      {
        tag: 'soroe-astro-offline',
        load: async () => elementCopy('offline'),
        manifest: (): Response => {
          throw new TypeError('offline');
        },
      },
    ];
    // oxlint-disable-next-line no-restricted-syntax -- 1 件ずつ別の読み込み（別のマニフェスト）で確かめる
    for (const { tag, load, manifest } of cases) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const { AstroElement } = await load();
      customElements.define(tag, AstroElement);
      route = (url, init) => (url.endsWith('/index.json') ? manifest() : devServer(url, init));
      const el = document.createElement(tag) as InstanceType<typeof AstroElement>;
      el.component = stub('src/A.astro');
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await el.ready;
      expect(el.textContent).toBe('src/A.astro {}');
    }
  });
});

describe('astro with framework islands', () => {
  test.each([
    ['react', () => import('../../../src/compile/frameworks/astro/renderers/react')],
    ['preact', () => import('../../../src/compile/frameworks/astro/renderers/preact')],
    ['vue', () => import('../../../src/compile/frameworks/astro/renderers/vue')],
  ] as const)('%s', async (_name, load) => {
    route = devServer;
    const renderer = await load();
    const el = document.createElement('div');
    document.body.append(el);
    await renderer.render(
      () => renderer.defaultRender?.(stub('src/B.astro'), { n: 2 }),
      el,
      ctx(el),
    );
    expect(el.textContent).toBe('src/B.astro {"n":2}');
    renderer.unmount(el);
    // Framework components still go to the island renderer.
    expect(renderer.defaultRender?.('span', {})).toBeDefined();
    expect(renderer.sourceSnippet?.('span', {}, 'S')).toBe('<span />');
  });

  test('without an island renderer, only .astro components can be the component', async () => {
    const { withAstro } = await import('../../../src/compile/frameworks/astro/renderer');
    const bare = withAstro({ render: async () => undefined, unmount: () => undefined }, () => null);
    expect(() => bare.defaultRender?.(() => null, {})).toThrow('not an .astro component');
  });
});

describe('astro:assets', () => {
  test('getImage returns the source as-is', async () => {
    // The `.astro` part is rendered by the server; the browser test only needs a stand-in.
    await mock.module(
      join(import.meta.dir, '../../../src/compile/frameworks/astro/mocks/Image.astro'),
      () => ({
        default: stub('Image.astro', 'Image'),
      }),
    );
    const assets = await import('../../../src/compile/frameworks/astro/mocks/assets');
    expect(await assets.getImage({ src: '/a.png', width: 10 })).toMatchObject({
      src: '/a.png',
      attributes: { width: 10, height: undefined },
    });
    const fromImport = await assets.getImage({ src: { src: '/b.png' } });
    expect(fromImport.src).toBe('/b.png');
    expect(assets.Image).toBe(assets.Picture);
  });
});
