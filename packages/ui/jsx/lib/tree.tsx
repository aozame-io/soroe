/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronRightIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { startingWith, takeKey, type ListKeyEvent } from './listNav';
import { shownItems, treeMove, type TreeItem } from './treeNav';
import { createTyped } from './typed';

import s from './treeItems.module.css';

export type TreeProps = {
  /** What is in it, for screen readers. */
  label: string;
  items: readonly TreeItem[];
  /** The ids of the items that are open. */
  expanded: readonly string[];
  onExpand: (expanded: string[]) => void;
  /** The id of the chosen item. */
  selected?: string | undefined;
  /** An item was pressed, or Enter or Space on it. */
  onSelect: (id: string) => void;
};

/**
 * Things inside of things, such as folders. The arrows go through it: to the side they open and
 * close. For two levels that always show, a `NavList` with headings is easier.
 */
export function Tree({ label, items, expanded, onExpand, selected, onSelect }: TreeProps) {
  const treeRef = useRef<HTMLUListElement>(null);
  const typedRef = useRef(createTyped());
  const [last, setLast] = useState<string | undefined>(undefined);
  /** The item the keys went to. It gets the focus once it is drawn. */
  const wantedRef = useRef<string | undefined>(undefined);
  const shown = shownItems(items, expanded);
  // What the Tab key comes to: where the keys were, what is chosen, or the first one
  const at = [last, selected, shown[0]?.id].find((id) => shown.some((one) => one.id === id));
  useEffect(() => {
    if (wantedRef.current === undefined || wantedRef.current !== at) return;
    wantedRef.current = undefined;
    treeRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [at]);

  const goTo = (id: string | undefined): void => {
    if (id === undefined || id === at) return;
    wantedRef.current = id;
    setLast(id);
  };
  const toggle = (id: string): void =>
    onExpand(expanded.includes(id) ? expanded.filter((one) => one !== id) : [...expanded, id]);
  const onKeyDown = (e: ListKeyEvent & { currentTarget: unknown }): void => {
    if (at === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    const isRtl =
      e.currentTarget instanceof Element && getComputedStyle(e.currentTarget).direction === 'rtl';
    const turned = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }[e.key];
    const move = treeMove(isRtl ? (turned ?? e.key) : e.key, at, shown, expanded);
    if (move !== undefined) {
      goTo(move.goTo);
      const changed = move.open ?? move.close;
      if (changed !== undefined) toggle(changed);
    } else if (e.key === 'Enter' || e.key === ' ') onSelect(at);
    else if (e.key.length === 1) goTo(startingWith(shown, at, typedRef.current.add(e.key)));
    else return;
    takeKey(e);
  };

  // Not one list in another: the name of an item is then its own words, without those of its children
  return (
    <ul ref={treeRef} className={s['tree']} role="tree" aria-label={label} onKeyDown={onKeyDown}>
      {shown.map(({ id, title, item, level, place, count }) => (
        // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- キーは木が受ける
        <li
          key={id}
          className={cx(s['item'], id === selected && s['is-selected'])}
          role="treeitem"
          aria-level={level}
          aria-posinset={place}
          aria-setsize={count}
          aria-expanded={item.children === undefined ? undefined : ariaBool(expanded.includes(id))}
          aria-selected={ariaBool(id === selected)}
          tabIndex={id === at ? 0 : -1}
          onClick={() => {
            setLast(id);
            onSelect(id);
            if (item.children !== undefined) toggle(id);
          }}
        >
          <span style={{ width: `calc(${String(level - 1)} * var(--soroe-space-xl))` }} />
          <span className={cx(s['arrow'], expanded.includes(id) && s['is-open'])}>
            {item.children === undefined ? null : <Icon name={ChevronRightIcon} size="s" />}
          </span>
          {item.icon === undefined ? null : <Icon name={item.icon} />}
          <span>{title}</span>
        </li>
      ))}
    </ul>
  );
}
