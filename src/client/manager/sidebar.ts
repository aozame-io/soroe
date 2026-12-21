import type { IndexEntry, StoryIndex } from '../../types';
import { h, icon } from './dom';

export type TreeNode = {
  key: string;
  label: string;
  kind: 'group' | 'component' | 'story' | 'docs';
  id?: string;
  children: TreeNode[];
}

export function buildTree(index: StoryIndex): TreeNode[] {
  const root: TreeNode = { key: '', label: '', kind: 'group', children: [] };
  for (const entry of Object.values(index.entries)) {
    const parts = entry.title
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    let node = root;
    parts.forEach((part, i) => {
      const key = parts.slice(0, i + 1).join('/');
      let child = node.children.find(
        (c) => c.key === key && c.kind !== 'story' && c.kind !== 'docs',
      );
      if (!child) {
        child = {
          key,
          label: part,
          kind: i === parts.length - 1 ? 'component' : 'group',
          children: [],
        };
        node.children.push(child);
      } else if (i === parts.length - 1) child.kind = 'component';
      node = child;
    });
    node.children.push({
      key: entry.id,
      label: entry.name,
      kind: entry.type === 'docs' ? 'docs' : 'story',
      id: entry.id,
      children: [],
    });
  }
  return root.children;
}

/** Every term must appear in "title name" (case-insensitive). Returns matching ids. */
export function filterEntries(index: StoryIndex, query: string): Set<string> | null {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return null;
  const out = new Set<string>();
  for (const e of Object.values(index.entries)) {
    const hay = `${e.title} ${e.name} ${e.tags.join(' ')}`.toLowerCase().replaceAll('/', ' ');
    if (terms.every((t) => hay.includes(t))) out.add(e.id);
  }
  return out;
}

export type SidebarProps = {
  tree: TreeNode[];
  selectedId?: string;
  expanded: Set<string>;
  matches: Set<string> | null;
  onSelect: (entryId: string) => void;
  onToggle: (key: string) => void;
}

export function renderTree(p: SidebarProps): HTMLElement {
  const ul = h('ul', { class: 'wc-tree', role: 'tree' });
  for (const n of p.tree) {
    const li = renderNode(n, p, 0);
    if (li) ul.append(li);
  }
  if (ul.children.length === 0)
    return h(
      'div',
      { class: 'wc-empty' },
      p.matches
        ? 'No stories match your search.'
        : 'No stories found. Check the "stories" globs in your config.',
    );
  return ul;
}

function hasMatch(n: TreeNode, matches: Set<string>): boolean {
  return n.id ? matches.has(n.id) : n.children.some((c) => hasMatch(c, matches));
}

function renderNode(n: TreeNode, p: SidebarProps, depth: number): HTMLElement | null {
  if (p.matches && !hasMatch(n, p.matches)) return null;
  const pad = `padding-left:${8 + depth * 14}px`;
  if (n.kind === 'story' || n.kind === 'docs') {
    const selected = n.id === p.selectedId;
    return h(
      'li',
      { role: 'treeitem', 'aria-selected': String(selected) },
      h(
        'a',
        {
          class: `wc-node wc-leaf ${selected ? 'is-selected' : ''} is-${n.kind}`,
          href: `?path=/${n.kind === 'docs' ? 'docs' : 'story'}/${n.id}`,
          'data-id': n.id,
          style: pad,
          onClick: (e: MouseEvent) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            p.onSelect(n.id!);
          },
        },
        icon(n.kind === 'docs' ? 'docs' : 'story', 14),
        h('span', null, n.label),
      ),
    );
  }
  const open = Boolean(p.matches) || p.expanded.has(n.key) || containsSelected(n, p.selectedId);
  const li = h('li', { role: 'treeitem', 'aria-expanded': String(open) });
  li.append(
    h(
      'button',
      { class: `wc-node wc-branch is-${n.kind}`, style: pad, onClick: () => p.onToggle(n.key) },
      h('span', { class: `wc-chevron ${open ? 'is-open' : ''}` }, icon('chevron', 12)),
      icon(n.kind === 'component' ? 'component' : 'folder', 14),
      h('span', null, n.label),
    ),
  );
  if (open) {
    const ul = h('ul', { role: 'group' });
    for (const c of n.children) {
      const el = renderNode(c, p, depth + 1);
      if (el) ul.append(el);
    }
    li.append(ul);
  }
  return li;
}

function containsSelected(n: TreeNode, id?: string): boolean {
  if (!id) return false;
  return n.children.some((c) => c.id === id || containsSelected(c, id));
}

/** Flat list of visible leaves in order — used for keyboard navigation. */
export function leafOrder(index: StoryIndex): IndexEntry[] {
  const out: IndexEntry[] = [];
  const walk = (nodes: TreeNode[]) => {
    for (const n of nodes) {
      if (n.id) out.push(index.entries[n.id]);
      walk(n.children);
    }
  };
  walk(buildTree(index));
  return out;
}
