/** Storybook's doc blocks in the project's React components, and the blocks they share with MDX. */
import { describe, expect, test } from 'bun:test';

import { createElement, Fragment as ReactFragment, type ReactNode } from 'react';

import { Fragment, jsx, jsxs } from '../../src/client/mdx/jsx-runtime';
import { activeScope } from '../../src/client/mdx/scope';
import {
  AnchorMdx as DomAnchorMdx,
  Canvas as DomCanvas,
  Description as DomDescription,
  HeaderMdx as DomHeaderMdx,
  Meta as DomMeta,
  Source as DomSource,
  Subtitle as DomSubtitle,
  Title as DomTitle,
} from '../../src/client/preview/mdx/blocks';
import {
  AnchorMdx,
  anchorBlockIdFromId,
  Canvas,
  CodeOrSourceMdx,
  Description,
  HeaderMdx,
  HeadersMdx,
  Markdown,
  PRIMARY_STORY,
  Subtitle,
  Title,
} from '../../src/client/preview/mdx/reactBlocks';
import { flush } from '../dom';
import { attached, autodocs, cleanups, csf, page } from '../reactDocsPage';

type Scrollable = HTMLElement & { scrollIntoView: () => void };

describe("Storybook's blocks in React", () => {
  test('soroe blocks render inside React components', async () => {
    const mod = csf({
      componentSubtitle: 'Component subtitle',
      docs: { description: { component: 'From parameters' } },
    });
    function Header(): ReactNode {
      return createElement(
        ReactFragment,
        null,
        createElement(Title),
        createElement(Subtitle),
        createElement(Description),
        createElement(Canvas, { of: mod['Small'] }),
        createElement(Markdown, null, '**md**'),
      );
    }
    const out = await page({ content: attached(() => jsx(Header, {}), mod), mod });
    expect(out.querySelector('h1')?.textContent).toBe('Button');
    expect(out.querySelector('.soroe-docs-subtitle')?.textContent).toBe('Component subtitle');
    expect(out.querySelector('[data-part="description"]')?.textContent).toBe('From parameters');
    expect(out.querySelector('.soroe-docs-story')).not.toBeNull();
    expect(out.querySelector('strong')?.textContent).toBe('md');
  });

  test('HeaderMdx, HeadersMdx, AnchorMdx, CodeOrSourceMdx', async () => {
    const scrolled: string[] = [];
    function Parts(): ReactNode {
      return createElement(
        ReactFragment,
        null,
        createElement(HeaderMdx, { as: 'h2', id: 'intro' }, 'Intro'),
        createElement(HeaderMdx, null, 'Plain'),
        createElement(HeadersMdx['h3'] ?? 'h3', { id: 'three' }, 'Three'),
        createElement(AnchorMdx, { href: '#intro' }, 'to intro'),
        createElement(AnchorMdx, { href: 'https://example.com', target: '_blank' }, 'out'),
        createElement(CodeOrSourceMdx, null, 'inline'),
        createElement(CodeOrSourceMdx, { className: 'language-css' }, 'a { b: c }'),
        createElement(CodeOrSourceMdx, null, 'line 1\nline 2'),
      );
    }
    const out = await page({ content: () => jsx(Parts, {}) });
    const h2 = out.querySelector<Scrollable>('h2#intro');
    expect(h2?.querySelector('a.sbdocs-anchor')?.getAttribute('href')).toBe('#intro');
    expect(out.querySelector('h1')?.textContent).toBe('Plain');
    expect(out.querySelector('h3#three')?.textContent).toBe('Three');
    if (h2 !== null) {
      h2.scrollIntoView = () => {
        scrolled.push('intro');
      };
    }
    const [inPage, external] = out.querySelectorAll<HTMLElement>('a:not(.sbdocs-anchor)');
    inPage?.click();
    expect(scrolled).toEqual(['intro']);
    expect(external?.getAttribute('target')).toBe('_blank');
    expect([...out.querySelectorAll('code')].map((c) => c.className)).toEqual([
      '',
      'language-css',
      'language-text',
    ]);
    expect(PRIMARY_STORY).toBe('^');
    expect(anchorBlockIdFromId('a--b')).toBe('anchor--a--b');
  });
});

