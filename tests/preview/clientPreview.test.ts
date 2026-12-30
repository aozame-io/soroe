/* oxlint-disable max-lines -- start() は window にリスナーを張ってストーリーの一覧を握るので、1 つの起動を共有する試験は 1 ファイルにまとめる */
/**
 * The preview iframe end to end, in happy-dom: `start()` with the vanilla renderer, driven through the
 * same postMessage channel the manager uses, and through `__SOROE__.test` like `soroe test`.
 */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import { storyFrame } from '../../src/previewApi';
import type { ToManager } from '../../src/shared/channel/channel';
import type { IndexEntry, StoryContext } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { themes } from '../../src/theming';
import type { StoryResult } from '../../src/ui/preview/recorder';
import type { Preview } from '../../src/ui/preview/runtime';
import { deliver, flush, jsonFetch, setupDom, waitFor } from '../support/dom';

// The Accessibility checks come from @soroe/addon-a11y, as when `addons` lists it
await import('@soroe/addon-a11y/preview');

const IFRAME_BODY = `<div id="storybook-root"></div>
<div id="docs-root" hidden></div>
<div id="error-display" hidden><h1>Failed</h1><pre id="error-message"></pre><pre id="error-stack"></pre></div>`;

setupDom(IFRAME_BODY);

const story = (id: string, exportName: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
  id: `button--${id}`,
  title: 'Button',
  name: exportName,
  exportName,
  importPath: './Button.stories.ts',
  type: 'story',
  tags: [],
  ...more,
});

const entries: IndexEntry[] = [
  story('docs', 'docs', { type: 'docs', name: 'Docs', description: '<p>All buttons</p>' }),
  story('primary', 'Primary', { source: '{ args: { label: "Hi" } }' }),
  story('broken', 'Broken'),
  story('played', 'Played'),
  story('failing-play', 'FailingPlay'),
  story('a11y-off', 'A11yOff'),
  story('slow', 'Slow'),
  story('clickable', 'Clickable'),
  story('mounted', 'Mounted'),
  story('mounted-ui', 'MountedUi'),
  story('never-mounted', 'NeverMounted'),
  story('after-each-fails', 'AfterEachFails'),
  story('unhandled', 'Unhandled'),
  story('unhandled-and-failing', 'UnhandledAndFailing'),
  story('unhandled-ignored', 'UnhandledIgnored'),
  story('after-each', 'AfterEach'),
  story('empty', 'Empty'),
  story('portaled', 'Portaled'),
  story('redrawn', 'Redrawn'),
  story('redrawn-early', 'RedrawnEarly'),
  {
    id: 'guides-page--docs',
    title: 'Guides/Page',
    name: 'Docs',
    exportName: '',
    importPath: './Page.mdx',
    type: 'docs',
    tags: [],
    storiesImports: ['./Button.stories.ts'],
  },
  {
    id: 'guide--docs',
    title: 'Guide',
    name: 'Docs',
    exportName: '',
    importPath: './Guide.md',
    type: 'docs',
    tags: [],
    html: '<h1>Guide</h1>',
  },
  {
    id: 'missing--one',
    title: 'Missing',
    name: 'One',
    exportName: 'One',
    importPath: './Missing.stories.ts',
    type: 'story',
    tags: [],
  },
];

const calls: unknown[][] = [];
/** The `brand` global each render of Primary saw. */
const brands: unknown[] = [];
/** What the beforeAll / mount / afterEach stories did, in order. */
const lifecycle: string[] = [];
type MountPlay = StoryContext & {
  mount: (ui?: unknown) => Promise<unknown>;
  step: (l: string, f: () => unknown) => Promise<void>;
};
/** How long the code of the MDX page takes to load. */
const SLOW_LOAD = 100;
let slowGate = Promise.withResolvers<undefined>();

/** Errors outside the play function's own call stack, as the browser reports them. */
function reportUnhandled(): void {
  globalThis.dispatchEvent(new ErrorEvent('error', { error: new Error('from a handler') }));
  globalThis.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'rejected' }));
  globalThis.dispatchEvent(new ErrorEvent('error', { message: 'no error object' }));
}

