/** What stands below the sidebar's tree: the search's results in texts, else the logins of composed catalogs. */
import { jsx, type ComponentChildren } from '#preact';

import type { StoryIndex } from '../../../types';
import type { App } from '../app';
import { TextResultList } from '../search/textResultList';
import { textResults } from '../search/textResults';
import { RefLogins } from './refLogin';

export function belowTree(
  app: App,
  index: StoryIndex,
  onSignedIn: () => void,
): { foundElsewhere: boolean; after: ComponentChildren } {
  const results = textResults(index);
  if (results === undefined)
    return { foundElsewhere: false, after: jsx(RefLogins, { onSignedIn }) };
  return {
    foundElsewhere: results.loading || results.total > 0,
    after: jsx(TextResultList, { app, results }),
  };
}
