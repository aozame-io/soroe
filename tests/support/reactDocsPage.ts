/**
 * A docs page with the project's own React doc components, rendered in happy-dom with the vanilla
 * renderer, for the React docs tests. Importing it loads React for docs pages (./reactBlocks).
 */
import { afterEach, beforeAll } from 'bun:test';

import type { IndexEntry } from '../../src/shared/types';
import type { CsfModule } from '../../src/story/run/compose';
import { Fragment, jsx, jsxs } from '../../src/ui/mdx/jsx-runtime';
import { Meta } from '../../src/ui/preview/mdx/blocks';
import { renderMdxDocs } from '../../src/ui/preview/mdx/mdxDocs';
// (./docsPage sets up happy-dom)
import { vanilla } from './docsPage';
import { flush } from './dom';

const story = (name: string): IndexEntry => ({
  id: `comp-button--${name.toLowerCase()}`,
  title: 'Comp/Button',
  name,
  exportName: name,
  importPath: './Button.stories.ts',
  type: 'story',
  tags: ['dev', 'autodocs'],
  description: `<p>${name} desc</p>`,
});
const mdxPage: IndexEntry = {
  id: 'page--docs',
  title: 'Guides/Page',
  name: 'Docs',
  exportName: '',
  importPath: './Page.mdx',
  type: 'docs',
  tags: [],
  description: '<p>Meta JSDoc</p>',
  storiesImports: ['./Button.stories.ts'],
};
export const autodocs: IndexEntry = {
  ...mdxPage,
  id: 'comp-button--docs',
  title: 'Comp/Button',
  importPath: './Button.stories.ts',
  storiesImports: [],
};
const index = {
  v: 5 as const,
  entries: { 'comp-button--primary': story('Primary'), 'comp-button--small': story('Small') },
};
export const csf = (parameters: Record<string, unknown> = {}): CsfModule => ({
  default: { title: 'Comp/Button', component: 'my-button', tags: ['own'], parameters },
  Primary: { args: { label: 'P' } },
  Small: { args: { label: 'S' }, name: 'Small one' },
});

// Storybook's blocks for React turn React on for docs pages
beforeAll(async () => {
  await import('../../src/ui/preview/mdx/reactBlocks');
});

/** The CSF file pages load unless a test gives its own. */
export const shared = csf();

export const cleanups: (() => void)[] = [];
afterEach(async () => {
  cleanups.splice(0).forEach((c) => {
    c();
  });
  document.body.innerHTML = '';
  // React finishes the unmount in a later task; let it run while happy-dom is still there
  await flush();
});

type Render = {
  content?: (props: { components: Record<string, unknown> }) => unknown;
  preview?: unknown;
  mod?: CsfModule;
  entry?: IndexEntry;
  page?: unknown;
};

export async function page(o: Render): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.append(container);
  cleanups.push(
    await renderMdxDocs({
      entry: o.entry ?? mdxPage,
      index,
      preview: o.preview ?? {},
      renderer: vanilla,
      globals: { theme: 'dark' },
      container,
      load: async (p) => (p === './Page.mdx' ? { default: o.content } : (o.mod ?? shared)),
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
      ...(o.page === undefined ? {} : { page: o.page }),
    }),
  );
  await flush();
  return container;
}

/** A page attached to `mod`; `children` runs inside the page (where JSX calls must happen). */
export const attached =
  (children: () => unknown, mod = shared) =>
  (): Node =>
    jsxs(Fragment, { children: [jsx(Meta, { of: mod }), children()] });