const buttonStories: CsfModule = {
  default: {
    title: 'Button',
    component: (args: Record<string, unknown>) =>
      `<button aria-label="b">${String(args['label'])}</button>`,
    args: { label: 'Button', onClick: (...a: unknown[]) => calls.push(a) },
    argTypes: { onClick: { action: 'clicked' }, label: { control: 'text' } },
    parameters: {
      docs: { description: { component: 'From **parameters**' } },
      backgrounds: { values: [{ name: 'dark', value: '#000' }] },
    },
  },
  Primary: {
    args: { label: 'Hi' },
    parameters: { layout: 'centered' },
    decorators: [
      (storyFn: () => unknown, context: StoryContext) => {
        brands.push(context.globals['brand']);
        return storyFn();
      },
    ],
  },
  Broken: {
    render: () => {
      throw new Error('boom');
    },
  },
  Played: {
    play: async ({
      step,
      canvasElement,
    }: StoryContext & { step: (l: string, f: () => unknown) => Promise<void> }) => {
      await step('find', () => {
        if (canvasElement.querySelector('button') === null) throw new Error('no button');
      });
    },
  },
  FailingPlay: {
    play: () => {
      throw new Error('play failed');
    },
  },
  A11yOff: { parameters: { a11y: { test: 'off' } } },
  Empty: { render: () => document.createComment('nothing') },
  Portaled: {
    render: () => {
      const dialog = document.createElement('div');
      dialog.setAttribute('role', 'dialog');
      dialog.textContent = 'in a portal';
      document.body.append(dialog);
      return document.createComment('portal');
    },
  },
  /** Its play function changes an arg, as a controlled component does with `useArgs`. */
  Redrawn: {
    args: { label: 'before' },
    play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
      deliver({ type: 'updateArgs', args: { label: 'after' } });
      await waitFor(() => canvasElement.textContent === 'after');
      lifecycle.push('play went on');
      throw new Error('the end of play');
    },
  },
  /** Asks to be drawn again before it is on screen. */
  RedrawnEarly: {
    args: { label: 'before' },
    loaders: [
      () => {
        if (lifecycle.at(-1) !== 'early') deliver({ type: 'updateArgs', args: { label: 'early' } });
        lifecycle.push('early');
      },
    ],
    play: ({ canvasElement }: { canvasElement: HTMLElement }) => {
      lifecycle.push(`play sees ${canvasElement.textContent}`);
    },
  },
  Clickable: {
    render: (args: Record<string, unknown>) => {
      const b = document.createElement('button');
      b.textContent = 'click me';
      b.addEventListener('click', () => (args['onClick'] as (n: number) => void)(7));
      return b;
    },
  },
  Slow: {
    loaders: [async () => slowGate.promise],
  },
  Mounted: {
    play: async ({ mount, canvasElement }: MountPlay) => {
      lifecycle.push(`before mount: ${String(canvasElement.childElementCount)}`);
      await mount();
      lifecycle.push(`after mount: ${String(canvasElement.childElementCount)}`);
    },
    afterEach: () => {
      lifecycle.push('afterEach story');
    },
  },
  MountedUi: {
    play: async ({ mount }: MountPlay) => {
      await mount('<em>custom</em>');
    },
  },
  NeverMounted: {
    play: async ({ mount }: MountPlay) => {
      lifecycle.push(typeof mount);
    },
  },
  AfterEachFails: {
    play: () => undefined,
    afterEach: () => {
      throw new Error('afterEach failed');
    },
  },
  Unhandled: {
    play: reportUnhandled,
    afterEach: () => {
      lifecycle.push('afterEach unhandled');
    },
  },
  UnhandledAndFailing: {
    play: () => {
      reportUnhandled();
      throw new Error('assertion failed');
    },
  },
  UnhandledIgnored: {
    parameters: { test: { dangerouslyIgnoreUnhandledErrors: true } },
    play: reportUnhandled,
  },
  AfterEach: {
    afterEach: [
      () => {
        lifecycle.push('afterEach without play');
      },
    ],
  },
};

/** The index the server returns, with some entries replaced. */
const indexWith = (changed: IndexEntry[]) => ({
  v: 5,
  entries: Object.fromEntries([...entries, ...changed].map((e) => [e.id, e])),
});

let posts: ToManager[] = [];
const posted = (type: ToManager['type']): ToManager[] => posts.filter((m) => m.type === type);

type Runtime = {
  opened: StoryResult | undefined;
  test: (id: string, modeGlobals?: Record<string, unknown>) => Promise<StoryResult>;
  visualViewport: (globals?: Record<string, unknown>) => unknown;
  controller: {
    current: { entry: IndexEntry; args: Record<string, unknown> } | undefined;
    refresh: () => Promise<void>;
  };
};
let runtime: Runtime;
let remountOnUpdate = false;
let failUnmount = false;
let hot: Preview;

