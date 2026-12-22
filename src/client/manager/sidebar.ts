/** Sidebar tree rendering (the data is built in sidebarTree.ts). */
import { cx, empty, h, icon } from '#ui';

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

/** A top-level group shown as a section header. Open unless collapsed (toggled with `root:<key>`). */
function renderRoot(n: TreeNode, p: SidebarProps): HTMLElement | null {
  if (p.matches !== null && !hasMatch(n, p.matches)) return null;
  const collapsedAtStart = p.options?.collapsedRoots?.includes(rootId(n.key)) === true;
  const toggled = p.expanded.has(`root:${n.key}`);
  const open = p.matches !== null || collapsedAtStart === toggled;
  const li = h(
    'li',
    { role: 'treeitem', 'aria-expanded': String(open) },
    row(
      h(
        'button',
        { class: cx(s['node'], s['root-label']), onClick: () => p.onToggle(`root:${n.key}`) },
        h('span', { class: cx(s['chevron'], open && s['is-open']) }, icon('chevron', 's')),
        nodeLabel(n, p, 'root'),
        statusIcon(p.statuses?.get(n.key), p.modifiedFilter),
      ),
      n,
      p,
      true,
    ),
  );
  if (open)
    li.append(
      h(
        'ul',
        { role: 'group' },
        n.children.map((c) => renderNode(c, p, 0)),
      ),
    );
  return li;
}

function withToggle(el: HTMLElement, toggle: HTMLElement): HTMLElement {
  el.append(toggle);
  return el;
}

function renderLeaf(n: TreeNode, id: string, p: SidebarProps, depth: number): HTMLElement {
  const selected = id === p.selectedId;
  const kind = n.kind === 'docs' ? 'docs' : 'story';
  const pad = `padding-left:${String(8 + depth * INDENT)}px`;
  const link = h(
    'a',
    {
      class: cx(
        s['node'],
        s['leaf'],
        selected && s['is-selected'],
        s[`is-${n.kind}`],
        statusRowClass(p.statuses?.get(n.key)),
      ),
      href: `?path=/${kind}/${id}`,
      'data-id': id,
      'data-nodetype': n.kind,
      'aria-label': ariaLabel(n, p, n.kind),
      style: pad,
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
  if (n.children.length === 0)
    return h('li', { role: 'treeitem', 'aria-selected': String(selected) }, row(link, n, p));
  // A story with tests expands like a component (open while one of its tests is selected).
  const testSelected = n.children.some((c) => c.id === p.selectedId);
  const open = p.matches !== null || testSelected || p.expanded.has(n.key);
  const li = h(
    'li',
    { role: 'treeitem', 'aria-selected': String(selected), 'aria-expanded': String(open) },
    withToggle(
      row(link, n, p),
      h(
        'button',
        {
          class: cx(s['test-toggle'], s['chevron'], open && s['is-open']),
          'aria-label': t(open ? 'Collapse tests' : 'Expand tests'),
          onClick: () => p.onToggle(n.key),
        },
        icon('chevron', 's'),
      ),
    ),
  );
  if (open)
    li.append(
      h(
        'ul',
        { role: 'group' },
        n.children.map((c) => renderNode(c, p, depth + 1)),
      ),
    );
  return li;
}

function renderNode(n: TreeNode, p: SidebarProps, depth: number): HTMLElement | null {
  if (p.matches !== null && !hasMatch(n, p.matches)) return null;
  if (n.id !== undefined) return renderLeaf(n, n.id, p, depth);
  const pad = `padding-left:${String(8 + depth * INDENT)}px`;

  // As in Storybook, any branch can be collapsed, even the one holding the selected story.
  const open = p.matches !== null || p.expanded.has(n.key);
  const li = h(
    'li',
    { role: 'treeitem', 'aria-expanded': String(open) },
    row(
      h(
        'button',
        {
          class: cx(
            s['node'],
            s['branch'],
            s[`is-${n.kind}`],
            statusRowClass(p.statuses?.get(n.key)),
          ),
          style: pad,
          'aria-label': ariaLabel(n, p, n.kind),
          onClick: () => p.onToggle(n.key),
        },
        h('span', { class: cx(s['chevron'], open && s['is-open']) }, icon('chevron', 's')),
        icon(n.kind === 'component' ? 'component' : 'folder'),
        nodeLabel(n, p, n.kind),
        statusIcon(p.statuses?.get(n.key), p.modifiedFilter),
      ),
      n,
      p,
    ),
  );
  if (open)
    li.append(
      h(
        'ul',
        { role: 'group' },
        n.children.map((c) => renderNode(c, p, depth + 1)),
      ),
    );
  return li;
}

export function renderTree(p: SidebarProps): HTMLElement {
  const roots = p.options?.showRoots !== false;
  const items = p.tree
    .map((n) =>
      roots && n.kind === 'group' && p.plainGroups?.has(n.key) !== true
        ? renderRoot(n, p)
        : renderNode(n, p, 0),
    )
    .filter((li) => li !== null);
  if (items.length > 0) return h('ul', { class: s['tree'], role: 'tree' }, items);
  const message =
    p.matches === null
      ? t('No stories found. Check the "stories" globs in your config.')
      : t('No stories match your search.');
  return empty(message);
}
