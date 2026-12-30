/**
 * A canvas with a real renderer (happy-dom) for the tests of @soroe/addon-compose (composeScreen.ts):
 * the page, the stories and what a panel would send.
 */
import { beforeAll } from 'bun:test';

import type { screen as Screen } from '../../packages/addon-compose/src/screen';
import type { Draft, Drawn } from '../../packages/addon-compose/src/shared';
import type { ScreenNode } from '../../packages/addon-compose/src/tree';
import type { Args, IndexEntry, RendererModule, StoryContext } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { flush, setupDom, waitFor } from './dom';

type H = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) => unknown;
type UseState = (first: number) => [number, (next: number) => void];
export type Tools = { renderer: () => Promise<RendererModule>; h: H; useState: UseState };

export const E = (name: string): string => `soroe/compose/${name}`;

const entry = (
  id: string,
  title: string,
  exportName: string,
  more: Partial<IndexEntry> = {},
): IndexEntry => ({
  id,
  title,
  name: exportName,
  exportName,
  importPath: `./${id.split('--')[0] ?? ''}.stories.ts`,
  type: 'story',
  tags: ['dev', 'test'],
  ...more,
});

/** A catalog with a tag, a card that holds parts, and one screen: `home--screen`, open when the tests start. */
export function screenKit(name: string, { renderer, h, useState }: Tools) {
  setupDom(
    '<div id="storybook-root"></div><div id="docs-root"></div><div id="error-display"></div>',
  );

  const log: string[] = [];
  const posted: [string, unknown[]][] = [];
  const mocked: unknown[] = [];
  const KEY = `home-${name}`;

  function Tag({ text, tone = 'plain' }: { text: string; tone?: string }): unknown {
    return h('b', { className: `tag ${tone}` }, text);
  }
  /** Keeps a count of its own, which a redraw of the screen must not lose. */
  function Card({ title, children }: { title: string; children?: unknown }): unknown {
    const [count, setCount] = useState(0);
    const onClick = (): void => {
      setCount(count + 1);
    };
    return h(
      'section',
      { className: 'card' },
      h('button', { type: 'button', onClick }, `${title} ${String(count)}`),
      children,
    );
  }
  const modules: Record<string, CsfModule> = {
    './tag.stories.ts': {
      default: {
        title: 'Parts/Tag',
        component: Tag,
        args: { text: 'New' },
        argTypes: { text: { control: 'text' } },
        decorators: [(Story: () => unknown) => h('span', { className: 'decorated' }, Story())],
      },
      New: {},
      Loaded: {
        loaders: [() => Promise.resolve({ text: 'from the loader' })],
        render: (_args: Args, { loaded }: StoryContext) => h('i', null, String(loaded?.['text'])),
      },
      Mocked: {
        parameters: { msw: { handlers: { stock: ['stock handler'], user: 'user handler' } } },
        beforeEach: () => {
          log.push('before Mocked');
          return () => {
            log.push('after Mocked');
          };
        },
      },
    },
    './card.stories.ts': {
      default: {
        title: 'Parts/Card',
        component: Card,
        args: { title: 'Card' },
        // As docgen tells of `children: ReactNode`
        argTypes: { children: { type: { name: 'other', value: 'ReactNode' } } },
      },
      Plain: {},
    },
  };
  const entries: Record<string, IndexEntry> = Object.fromEntries(
    [
      entry('tag--new', 'Parts/Tag', 'New'),
      entry('tag--loaded', 'Parts/Tag', 'Loaded'),
      entry('tag--mocked', 'Parts/Tag', 'Mocked'),
      entry('card--plain', 'Parts/Card', 'Plain'),
      entry('home--screen', 'Pages/Home', 'Screen', { tags: ['dev', 'test', 'screen'] }),
      entry('other--screen', 'Pages/Other', 'Screen', { tags: ['dev', 'test', 'screen'] }),
      entry('tag--hidden', 'Parts/Tag', 'Hidden', { tags: ['test'] }),
      entry('tag--checks', 'Parts/Tag', 'Checks', { subtype: 'test' }),
      entry('tag--docs', 'Parts/Tag', 'Docs', { type: 'docs' }),
    ].map((e) => [e.id, e]),
  );
  const FILE = {
    title: 'Pages/Home',
    root: {
      layout: 'column',
      children: [
        { layout: 'heading', props: { text: 'Hello', level: 1 } },
        {
          layout: 'row',
          props: { gap: 4 },
          children: [{ story: 'tag--new' }, { story: 'tag--new', props: { text: 'Sale' } }],
        },
        { story: 'tag--loaded' },
        { story: 'tag--mocked' },
      ],
    },
  };

  let controller: {
    select: (id: string, mode: 'story') => Promise<void>;
    rerender: () => Promise<void>;
  };
  let screen: typeof Screen;
  const root = (): HTMLElement =>
    document.querySelector<HTMLElement>('#storybook-root') ?? document.body;
  const node = (id: string): HTMLElement => {
    const found = root().querySelector<HTMLElement>(`[data-screen-node="${id}"]`);
    if (found === null) throw new Error(`no node ${id} in ${root().innerHTML}`);
    return found;
  };
  const drawn = (): Drawn => {
    const last = posted.findLast(([event]) => event === E('drawn'));
    if (last === undefined) throw new Error('the canvas told nothing');
    return JSON.parse(String(last[1][0])) as Drawn;
  };
  /** What the panel sends: the tree to draw instead of the file's. */
  async function draft(tree: ScreenNode, more: Partial<Draft> = {}): Promise<void> {
    const { dispatch } = await import('../../src/story/run/hub');
    const before = posted.length;
    dispatch(E('draft'), [
      JSON.stringify({ key: KEY, root: tree, selected: tree.id, editing: true, ...more }),
    ]);
    await waitFor(() => posted.slice(before).some(([event]) => event === E('drawn')));
    await flush();
  }
  const part = (id: string, story: string, more: Partial<ScreenNode> = {}): ScreenNode => ({
    id,
    part: { story },
    props: {},
    children: [],
    ...more,
  });

  beforeAll(async () => {
    const [{ createController }, { hub, renderedContext }, { storyParts }, own] = await Promise.all(
      [
        import('../../src/ui/preview/controller'),
        import('../../src/story/run/hub'),
        import('../../src/ui/preview/embedded/storyParts'),
        renderer(),
      ],
    );
    ({ screen } = await import('../../packages/addon-compose/src/screen'));
    modules['./home.stories.ts'] = {
      default: { title: 'Pages/Home', ...screen(FILE, KEY) },
      Screen: {},
    };
    modules['./other.stories.ts'] = {
      default: { title: 'Pages/Other' },
      Screen: { render: () => h('p', null, 'other') },
    };
    const load = (path: string): Promise<CsfModule> => Promise.resolve(modules[path] ?? {});
    const made = createController({
      index: { v: 5, entries },
      renderer: own,
      // The MSW addon puts its worker into the context like this
      preview: {
        loaders: [
          (context: StoryContext) => {
            Object.assign(context, {
              msw: { use: (...handlers: unknown[]) => mocked.push(...handlers) },
            });
          },
        ],
      },
      globals: {},
      load,
      post: () => undefined,
    });
    controller = made;
    hub().bridge = {
      post: (event, args) => {
        posted.push([event, args]);
      },
      navigate: () => undefined,
      rerender: () => void made.rerender(),
      context: renderedContext,
      entries: () => Object.values(entries),
      storyUrl: (id) => id,
      parts: storyParts({ entries: () => entries, load, renderer: own }),
    };
    await made.select('home--screen', 'story');
    await flush();
  });

  return {
    KEY,
    log,
    posted,
    mocked,
    root,
    node,
    drawn,
    draft,
    part,
    select: (id: string): Promise<void> => controller.select(id, 'story'),
  };
}
