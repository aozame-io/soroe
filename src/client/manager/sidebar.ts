/** Sidebar tree: groups → components → stories/docs, plus search filtering. */
import type { IndexEntry, StoryIndex } from '../../types';
import { h, icon } from './dom';

export type TreeNode = {
  key: string;
  label: string;
  kind: 'group' | 'component' | 'story' | 'docs' | 'test';
  id?: string | undefined;
  children: TreeNode[];
};

function branchFor(parent: TreeNode, key: string, label: string, last: boolean): TreeNode {
  const found = parent.children.find(
    (c) => c.key === key && c.kind !== 'story' && c.kind !== 'docs',
  );
  if (found !== undefined) {
    if (last) found.kind = 'component';
    return found;
  }
  const child: TreeNode = { key, label, kind: last ? 'component' : 'group', children: [] };
  parent.children.push(child);
  return child;
}

export function buildTree(index: StoryIndex): TreeNode[] {
  const root: TreeNode = { key: '', label: '', kind: 'group', children: [] };
  const leaves = new Map<string, TreeNode>();
  const all = Object.values(index.entries);
  for (const entry of all.filter((e) => e.subtype !== 'test')) {
    const parts = entry.title
      .split('/')
      .map((s) => s.trim())
      .filter((s) => s !== '');
    const node = parts.reduce(
      (parent, part, i) =>
        branchFor(parent, parts.slice(0, i + 1).join('/'), part, i === parts.length - 1),
      root,
    );
    const leaf: TreeNode = {
      key: entry.id,
      label: entry.name,
      kind: entry.type === 'docs' ? 'docs' : 'story',
      id: entry.id,
      children: [],
    };
    leaves.set(entry.id, leaf);
    node.children.push(leaf);
  }
  // `<Story>.test()` entries sit under their story, as in Storybook.
  for (const entry of all.filter((e) => e.subtype === 'test')) {
    const parent = entry.parent === undefined ? undefined : leaves.get(entry.parent);
    parent?.children.push({
      key: entry.id,
      label: entry.name,
      kind: 'test',
      id: entry.id,
      children: [],
    });
  }
  return root.children;
}

/** Every term must appear in "title name tags" (case-insensitive). Returns matching ids, or null without a query. */
export function filterEntries(index: StoryIndex, query: string): Set<string> | null {
  const terms = query
    .toLowerCase()
    .split(/\s+/u)
    .filter((t) => t !== '');
  if (terms.length === 0) return null;
  const out = new Set<string>();
  for (const e of Object.values(index.entries)) {
    const hay = `${e.title} ${e.name} ${e.tags.join(' ')}`.toLowerCase().replaceAll('/', ' ');
    if (terms.every((t) => hay.includes(t))) out.add(e.id);
  }
  return out;
}

/** `addons.setConfig({ sidebar })`, as in Storybook. */
export type SidebarOptions = {
  /** Show top-level groups as section headers (default true). */
  showRoots?: boolean | undefined;
  /** Root ids (sanitized top-level title) collapsed at start. */
  collapsedRoots?: string[] | undefined;
  /** Custom label: return a string or DOM (`undefined` keeps the name). */
  renderLabel?:
    | ((item: {
        id: string;
        name: string;
        type: TreeNode['kind'] | 'root';
      }) => Node | string | undefined)
    | undefined;
};

export type SidebarProps = {
  options?: SidebarOptions | undefined;
  /** Top-level groups that stay plain branches (composed catalogs). */
  plainGroups?: Set<string> | undefined;
  tree: TreeNode[];
  selectedId: string | undefined;
  expanded: Set<string>;
  matches: Set<string> | null;
  onSelect: (entryId: string) => void;
  onToggle: (key: string) => void;
};

function hasMatch(n: TreeNode, matches: Set<string>): boolean {
  return (n.id !== undefined && matches.has(n.id)) || n.children.some((c) => hasMatch(c, matches));
}

