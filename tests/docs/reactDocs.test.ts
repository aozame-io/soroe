/**
 * Docs pages with the project's own React doc components (Storybook-style custom blocks, `useOf`,
 * `docs.container`, `docs.components`, `docs.page`), in happy-dom with the vanilla renderer.
 */
import { describe, expect, spyOn, test } from 'bun:test';

import { Component, createElement, memo, useState, type ReactNode } from 'react';

import { Fragment, jsx, jsxs, reactIslands } from '../../src/client/mdx/jsx-runtime';
import { useOf, useOf as resolveOf } from '../../src/client/preview/mdx/blocks';
import { docsPage } from '../../src/client/preview/mdx/mdxDocs';
import { DocsContainer } from '../../src/client/preview/mdx/reactBlocks';
import { DomNode } from '../../src/client/preview/mdx/reactIslands';
import { GLOBALS_UPDATED, SET_GLOBALS } from '../../src/coreEvents';
import { flush } from '../dom';
import { attached, autodocs, csf, page, shared } from '../reactDocsPage';

describe('React components on an MDX page', () => {
  test('importing the blocks turns React on for the page', async () => {
    expect(reactIslands()).toBeDefined();
    // What @soroe/soroe/storybook-compat gives docs pages when the project has React
    const { loadDocsReact } = await import('../../src/client/preview/mdx/docsReactLoad');
    expect(await loadDocsReact()).toHaveProperty('useOf');
  });

  test('hooks, DOM children, DOM components inside React, class and memo components', async () => {
    const clicks: string[] = [];
    function Counter({ children }: { children?: ReactNode }): ReactNode {
      const [n, setN] = useState(1);
      return createElement(
        'button',
        { className: 'counter', onClick: () => setN(n + 1) },
        `n=${n}`,
        children,
      );
    }
    // Written for the MDX runtime (an `export const` in an .mdx file): returns DOM
    const DomPart = (p: { label: string }): Node =>
      jsxs('section', { className: 'dom-part', children: [p.label, jsx(Counter, {})] });
    class Legacy extends Component<{ text: string }> {
      override render(): ReactNode {
        return createElement('em', { onClick: () => clicks.push('em') }, this.props.text);
      }
    }
    const Memo = memo(function Strong({ text }: { text: string }) {
      return createElement('strong', null, text);
    });
    function Wrapper({ children }: { children?: ReactNode }): ReactNode {
      return createElement('div', { className: 'wrapper' }, children);
    }

    const out = await page({
      content: () =>
        jsxs(Fragment, {
          children: [
            jsx(Counter, { children: [jsx('b', { children: 'dom child' }), 'text'] }),
            jsx(Wrapper, { children: jsx(DomPart, { label: 'part' }) }),
            jsx(Legacy, { text: 'class' }),
            jsx(Memo, { text: 'memo' }),
          ],
        }),
    });
    const counter = out.querySelector<HTMLElement>('.counter');
    counter?.click();
    await flush();
    expect(counter?.textContent).toBe('n=2dom childtext');
    expect(out.querySelector('.wrapper .dom-part')?.textContent).toBe('partn=1');
    out.querySelector<HTMLElement>('em')?.click();
    expect(clicks).toEqual(['em']);
    expect(out.querySelector('strong')?.textContent).toBe('memo');
  });

  test('a component that throws is reported, the rest of the page renders', async () => {
    const error = spyOn(console, 'error').mockImplementation(() => undefined);
    function Broken(): ReactNode {
      throw new Error('broken block');
    }
    const out = await page({
      content: () => jsxs(Fragment, { children: [jsx(Broken, {}), jsx('p', { children: 'ok' })] }),
    });
    expect(out.querySelector('p')?.textContent).toBe('ok');
    expect(error.mock.calls.some((c) => String(c[0]).includes('[soroe] a React component'))).toBe(
      true,
    );
    error.mockRestore();
  });

  test('DomNode keeps a node that is already in place', () => {
    const node = document.createElement('i');
    const el = document.createElement('div');
    document.body.append(el);
    const rendered = DomNode({ node }) as { props: { ref: (el: HTMLElement | null) => void } };
    rendered.props.ref(el);
    rendered.props.ref(el);
    rendered.props.ref(null);
    expect(el.firstChild).toBe(node);
  });
});

type MetaOf = {
  csfFile: { stories: Record<string, { name: string; tags: string[]; kind: string }> };
  preparedMeta: { tags: string[]; parameters: { fileName: string } };
};

