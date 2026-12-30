/** A docs page (MDX or generated) rendered in happy-dom with the vanilla renderer, for docs tests. */
import { afterEach } from 'bun:test';

import type { Globals, IndexEntry, RendererModule } from '../../src/shared/types';
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  sourceSnippet as vanillaSnippet,
  unmount as vanillaUnmount,
} from '../../src/story/renderers/vanilla';
import type { CsfModule } from '../../src/story/run/compose';
import { renderMdxDocs } from '../../src/ui/preview/mdx/mdxDocs';
import { setupDom } from './dom';

// A story in an iframe (`docs.story.inline: false`) is not loaded, and that is fine here
setupDom('', { handleDisabledFileLoadingAsSuccess: true });

export const vanilla = {
  render: vanillaRender,
  unmount: vanillaUnmount,
  defaultRender: vanillaDefaultRender,
  sourceSnippet: vanillaSnippet,
} satisfies RendererModule;

const story = (name: string): IndexEntry => ({
  id: `comp-button--${name.toLowerCase()}`,
  title: 'Comp/Button',
  name,
  exportName: name,
  importPath: './Button.stories.ts',
  type: 'story',
  tags: [],
});
export const page: IndexEntry = {
  id: 'page--docs',
  title: 'Guides/Page',
  name: 'Docs',
  exportName: 'default',
  importPath: './Page.mdx',
  type: 'docs',
  tags: [],
  storiesImports: ['./Button.stories.ts'],
};
export const index = {
  v: 5 as const,
  entries: { 'comp-button--primary': story('Primary'), 'comp-button--small': story('Small') },
};
export const csf = (parameters: Record<string, unknown> = {}): CsfModule => ({
  default: { title: 'Comp/Button', component: 'my-button', parameters },
  Primary: { args: { label: 'P' } },
  Small: { args: { label: 'S' } },
});

export const cleanups: (() => void)[] = [];
afterEach(() => {
  cleanups.splice(0).forEach((c) => {
    c();
  });
  document.body.innerHTML = '';
});

export async function mdx(
  content: () => unknown,
  options: { preview?: unknown; mod?: CsfModule; globals?: Globals; page?: CsfModule } = {},
): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.append(container);
  cleanups.push(
    await renderMdxDocs({
      entry: page,
      index,
      preview: options.preview ?? {},
      renderer: vanilla,
      globals: options.globals ?? {},
      container,
      load: async (p) =>
        p === './Page.mdx' ? { default: content, ...options.page } : (options.mod ?? csf()),
      withActions: (_p, args) => args,
      onNavigate: () => undefined,
    }),
  );
  return container;
}
