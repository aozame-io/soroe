import type { IndexEntry, StoryIndex } from './types';

/**
 * Stories shown on a generated docs page: every story whose id has the page's component part
 * (`components-button--docs` → `components-button--*`). CSF files that share a title *and* a meta id
 * share the page; files with their own `id` get their own page, as in Storybook.
 */
export function docsStories(index: StoryIndex, docs: IndexEntry): IndexEntry[] {
  const kind = docs.id.slice(0, docs.id.lastIndexOf('--') + 2);
  return Object.values(index.entries).filter((e) => e.type === 'story' && e.id.startsWith(kind));
}
