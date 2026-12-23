/** Style-guide and text doc blocks and heading ids. */
import { describe, expect, test } from 'bun:test';

import { Fragment, jsx, jsxs } from '../../src/client/mdx/jsx-runtime';
import { createSlugger } from '../../src/client/mdx/slugs';
import {
  Anchor,
  ColorItem,
  ColorPalette,
  Heading,
  IconGallery,
  IconItem,
  Markdown,
  Subheading,
  Typeset,
  Unstyled,
  Wrapper,
  anchorBlockIdFromId,
} from '../../src/client/preview/mdx/blocks';
import { mdx } from '../docsPage';

describe('style-guide blocks', () => {
  test('ColorPalette lists ColorItems with swatches and labels', async () => {
    const out = await mdx(() =>
      jsxs(ColorPalette, {
        children: [
          jsx(ColorItem, { title: 'Brand', subtitle: 'Main', colors: ['#f00', 'blue'] }),
          jsx(ColorItem, { title: 'Gray', colors: { light: '#eee', dark: '#333' } }),
        ],
      }),
    );
    const palette = out.querySelector('.docblock-colorpalette');
    expect(palette?.classList.contains('sb-unstyled')).toBe(true);
    expect(palette?.querySelector('.soroe-color-heading')?.textContent).toBe('NameSwatches');
    const items = [...out.querySelectorAll('.soroe-color-item')];
    expect(items.map((i) => i.querySelector('.soroe-color-title')?.textContent)).toEqual([
      'Brand',
      'Gray',
    ]);
    expect(items[0]?.querySelector('.soroe-color-subtitle')?.textContent).toBe('Main');
    const swatches = [...out.querySelectorAll<HTMLElement>('.soroe-swatch')];
    expect(swatches.map((s) => s.title)).toEqual(['#f00', 'blue', '#eee', '#333']);
    expect(swatches[1]?.style.getPropertyValue('--swatch')).toBe('blue');
    // An object labels each color with its key, and shows the value under it
    const labels = [...(items[1]?.querySelectorAll('.soroe-swatch-label') ?? [])];
    expect(labels.map((l) => l.textContent)).toEqual(['light#eee', 'dark#333']);
    expect(items[0]?.querySelector('.soroe-swatch-label span')).toBeNull();
  });

  test('IconGallery, Typeset, Unstyled and Wrapper', async () => {
    const icon = document.createElement('svg');
    const out = await mdx(() =>
      jsxs(Fragment, {
        children: [
          jsx(IconGallery, {
            children: jsx(IconItem, { name: 'Close', children: icon }),
          }),
          jsx(Typeset, {
            fontSizes: [12, '2em'],
            fontFamily: 'serif',
            fontWeight: 700,
            sampleText: 'Hi',
          }),
          jsx(Typeset, { fontSizes: [16], sampleText: '' }),
          jsx(Unstyled, { children: jsx('h2', { children: 'Raw' }) }),
          jsx(Wrapper, { children: 'Sans' }),
        ],
      }),
    );
    expect(out.querySelector('.docblock-icongallery .soroe-icon-specimen')?.firstChild).toBe(icon);
    expect(out.querySelector('.soroe-icon-label')?.textContent).toBe('Close');
    const [first, second] = [...out.querySelectorAll('.docblock-typeset')];
    const samples = [...(first?.querySelectorAll<HTMLElement>('.soroe-type-sample') ?? [])];
    expect(samples.map((s) => s.style.fontSize)).toEqual(['12px', '2em']);
    expect(samples[0]?.style.fontFamily).toBe('serif');
    expect(samples[0]?.style.fontWeight).toBe('700');
    expect(first?.querySelector('.soroe-type-label')?.textContent).toBe('12');
    expect(samples[0]?.textContent).toBe('Hi');
    expect(second?.querySelector('.soroe-type-sample')?.textContent).toBe(
      'Was he a beast if music could move him so?',
    );
    expect(out.querySelector('.sb-unstyled > h2')?.id).toBe('raw');
    const wrapper = [...out.querySelectorAll<HTMLElement>('article > div')].at(-1);
    expect(wrapper?.style.fontFamily).toBe('sans-serif');
    expect(wrapper?.textContent).toBe('Sans');
  });
});

describe('text blocks', () => {
  test('Heading, Subheading and MDX headings get ids like rehype-slug', async () => {
    const out = await mdx(() =>
      jsxs(Fragment, {
        children: [
          jsx('h2', { children: 'Getting started!' }),
          jsx(Heading, { children: 'Getting started' }),
          jsx(Subheading, { children: 'Props & events' }),
          jsx(Heading, { disableAnchor: true, children: 'Plain' }),
          jsx(Subheading, { children: jsx('em', { children: 'Rich' }) }),
          jsx('h3', { id: 'kept', children: 'Own id' }),
          jsx(Anchor, { storyId: 'comp-button--primary', children: 'x' }),
        ],
      }),
    );
    expect([...out.querySelectorAll('h2, h3')].map((h) => h.id)).toEqual([
      'getting-started',
      'getting-started-1',
      'props--events',
      '',
      '',
      'kept',
    ]);
    const anchor = out.querySelector('.sb-anchor');
    expect(anchor?.id).toBe('anchor--comp-button--primary');
    expect(anchorBlockIdFromId('a--b')).toBe('anchor--a--b');
  });

  test('slugger numbers repeats and keeps letters of every script', () => {
    const s = createSlugger();
    expect(['ボタン の 使い方', 'A', 'a', 'a-1', 'a'].map((t) => s.slug(t))).toEqual([
      'ボタン-の-使い方',
      'a',
      'a-1',
      'a-1-1',
      'a-2',
    ]);
  });

  test('Markdown renders GFM, dedents, highlights code and adds heading ids', async () => {
    const out = await mdx(() =>
      jsxs(Fragment, {
        children: [
          jsx(Markdown, {
            children: `
              ## Read me

              | a | b |
              | - | - |
              | 1 | 2 |

              \`\`\`ts
              const x = 1;
              \`\`\`
            `,
          }),
          jsx(Markdown, {}),
        ],
      }),
    );
    const [md, empty] = [...out.querySelectorAll('[data-part="markdown"]')];
    expect(md?.querySelector('h2')?.id).toBe('read-me');
    expect(md?.querySelector('td')?.textContent).toBe('1');
    expect(md?.querySelector('pre code .soroe-tk-keyword')?.textContent).toBe('const');
    expect(empty?.innerHTML).toBe('');
  });

  test('Markdown only takes a string', () => {
    expect(() => Markdown({ children: [1] })).toThrow('only accepts children as a single string');
  });
});

test('inline SVG in MDX is created in the SVG namespace', async () => {
  const out = await mdx(() =>
    jsx('svg', { viewBox: '0 0 10 10', children: jsx('circle', { r: 4 }) }),
  );
  expect(out.querySelector('svg')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(out.querySelector('circle')?.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(out.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 10 10');
});
