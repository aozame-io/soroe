/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../src/dom';
import { ariaBool } from './aria';
import { Icon } from './icon';
import { startingWith, takeKey, type ListKeyEvent } from './listNav';
import { treeMove, type Shown, type TreeItem } from './treeNav';
import { createTreeRows, type Part, type RowState } from './treeRows';
import { createTyped } from './typed';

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

export type TreeProps<T extends TreeItem = TreeItem> = {
  /** What is in it, for screen readers. */
  label: string;
  items: readonly T[];
  /** The ids of the items that are open. */
  expanded: readonly string[];
  /** Gets what is open then, and the item that was opened or closed. Without it, all stays as it is. */
  onExpand?: ((expanded: string[], id: string) => void) | undefined;
  /** The id of the chosen item. */
  selected?: string | undefined;
  /** An item was pressed, or Enter or Space on it. */
  onSelect?: (id: string) => void;
  /** Whether a letter leads to the next item that starts with it. Not where letters are shortcuts. */
  letters?: boolean;
  /**
   * Draws the content of a row, in place of the arrow, the icon and the title. A link or a button in
   * it does its own work: Enter on the row presses the first one. Keep the function the same while
   * nothing changes, and the rows are not drawn again.
   */
  children?: ((row: TreeRow<T>) => ReactNode) | undefined;
  /** The id of what names a row, when `children` puts more in it than its name. */
  nameId?: ((item: T) => string) | undefined;
  className?: string | undefined;
};

const ROW = '[role="treeitem"]';
const rowOf = (target: unknown): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>(ROW) : null;

/** The arrow, the icon and the title. */
function Content({ item, level, open }: TreeRow) {
  return (
    <>
      <span style={{ width: `calc(${String(level - 1)} * var(--soroe-space-xl))` }} />
      <span className={cx(s['arrow'], open && s['is-open'])}>
        {item.children === undefined ? null : <Icon name={ChevronRightIcon} size="s" />}
      </span>
      {item.icon === undefined ? null : <Icon name={item.icon} />}
      <span>{item.title}</span>
    </>
  );
}

/** A row or a group, or the room of the rows that are still to come, so that nothing jumps. */
const partView = (part: Part<ReactNode>, i: number): ReactNode =>
  typeof part === 'number' ? (
    <li
      key={`gap ${String(i)}`}
      role="none"
      style={{ height: `calc(${String(part)} * var(--row-h, var(--soroe-control-m)))` }}
    />
  ) : (
    part
  );

/** What is in an open item. A component, because Preact goes through the same element again otherwise. */
function Group({ children }: { children: ReactNode }) {
  return (
    <li role="none">
      <ul className={s['tree']} role="none">
        {children}
      </ul>
    </li>
  );
}
const groupView = (id: string, parts: Part<ReactNode>[]): ReactNode => (
  <Group key={`in ${id}`}>{parts.map(partView)}</Group>
);

function rowView<T extends TreeItem>(
  { id, item, level, place, count }: Shown<T>,
  state: RowState,
  { children, nameId }: Pick<TreeProps<T>, 'children' | 'nameId'>,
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
      {isPlain ? <Content item={item} level={level} {...state} /> : own}
    </li>
  );
}

/**
 * Things inside of things, such as folders. The arrows go through it: to the side they open and
 * close. For two levels that always show, a `NavList` with headings is easier. Thousands of items
 * are fine: those in sight come first, and the others right after.
 */
