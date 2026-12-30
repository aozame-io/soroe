/**
 * The bundled addons' preview halves inside the real preview runtime (happy-dom): `start()` gets
 * them in `addons`, like the generated preview entry, and the manager side is a recorded `parent`.
 */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import type { ToManager } from '../../src/shared/channel/channel';
import type { IndexEntry } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { deliver, flush, jsonFetch, setupDom, waitFor } from '../support/dom';

setupDom(`<div id="storybook-root"></div><div id="docs-root" hidden></div>
<div id="error-display" hidden><pre id="error-message"></pre><pre id="error-stack"></pre></div>`);

const story = (name: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
  id: `card--${name.toLowerCase()}`,
  title: 'Card',
  name,
  exportName: name,
  importPath: './Card.stories.ts',
  type: 'story',
  tags: [],
  ...more,
});
const entries = [
  story('Plain'),
  story('Linked'),
  story('Pseudo'),
  story('Docs', { type: 'docs' }),
  story('NoVisual'),
];

const cardStories: CsfModule = {
  default: {
    title: 'Card',
    render: () =>
      '<button class="btn" id="b">Hi</button><a data-sb-kind="Card" data-sb-story="Pseudo">to pseudo</a><span data-soroe-title="Nope">nope</span>',
  },
  Plain: {},
  Linked: {},
  Pseudo: {
    parameters: { pseudo: { focus: ['#b'], hover: '#b', active: true, focusVisible: ['#b'] } },
  },
  NoVisual: { tags: ['!visual'], parameters: { visual: { threshold: 0.5 } } },
};

let posts: ToManager[] = [];
const posted = (type: string): ToManager[] => posts.filter((m) => m.type === type);
const fromManager = (data: Record<string, unknown>): void => {
  deliver(data, globalThis.parent);
};
const setupCalls: string[] = [];

beforeAll(async () => {
  globalThis.fetch = jsonFetch({
    v: 5,
    entries: Object.fromEntries(entries.map((e) => [e.id, e])),
  });
  Object.defineProperty(globalThis, 'parent', {
    configurable: true,
    value: {
      postMessage: (msg: ToManager) => {
        posts.push(msg);
      },
    },
  });
  spyOn(console, 'error').mockImplementation(() => undefined);
  spyOn(console, 'warn').mockImplementation(() => undefined);
  const style = document.createElement('style');
  style.textContent =
    '.btn:hover { color: red } .btn:focus { outline: 1px solid } .x { color: blue }' +
    ' @media (min-width: 1px) { .btn:active { color: green } } .card { &:hover { color: teal } }';
  document.head.append(style);
  history.replaceState(null, '', '/iframe.html?id=card--plain');

  const { emit } = await import('../../src/previewApi');
  // Emitted while modules load, before the canvas connected: sent once it does.
  emit('acme/early', 1);
  const vanilla = await import('../../src/story/renderers/vanilla');
  const { start } = await import('../../src/ui/preview/runtime');
  const measure = await import('../../src/ui/addons/measure/preview');
  const pseudo = await import('../../src/ui/addons/pseudoStates/preview');
  const links = await import('../../src/ui/addons/links/preview');
  await start({
    renderer: vanilla,
    preview: { parameters: { docs: { theme: { base: 'dark' } } } },
    importers: { './Card.stories.ts': async () => cardStories },
    addons: [
      measure.default,
      pseudo.default,
      links.default,
      {
        setup: () => {
          setupCalls.push('ok');
        },
      },
      {
        setup: () => {
          throw new Error('setup broke');
        },
      },
      'not an addon',
      { parameters: { fromAddon: true } },
    ],
    features: {},
  });
  await waitFor(() => posted('storyRendered').length > 0);
});

