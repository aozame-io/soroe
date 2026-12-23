/**
 * The addon's canvas half: the docs page of a component whose stories have play functions ends with a
 * diagram of what they do. Its code is loaded only on such a page.
 */
import type { IndexEntry } from '@soroe/soroe';
import { indexEntries, onDocsRendered } from '@soroe/soroe/preview-api';

/** The stories on the generated docs page that play. */
function playsOn(page: IndexEntry): IndexEntry[] {
  if (!page.tags.includes('autodocs')) return [];
  const kind = page.id.slice(0, page.id.lastIndexOf('--') + 2);
  return indexEntries().filter(
    (e) =>
      e.id.startsWith(kind) &&
      e.type === 'story' &&
      e.subtype !== 'test' &&
      ['autodocs', 'play-fn'].every((tag) => e.tags.includes(tag)),
  );
}

onDocsRendered(async (page, parameters) => {
  const stories = playsOn(page);
  if (stories.length === 0) return;
  const { addInteractionFlow } = await import('./interactions');
  addInteractionFlow(stories, parameters['flow']);
});
