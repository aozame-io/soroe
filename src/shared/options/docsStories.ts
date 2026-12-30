import type { IndexEntry, StoryIndex } from '../types';

/** Tags whose stories stay off docs pages (`tags: { x: { hideFromAutodocs: true } }` in the config). */
let hiddenTags = new Set<string>();

export function setHiddenFromAutodocs(tags: Iterable<string>): void {
  hiddenTags = new Set(tags);
}

/**
 * Stories shown on a generated docs page: every story whose id has the page's component part
 * (`components-button--docs` → `components-button--*`). CSF files that share a title *and* a meta id
 * share the page; files with their own `id` get their own page, as in Storybook.
 *
 * As in Storybook, tests (`.test()`) are left out, and once any story has the `autodocs` tag only
 * those that keep it are shown (`tags: ['!autodocs']` takes a story off the page).
 */
export function docsStories(index: StoryIndex, docs: IndexEntry): IndexEntry[] {
  const kind = docs.id.slice(0, docs.id.lastIndexOf('--') + 2);
  const stories = Object.values(index.entries).filter(
    (e) =>
      e.type === 'story' &&
      e.subtype !== 'test' &&
      e.id.startsWith(kind) &&
      !e.tags.some((t) => hiddenTags.has(t)),
  );
  return stories.some((e) => e.tags.includes('autodocs'))
    ? stories.filter((e) => e.tags.includes('autodocs'))
    : stories;
}
