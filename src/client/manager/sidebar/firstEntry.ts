import { sidebarIndex } from '../search/tagFilter';
import { state } from '../state';
import { rootRules } from './refs';
import { leafOrder } from './sidebarTree';

/** What the bare URL opens: the first entry, docs pages included (Storybook's `*` selection). */
export const firstEntryId = (): string | undefined => leafOrder(state.index, rootRules())[0]?.id;

/** What is shown instead of a story that is gone. */
export function firstStoryId(): string | undefined {
  const visible = leafOrder(sidebarIndex(), rootRules());
  // everything filtered out: still open something
  const leaves = visible.length > 0 ? visible : leafOrder(state.index, rootRules());
  return (leaves.find((e) => e.type === 'story') ?? leaves[0])?.id;
}
