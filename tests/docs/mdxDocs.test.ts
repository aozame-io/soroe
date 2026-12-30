/** The DOM JSX runtime of compiled MDX pages and the doc blocks, in happy-dom. */
import { describe, expect, test } from 'bun:test';

import type { IndexEntry, RendererModule } from '../../src/shared/types';
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  sourceSnippet as vanillaSnippet,
  unmount as vanillaUnmount,
} from '../../src/story/renderers/vanilla';
import type { CsfModule } from '../../src/story/run/compose';
import { Fragment, append, block, jsx, jsxs } from '../../src/ui/mdx/jsx-runtime';
import { activeScope, showScope, withScope, type MdxScope } from '../../src/ui/mdx/scope';
import { renderMdxDocs } from '../../src/ui/preview/mdx/mdxDocs';
import { setupDom } from '../support/dom';

setupDom();

const vanilla = {
  render: vanillaRender,
  unmount: vanillaUnmount,
  defaultRender: vanillaDefaultRender,
  sourceSnippet: vanillaSnippet,
} satisfies RendererModule;

describe('MDX runtime and doc blocks', () => {
  const entry = (id: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
    id,
    title: 'Comp/Button',
    name: id,
    exportName: id,
    importPath: './Button.stories.ts',
    type: 'story',
    tags: [],
    ...more,
  });
  const meta = {
    title: 'Comp/Button',
    component: 'my-button',
    argTypes: { label: { description: 'Label text' } },
  };
  const csf: CsfModule = {
    default: meta,
    Primary: { args: { label: 'P' } },
    Secondary: { args: { label: 'S' } },
  };
  const emptyCsf: CsfModule = { default: { title: 'Empty' } };
  const index = {
    v: 5 as const,
    entries: {
      'comp-button--primary': entry('Primary', {
        id: 'comp-button--primary',
        description: '<p>Primary desc</p>',
        source: '{ args: { label: "P" } }',
      }),
      'comp-button--secondary': entry('Secondary', { id: 'comp-button--secondary' }),
      'page--docs': entry('Docs', {
        id: 'page--docs',
        title: 'Guides/Page',
        name: 'Docs',
        type: 'docs',
        importPath: './Page.mdx',
        description: '<p>Page desc</p>',
        storiesImports: ['./Button.stories.ts', './Empty.stories.ts'],
      }),
    },
  };

  let cleanups: (() => void)[] = [];
  const render = async (content: () => unknown): Promise<HTMLElement> => {
    const container = document.createElement('div');
    const cleanup = await renderMdxDocs({
      entry: index.entries['page--docs'],
      index,
      preview: {},
      renderer: vanilla,
      globals: {},
      container,
      load: async (p) => {
        if (p === './Page.mdx') return { default: content };
        return p === './Empty.stories.ts' ? emptyCsf : csf;
      },
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
    });
    cleanups.push(cleanup);
    return container;
  };

  test('JSX runtime: elements, props, fragments and user components', async () => {
    const clicks: string[] = [];
    const Shout = (p: { text: string }) => `<b>${p.text}</b>`;
    const out = await render(() =>
      jsxs(Fragment, {
        children: [
          jsx('h1', { className: 'big', id: 1, hidden: true, skip: false, children: ['Title', 2] }),
          jsx('p', { style: { color: 'red' }, onClick: () => clicks.push('p'), children: null }),
          jsx(Shout, { text: 'hey' }),
          [jsx('i', { children: 'nested' })],
          true,
        ],
      }),
    );
    expect(out.querySelector('h1')?.outerHTML).toBe('<h1 class="big" id="1" hidden="">Title2</h1>');
    (out.querySelector('p') as HTMLElement).click();
    expect(clicks).toEqual(['p']);
    expect((out.querySelector('p') as HTMLElement).style.color).toBe('red');
    expect(out.querySelector('[data-mdx-component]')?.innerHTML).toBe('<b>hey</b>');
    expect(out.querySelector('i')?.textContent).toBe('nested');
    expect(() => jsx(42, {})).toThrow('Unsupported JSX element type');
    cleanups.forEach((c) => {
      c();
    });
    cleanups = [];
    expect(out.querySelector('[data-mdx-component]')?.innerHTML).toBe('');
  });

  test('a user component that fails to render shows its error in place', async () => {
    const out = await render(() =>
      jsx(() => {
        throw new Error('component broke');
      }, {}),
    );
    expect(out.querySelector('[data-mdx-component]')?.textContent).toBe('component broke');
  });

  test('doc blocks attached with <Meta of>', async () => {
    const blocks = await import('../../src/ui/preview/mdx/blocks');
    const out = await render(() =>
      jsxs(Fragment, {
        children: [
          jsx(blocks.Meta, { of: csf }),
          jsx(blocks.Title, {}),
          jsx(blocks.Title, { children: 'Explicit' }),
          jsx(blocks.Subtitle, { children: 'Sub' }),
          jsx(blocks.Subtitle, {}),
          jsx(blocks.Description, {}),
          jsx(blocks.Description, { of: csf['Primary'] }),
          jsx(blocks.Primary, {}),
          jsx(blocks.Canvas, { of: csf['Secondary'], sourceState: 'none' }),
          jsx(blocks.Story, { of: csf['Primary'] }),
          jsx(blocks.Stories, {}),
          jsx(blocks.Stories, { title: 'All', includePrimary: true }),
          jsx(blocks.ArgTypes, { of: csf }),
          jsx(blocks.Controls, { of: csf['Primary'] }),
          jsx(blocks.Source, { of: csf['Primary'] }),
          jsx(blocks.Source, { code: 'const x = 1;' }),
        ],
      }),
    );
    expect([...out.querySelectorAll('h1')].map((h) => h.textContent)).toEqual([
      'Button',
      'Explicit',
    ]);
    expect(out.querySelector('.soroe-docs-subtitle')?.textContent).toBe('Sub');
    expect(
      [...out.querySelectorAll('[data-part="description"]')].map((d) => d.textContent),
    ).toEqual(['Page desc', 'Primary desc', 'Primary desc']);
    expect(out.querySelectorAll('.soroe-docs-story').length).toBe(6);
    expect(out.querySelector('.soroe-docs-mount my-button')?.getAttribute('label')).toBe('P');
    expect([...out.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['Stories', 'All']);
    expect(out.querySelectorAll('.soroe-args-table').length).toBe(1);
    expect(out.querySelectorAll('.soroe-args-controls').length).toBe(1);
    expect(
      [...out.querySelectorAll('.soroe-docs-code-block pre')].map((c) => c.textContent),
    ).toEqual(['<my-button label="P"></my-button>', 'const x = 1;']);
  });

  test('doc blocks explain what is missing', async () => {
    const blocks = await import('../../src/ui/preview/mdx/blocks');
    const sameMeta = { ...csf };
    const out = await render(() =>
      jsxs(Fragment, {
        children: [
          jsx(blocks.Title, {}),
          jsx(blocks.Stories, {}),
          jsx(blocks.Canvas, { of: { unknown: true } }),
          jsx(blocks.Primary, {}),
          jsx(blocks.Source, { of: 'nothing' }),
          jsx(blocks.ArgTypes, { of: 'nothing' }),
          jsx(blocks.Story, { of: 'nothing' }),
          // A bundler's own namespace object for the same module still resolves (same meta).
          jsx(blocks.Meta, { of: sameMeta }),
          jsx(blocks.Title, {}),
          jsx(blocks.Meta, { of: emptyCsf }),
          jsx(blocks.Primary, {}),
          jsx(blocks.Meta, {}),
        ],
      }),
    );
    const errors = [...out.querySelectorAll('.soroe-docs-error')].map((e) => e.textContent);
    expect(errors[0]).toBe('<Stories>: add <Meta of={...} /> first.');
    expect(errors.filter((e) => e.includes('could not find the story')).length).toBe(5);
    expect(errors.at(-1)).toBe('<Primary>: ./Empty.stories.ts has no stories.');
    expect([...out.querySelectorAll('h1')].map((h) => h.textContent)).toEqual(['Page', 'Button']);
  });

  test('stories or tables of files that the page did not import render as empty boxes', async () => {
    const container = document.createElement('div');
    const docs = index.entries['page--docs'];
    await renderMdxDocs({
      entry: { ...docs, storiesImports: [] },
      index,
      preview: {},
      renderer: vanilla,
      globals: {},
      container,
      load: async () => ({
        default: () => {
          const scope = activeScope();
          const story = index.entries['comp-button--primary'];
          return [scope.story(story, {}), scope.argsTable(story, {})];
        },
      }),
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
    });
    expect(container.querySelector('article')?.innerHTML).toBe('<div></div><div></div>');
    await expect(
      renderMdxDocs({
        entry: docs,
        index,
        preview: {},
        renderer: vanilla,
        globals: {},
        container,
        load: async () => ({}),
        withActions: (_p, args) => args,
        onNavigate: () => undefined,
      }),
    ).rejects.toThrow('has no default export');
  });

  test('scope and block helpers', () => {
    showScope(undefined);
    expect(() => activeScope()).toThrow('only be used inside an MDX docs page');
    const scope = { entry: index.entries['page--docs'] } as MdxScope;
    expect(withScope(scope, () => activeScope())).toBe(scope);
    const frag = document.createDocumentFragment();
    append(frag, [null, undefined, false, 'a', 1, document.createElement('b'), {}]);
    expect(frag.textContent).toBe('a1');
    const Block = block(() => document.createElement('hr'));
    expect(Block({})).toBeInstanceOf(HTMLElement);
  });
});