describe('useOf', () => {
  test("'meta', 'story', 'component' and stories, in Storybook's shape", async () => {
    const seen = new Map<string, unknown>();
    function Probe(): ReactNode {
      const meta = useOf('meta', ['meta']) as MetaOf;
      seen.set(
        'stories',
        Object.values(meta.csfFile.stories).map((s) => s.name),
      );
      seen.set('tags', meta.preparedMeta.tags);
      seen.set('fileName', meta.preparedMeta.parameters.fileName);
      seen.set('story', useOf('story'));
      seen.set('component', useOf('component'));
      seen.set('byExport', useOf(shared['Small']));
      seen.set('byFile', useOf(shared));
      return null;
    }
    await page({ content: attached(() => jsx(Probe, {})) });
    expect(seen.get('stories')).toEqual(['Primary', 'Small one']);
    expect(seen.get('tags')).toEqual(expect.arrayContaining(['dev', 'test', 'own']));
    expect(seen.get('fileName')).toBe('./Button.stories.ts');
    expect(seen.get('story')).toMatchObject({ type: 'story', story: { name: 'Primary' } });
    expect(seen.get('component')).toMatchObject({ type: 'component', component: 'my-button' });
    expect(seen.get('byExport')).toMatchObject({
      story: { storyName: 'Small one', kind: 'Comp/Button' },
    });
    expect(seen.get('byFile')).toMatchObject({ type: 'meta' });
  });

  test('errors as in Storybook', async () => {
    const errors: string[] = [];
    const tryOf = (of: unknown, types?: readonly string[]): Node => {
      try {
        // Outside a component on purpose: the errors come the same way
        resolveOf(of, types);
      } catch (error) {
        errors.push(String(error));
      }
      return document.createDocumentFragment();
    };
    await page({
      content: () =>
        jsxs(Fragment, {
          children: [
            jsx(() => tryOf('meta'), {}),
            jsx(() => tryOf('story'), {}),
            jsx(() => tryOf('component'), {}),
            jsx(() => tryOf({}), {}),
          ],
        }),
    });
    await page({ content: attached(() => jsx(() => tryOf('story', ['meta']), {})) });
    expect(errors).toHaveLength(5);
    errors.slice(0, 3).forEach((e) => {
      expect(e).toContain('No CSF file attached');
    });
    expect(errors[3]).toContain("Unexpected 'of' value");
    expect(errors[4]).toContain("resolved to a 'story' type");
  });
});

type Channel = {
  last: (e: string) => unknown;
  on: (e: string, l: () => void) => void;
  off: (e: string, l: () => void) => void;
  emit: (e: string) => void;
};
type Context = {
  channel: Channel;
  projectAnnotations: { parameters: unknown };
  attachedCSFFiles: Set<unknown>;
};

describe('docs parameters', () => {
  test('docs.container wraps the page and gets the docs context', async () => {
    const got: Record<string, unknown> = {};
    function Container({ context, children }: { context: Context; children?: ReactNode }) {
      const listener = (): void => {
        got['heard'] = true;
      };
      context.channel.on('custom', listener);
      context.channel.emit('custom');
      context.channel.off('custom', listener);
      got['set'] = context.channel.last(SET_GLOBALS);
      got['updated'] = context.channel.last(GLOBALS_UPDATED);
      got['other'] = context.channel.last('other');
      got['params'] = context.projectAnnotations.parameters;
      got['files'] = context.attachedCSFFiles.size;
      return createElement(DocsContainer, { context }, children);
    }
    const out = await page({
      preview: { parameters: { docs: { container: Container }, layout: 'padded' } },
      content: attached(() => jsx('p', { children: 'inside' })),
    });
    expect(out.querySelector('[data-docs-container] .sbdocs-content p')?.textContent).toBe(
      'inside',
    );
    expect(got['set']).toEqual([{ globals: { theme: 'dark' }, globalTypes: {} }]);
    expect(got['updated']).toEqual([
      { globals: { theme: 'dark' }, userGlobals: { theme: 'dark' }, storyGlobals: {} },
    ]);
    expect(got['other']).toBeUndefined();
    expect(got['heard']).toBe(true);
    expect(got['params']).toMatchObject({ layout: 'padded' });
    expect(got['files']).toBe(1);
  });

  test('docs.components reach the MDX content, meta over preview', async () => {
    function H1({ children }: { children?: ReactNode }): ReactNode {
      return createElement('h1', { className: 'project-h1' }, children);
    }
    function P({ children }: { children?: ReactNode }): ReactNode {
      return createElement('p', { className: 'meta-p' }, children);
    }
    const out = await page({
      preview: { parameters: { docs: { components: { h1: H1, p: 'p' } } } },
      entry: autodocs,
      page: (props: { components: Record<string, unknown> }) =>
        jsxs(Fragment, {
          children: [
            jsx(props.components['h1'], { children: 'Hello' }),
            jsx(props.components['p'], { children: 'Para' }),
          ],
        }),
      mod: csf({ docs: { components: { p: P } } }),
    });
    expect(out.querySelector('.project-h1')?.textContent).toBe('Hello');
    expect(out.querySelector('.meta-p')?.textContent).toBe('Para');
  });

  test('docs.page: meta over preview, only components', () => {
    const fromPreview = (): Node => document.createDocumentFragment();
    const fromMeta = (): Node => document.createDocumentFragment();
    const preview = { parameters: { docs: { page: fromPreview } } };
    expect(docsPage(preview, {})).toBe(fromPreview);
    expect(docsPage(preview, { parameters: { docs: { page: fromMeta } } })).toBe(fromMeta);
    expect(docsPage({ parameters: { docs: { page: 'nope' } } }, {})).toBeUndefined();
    expect(docsPage({}, undefined)).toBeUndefined();
  });
});
