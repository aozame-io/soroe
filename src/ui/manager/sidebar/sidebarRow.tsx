/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** One row of the sidebar tree: the entry, its ⋯ button, and the toggle of a story's tests. */
import type { ComponentChildren } from '#preact';
import { cx } from '#ui';
import {
  ChevronRightIcon,
  ComponentIcon,
  FileIcon,
  FileTextIcon,
  FlaskIcon,
  FolderIcon,
} from '#ui/icons';
import { IconButton } from '#ui/jsx';

import { STATUS_DESCRIPTIONS, statusValueShortName } from '../../../shared/status/statusStore';
import { t } from '../../common/i18n';
import { Dom } from '../canvas/view';
import { Icon } from '../icon';
import type { SidebarItem, SidebarOptions } from './sidebarOptions';
import { statusIcons, statusRowClass, type RowStatus } from './sidebarStatus';
import { rowId, type TreeNode } from './sidebarTree';

import s from './tree.module.css';

/** What the rows show, apart from the selection and the open branches. The same object means the same rows. */
export type SidebarRows = {
  options?: SidebarOptions | undefined;
  tree: TreeNode[];
  matches: Set<string> | null;
  /** Another object when `options.renderLabel` may give other labels. */
  labelGlobals?: object | undefined;
  /** Status of each row that has one, by node key (`treeStatuses`). */
  statuses?: Map<string, RowStatus> | undefined;
  /** The modified filter is on: modified rows show their change icon. */
  modifiedFilter?: boolean | undefined;
  /** The ⋯ button of a row (dev server only). */
  rowMenu?: ((n: TreeNode, isRoot: boolean, current: boolean) => ComponentChildren) | undefined;
  onSelect: (entryId: string) => void;
  onToggle: (key: string) => void;
};

type RowProps = {
  n: TreeNode;
  rows: SidebarRows;
  depth: number;
  /** A top-level group shown as a section header. */
  isRoot: boolean;
  selected: boolean;
  open: boolean;
  /** The row the Tab key comes to: only its buttons are tab stops. */
  current: boolean;
};

const LEAF_ICONS = { docs: FileTextIcon, story: FileIcon };

/** Of each level: a chevron and its gap, so an entry's icon is under its parent's. */
const INDENT = 20;
const indent = (depth: number): string => `padding-left:${String(8 + depth * INDENT)}px`;

const itemOf = (n: TreeNode, type: SidebarItem['type']): SidebarItem => ({
  id: n.id ?? n.key,
  name: n.label,
  type,
  tags: n.tags,
  storyTags: n.storyTags,
  parent: n.parent,
});

// The parts below are called, not rendered as components, which would cost time in a long tree.

function label({ n, rows }: RowProps, type: SidebarItem['type']) {
  const custom = rows.options?.renderLabel?.(itemOf(n, type)) ?? n.label;
  return custom instanceof Node ? (
    <Dom class={s['node-label']} node={custom} />
  ) : (
    <span class={s['node-label']}>{custom}</span>
  );
}

function statuses({ n, rows }: RowProps) {
  const icons = statusIcons(rows.statuses?.get(n.key), rows.modifiedFilter).map((it) => {
    const name = statusValueShortName(it.value);
    return (
      <span
        key={it.value}
        class={cx(s['status'], s[`is-${name}`])}
        title={t(STATUS_DESCRIPTIONS[it.value])}
        data-status={name}
      >
        <Icon name={it.icon} />
      </span>
    );
  });
  return icons.length > 1 ? <span class={s['statuses']}>{icons}</span> : icons;
}

function chevron({ open }: RowProps) {
  return (
    <span class={cx(s['chevron'], open && s['is-open'])}>
      <Icon name={ChevronRightIcon} size="s" />
    </span>
  );
}

function header(p: RowProps) {
  return (
    // oxlint-disable-next-line react/forbid-elements -- 数千行を 1 度に描くので、行ごとに部品を挟まない。見た目もツリーだけのもの
    <button
      id={rowId(p.n)}
      type="button"
      tabIndex={-1}
      class={cx(s['node'], s['root-label'])}
      onClick={() => p.rows.onToggle(`root:${p.n.key}`)}
    >
      {chevron(p)}
      {label(p, 'root')}
      {statuses(p)}
    </button>
  );
}

function branch(p: RowProps) {
  const { n, rows } = p;
  return (
    // oxlint-disable-next-line react/forbid-elements -- 数千行を 1 度に描くので、行ごとに部品を挟まない。見た目もツリーだけのもの
    <button
      id={rowId(n)}
      type="button"
      tabIndex={-1}
      class={cx(
        s['node'],
        s['branch'],
        s[`is-${n.kind}`],
        statusRowClass(rows.statuses?.get(n.key)),
      )}
      style={indent(p.depth)}
      aria-label={rows.options?.renderAriaLabel?.(itemOf(n, n.kind))}
      onClick={() => rows.onToggle(n.key)}
    >
      {chevron(p)}
      <Icon name={n.kind === 'component' ? ComponentIcon : FolderIcon} />
      {label(p, n.kind)}
      {statuses(p)}
    </button>
  );
}

function leaf(p: RowProps, id: string) {
  const { n, rows } = p;
  const kind = n.kind === 'docs' ? 'docs' : 'story';
  return (
    // oxlint-disable-next-line react/forbid-elements -- 数千行を 1 度に描くので、行ごとに部品を挟まない。見た目もツリーだけのもの
    <a
      id={rowId(n)}
      tabIndex={-1}
      class={cx(
        s['node'],
        s['leaf'],
        s[`is-${n.kind}`],
        statusRowClass(rows.statuses?.get(n.key)),
        p.selected && s['is-selected'],
      )}
      href={`?path=/${kind}/${id}`}
      data-id={id}
      data-nodetype={n.kind}
      aria-label={rows.options?.renderAriaLabel?.(itemOf(n, n.kind))}
      style={indent(p.depth)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        rows.onSelect(id);
      }}
    >
      <Icon name={n.kind === 'test' ? FlaskIcon : LEAF_ICONS[kind]} />
      {label(p, n.kind)}
      {statuses(p)}
    </a>
  );
}

function testToggle({ n, rows, open, current }: RowProps) {
  return (
    <IconButton
      icon={<ChevronRightIcon />}
      label={t(open ? 'Collapse tests' : 'Expand tests')}
      tabIndex={current ? 0 : -1}
      className={cx(s['test-toggle'], open && s['is-open'])}
      onClick={() => rows.onToggle(n.key)}
    />
  );
}

export function row(p: RowProps) {
  const { n, rows, isRoot, current } = p;
  const entry = isRoot ? header : branch;
  return (
    <div class={s['row']}>
      {n.id === undefined ? entry(p) : leaf(p, n.id)}
      {rows.rowMenu?.(n, isRoot, current)}
      {n.id !== undefined && n.children.length > 0 ? testToggle(p) : null}
    </div>
  );
}
