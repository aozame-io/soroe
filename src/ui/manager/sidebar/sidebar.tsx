/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The sidebar tree (its data is made in sidebarData.ts, its rows in sidebarItems.ts). */
import { Button, Empty, Tree } from '#ui/jsx';

import { t } from '../../common/i18n';
import { openKeys, sidebarItems, type SidebarEntry, type SidebarRows } from './sidebarItems';
import type { TreeNode } from './sidebarTree';
import { SidebarWait } from './sidebarWait';

import s from './tree.module.css';

export type SidebarProps = SidebarRows & {
  /** Top-level groups that stay plain branches (composed catalogs). */
  plainGroups?: ReadonlySet<string> | undefined;
  selectedId: string | undefined;
  expanded: ReadonlySet<string>;
  /** Nothing fits the filter: looks for its words everywhere (../search/searchWindow.tsx). */
  onSearch: () => void;
  onSelect: (entryId: string) => void;
  onToggle: (key: string) => void;
  /** The index has not come yet: nothing can be said about the stories. */
  loading?: boolean | undefined;
};

/** What the rows are drawn from, kept while it is the same: `Tree` then leaves the rows alone. */
type Drawn = { rows: SidebarProps; items: SidebarEntry[]; made: Map<TreeNode, SidebarEntry> };
let last: Drawn | undefined;

/** Everything a row shows apart from the selection and the open branches. The filter changes none of it. */
const isSame = (a: SidebarProps, b: SidebarProps): boolean =>
  a.tree === b.tree &&
  a.statuses === b.statuses &&
  a.options === b.options &&
  a.labelGlobals === b.labelGlobals &&
  a.modifiedFilter === b.modifiedFilter;

function drawnFrom(p: SidebarProps): Drawn {
  const kept = last !== undefined && isSame(last.rows, p) ? last : undefined;
  if (kept?.rows.matches === p.matches) return kept;
  const rules = { showRoots: p.options?.showRoots, plainGroups: p.plainGroups };
  const made = kept?.made ?? new Map<TreeNode, SidebarEntry>();
  last = { rows: p, items: sidebarItems(p, rules, made), made };
  return last;
}

/** The row an event is for, unless it is for one of the buttons in it. */
const rowOf = ({ target }: Event): HTMLElement | null =>
  target instanceof Element && target.closest('[data-actions]') === null
    ? target.closest<HTMLElement>('[role="treeitem"]')
    : null;

/** The tree, or what to say when it has no entries. */
export function Sidebar({ p }: { p: SidebarProps }) {
  const { items } = drawnFrom(p);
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
  /** What the arrows and a press open or close. A section keeps its state under a key of its own. */
  const toggle = (id: string): void =>
    p.onToggle(items.some((i) => i.section === true && i.id === id) ? `root:${id}` : id);
  /** The links of the rows are real ones, so a press with a modifier key opens a new tab. */
  const onClick = (e: MouseEvent): void => {
    const id = rowOf(e)?.dataset['item'];
    const isLink = e.target instanceof Element && e.target.closest('a') !== null;
    if (id === undefined || !isLink || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    p.onSelect(id);
  };
  /** Enter on a group or component opens it, as a press does: for `Tree` it only chooses. */
  const onKeyDownCapture = (e: KeyboardEvent): void => {
    const row = rowOf(e);
    const id = row?.dataset['item'];
    if ((e.key !== 'Enter' && e.key !== ' ') || e.altKey) return;
    if (
      row === null ||
      id === undefined ||
      row !== e.target ||
      row.querySelector(':scope > a') !== null
    )
      return;
    e.preventDefault();
    e.stopPropagation();
    if (p.matches === null) toggle(id);
  };
  return (
    <div role="presentation" onClick={onClick} onKeyDownCapture={onKeyDownCapture}>
      <Tree
        className={s['tree']}
        label={t('Stories')}
        items={items}
        expanded={openKeys(items, p)}
        // While filtering, all stays open
        onExpand={p.matches === null ? (_, id) => toggle(id) : undefined}
        selected={p.selectedId}
        letters={false}
      />
    </div>
  );
}