function nodeLabel(n: TreeNode, p: SidebarProps, type: TreeNode['kind'] | 'root'): Node | string {
  const custom = p.options?.renderLabel?.({ id: n.id ?? n.key, name: n.label, type });
  return h('span', null, custom ?? n.label);
}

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
    { role: 'treeitem', 'aria-expanded': String(open), class: 'wc-root' },
    h(
      'button',
      { class: 'wc-node wc-root-label', onClick: () => p.onToggle(`root:${n.key}`) },
      h('span', { class: `wc-chevron ${open ? 'is-open' : ''}` }, icon('chevron', 12)),
      nodeLabel(n, p, 'root'),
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

function renderLeaf(n: TreeNode, id: string, p: SidebarProps, depth: number): HTMLElement {
  const selected = id === p.selectedId;
  const kind = n.kind === 'docs' ? 'docs' : 'story';
  const pad = `padding-left:${String(8 + depth * 14)}px`;
  const link = h(
    'a',
    {
      class: `wc-node wc-leaf ${selected ? 'is-selected' : ''} is-${n.kind}`,
      href: `?path=/${kind}/${id}`,
      'data-id': id,
      'data-nodetype': n.kind,
      style: pad,
      onClick: (e) => {
        if (e instanceof MouseEvent && (e.metaKey || e.ctrlKey || e.shiftKey)) return;
        e.preventDefault();
        p.onSelect(id);
      },
    },
    icon(n.kind === 'test' ? 'test' : kind, 14),
    nodeLabel(n, p, n.kind),
  );
  if (n.children.length === 0)
    return h('li', { role: 'treeitem', 'aria-selected': String(selected) }, link);
  // A story with tests expands like a component (open while one of its tests is selected).
  const testSelected = n.children.some((c) => c.id === p.selectedId);
  const open = p.matches !== null || testSelected || p.expanded.has(n.key);
  const li = h(
    'li',
    { role: 'treeitem', 'aria-selected': String(selected), 'aria-expanded': String(open) },
    h(
      'div',
      { class: 'wc-leaf-row' },
      link,
      h(
        'button',
        {
          class: `wc-test-toggle wc-chevron ${open ? 'is-open' : ''}`,
          'aria-label': open ? 'Collapse tests' : 'Expand tests',
          onClick: () => p.onToggle(n.key),
        },
        icon('chevron', 12),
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
  const pad = `padding-left:${String(8 + depth * 14)}px`;

  // As in Storybook, any branch can be collapsed, even the one holding the selected story.
  const open = p.matches !== null || p.expanded.has(n.key);
  const li = h(
    'li',
    { role: 'treeitem', 'aria-expanded': String(open) },
    h(
      'button',
      { class: `wc-node wc-branch is-${n.kind}`, style: pad, onClick: () => p.onToggle(n.key) },
      h('span', { class: `wc-chevron ${open ? 'is-open' : ''}` }, icon('chevron', 12)),
      icon(n.kind === 'component' ? 'component' : 'folder', 14),
      nodeLabel(n, p, n.kind),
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
  if (items.length > 0) return h('ul', { class: 'wc-tree', role: 'tree' }, items);
  const message =
    p.matches === null
      ? 'No stories found. Check the "stories" globs in your config.'
      : 'No stories match your search.';
  return h('div', { class: 'wc-empty' }, message);
}

/** Flat list of visible leaves in order — used for keyboard navigation. */
export function leafOrder(index: StoryIndex): IndexEntry[] {
  const out: IndexEntry[] = [];
  const walk = (nodes: TreeNode[]): void => {
    for (const n of nodes) {
      const entry = n.id === undefined ? undefined : index.entries[n.id];
      if (entry !== undefined) out.push(entry);
      walk(n.children);
    }
  };
  walk(buildTree(index));
  return out;
}

/** Keys of every group / component node, for "expand all". */
export function branchKeys(index: StoryIndex): string[] {
  const out: string[] = [];
  const walk = (nodes: TreeNode[]): void => {
    for (const n of nodes) {
      if (n.id !== undefined) continue;
      out.push(n.key);
      walk(n.children);
    }
  };
  walk(buildTree(index));
  return out;
}

/** Keys of the groups / component holding a title (`A`, `A/B`, `A/B/C`): opened on selection. */
export function ancestorKeys(title: string): string[] {
  const parts = title
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s !== '');
  return parts.map((_, i) => parts.slice(0, i + 1).join('/'));
}
