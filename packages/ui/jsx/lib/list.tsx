/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { MoreRow } from './loadMore';
import { isBusy, isShown, type MoreProps } from './moreParts';
import { Skeleton } from './skeleton';

import s from './list.module.css';

export type ListProps<T extends { id: string }> = MoreProps & {
  /** What is in it, for screen readers. */
  label: string;
  items: readonly T[];
  /** Draws an item: a line of text, or a row of your own. */
  children: (item: T, index: number) => ReactNode;
  /** At the end of each row, where they stay while the text wraps: a button, a menu. */
  actions?: (item: T) => ReactNode;
  /** Shown when there are no items: an `Empty`. */
  empty?: ReactNode;
};

const WAITING = [0, 1, 2];

/**
 * Items of one kind below each other, with a line between them. With `onLoadMore` it loads them
 * part by part. For thousands that are all there use `VirtualList`, for an order of the user's own
 * `SortableList`, to choose one `ListBox`.
 */
export function List<T extends { id: string }>(props: ListProps<T>) {
  const { label, items, children, actions, empty, ...more } = props;
  const isWaiting = isBusy(more);
  const hasError = isShown(more.error);
  return (
    <div aria-busy={isWaiting ? 'true' : undefined}>
      {/* Named a list: Safari takes one without bullets for plain text */}
      {/* oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari のために要る */}
      <ul className={s['list']} role="list" aria-label={label}>
        {items.map((item, index) => (
          <li key={item.id} className={s['item']}>
            {actions === undefined ? (
              children(item, index)
            ) : (
              <>
                <div className={s['content']}>{children(item, index)}</div>
                <div className={s['actions']}>{actions(item)}</div>
              </>
            )}
          </li>
        ))}
      </ul>
      {items.length === 0 && isWaiting
        ? WAITING.map((line) => (
            <div key={line} className={s['item']}>
              <Skeleton />
            </div>
          ))
        : null}
      {items.length === 0 && !isWaiting && !hasError ? empty : null}
      <MoreRow {...more} count={items.length} />
    </div>
  );
}