describe('addon preview halves', () => {
  test('setup runs for each addon; a failing one is logged; early events are sent on connect', () => {
    expect(setupCalls).toEqual(['ok']);
    expect(posted('addonEvent')[0]).toMatchObject({ event: 'acme/early', args: [1] });
  });

  test('measure draws boxes around the hovered element while the global is on', async () => {
    fromManager({ type: 'setGlobals', globals: { measureEnabled: true } });
    await waitFor(
      () => document.querySelector('[data-soroe-measure]') !== null || posts.length > 3,
    );
    await flush();
    const target = document.querySelector('#b');
    document.elementFromPoint = () => target;
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 5, clientY: 5 }));
    globalThis.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(new PointerEvent('pointerleave'));
    document.elementFromPoint = () => document.body;
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
    const overlays = document.body.children.length;
    fromManager({ type: 'setGlobals', globals: { measureEnabled: false } });
    await flush(50);
    expect(document.body.children.length).toBeLessThan(overlays);
  });

  test('pseudo-states: parameters force classes and rewrite the style sheets', async () => {
    fromManager({ type: 'selectStory', id: 'card--pseudo', viewMode: 'story' });
    await waitFor(() => document.querySelector('#b')?.classList.contains('pseudo-focus') === true);
    const root = document.querySelector('#storybook-root');
    expect(root?.classList.contains('pseudo-active-all')).toBe(true);
    expect(document.querySelector('#b')?.classList.contains('pseudo-hover')).toBe(true);
    // Storybook's parameter names: focusVisible for :focus-visible
    expect(document.querySelector('#b')?.classList.contains('pseudo-focus-visible')).toBe(true);
    const rules = [...document.styleSheets].flatMap((sheet) =>
      [...sheet.cssRules].map((r) => r.cssText),
    );
    expect(rules.join('\n')).toContain('pseudo-hover');
    fromManager({ type: 'setGlobals', globals: { pseudo: { visited: true } } });
    await flush(50);
    fromManager({ type: 'selectStory', id: 'card--plain', viewMode: 'story' });
    await waitFor(() => root?.classList.contains('pseudo-active-all') === false);
  });

  test('pseudo-states: each story of a docs page has its own', async () => {
    fromManager({ type: 'selectStory', id: 'card--docs', viewMode: 'docs' });
    const canvas = (id: string) => document.querySelector(`#anchor--card--${id} .soroe-docs-mount`);
    await waitFor(
      () => canvas('pseudo')?.querySelector('.btn')?.classList.contains('pseudo-focus') === true,
    );
    expect(canvas('pseudo')?.classList.contains('pseudo-active-all')).toBe(true);
    expect(canvas('plain')?.querySelector('.btn')?.className).toBe('btn');
    expect(canvas('plain')?.classList.contains('pseudo-active-all')).toBe(false);
    fromManager({ type: 'selectStory', id: 'card--plain', viewMode: 'story' });
    await waitFor(() => document.querySelector('#storybook-root [data-sb-kind]') !== null);
  });

  test('links: data attributes open the story in the manager', async () => {
    posts = [];
    document.querySelector<HTMLElement>('[data-sb-kind]')?.click();
    expect(posted('navigate')).toEqual([
      { type: 'navigate', id: 'card--pseudo', soroe: true } as unknown as ToManager,
    ]);
    document.querySelector<HTMLElement>('[data-soroe-title]')?.click();
    document.querySelector<HTMLElement>('#storybook-root')?.click();
    expect(posted('navigate')).toHaveLength(1);
  });

  test('events from the manager reach preview listeners; docs pages get the docs theme', async () => {
    const { on } = await import('../../src/previewApi');
    const got: unknown[] = [];
    on('acme/hello', (...args: never[]) => {
      got.push(args);
    });
    fromManager({ type: 'addonEvent', event: 'acme/hello', args: [1, 2] });
    expect(got).toEqual([[1, 2]]);
    fromManager({ type: 'selectStory', id: 'card--docs', viewMode: 'docs' });
    await waitFor(() => posted('docsRendered').length > 0);
    const docs = document.querySelector<HTMLElement>('#docs-root');
    expect(docs?.style.colorScheme).toBe('dark');
  });

  test('unknown messages are ignored; the !visual tag turns visual tests off', async () => {
    fromManager({ type: 'nope' });
    fromManager({ type: 'selectStory', id: 'card--novisual', viewMode: 'story' });
    await waitFor(() =>
      posted('storyRendered').some((m) => 'id' in m && m.id === 'card--novisual'),
    );
    const runtime = Reflect.get(globalThis, '__SOROE__') as {
      visualParameters: () => unknown;
      visualViewport: (
        globals?: Record<string, unknown>,
        own?: { width: number; height: number } | null,
        plain?: { width: number; height: number },
      ) => unknown;
    };
    expect(runtime.visualParameters()).toEqual({
      visual: { threshold: 0.5, disable: true },
      chromatic: undefined,
    });
    // viewport globals resolve against parameters.viewport.options (Storybook's defaults here)
    expect(runtime.visualViewport()).toBeNull();
    expect(runtime.visualViewport({ viewport: 'mobile1' })).toEqual({ width: 320, height: 568 });
    // Under a browser zoom the page is that much smaller, whatever its size comes from
    const zoomed = { rendering: { browserZoom: 2 } };
    const plain = { width: 1024, height: 768 };
    expect(runtime.visualViewport({ ...zoomed, viewport: 'mobile1' }, null, plain)).toEqual({
      width: 160,
      height: 284,
    });
    expect(runtime.visualViewport(zoomed, { width: 390, height: 844 }, plain)).toEqual({
      width: 195,
      height: 422,
    });
    expect(runtime.visualViewport(zoomed, null, plain)).toEqual({ width: 512, height: 384 });
    expect(runtime.visualViewport({}, null, plain)).toBeNull();
  });
});
