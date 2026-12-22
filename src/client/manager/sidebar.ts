/** Sidebar tree rendering (the data is built in sidebarTree.ts). */
import { cx, empty, h, icon, toggleClass } from '#ui';

import { t } from '../i18n';
import { statusIcon, statusRowClass, type RowStatus } from './sidebarStatus';
import type { TreeNode } from './sidebarTree';

import s from './tree.module.css';

/** `addons.setConfig({ sidebar })`, as in Storybook. */
export type SidebarOptions = {
  /** Show top-level groups as section headers (default true). */
  showRoots?: boolean | undefined;
  /** Root ids (sanitized top-level title) collapsed at start. */
  collapsedRoots?: string[] | undefined;
  /** Custom label: return a string or DOM (`undefined` keeps the name). */
  renderLabel?: ((item: SidebarItem) => Node | string | undefined) | undefined;
  /** Accessible name of the entry, for labels that show more than the name (`undefined` keeps the name). */
  renderAriaLabel?: ((item: SidebarItem) => string | undefined) | undefined;
};

/** What `renderLabel` / `renderAriaLabel` get for a sidebar entry (the fields of Storybook's `HashEntry` they use). */
export type SidebarItem = {
  id: string;
  name: string;
  type: TreeNode['kind'] | 'root';
  tags: string[];
  /** The tags as Storybook 11 gives them to a component or group (docs pages and tests do not count). */
  storyTags?: string[] | undefined;
  /** Id of the entry it sits in. */
  parent: string | undefined;
};

export type SidebarProps = {
  options?: SidebarOptions | undefined;
  /** Top-level groups that stay plain branches (composed catalogs). */
  plainGroups?: Set<string> | undefined;
  tree: TreeNode[];
  selectedId: string | undefined;
  expanded: Set<string>;
  matches: Set<string> | null;
  /** Status of each row that has one, by node key (`treeStatuses`). */
  statuses?: Map<string, RowStatus> | undefined;
  /** The modified filter is on: modified rows show their change icon. */
  modifiedFilter?: boolean | undefined;
  /** The ⋯ button of a row (dev server only). */
  rowMenu?: ((n: TreeNode, isRoot: boolean) => HTMLElement | null) | undefined;
  onSelect: (entryId: string) => void;
  onToggle: (key: string) => void;
};

/** Of each level: a chevron and its gap, so an entry's icon is under its parent's. */
const INDENT = 20;

function hasMatch(n: TreeNode, matches: Set<string>): boolean {
  return (n.id !== undefined && matches.has(n.id)) || n.children.some((c) => hasMatch(c, matches));
}

const itemOf = (n: TreeNode, type: TreeNode['kind'] | 'root'): SidebarItem => ({
  id: n.id ?? n.key,
  name: n.label,
  type,
  tags: n.tags,
  storyTags: n.storyTags,
  parent: n.parent,
});

function nodeLabel(n: TreeNode, p: SidebarProps, type: TreeNode['kind'] | 'root'): Node | string {
  const custom = p.options?.renderLabel?.(itemOf(n, type));
  return h('span', { class: s['node-label'] }, custom ?? n.label);
}

const ariaLabel = (n: TreeNode, p: SidebarProps, type: TreeNode['kind']): string | undefined =>
  p.options?.renderAriaLabel?.(itemOf(n, type));

/** A row: the entry, its ⋯ button, and the toggle of a story's tests. */
const row = (node: HTMLElement, n: TreeNode, p: SidebarProps, isRoot = false): HTMLElement =>
  h('div', { class: s['row'] }, node, p.rowMenu?.(n, isRoot) ?? null);

const rootId = (key: string): string =>
  key
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');

/** A drawn row and the rows below it. */
type Row = {
  key: string;
  li: HTMLElement;
  /** Takes over the open branches and the selection of `p`, whose other data is what was drawn. */
  sync: (p: SidebarProps) => void;
  children: () => Row[];
};

