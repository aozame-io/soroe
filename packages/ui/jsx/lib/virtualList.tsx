/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { MoreRow } from './loadMore';
import { isBusy, type MoreProps } from './moreParts';
import { visibleRange } from './visibleRange';

import s from './virtualList.module.css';

export type VirtualListProps<T extends { id: string }> = MoreProps & {
  /** What is in it, for screen readers. */
  label: string;
  items: readonly T[];
  /** The height of each item, in pixels. All of them have the same. */
  itemHeight: number;
  /** The height of the part that shows, in pixels. */
  height: number;
  children: (item: T, index: number) => ReactNode;
};

/**
 * A list of thousands of items that only draws the ones in sight. The search of the browser does not
 * find the others, so give it a field that filters. Under some hundred items, a plain list is better.
 */
export function VirtualList<T extends { id: string }>(props: VirtualListProps<T>) {
  const { label, items, itemHeight, height, children } = props;
  const { onLoadMore, more, loading, error, onRetry, noMore } = props;
  const parts: MoreProps = { onLoadMore, more, loading, error, onRetry, noMore };
  const scrollRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  /** The item with the focus stays on the page out of sight, so that the focus is not lost. */
  const [focused, setFocused] = useState<string | undefined>(undefined);
  useEffect(() => {
    const box = scrollRef.current;
    if (box === null) return undefined;
    const onFocus = ({ type, target }: Event): void => {
      const item = target instanceof Element ? target.closest<HTMLElement>('[data-item]') : null;
      setFocused(type === 'focusin' ? item?.dataset['item'] : undefined);
    };
    box.addEventListener('focusin', onFocus);
    box.addEventListener('focusout', onFocus);
    return () => {
      box.removeEventListener('focusin', onFocus);
      box.removeEventListener('focusout', onFocus);
    };
  }, []);
  const [from, to] = visibleRange({ top, height, itemHeight, count: items.length });
  return (
    <div
      ref={scrollRef}
      className={s['scroll']}
      role="region"
      aria-label={label}
      aria-busy={isBusy(parts) ? 'true' : undefined}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- キーボードでも送れるように
      tabIndex={0}
      style={{ height: `${String(height)}px` }}
      onScroll={(e: { currentTarget: unknown }) => {
        if (e.currentTarget instanceof Element) setTop(e.currentTarget.scrollTop);
      }}
    >
      <div
        className={s['list']}
        role="list"
        aria-label={label}
        style={{ height: `${String(items.length * itemHeight)}px` }}
      >
        {items.map((item, i) =>
          (i >= from && i < to) || item.id === focused ? (
            <div
              key={item.id}
              className={s['item']}
              role="listitem"
              aria-setsize={items.length}
              aria-posinset={i + 1}
              data-item={item.id}
              style={{ top: `${String(i * itemHeight)}px`, height: `${String(itemHeight)}px` }}
            >
              {children(item, i)}
            </div>
          ) : null,
        )}
      </div>
      <MoreRow {...parts} count={items.length} />
    </div>
  );
}
