/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** How the rows of a tree look: an item, and what an open one says while its content is not there. */
import { ChevronRightIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { ariaBool } from './aria';
import { Icon } from './icon';
import type { Shown, TreeItem } from './treeNav';
import type { RowState } from './treeRows';

import s from '../src/treeItems.module.css';

/** What there is to know about a row when you draw its content. */
export type TreeRow<T extends TreeItem = TreeItem> = {
  item: T;
  /** How deep it is, from 1. */
  level: number;
  open: boolean;
  selected: boolean;
  /** Whether the Tab key comes to this row. Give the buttons in the others `tabIndex={-1}`. */
  current: boolean;
};

/** What shows in an open item whose content is not there. `lib/treeLoad.tsx` makes it. */
export type TreeLines = {
  isLoading: (item: TreeItem) => boolean;
  hasFailed: (item: TreeItem) => boolean;
  /** The words, and the button that tries again. */
  draw: (item: TreeItem) => ReactNode;
};

type RowParts<T extends TreeItem> = {
  children?: ((row: TreeRow<T>) => ReactNode) | undefined;
  nameId?: ((item: T) => string) | undefined;
  lines?: TreeLines | undefined;
};

const indent = (level: number): ReactNode => (
  <span style={{ width: `calc(${String(level - 1)} * var(--soroe-space-xl))` }} />
);

/** The arrow, the icon and the title. */
const contentView = ({ item, level, open }: TreeRow): ReactNode => (
  <>
    {indent(level)}
    <span className={cx(s['arrow'], open && s['is-open'])}>
      {item.children === undefined ? null : <Icon name={ChevronRightIcon} size="s" />}
    </span>
    {item.icon === undefined ? null : <Icon name={item.icon} />}
    <span>{item.title}</span>
  </>
);

/** The words in an open item, below those that are in it. */
const lineView = (level: number, words: ReactNode): ReactNode => (
  <>
    {indent(level)}
    <span className={s['arrow']} />
    {words}
  </>
);
const LINE = cx(s['row'], s['item'], s['is-line']);

/** Why the content of an item did not come. A row, so that the arrows reach it and Enter tries again. */
export const failedView = (
  { id, item, level, place, count }: Shown,
  current: boolean,
  lines: TreeLines | undefined,
): ReactNode => (
  <li
    key={id}
    className={LINE}
    role="treeitem"
    aria-level={level}
    aria-posinset={place}
    aria-setsize={count}
    aria-selected="false"
    tabIndex={current ? 0 : -1}
    data-item={id}
  >
    {lineView(level, lines?.draw(item))}
  </li>
);

export function rowView<T extends TreeItem>(
  { id, item, level, place, count }: Shown<T>,
  state: RowState,
  { children, nameId, lines }: RowParts<T>,
): ReactNode {
  const own = children?.({ item, level, ...state });
  const isPlain = children === undefined;
  return (
    <li
      key={id}
      className={cx(s['row'], isPlain && s['item'], isPlain && state.selected && s['is-selected'])}
      role="treeitem"
      aria-level={level}
      aria-posinset={place}
      aria-setsize={count}
      aria-expanded={item.children === undefined ? undefined : ariaBool(state.open)}
      aria-selected={ariaBool(state.selected)}
      aria-busy={lines?.isLoading(item) === true ? 'true' : undefined}
      aria-labelledby={nameId?.(item)}
      tabIndex={state.current ? 0 : -1}
      data-item={id}
    >
      {isPlain ? contentView({ item, level, ...state }) : own}
    </li>
  );
}

/** The words in an open item whose content is on its way. Nothing to press, so the arrows pass it. */
export const loadingView = ({ id, item, level }: Shown, lines: TreeLines): ReactNode => (
  <li key={`loading ${id}`} className={LINE} role="none">
    {lineView(level + 1, lines.draw(item))}
  </li>
);