type Branch = {
  n: TreeNode;
  li: HTMLElement;
  chevron: HTMLElement;
  isOpen: (p: SidebarProps) => boolean;
  /** Depth of the rows below it. */
  depth: number;
};

/** Opens and closes a branch. Its rows are made when it opens and dropped when it closes. */
function branchRows({ n, li, chevron, isOpen, depth }: Branch): Pick<Row, 'sync' | 'children'> {
  let list: HTMLElement | undefined;
  let rows: Row[] = [];
  const sync = (p: SidebarProps): void => {
    const open = isOpen(p);
    li.setAttribute('aria-expanded', String(open));
    toggleClass(chevron, s['is-open'], open);
    if (!open) {
      list?.remove();
      list = undefined;
      rows = [];
    } else if (list === undefined) {
      rows = n.children.map((c) => renderNode(c, p, depth)).filter((c) => c !== null);
      list = h(
        'ul',
        { role: 'group' },
        rows.map((c) => c.li),
      );
      li.append(list);
    } else for (const child of rows) child.sync(p);
  };
  return { sync, children: () => rows };
}

const chevronOf = (): HTMLElement => h('span', { class: s['chevron'] }, icon('chevron', 's'));

/** A top-level group shown as a section header. Open unless collapsed (toggled with `root:<key>`). */
function renderRoot(n: TreeNode, p: SidebarProps): Row | null {
  if (p.matches !== null && !hasMatch(n, p.matches)) return null;
  const key = `root:${n.key}`;
  const collapsedAtStart = p.options?.collapsedRoots?.includes(rootId(n.key)) === true;
  const chevron = chevronOf();
  const button = h(
    'button',
    { class: cx(s['node'], s['root-label']), onClick: () => p.onToggle(key) },
    chevron,
    nodeLabel(n, p, 'root'),
    statusIcon(p.statuses?.get(n.key), p.modifiedFilter),
  );
  const li = h('li', { role: 'treeitem' }, row(button, n, p, true));
  const isOpen = (now: SidebarProps): boolean =>
    now.matches !== null || collapsedAtStart === now.expanded.has(key);
  const rows = branchRows({ n, li, chevron, isOpen, depth: 0 });
  rows.sync(p);
  return { key, li, ...rows };
}

