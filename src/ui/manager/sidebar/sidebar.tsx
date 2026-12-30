/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The sidebar tree (its data is made in sidebarData.ts, its rows in sidebarRow.tsx). */
import type { ComponentChildren } from '#preact';
import { Button, Empty, Tree, type TreeRow } from '#ui/jsx';

import { t } from '../../common/i18n';
import { openKeys, sidebarItems, type SidebarEntry } from './sidebarItems';
import { row, type SidebarRows } from './sidebarRow';
import { rowId } from './sidebarTree';
import { SidebarWait } from './sidebarWait';

import s from './tree.module.css';

export type SidebarProps = SidebarRows & {
  /** Top-level groups that stay plain branches (composed catalogs). */
  plainGroups?: ReadonlySet<string> | undefined;
  selectedId: string | undefined;
  expanded: ReadonlySet<string>;
  /** Nothing fits the filter: looks for its words everywhere (../search/searchWindow.tsx). */
  onSearch: () => void;
  /** The index has not come yet: nothing can be said about the stories. */
  loading?: boolean | undefined;
};

/** What the rows are drawn from, kept while it is the same: `Tree` then leaves the rows alone. */
type Drawn = {
  rows: SidebarProps;
  items: SidebarEntry[];
  drawRow: (r: TreeRow<SidebarEntry>) => ComponentChildren;
};
let last: Drawn | undefined;

/** Everything a row shows apart from the selection and the open branches. */
const isSame = (a: SidebarProps, b: SidebarProps): boolean =>
  a.tree === b.tree &&
  a.statuses === b.statuses &&
  a.matches === b.matches &&
  a.options === b.options &&
  a.labelGlobals === b.labelGlobals &&
  a.modifiedFilter === b.modifiedFilter;

function drawnFrom(p: SidebarProps): Drawn {
  if (last !== undefined && isSame(last.rows, p)) return last;
  const rules = { showRoots: p.options?.showRoots, plainGroups: p.plainGroups };
  last = {
    rows: p,
    items: sidebarItems(p.tree, p.matches, rules),
    drawRow: ({ item: { n, isRoot, depth }, open, selected, current }) =>
      row({ n, isRoot, depth, open, selected, current, rows: p }),
  };
  return last;
}

const nameId = ({ n }: SidebarEntry): string => rowId(n);

/** The tree, or what to say when it has no entries. */
export function Sidebar({ p }: { p: SidebarProps }) {
  const { rows, items, drawRow } = drawnFrom(p);
  if (p.loading === true) return <SidebarWait />;
  if (items.length === 0)
    return p.matches === null ? (
      <Empty>{t('No stories found. Check the "stories" globs in your config.')}</Empty>
    ) : (
      <Empty>
        <p>{t('No component has this name.')}</p>
        <Button onClick={p.onSearch}>{t('Search everything')}</Button>
      </Empty>
    );
  return (
    <Tree
      className={s['tree']}
      label={t('Stories')}
      items={items}
      expanded={openKeys(items, p)}
      // While filtering, all stays open
      onExpand={
        p.matches === null
          ? (_, id) => rows.onToggle(items.some((i) => i.isRoot && i.id === id) ? `root:${id}` : id)
          : undefined
      }
      selected={p.selectedId}
      letters={false}
      nameId={nameId}
    >
      {drawRow}
    </Tree>
  );
}
