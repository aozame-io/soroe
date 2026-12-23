/**
 * What stands below the sidebar's tree: the search's results in texts, else the logins of composed
 * catalogs. Or what stands in its place: the entries opened last, while the search box is focused and empty.
 */
import { jsx, type ComponentChildren } from '#preact';

import type { StoryIndex } from '../../../types';
import type { App } from '../app';
import { clearRecent, recentShown } from '../search/recent';
import { RecentList } from '../search/recentList';
import { TextResultList } from '../search/textResultList';
import { textResults } from '../search/textResults';
import { state } from '../state';
import { search } from '../ui';
import { closeNarrowSidebar } from './narrowSidebar';
import { RefLogins } from './refLogin';

export type BelowTree = {
  foundElsewhere: boolean;
  after: ComponentChildren;
  /** Drawn in place of the tree. */
  instead?: ComponentChildren;
};

/** Leaving the search box closes the list (search.ts). */
function onClear(): void {
  clearRecent();
  search.blur();
}

export function belowTree(app: App, index: StoryIndex, onSignedIn: () => void): BelowTree {
  const recent = recentShown(index, state.query);
  if (recent !== undefined) {
    // Leaving the search box closes the list (search.ts)
    const onOpen = (id: string): void => {
      app.select(id);
      closeNarrowSidebar(app);
      search.blur();
    };
    const instead = jsx(RecentList, { ...recent, onOpen, onClear });
    return { foundElsewhere: false, after: null, instead };
  }
  const results = textResults(index);
  if (results === undefined)
    return { foundElsewhere: false, after: jsx(RefLogins, { onSignedIn }) };
  return {
    foundElsewhere: results.loading || results.total > 0,
    after: jsx(TextResultList, { app, results }),
  };
}