function renderLeaf(n: TreeNode, id: string, p: SidebarProps, depth: number): Row {
  const kind = n.kind === 'docs' ? 'docs' : 'story';
  const link = h(
    'a',
    {
      class: cx(s['node'], s['leaf'], s[`is-${n.kind}`], statusRowClass(p.statuses?.get(n.key))),
      href: `?path=/${kind}/${id}`,
      'data-id': id,
      'data-nodetype': n.kind,
      'aria-label': ariaLabel(n, p, n.kind),
      style: `padding-left:${String(8 + depth * INDENT)}px`,
      onClick: (e) => {
        if (e instanceof MouseEvent && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
        e.preventDefault();
        p.onSelect(id);
      },
    },
    icon(n.kind === 'test' ? 'test' : kind),
    nodeLabel(n, p, n.kind),
    statusIcon(p.statuses?.get(n.key), p.modifiedFilter),
  );
  const line = row(link, n, p);
  const li = h('li', { role: 'treeitem' }, line);
  const select = (now: SidebarProps): void => {
    const selected = id === now.selectedId;
    toggleClass(link, s['is-selected'], selected);
    li.setAttribute('aria-selected', String(selected));
  };
  const tests = n.children.length === 0 ? undefined : testRows(n, li, line, p, depth + 1);
  const sync = (now: SidebarProps): void => {
    select(now);
    tests?.sync(now);
  };
  sync(p);
  return { key: n.key, li, sync, children: tests?.children ?? (() => []) };
}

/** A story with tests expands like a component (open while one of its tests is selected). */
function testRows(
  n: TreeNode,
  li: HTMLElement,
  line: HTMLElement,
  p: SidebarProps,
  depth: number,
): Pick<Row, 'sync' | 'children'> {
  const chevron = h(
    'button',
    { class: cx(s['test-toggle'], s['chevron']), onClick: () => p.onToggle(n.key) },
    icon('chevron', 's'),
  );
  line.append(chevron);
  const isOpen = (now: SidebarProps): boolean =>
    now.matches !== null ||
    n.children.some((c) => c.id === now.selectedId) ||
    now.expanded.has(n.key);
  const rows = branchRows({ n, li, chevron, isOpen, depth });
  const sync = (now: SidebarProps): void => {
    chevron.ariaLabel = t(isOpen(now) ? 'Collapse tests' : 'Expand tests');
    rows.sync(now);
  };
  return { sync, children: rows.children };
}

function renderNode(n: TreeNode, p: SidebarProps, depth: number): Row | null {
  if (p.matches !== null && !hasMatch(n, p.matches)) return null;
  if (n.id !== undefined) return renderLeaf(n, n.id, p, depth);
  const chevron = chevronOf();
  const button = h(
    'button',
    {
      class: cx(s['node'], s['branch'], s[`is-${n.kind}`], statusRowClass(p.statuses?.get(n.key))),
      style: `padding-left:${String(8 + depth * INDENT)}px`,
      'aria-label': ariaLabel(n, p, n.kind),
      onClick: () => p.onToggle(n.key),
    },
    chevron,
    icon(n.kind === 'component' ? 'component' : 'folder'),
    nodeLabel(n, p, n.kind),
    statusIcon(p.statuses?.get(n.key), p.modifiedFilter),
  );
  const li = h('li', { role: 'treeitem' }, row(button, n, p));
  // As in Storybook, any branch can be collapsed, even the one holding the selected story.
  const isOpen = (now: SidebarProps): boolean => now.matches !== null || now.expanded.has(n.key);
  const rows = branchRows({ n, li, chevron, isOpen, depth: depth + 1 });
  rows.sync(p);
  return { key: n.key, li, ...rows };
}

/** The control of a row that has the focus: the entry, its ⋯ button or the toggle of its tests. */
type FocusedControl = { key: string; index: number };

export type TreeView = {
  el: HTMLElement;
  /** Shows another selection and other open branches. The rest of `p` is what was drawn. */
  sync: (p: SidebarProps) => void;
  focused: () => FocusedControl | undefined;
  focus: (control: FocusedControl) => void;
};

const allRows = (rows: Row[]): Row[] => rows.flatMap((r) => [r, ...allRows(r.children())]);
const controls = ({ li }: Row): Element[] => [...(li.firstElementChild?.children ?? [])];

export function treeView(p: SidebarProps): TreeView {
  const roots = p.options?.showRoots !== false;
  const rows = p.tree
    .map((n) =>
      roots && n.kind === 'group' && p.plainGroups?.has(n.key) !== true
        ? renderRoot(n, p)
        : renderNode(n, p, 0),
    )
    .filter((r) => r !== null);
  const message =
    p.matches === null
      ? t('No stories found. Check the "stories" globs in your config.')
      : t('No stories match your search.');
  const el =
    rows.length === 0
      ? empty(message)
      : h(
          'ul',
          { class: s['tree'], role: 'tree' },
          rows.map((r) => r.li),
        );
  return {
    el,
    sync: (now) => {
      for (const r of rows) r.sync(now);
    },
    focused: () => {
      const { activeElement } = document;
      if (activeElement === null || !el.contains(activeElement)) return undefined;
      const li = activeElement.closest('li');
      const at = allRows(rows).find((r) => r.li === li);
      return at && { key: at.key, index: controls(at).indexOf(activeElement) };
    },
    focus: ({ key, index }) => {
      const at = allRows(rows).find((r) => r.key === key);
      const control = at && controls(at)[index];
      if (control instanceof HTMLElement) control.focus({ preventScroll: true });
    },
  };
}

export const renderTree = (p: SidebarProps): HTMLElement => treeView(p).el;
