/** The table of contents beside docs pages (`parameters.docs.toc`). */
import { describe, expect, test } from 'bun:test';

import { Fragment, jsx, jsxs } from '../../src/client/mdx/jsx-runtime';
import { renderDocs } from '../../src/client/preview/docs';
import { Canvas, Meta, Subheading } from '../../src/client/preview/mdx/blocks';
import { addTableOfContents, tocParameters } from '../../src/client/preview/toc';
import { cleanups, csf, index, mdx, page, vanilla } from '../docsPage';

describe('table of contents', () => {
  test('parameters.docs.toc: true, an object, or off', () => {
    const p = (toc: unknown): unknown => ({ parameters: { docs: { toc } } });
    expect(tocParameters({}, {})).toBeUndefined();
    expect(tocParameters(p(true), {})).toEqual({});
    expect(tocParameters(p(true), p(false))).toBeUndefined();
    expect(tocParameters({ parameters: { docs: 1 } }, undefined)).toBeUndefined();
    expect(
      tocParameters({}, p({ title: 'On this page', headingSelector: 'h2, h3', disable: false })),
    ).toEqual({
      contentsSelector: undefined,
      disable: false,
      headingSelector: 'h2, h3',
      ignoreSelector: undefined,
      title: 'On this page',
    });
  });

  test('MDX page: lists h3 headings, not those in stories, and follows the scroll', async () => {
    const mod = csf({ docs: { toc: true } });
    const out = await mdx(
      () =>
        jsxs(Fragment, {
          children: [
            jsx(Meta, { of: mod }),
            jsx('h2', { children: 'Intro' }),
            jsx('h3', { children: 'First' }),
            jsx('h3', { className: 'skip-toc', children: 'Skipped' }),
            jsx(Subheading, { children: 'Second' }),
            jsx(Canvas, {}),
          ],
        }),
      { mod },
    );
    const aside = out.querySelector('.soroe-with-toc > aside.soroe-toc');
    expect(aside?.previousElementSibling?.tagName).toBe('ARTICLE');
    const title = aside?.querySelector('h2');
    expect(title?.className).toBe('soroe-sr-only');
    expect(title?.textContent).toBe('Table of contents');
    expect(aside?.querySelector('nav')?.getAttribute('aria-labelledby')).toBe('table-of-contents');
    const links = [...(aside?.querySelectorAll('a') ?? [])];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#first', '#second']);
    // happy-dom puts every heading at the top: the last one above the line is the current one
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['false', 'true']);

    const second = out.querySelector<HTMLElement>('#second');
    if (second === null) throw new Error('no heading');
    let scrolled = 0;
    second.scrollIntoView = () => {
      scrolled += 1;
    };
    links[1]?.click();
    expect(scrolled).toBe(1);
    second.getBoundingClientRect = () => ({ top: 500 }) as DOMRect;
    globalThis.dispatchEvent(new Event('scroll'));
    expect(links.map((a) => a.getAttribute('aria-current'))).toEqual(['true', 'false']);
  });

  test('nests by level, takes a title and other selectors; disable keeps the empty column', () => {
    const article = document.createElement('article');
    article.innerHTML =
      '<h2 id="a">A</h2><h3 id="a1">A1</h3><h4 id="deep">D</h4><h2 id="b">B</h2><div class="docs-story"><h2 id="s">S</h2></div><h2>no id</h2>';
    const other = document.createElement('section');
    other.id = 'elsewhere';
    other.innerHTML = '<h2 id="x">X</h2><h2 id="y" class="no">Y</h2>';
    document.body.append(article, other);
    cleanups.push(
      addTableOfContents(article, { title: 'On this page', headingSelector: 'h2, h3, h4' }),
    );
    const nav = document.querySelector('.soroe-toc nav');
    expect(nav?.querySelector('h2')?.className).toBe('soroe-toc-title');
    expect(nav?.querySelector('h2')?.textContent).toBe('On this page');
    expect(nav?.querySelector(':scope > ul')?.outerHTML.replaceAll(/<a[^>]*>|<\/a>/gu, '')).toBe(
      '<ul><li>A<ul><li>A1<ul><li>D</li></ul></li></ul></li><li>B</li></ul>',
    );

    const second = document.createElement('article');
    document.body.append(second);
    addTableOfContents(second, {
      contentsSelector: '#elsewhere',
      headingSelector: 'h2',
      ignoreSelector: '.no',
    });
    expect([...document.querySelectorAll('.soroe-toc')].at(-1)?.textContent).toBe(
      'Table of contentsX',
    );

    const third = document.createElement('article');
    document.body.append(third);
    addTableOfContents(third, { disable: true })();
    expect([...document.querySelectorAll('.soroe-toc')].at(-1)?.innerHTML).toBe('');
  });

  test('autodocs page: story names are listed (h3) when the preview turns it on', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const docs = {
      ...page,
      id: 'comp-button--docs',
      importPath: './Button.stories.ts',
      title: 'Comp/Button',
    };
    cleanups.push(
      await renderDocs({
        mod: csf(),
        entry: docs,
        index: { v: 5, entries: { ...index.entries, [docs.id]: docs } },
        preview: { parameters: { docs: { toc: { title: 'Contents' } } } },
        renderer: vanilla,
        globals: {},
        container,
        withActions: (_p, args) => args,
        onNavigate: () => undefined,
      }),
    );
    expect([...container.querySelectorAll('.soroe-toc a')].map((a) => a.textContent)).toEqual([
      'Primary',
      'Small',
    ]);
    // Storybook と同じく、最初のストーリーの上に見出しは無い。ほかのストーリーの上にだけ出る
    expect([...container.querySelectorAll('.soroe-docs h2')].map((h2) => h2.id)).toEqual([
      'stories',
    ]);
  });
});
