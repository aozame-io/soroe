/** Sidebar tree data: groups → components → stories/docs (→ tests), search, and walks over it. */
import { compose, fold } from '../../../shared/search/parts';
import type { IndexEntry, StoryIndex } from '../../../shared/types';

export type TreeNode = {
  key: string;
  label: string;
  kind: 'group' | 'component' | 'story' | 'docs' | 'test';
  id?: string | undefined;
  /** Key of the parent node (`undefined` at the top). */
  parent?: string | undefined;
  /** The entry's tags; for components and groups, the tags all their children share. */
  tags: string[];
  /**
   * The same as Storybook 11 has it: a component's docs pages do not count when it has stories, nor do
   * tests, and a group has the tags its children share.
   */
  storyTags?: string[];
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
  const child: TreeNode = {
    key,
    label,
    kind: last ? 'component' : 'group',
    parent: parent.key === '' ? undefined : parent.key,
    tags: [],
    children: [],
  };
  parent.children.push(child);
  return child;
}

const shared = ([first, ...rest]: string[][]): string[] =>
  (first ?? []).filter((t) => rest.every((tags) => tags.includes(t)));

/**
 * Tags of a component or group: those every story, docs page and test below it has (the
 * intersection Storybook 8.4–10 computed, and that tag badges show).
 */
function hoistTags(n: TreeNode): string[][] {
  if (n.id !== undefined) return [n.tags, ...n.children.map((t) => t.tags)];
  n.tags = shared(n.children.flatMap(hoistTags));
  const withoutDocs = n.children.filter((c) => c.kind !== 'docs');
  const counted = withoutDocs.length === 0 ? n.children : withoutDocs;
  n.storyTags = shared(counted.map((c) => c.storyTags ?? c.tags));
  return [n.tags];
}

export type RootRules = {
  /** `sidebar.showRoots`. */
  showRoots?: boolean | undefined;
  /** Titles of composed catalogs: folders that are never roots and come last. */
  plainGroups?: ReadonlySet<string> | undefined;
};

/** Is this top-level node shown as a section header? */
export const isRoot = (n: TreeNode, { showRoots, plainGroups }: RootRules): boolean =>
  showRoots !== false && n.kind === 'group' && plainGroups?.has(n.key) !== true;

/**
 * The tree of an index. Top-level titles without a group come before the roots, as in Storybook.
 * When filters left entries out, `full` is the index with them: components and groups keep the tags
 * they have without filters.
 */
export function buildTree(
  index: StoryIndex,
  full: StoryIndex = index,
  rules: RootRules = {},
): TreeNode[] {
  const place = (n: TreeNode): number =>
    rules.plainGroups?.has(n.key) === true ? 2 : Number(isRoot(n, rules));
  const tree = treeOf(index).toSorted((a, b) => place(a) - place(b));
  if (Object.keys(full.entries).length === Object.keys(index.entries).length) return tree;
  const hoisted = new Map<string, TreeNode>();
  const walk = (nodes: TreeNode[], visit: (n: TreeNode) => void): void => {
    nodes.forEach((n) => {
      visit(n);
      walk(n.children, visit);
    });
  };
  walk(treeOf(full), (n) => {
    hoisted.set(n.key, n);
  });
  walk(tree, (n) => {
    const { tags = n.tags, storyTags = n.storyTags } = hoisted.get(n.key) ?? {};
    Object.assign(n, { tags, storyTags });
  });
  return tree;
}

function treeOf(index: StoryIndex): TreeNode[] {
  const root: TreeNode = { key: '', label: '', kind: 'group', tags: [], children: [] };
  const leaves = new Map<string, TreeNode>();
  const all = Object.values(index.entries);
  all
    .filter((e) => e.subtype !== 'test')
    .forEach((entry) => {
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
        parent: node.key === '' ? undefined : node.key,
        tags: entry.tags,
        children: [],
      };
      leaves.set(entry.id, leaf);
      node.children.push(leaf);
    });
  // `<Story>.test()` entries sit under their story, as in Storybook.
  all
    .filter((e) => e.subtype === 'test')
    .forEach((entry) => {
      const parent = entry.parent === undefined ? undefined : leaves.get(entry.parent);
      parent?.children.push({
        key: entry.id,
        label: entry.name,
        kind: 'test',
        id: entry.id,
        parent: entry.parent,
        tags: entry.tags,
        children: [],
      });
    });
  const top = hoistSingles(root.children, undefined);
  top.forEach((n) => {
    hoistTags(n);
  });
  return top;
}

/** As Storybook compares a story's name with its component's: spaces and hyphens don't count. */
const plainName = (name: string): string => name.replaceAll(/[-\s]/gu, '');

/**
 * Storybook's single story hoisting: a component that holds only a docs page, or only one story that
 * has the component's name, is shown as that page or story, under the component's name.
 */
function hoistSingles(nodes: TreeNode[], parent: string | undefined): TreeNode[] {
  return nodes.map((n) => {
    if (n.kind === 'group') return { ...n, children: hoistSingles(n.children, n.key) };
    const [only, ...others] = n.children;
    const single =
      n.kind === 'component' &&
      only !== undefined &&
      others.length === 0 &&
      (only.kind === 'docs' ||
        (only.kind === 'story' && plainName(only.label) === plainName(n.label)));
    return single ? { ...only, label: n.label, parent } : n;
  });
}

/** Lower-case words (full-width letters as normal ones); a slash in a title separates words too. */
const words = (text: string): string[] =>
  fold(compose(text))
    .split(/[\s/]+/u)
    .filter((word) => word !== '');

/** Every word must appear in the title or the story name (case-insensitive). Returns matching ids, or null without a query. */
export function filterEntries(index: StoryIndex, query: string): Set<string> | null {
  const terms = words(query);
  if (terms.length === 0) return null;
  const out = new Set<string>();
  Object.values(index.entries).forEach((e) => {
    const hay = words(`${e.title} ${e.name}`).join(' ');
    if (terms.every((t) => hay.includes(t))) out.add(e.id);
  });
  return out;
}

/**
 * The sidebar's own filter: every word must appear in the title, which names the component and its
 * groups. All stories of a component stay. Returns null without a query.
 */
export function filterComponents(index: StoryIndex, query: string): Set<string> | null {
  const terms = words(query);
  if (terms.length === 0) return null;
  const fits = (e: IndexEntry): boolean => {
    const title = words(e.title).join(' ');
    return terms.every((t) => title.includes(t));
  };
  return new Set(
    Object.values(index.entries)
      .filter(fits)
      .map(({ id }) => id),
  );
}

/** Flat list of visible leaves in order — used for keyboard navigation. */
export function leafOrder(index: StoryIndex, rules: RootRules = {}): IndexEntry[] {
  const out: IndexEntry[] = [];
  const walk = (nodes: TreeNode[]): void => {
    nodes.forEach((n) => {
      const entry = n.id === undefined ? undefined : index.entries[n.id];
      if (entry !== undefined) out.push(entry);
      walk(n.children);
    });
  };
  walk(buildTree(index, index, rules));
  return out;
}

/** Keys of every group / component node, for "expand all". */
export function branchKeys(index: StoryIndex): string[] {
  const out: string[] = [];
  const walk = (nodes: TreeNode[]): void => {
    nodes.forEach((n) => {
      if (n.id !== undefined) return;
      out.push(n.key);
      walk(n.children);
    });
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

/** The id of a row's link or button, which names the row. An id may not hold spaces. */
export const rowId = (n: TreeNode): string => `soroe-row-${encodeURIComponent(n.key)}`;
