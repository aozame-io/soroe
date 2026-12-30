/** Resolves "the story named X under title Y" to an index id (links addon, `navigate`). DOM-free. */
import type { NavigateTarget } from '../../story/run/hub';
import type { IndexEntry } from '../types';
import { sanitize } from './csf';

const same = (a: string, b: string): boolean => a === b || sanitize(a) === sanitize(b);

/**
 * `{ storyId }` is taken as is. `{ title, name }` matches the entry's title and either its
 * display name or export name (sanitized, so `"Large Button"`, `"LargeButton"` and `"large-button"`
 * all work). Without `name`, the first story of that title (docs pages only if it has no story).
 */
export function resolveStoryId(
  entries: readonly IndexEntry[],
  target: NavigateTarget,
): string | undefined {
  if ('storyId' in target) return target.storyId;
  const { title, name } = target;
  const ofTitle = entries.filter((e) => same(e.title, title));
  if (name === undefined) return (ofTitle.find((e) => e.type === 'story') ?? ofTitle[0])?.id;
  return ofTitle.find((e) => same(e.name, name) || same(e.exportName, name))?.id;
}
