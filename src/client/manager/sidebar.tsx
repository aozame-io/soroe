/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The sidebar tree (its data is made in sidebarData.ts, its rows in sidebarRow.tsx). */
import { Component } from '#preact';
import { Empty } from '#ui/jsx';

import { sanitize } from '../../csf';
import { t } from '../i18n';
import { Row, type SidebarRows } from './sidebarRow';
import { isRoot, rowId, type TreeNode } from './sidebarTree';

import s from './tree.module.css';

export type SidebarProps = SidebarRows & {
  /** Top-level groups that stay plain branches (composed catalogs). */
  plainGroups?: Set<string> | undefined;
  selectedId: string | undefined;
  expanded: Set<string>;
  /** The search found something elsewhere, or still looks: no "No stories match". */
  foundElsewhere?: boolean | undefined;
};

type TreeProps = {
  p: SidebarProps;
  /** `p` as it was when the content of a row last changed. */
  rows: SidebarRows;
  /** The entries that are, or have below them, one that was opened, closed, selected or left. */
  changed: ReadonlySet<TreeNode>;
};
type EntryProps = TreeProps & { n: TreeNode; depth: number };

function hasMatch(n: TreeNode, matches: Set<string>): boolean {
  return (n.id !== undefined && matches.has(n.id)) || n.children.some((c) => hasMatch(c, matches));
}
const shown = (nodes: TreeNode[], { matches }: SidebarProps): TreeNode[] =>
  matches === null ? nodes : nodes.filter((n) => hasMatch(n, matches));

function Entries({ n, ...props }: EntryProps) {
  return (
    <ul role="group">
      {shown(n.children, props.p).map((c) => (
        <Entry key={c.key} {...props} n={c} />
      ))}
    </ul>
  );
}

/** A top-level group shown as a section header. Open unless collapsed (toggled with `root:<key>`). */
function Section({ n, ...props }: Omit<EntryProps, 'depth'>) {
  const { p, rows } = props;
  const collapsedAtStart = p.options?.collapsedRoots?.includes(sanitize(n.key)) === true;
  const open = p.matches !== null || collapsedAtStart === p.expanded.has(`root:${n.key}`);
  return (
    <li role="treeitem" tabIndex={-1} aria-labelledby={rowId(n)} aria-expanded={open}>
      <Row n={n} rows={rows} depth={0} isRoot open={open} />
      {open ? <Entries {...props} n={n} depth={0} /> : null}
    </li>
  );
}

/** An entry with those below it. It is left as it is while nothing in it changed: there can be thousands. */
class Entry extends Component<EntryProps> {
  override shouldComponentUpdate({ n, rows, changed }: EntryProps): boolean {
    return rows !== this.props.rows || changed.has(n);
  }

  /** Any branch can be collapsed, as in Storybook, even the one holding the selected story. */
  override render() {
    const { n, depth, ...props } = this.props;
    const { p, rows } = props;
    const isLeaf = n.id !== undefined;
    const selected = isLeaf ? n.id === p.selectedId : undefined;
    // A story with tests expands like a component, and is open while one of its tests is selected
    const open =
      isLeaf && n.children.length === 0
        ? undefined
        : p.matches !== null ||
          p.expanded.has(n.key) ||
          (isLeaf && n.children.some((c) => c.id === p.selectedId));
    return (
      <li
        role="treeitem"
        tabIndex={-1}
        aria-labelledby={rowId(n)}
        aria-expanded={open}
        aria-selected={selected}
      >
        <Row n={n} rows={rows} depth={depth} selected={selected} open={open} />
        {open === true ? <Entries {...props} n={n} depth={depth + 1} /> : null}
      </li>
    );
  }
}

/** The tree, or what to say when it has no entries. */
export function Sidebar(props: TreeProps) {
  const { p } = props;
  const nodes = shown(p.tree, p);
  if (nodes.length === 0)
    return p.matches !== null && p.foundElsewhere === true ? null : (
      <Empty>
        {p.matches === null
          ? t('No stories found. Check the "stories" globs in your config.')
          : t('No stories match your search.')}
      </Empty>
    );
  const rules = { showRoots: p.options?.showRoots, plainGroups: p.plainGroups };
  return (
    <ul class={s['tree']} role="tree">
      {nodes.map((n) =>
        isRoot(n, rules) ? (
          <Section key={n.key} {...props} n={n} />
        ) : (
          <Entry key={n.key} {...props} n={n} depth={0} />
        ),
      )}
    </ul>
  );
}