export function Tree<T extends TreeItem>(
  props: TreeProps<T> & { 'aria-busy'?: 'true' | undefined },
) {
  const { label, items, expanded, onExpand, selected, onSelect, letters = true } = props;
  const { children, nameId, className } = props;
  const treeRef = useRef<HTMLUListElement>(null);
  const typedRef = useRef(createTyped());
  const rows = useRef(createTreeRows<T, ReactNode>()).current;
  /** Where the keys were, and what was chosen then: another choice takes the Tab key with it. */
  const [last, setLast] = useState<{ id: string; selected: string | undefined } | undefined>(
    undefined,
  );
  const [, setRound] = useState(0);
  /** The item the keys went to when it was not on the page yet. It gets the focus once it is. */
  const wantedRef = useRef<string | undefined>(undefined);
  const shown = rows.shown(items, expanded);
  const { list, open, places } = shown;
  // What the Tab key comes to: where the keys were, what is chosen, or the first one
  const kept = last !== undefined && last.selected === selected ? last.id : undefined;
  const at = [kept, selected, list[0]?.id].find((id) => id !== undefined && places.has(id));

  const rowFor = (id: string): HTMLElement | undefined =>
    [...(treeRef.current?.querySelectorAll<HTMLElement>(ROW) ?? [])].find(
      (row) => row.dataset['item'] === id,
    );
  useEffect(() => {
    if (wantedRef.current === undefined || wantedRef.current !== at) return;
    wantedRef.current = undefined;
    rowFor(at)?.focus();
  }, [at]);
  // The Tab key comes back to where the focus was, however it got there
  useEffect(() => {
    const tree = treeRef.current;
    const onFocus = ({ target }: Event): void => {
      const id = rowOf(target)?.dataset['item'];
      if (id !== undefined) setLast({ id, selected });
    };
    tree?.addEventListener('focusin', onFocus);
    return () => tree?.removeEventListener('focusin', onFocus);
  }, [selected]);

  const goTo = (id: string | undefined): void => {
    if (id === undefined) return;
    const row = rowFor(id);
    if (row === undefined) wantedRef.current = id;
    else row.focus();
    setLast({ id, selected });
  };
  const toggle = (id: string): void =>
    onExpand?.(open.has(id) ? expanded.filter((one) => one !== id) : [...expanded, id], id);

  const press = (e: ListKeyEvent & Partial<MouseEventInit>, from: string): void => {
    const own = rowFor(from)?.querySelector('a, button');
    if (own === null || own === undefined) onSelect?.(from);
    else {
      const { ctrlKey, metaKey, shiftKey } = e;
      const more = { ctrlKey, metaKey, shiftKey };
      own.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...more }));
    }
  };
  const onKeyDown = (e: ListKeyEvent & { currentTarget: unknown; target: unknown }): void => {
    const row = rowOf(e.target);
    const from = row?.dataset['item'] ?? at;
    if (from === undefined) return;
    if (e.key === 'Enter' || e.key === ' ') {
      // On a button in the row it is for that button
      if (e.altKey || (row !== null && row !== e.target)) return;
      press(e, from);
      takeKey(e);
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const isRtl =
      e.currentTarget instanceof Element && getComputedStyle(e.currentTarget).direction === 'rtl';
    const turned = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }[e.key];
    const key = isRtl ? (turned ?? e.key) : e.key;
    const move = treeMove(key, from, list, open, onExpand !== undefined);
    if (move !== undefined) {
      goTo(move.goTo);
      const changed = move.open ?? move.close;
      if (changed !== undefined) toggle(changed);
    } else if (letters && e.key.length === 1)
      goTo(startingWith(list, from, typedRef.current.add(e.key)));
    else return;
    takeKey(e);
  };
  const onClick = (e: { target: unknown }): void => {
    const row = rowOf(e.target);
    const id = row?.dataset['item'];
    if (row === null || id === undefined) return;
    setLast({ id, selected });
    const own = e.target instanceof Element ? e.target.closest('a, button') : null;
    if (own !== null && row.contains(own)) return;
    onSelect?.(id);
    if (list[places.get(id) ?? -1]?.item.children !== undefined) toggle(id);
  };

  const { parts, isWhole } = rows.draw(shown, {
    selected,
    at,
    by: children,
    group: groupView,
    row: (from, state) => rowView(from, state, { children, nameId }),
  });
  useEffect(() => {
    if (isWhole) return undefined;
    // After the frame that shows the first ones, and with room for what the user does meanwhile
    const timer = setTimeout(() => setRound((round) => round + 1));
    return () => clearTimeout(timer);
  });

  // Next to an item, not in it, is what it holds: its name is then its own words only
  return (
    <ul
      ref={treeRef}
      className={cx(s['tree'], className)}
      role="tree"
      aria-label={label}
      aria-busy={isWhole ? props['aria-busy'] : 'true'}
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      {parts.map(partView)}
    </ul>
  );
}
