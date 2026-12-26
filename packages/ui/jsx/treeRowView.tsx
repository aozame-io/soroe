/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** How the rows of a tree look. */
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

type RowParts<T extends TreeItem> = {
  children?: ((row: TreeRow<T>) => ReactNode) | undefined;
  nameId?: ((item: T) => string) | undefined;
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

export function rowView<T extends TreeItem>(
  { id, item, level, place, count }: Shown<T>,
  state: RowState,
  { children, nameId }: RowParts<T>,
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
      aria-labelledby={nameId?.(item)}
      tabIndex={state.current ? 0 : -1}
      data-item={id}
    >
      {isPlain ? contentView({ item, level, ...state }) : own}
    </li>
  );
}