beforeAll(async () => {
  globalThis.fetch = jsonFetch(indexWith([]));
  // The preview posts to its parent; make the parent another (fake) window that records the posts.
  Object.defineProperty(globalThis, 'parent', {
    configurable: true,
    value: {
      postMessage: (msg: ToManager) => {
        posts.push(msg);
      },
    },
  });
  history.replaceState(
    null,
    '',
    '/iframe.html?id=button--primary&args=label:2026&globals=brand.dense:!true',
  );
  // As an addon's page around the story does
  const { updateFrameArgs } = await import('../../src/previewApi');
  const frame = document.createElement('iframe');
  updateFrameArgs(frame, { label: 'from the frame', size: 'large' });
  Object.defineProperty(globalThis, 'frameElement', { configurable: true, value: frame });
  const vanilla = await import('../../src/story/renderers/vanilla');
  const { start } = await import('../../src/ui/preview/runtime');
  hot = await start({
    // A renderer whose unmount can be made to fail, to see message handler failures logged.
    renderer: {
      get remountOnUpdate() {
        return remountOnUpdate;
      },
      ...vanilla,
      unmount: (el) => {
        if (failUnmount) throw new Error('unmount broke');
        vanilla.unmount(el);
      },
    },
    preview: {
      globalTypes: {
        theme: { defaultValue: 'light', toolbar: { items: ['light', 'dark'] } },
        broken: { toolbar: 'nope' },
      },
      initialGlobals: { locale: 'ja', brand: { name: 'acme', dense: false } },
      beforeAll: () => {
        lifecycle.push('beforeAll');
        return () => undefined;
      },
      afterEach: () => {
        lifecycle.push('afterEach preview');
      },
    },
    importers: {
      './Button.stories.ts': async () => buttonStories,
      './Guide.md': async () => ({}),
      './Page.mdx': async () => {
        await flush(SLOW_LOAD);
        const { jsx } = await import('../../src/ui/mdx/jsx-runtime');
        const { Canvas } = await import('../../src/ui/preview/mdx/blocks');
        return { default: () => jsx(Canvas, { of: buttonStories['Primary'] }) };
      },
    },
  });
  runtime = Reflect.get(globalThis, '__SOROE__') as Runtime;
});

const root = (): HTMLElement => document.querySelector('#storybook-root') as HTMLElement;
const errorEl = (): HTMLElement => document.querySelector('#error-display') as HTMLElement;

