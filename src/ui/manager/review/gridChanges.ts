/**
 * What changed, on the grid page (../canvas/grid.ts): the choice to show only that, and what no cell can
 * show, which are docs pages, deleted ones too, and changed files whose effect the list cannot tell.
 */
import { jsx, type VNode } from '#preact';
import { Switch } from '#ui/jsx';

import type { ChangedDoc } from '../../../shared/options/reviews';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { isUnder } from '../grid/gridEntries';
import { config, state } from '../state';
import { syncUrl } from '../url';
import { changedNow, isListLoading } from './changedStories';
import { countChanged, showOnlyChanged, showsOnlyChanged } from './changes';
import { Notes, Pages } from './changesParts';
import { startCompare } from './compareMode';
import { chooseSource, hasComparedList, sources } from './compareSource';

/** The pages that the search and the group leave. A deleted one is in no group any more. */
function found(docs: ChangedDoc[], query: string, group: string): ChangedDoc[] {
  const words = query.toLowerCase().split(/\s+/u);
  return docs.filter((doc) => {
    const title = doc.status === 'deleted' ? '' : (state.index.entries[doc.id]?.title ?? '');
    const text = `${title} ${doc.file}`.toLowerCase();
    return (group === '' || isUnder(title, group)) && words.every((word) => text.includes(word));
  });
}

export type GridChanges = {
  /** The switch, when something changed. */
  choice: VNode | undefined;
  only: boolean;
  /** The cells say how each differs. */
  marked: boolean;
  notes: VNode | undefined;
  pages: VNode | undefined;
  /** Without cells, nothing else has to say why: the list is on its way, or what is shown here does. */
  explained: boolean;
};

export function gridChanges(app: App, query: string, group: string): GridChanges {
  const only = showsOnlyChanged();
  const list = changedNow();
  const some = countChanged() > 0;
  // Without a catalog to compare with, there is no mode to look at the changes in: they always show
  const looking = only || (config.review && (sources.length === 0 || state.compare !== undefined));
  const shown = looking ? list : undefined;
  // Deleted pages have no row in the sidebar to narrow it to
  const docs = found(only || !some ? (shown?.docs ?? []) : [], query, group);
  const redraw = (): void => {
    syncUrl();
    app.renderSidebar();
    app.renderToolbar();
  };
  return {
    only,
    marked: looking,
    choice:
      only || some
        ? jsx(Switch, {
            checked: only,
            children: t('Changed only'),
            onChange: (next) => {
              // To see what changed, not only how it looks now
              if (next && hasComparedList()) startCompare();
              showOnlyChanged(next);
              redraw();
            },
          })
        : undefined,
    notes:
      shown === undefined
        ? undefined
        : jsx(Notes, {
            list: shown,
            only: only || !some,
            onSource: (id) => {
              chooseSource(id);
              redraw();
            },
          }),
    pages:
      docs.length === 0
        ? undefined
        : jsx(Pages, {
            docs,
            index: state.index,
            open: (id) => {
              if (hasComparedList()) startCompare();
              app.select(id);
            },
          }),
    explained:
      docs.length > 0 ||
      (only && isListLoading()) ||
      (shown !== undefined && query === '' && !some),
  };
}