describe('blocks shared with MDX', () => {
  test('the DOM HeaderMdx and AnchorMdx of MDX files', async () => {
    const scrolled: string[] = [];
    const out = await page({
      content: () =>
        jsxs(Fragment, {
          children: [
            jsx(DomHeaderMdx, { as: 'h2', id: 'top', children: 'Top' }),
            jsx(DomHeaderMdx, { children: 'No id' }),
            jsx(DomAnchorMdx, { href: '#top', children: 'up' }),
            jsx(DomAnchorMdx, { children: 'no href' }),
          ],
        }),
    });
    const top = out.querySelector<Scrollable>('h2#top');
    expect(top?.querySelector('a.sbdocs-anchor')).not.toBeNull();
    if (top !== null) {
      top.scrollIntoView = () => {
        scrolled.push('top');
      };
    }
    expect(out.querySelector('h1')?.textContent).toBe('No id');
    const [up, plain] = out.querySelectorAll<HTMLElement>('a:not(.sbdocs-anchor)');
    up?.click();
    expect(scrolled).toEqual(['top']);
    expect(plain?.hasAttribute('href')).toBe(false);
  });

  test('a docs.page template is attached to its CSF file', async () => {
    const out = await page({
      entry: autodocs,
      page: () =>
        jsxs(Fragment, {
          children: [
            jsx(DomMeta, { isTemplate: true }),
            jsx(DomTitle, {}),
            jsx(DomSubtitle, {}),
            jsx(DomDescription, {}),
          ],
        }),
      mod: csf({ docs: { subtitle: 'From docs.subtitle' } }),
    });
    expect(out.querySelector('h1')?.textContent).toBe('Button');
    expect(out.querySelector('.soroe-docs-subtitle')?.textContent).toBe('From docs.subtitle');
    expect(out.querySelector('[data-part="description"]')?.textContent).toBe('Meta JSDoc');
  });

  test('Canvas: sourceState, docs.canvas.sourceState and additionalActions; Source copies', async () => {
    const clicked: string[] = [];
    const writes: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (t: string) => {
          if (t === 'fail') throw new Error('denied');
          writes.push(t);
        },
      },
    });
    const mod = csf({ docs: { canvas: { sourceState: 'shown' } } });
    const out = await page({
      mod,
      content: attached(
        () =>
          jsxs(Fragment, {
            children: [
              jsx(DomCanvas, {
                of: mod['Primary'],
                additionalActions: [{ title: 'Do it', onClick: () => clicked.push('do') }],
              }),
              jsx(DomCanvas, { of: mod['Small'], sourceState: 'none' }),
              jsx(DomCanvas, { of: mod['Small'], sourceState: 'hidden' }),
              jsx(DomSource, { code: 'const a = 1;' }),
              jsx(DomSource, { code: 'fail' }),
            ],
          }),
        mod,
      ),
    });
    await flush();
    const sections = out.querySelectorAll('.soroe-docs-story');
    expect(sections[0]?.querySelector('details')?.open).toBe(true);
    expect(sections[1]?.querySelector('details')).toBeNull();
    expect(sections[2]?.querySelector('details')?.open).toBe(false);
    sections[0]?.querySelector<HTMLElement>('.soroe-docs-actions button')?.click();
    expect(clicked).toEqual(['do']);
    const [copy, failing] = out.querySelectorAll<HTMLElement>(
      '.soroe-docs-code-block .soroe-docs-copy',
    );
    expect(copy?.textContent).toBe('Copy code');
    copy?.click();
    failing?.click();
    await flush();
    expect(writes).toEqual(['const a = 1;']);
    expect(copy?.textContent).toBe('Copied');
    expect(failing?.textContent).toBe('Copy code');
  });

  test('blocks find the page on screen after the MDX call returned, not after it is gone', async () => {
    await page({ content: () => jsx('p', { children: 'x' }) });
    expect(activeScope().entry.id).toBe('page--docs');
    cleanups.splice(0).forEach((c) => {
      c();
    });
    expect(() => activeScope()).toThrow('only be used inside an MDX docs page');
  });
});