describe('preview runtime', () => {
  test('announces itself and renders the story from the URL (standalone iframe.html)', () => {
    const [ready] = posted('previewReady');
    expect(ready).toMatchObject({
      globalTypes: { theme: { defaultValue: 'light' } },
      initialGlobals: { theme: 'light', locale: 'ja' },
    });
    expect(root().innerHTML).toBe('<button aria-label="b">2026</button>');
    // the URL has only the changed key of the global
    expect(brands[0]).toEqual({ name: 'acme', dense: true });
    expect(document.body.dataset['layout']).toBe('centered');
    // Storybook's body classes, so a project's `#storybook-root` CSS applies on top as it does there
    expect(document.body.classList.contains('sb-main-centered')).toBe(true);
    expect(document.body.classList.contains('sb-main-padded')).toBe(false);
    expect(posted('storyPrepared')[0]).toMatchObject({
      id: 'button--primary',
      // text as the story's own label is, not the number 2026
      args: { label: '2026', size: 'large' },
      initialArgs: { label: 'Hi' },
    });
    // What `gotoStory` of @soroe/soroe/playwright waits for
    expect(runtime.opened).toMatchObject({ id: 'button--primary', status: 'passed' });
  });

  test('selectStory / updateArgs / resetArgs / setGlobals / rerun over the channel', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    expect(root().textContent).toBe('Hi');

    deliver({ type: 'updateArgs', args: { label: 'Changed' } });
    await flush();
    expect(root().textContent).toBe('Changed');
    expect(posted('argsUpdated').at(-1)).toMatchObject({ args: { label: 'Changed' } });

    deliver({ type: 'updateArgs', args: { label: undefined } });
    await flush();
    expect(runtime.controller.current?.args).not.toHaveProperty('label');

    deliver({ type: 'resetArgs', keys: ['label'] });
    await flush();
    expect(root().textContent).toBe('Hi');

    deliver({ type: 'updateArgs', args: { label: 'Again' } });
    await flush();
    deliver({ type: 'resetArgs' });
    await flush();
    expect(root().textContent).toBe('Hi');

    deliver({
      type: 'setGlobals',
      globals: { backgrounds: { value: 'dark', grid: true }, outline: true },
    });
    await flush();
    expect(document.body.style.background).toContain('#333');
    expect(document.body.dataset['soroeOutline']).toBe('');
    expect(document.body.dataset['soroeGrid']).toBe('');
    deliver({
      type: 'setGlobals',
      globals: { backgrounds: undefined, outline: false },
    });
    await flush();

    const before = posted('storyRendered').length;
    deliver({ type: 'rerun' });
    await flush();
    expect(posted('storyRendered').length).toBe(before + 1);
  });

  test('code for a renderer that cannot run it leaves the story as it is', async () => {
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    const before = posted('storyRendered').length;
    deliver({ type: 'editCode', id: 'button--primary', code: '<b>Mine</b>' });
    await flush();
    expect(root().textContent).toBe('Hi');
    expect(posted('storyRendered').length).toBe(before);
  });

  test('function args are reported as actions', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--clickable', viewMode: 'story' });
    await flush();
    (root().querySelector('button') as HTMLElement).click();
    expect(posted('action')[0]).toMatchObject({
      id: 'button--clickable',
      name: 'clicked',
      args: [7],
    });
    expect(calls).toEqual([[7]]);
  });

  test('JavaScript written for a function runs in its place, and is told to the manager', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--clickable', viewMode: 'story' });
    await flush();
    const code = "(n) => { document.title = 'written ' + n; }";
    deliver({ type: 'setCode', arg: 'onClick', code });
    await flush();
    (root().querySelector('button') as HTMLElement).click();
    expect(document.title).toBe('written 7');
    expect(posted('action').at(-1)).toMatchObject({ name: 'clicked', args: [7] });
    expect(posted('argsUpdated').at(-1)).toMatchObject({ code: { onClick: { text: code } } });

    // An addon that asks for another render keeps it
    const { rerender } = await import('../../src/previewApi');
    const before = posted('storyRendered').length;
    rerender();
    await flush();
    expect(posted('storyRendered').length).toBeGreaterThan(before);
    expect(posted('argsUpdated').at(-1)).toMatchObject({ code: { onClick: { text: code } } });

    deliver({ type: 'resetArgs', keys: ['onClick'] });
    await flush();
    expect(posted('argsUpdated').at(-1)).not.toHaveProperty('code.onClick');
  });

  test('MDX docs pages mount their stories', async () => {
    posts = [];
    const start = performance.now();
    deliver({ type: 'selectStory', id: 'guides-page--docs', viewMode: 'docs' });
    await waitFor(() => posted('docsRendered').length > 0);
    const took = performance.now() - start;
    const docs = document.querySelector('#docs-root') as HTMLElement;
    expect(docs.querySelector('.soroe-markdown .soroe-docs-mount')?.textContent).toBe('Hi');
    expect(posted('docsRendered')).toHaveLength(1);
    // The render time leaves out loading the page's code
    const ms = Number(Reflect.get(posted('docsRendered')[0] ?? {}, 'ms'));
    expect(ms).toBeGreaterThanOrEqual(0);
    expect(took - ms).toBeGreaterThan(SLOW_LOAD * 0.9);
    // The toolbar offers what the project has declared
    expect(posted('docsRendered')[0]).toHaveProperty('parameters');
  });

  test('render errors show the error overlay and are reported', async () => {
    posts = [];
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
    deliver({ type: 'selectStory', id: 'button--broken', viewMode: 'story' });
    await flush();
    expect(errorEl().hidden).toBe(false);
    expect(errorEl().querySelector('#error-message')?.textContent).toBe('boom');
    expect(posted('storyError')[0]).toMatchObject({ id: 'button--broken', message: 'boom' });

    deliver({ type: 'selectStory', id: 'nope--nope', viewMode: 'story' });
    await flush();
    expect(posted('storyError').at(-1)).toMatchObject({ id: 'nope--nope' });

    deliver({ type: 'selectStory', id: 'missing--one', viewMode: 'story' });
    await flush();
    expect(String(Reflect.get(posted('storyError').at(-1) ?? {}, 'message'))).toContain(
      'No importer',
    );
    quiet.mockRestore();
  });

  test('a newer selection wins over a story that is still loading', async () => {
    posts = [];
    slowGate = Promise.withResolvers<undefined>();
    deliver({ type: 'selectStory', id: 'button--slow', viewMode: 'story' });
    await flush();
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    slowGate.resolve(undefined);
    await flush();
    expect(posted('storyRendered').map((m) => (m.type === 'storyRendered' ? m.id : ''))).toEqual([
      'button--primary',
    ]);
  });

  /** Waits for the page itself: how long 14 stories take depends on the machine's load. */
  const docsRendered = async (count: number): Promise<void> => {
    const deadline = Date.now() + 4000;
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 描画が終わるまで順にポーリングする
    while (posted('docsRendered').length < count && Date.now() < deadline) await flush(5);
  };

  test('docs pages: generated, standalone markdown, and docs view mode of a story', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--docs', viewMode: 'docs' });
    await docsRendered(1);
    const docs = document.querySelector('#docs-root') as HTMLElement;
    expect(docs.hidden).toBe(false);
    expect(root().hidden).toBe(true);
    expect(docs.querySelector('h1')?.textContent).toBe('Button');
    expect(docs.querySelector('[data-part="description"] strong')?.textContent).toBe('parameters');
    // the 3 stories that mount in play are left out, as in Storybook
    expect(docs.querySelectorAll('.soroe-docs-story').length).toBe(16);
    expect(docs.querySelector('.soroe-docs-error')?.textContent).toBe('boom');
    expect(posted('docsRendered')).toHaveLength(1);

    // Globals re-render the whole docs page.
    deliver({ type: 'setGlobals', globals: { grid: true } });
    await docsRendered(2);
    expect(posted('docsRendered')).toHaveLength(2);

    // The page is light or dark as the UI is; the box of a story only when its components are.
    const box = () => docs.querySelector<HTMLElement>('.sbdocs-preview');
    expect(docs.dataset['soroeTheme']).toBeUndefined();
    deliver({ type: 'setColorMode', mode: 'dark' });
    expect(docs.dataset['soroeTheme']).toBe('dark');
    expect(box()?.dataset['soroeTheme']).toBe('light');
    // A background is behind each story, and not behind the text of the page.
    const globals = { theme: 'Dark', backgrounds: { value: 'dark', grid: true } };
    deliver({ type: 'setGlobals', globals });
    await docsRendered(3);
    expect(box()?.dataset['soroeTheme']).toBe('dark');
    expect(box()?.style.backgroundColor).toBe('#333');
    expect(box()?.dataset['soroeGrid']).toBe('');
    // A story in a frame of its own (an addon's storyFrame()) gets the globals on screen in its URL
    const src = storyFrame('button--primary').getAttribute('src') ?? '';
    expect(src).toStartWith('iframe.html?viewMode=story&id=button--primary&globals=');
    expect(decodeURIComponent(src)).toContain('theme:Dark');
    expect(document.body.style.background).toBe('');
    expect(document.documentElement.dataset['soroeDark']).toBeUndefined();
    deliver({ type: 'setGlobals', globals: { theme: undefined, backgrounds: undefined } });
    deliver({ type: 'setColorMode', mode: 'light' });
    await docsRendered(4);
    expect(docs.dataset['soroeTheme']).toBeUndefined();

    // White, where the user chose it for the UI, is for the tokens of the whole page
    deliver({ type: 'setColorMode', mode: 'light', shade: 'white' });
    expect(document.documentElement.dataset['soroeLight']).toBe('white');
    deliver({ type: 'setColorMode', mode: 'light', shade: 'off-white' });
    expect(document.documentElement.dataset['soroeLight']).toBeUndefined();

    // A theme of the UI with colors of its own colors the page too, but not its sizes: those would
    // reach into the stories. The box of a story stays as its components are.
    const acme = { ...themes.dark, appContentBg: '#012345', fontSize: 18 };
    deliver({ type: 'setColorMode', mode: 'dark', theme: acme });
    expect(docs.dataset['soroeTheme']).toBe('dark');
    expect(docs.style.getPropertyValue('--soroe-surface')).toBe('#012345');
    expect(docs.style.getPropertyValue('--soroe-text-m')).toBe('');
    expect(box()?.dataset['soroeTheme']).toBe('light');
    // Told again with the story: the same
    deliver({
      type: 'selectStory',
      id: 'button--docs',
      viewMode: 'docs',
      colorMode: 'dark',
      colorTheme: acme,
    });
    await flush();
    expect(docs.style.getPropertyValue('--soroe-surface')).toBe('#012345');
    deliver({ type: 'setColorMode', mode: 'light' });
    expect(docs.style.getPropertyValue('--soroe-surface')).toBe('');
    expect(docs.dataset['soroeTheme']).toBeUndefined();

    // "Open ↗" asks the manager to navigate.
    (docs.querySelector('.soroe-docs-open') as HTMLElement).click();
    expect(posted('navigate')[0]).toMatchObject({ id: 'button--primary' });

    deliver({ type: 'selectStory', id: 'guide--docs', viewMode: 'docs' });
    await flush();
    expect(docs.querySelector('.soroe-markdown h1')?.textContent).toBe('Guide');
    deliver({ type: 'setGlobals', globals: { grid: false } });
    await flush();
  });

  test('another story or docs page starts at its top; the same one stays in place', async () => {
    const page = document.documentElement;
    const show = async (id: string, viewMode: 'docs' | 'story'): Promise<number> => {
      const event = viewMode === 'docs' ? 'docsRendered' : 'storyRendered';
      const seen = posted(event).length;
      page.scrollTop = 400;
      deliver({ type: 'selectStory', id, viewMode });
      await waitFor(() => posted(event).length > seen);
      return page.scrollTop;
    };
    expect(await show('button--primary', 'story')).toBe(0);
    expect(await show('button--primary', 'story')).toBe(400);
    expect(await show('guide--docs', 'docs')).toBe(0);
    expect(await show('guide--docs', 'docs')).toBe(400);
    expect(await show('button--primary', 'docs')).toBe(0);
  });

  test('a docs page that is replaced while loading is dropped', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--docs', viewMode: 'docs' });
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush(50);
    expect(posted('docsRendered')).toHaveLength(0);
    expect(root().textContent).toBe('Hi');
  });

  test('a11y: off per story, otherwise only while enabled', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--a11y-off', viewMode: 'story' });
    await flush();
    expect(posted('a11yResults')[0]).toMatchObject({ mode: 'off', violations: [] });

    posts = [];
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    expect(posted('a11yResults')).toHaveLength(0);
    deliver({ type: 'setA11y', enabled: true });
    await flush(1500);
    expect(posted('a11yResults')[0]).toMatchObject({ id: 'button--primary', mode: 'todo' });
    deliver({ type: 'setA11y', enabled: false });
    await flush();
  }, 15_000);

  test('the interactions debugger replays and pauses; handler failures are logged', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--played', viewMode: 'story' });
    // The first play loads @soroe/soroe/test lazily, so wait for that run to finish.
    await waitFor(() => {
      const last = posted('playStatus').at(-1);
      return last?.type === 'playStatus' && last.status === 'passed';
    });
    deliver({ type: 'playControl', action: 'start' });
    await flush();
    expect(posted('playStatus').at(-1)).toMatchObject({ status: 'paused' });
    deliver({ type: 'playControl', action: 'next' });
    await flush();
    deliver({ type: 'playControl', action: 'end' });
    await flush();
    expect(posted('playStatus').at(-1)).toMatchObject({ status: 'passed' });
    const errors = spyOn(console, 'error').mockImplementation(() => undefined);
    failUnmount = true;
    deliver({ type: 'playControl', action: 'goto', index: 0 });
    await flush();
    failUnmount = false;
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });

  describe('a story that is opened without playing', () => {
    const statuses = () => posted('playStatus').flatMap((m) => ('status' in m ? [m.status] : []));
    const last = () => posted('playStatus').at(-1);
    const status = () => statuses().at(-1);
    const open = async (id: string): Promise<void> => {
      posts = [];
      deliver({ type: 'selectStory', id, viewMode: 'story', autoplay: false });
      await waitFor(() => status() === 'paused' && posted('storyRendered').length > 0);
      await flush();
    };
    const label = () => root().querySelector('button')?.textContent;

    test('waits before its first interaction, and runs to the end when asked', async () => {
      await open('button--played');
      expect(statuses()).toEqual(['paused']);
      deliver({ type: 'playControl', action: 'end' });
      await waitFor(() => status() === 'passed');
      // Opened again, it waits again and knows its steps
      await open('button--played');
      expect(last()).toMatchObject({ steps: [{ label: 'find', status: 'pending' }] });
    });

    test('can be run one interaction at a time', async () => {
      await open('button--played');
      deliver({ type: 'playControl', action: 'next' });
      await waitFor(() => status() !== 'paused');
      await waitFor(() => status() !== 'running');
      expect(last()).toMatchObject({ steps: [{ label: 'find', status: 'passed' }] });
    });

    test('still runs after its args were changed, with the new args', async () => {
      await open('button--played');
      deliver({ type: 'updateArgs', args: { label: 'Changed' } });
      await waitFor(() => label() === 'Changed');
      deliver({ type: 'playControl', action: 'end' });
      await waitFor(() => status() === 'passed');
      expect(label()).toBe('Changed');
    });

    test('goes back to waiting when it is remounted, and plays when it is rerun', async () => {
      await open('button--played');
      deliver({ type: 'rerun' });
      await waitFor(() => status() === 'passed');
      deliver({ type: 'rerun', autoplay: false });
      await waitFor(() => status() === 'paused');
    });

    test('a debugger action does nothing on a story without a play function', async () => {
      await open('button--played');
      deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story', autoplay: false });
      await waitFor(() => label() === 'Hi');
      posts = [];
      deliver({ type: 'playControl', action: 'end' });
      await flush();
      expect(posts).toEqual([]);
    });
  });

  test('keyboard shortcuts are forwarded unless the user is typing', () => {
    posts = [];
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }));
    const input = document.createElement('input');
    document.body.append(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
    input.remove();
    // In a shadow root (a Lit component) the page sees the host as the target, and the input only
    // as the first of the event's path. happy-dom does not retarget, so the event is made that way.
    const host = document.createElement('div');
    const inner = document.createElement('input');
    host.attachShadow({ mode: 'open' }).append(inner);
    document.body.append(host);
    const typed = new KeyboardEvent('keydown', { key: 'm', bubbles: true });
    typed.composedPath = () => [inner, host, document.body, document];
    host.dispatchEvent(typed);
    host.remove();
    expect(posted('shortcut')).toEqual([
      {
        soroe: true,
        type: 'shortcut',
        key: 'f',
        code: '',
        shift: false,
        alt: false,
        meta: false,
      },
    ] as unknown as ToManager[]);
  });

  test('__SOROE__.test reports pass, render errors and play results', async () => {
    const ok = await runtime.test('button--played');
    expect(ok).toMatchObject({ status: 'passed', play: 'passed' });
    expect(ok.steps.map((s) => s.label)).toEqual(['find']);

    const broken = await runtime.test('button--broken');
    expect(broken).toMatchObject({ status: 'failed', error: 'boom' });

    const play = await runtime.test('button--failing-play');
    expect(play).toMatchObject({ status: 'failed', play: 'failed', error: 'play failed' });

    // A renderer that mounts nothing without throwing must not pass (a blank Vue / Svelte build did).
    // (the docs page above rendered Portaled too; drop its dialog so it doesn't count as output)
    document.querySelectorAll('body > [role="dialog"]').forEach((el) => {
      el.remove();
    });
    const empty = await runtime.test('button--empty');
    expect(empty).toMatchObject({ status: 'failed' });
    expect(empty.error).toContain('rendered nothing');
    // Content a story appends to <body> (a portal) is its output.
    expect(await runtime.test('button--portaled')).toMatchObject({ status: 'passed' });

    // A visual test mode renders with its globals; the next story starts from the initial ones.
    expect(await runtime.test('button--played', { viewport: 'tablet' })).toMatchObject({
      status: 'passed',
    });
    expect(runtime.visualViewport()).toEqual({ width: 834, height: 1112 });
    await runtime.test('button--played');
    expect(runtime.visualViewport()).toBeNull();
  }, 15_000);

  test('play with mount renders only when mount() is called; afterEach runs after play', async () => {
    expect(lifecycle[0]).toBe('beforeAll');
    lifecycle.length = 0;
    const mounted = await runtime.test('button--mounted');
    expect(mounted).toMatchObject({ status: 'passed', play: 'passed' });
    // afterEach: story first, then preview (the reverse of beforeEach).
    expect(lifecycle).toEqual([
      'before mount: 0',
      'after mount: 1',
      'afterEach story',
      'afterEach preview',
    ]);

    expect(await runtime.test('button--mounted-ui')).toMatchObject({ status: 'passed' });
    expect(root().innerHTML).toBe('<em>custom</em>');

    const never = await runtime.test('button--never-mounted');
    expect(never).toMatchObject({ status: 'failed', play: 'failed' });
    expect(never.error).toContain('never called it');

    const after = await runtime.test('button--after-each-fails');
    expect(after).toMatchObject({ status: 'failed', play: 'failed', error: 'afterEach failed' });

    lifecycle.length = 0;
    expect(await runtime.test('button--after-each')).toMatchObject({ status: 'passed' });
    expect(lifecycle).toEqual(['afterEach without play', 'afterEach preview']);
  }, 15_000);

  test('a story drawn again while play runs: play goes on, on the new story', async () => {
    lifecycle.length = 0;
    const result = await runtime.test('button--redrawn');
    expect(lifecycle).toEqual(['play went on']);
    expect(result).toMatchObject({ status: 'failed', play: 'failed', error: 'the end of play' });
    expect(root().textContent).toBe('after');

    const early = await runtime.test('button--redrawn-early');
    expect(early).toMatchObject({ status: 'passed', play: 'passed' });
    expect(lifecycle).toContain('play sees early');
  });

  test('unhandled errors during play fail the story unless it ignores them', async () => {
    lifecycle.length = 0;
    const result = await runtime.test('button--unhandled');
    expect(result).toMatchObject({ status: 'failed', play: 'failed' });
    expect(result.error).toStartWith('Found 2 unhandled errors while running the play function.');
    expect(result.error).toContain('from a handler');
    expect(result.error).toContain('rejected');
    // As in Storybook, afterEach does not run once the play has failed
    expect(lifecycle).not.toContain('afterEach unhandled');

    const both = await runtime.test('button--unhandled-and-failing');
    expect(both.error).toStartWith('assertion failed\n\nFound 2 unhandled errors');
    expect(await runtime.test('button--unhandled-ignored')).toMatchObject({ status: 'passed' });
    // Not listening once play is over
    posts = [];
    reportUnhandled();
    await flush();
    expect(posted('playStatus')).toEqual([]);
  });

  test('hot updates swap the module and ask the manager to select again', async () => {
    posts = [];
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    const updated = { ...buttonStories, Primary: { args: { label: 'Hot' } } };
    globalThis.fetch = jsonFetch(indexWith([story('primary', 'Primary', { name: 'Renamed' })]));
    await hot.hotUpdate({ './Button.stories.ts': updated });
    // Embedded in the manager: it re-sends the selection (once for the code, once for the new index).
    expect(posted('storiesUpdated')).toHaveLength(2);
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    expect(root().textContent).toBe('Hot');
    // Standalone, the preview shows the current story or docs page again by itself.
    await runtime.controller.refresh();
    expect(root().textContent).toBe('Hot');
    deliver({ type: 'selectStory', id: 'guide--docs', viewMode: 'docs' });
    await flush();
    await runtime.controller.refresh();
    expect(document.querySelector('#docs-root .soroe-markdown')).not.toBeNull();
    globalThis.fetch = jsonFetch(indexWith([]));
  });

  test('a new index from the server shows the story again, only when it says something else', async () => {
    posts = [];
    globalThis.fetch = jsonFetch(indexWith([story('added', 'Added')]));
    deliver({ type: 'indexChanged' });
    await flush();
    expect(posted('storiesUpdated')).toHaveLength(1);
    deliver({ type: 'indexChanged' });
    await flush();
    expect(posted('storiesUpdated')).toHaveLength(1);
    globalThis.fetch = jsonFetch(indexWith([]));
    deliver({ type: 'indexChanged' });
    await flush();
  });

  test('hot updates take the story down first for renderers that keep mounted components', async () => {
    deliver({ type: 'selectStory', id: 'button--primary', viewMode: 'story' });
    await flush();
    expect(root().childNodes.length).toBeGreaterThan(0);
    await hot.hotUpdate({});
    expect(root().childNodes.length).toBeGreaterThan(0);
    remountOnUpdate = true;
    await hot.hotUpdate({});
    expect(root().childNodes).toHaveLength(0);
    remountOnUpdate = false;
    // Leaves the story, so that its accessibility check can't report into the next test
    deliver({ type: 'selectStory', id: 'guide--docs', viewMode: 'docs' });
    await flush();
  });

  test('messages for other windows or with an unknown type are ignored', async () => {
    posts = [];
    deliver({ type: 'somethingElse' });
    globalThis.dispatchEvent(
      new MessageEvent('message', {
        data: { soroe: true, type: 'rerun' },
        origin: 'https://evil.example',
      }),
    );
    await flush();
    expect(posts).toEqual([]);
  });
});
