/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon, GripIcon } from '#icons';
import { useRef, useState, type ReactNode } from '#jsx';

import { dragHandle, dragItem, dragList, moveItems } from '../../drag/index';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { useDragArea } from './useDragArea';

import s from './sortableList.module.css';

export type SortableListProps<T extends { id: string; title: string }> = {
  /** What is in it, for screen readers. */
  label: string;
  items: readonly T[];
  /** Called with all of them, in the new order. */
  onOrder: (items: T[]) => void;
  /** The name of the handle: `(title) => "Move " + title`. */
  moveLabel?: (title: string) => string;
  /** `Up` */
  upLabel?: string;
  /** `Down` */
  downLabel?: string;
  /** Said after a move: `(title, place, count) => title + ", " + place + " of " + count`. */
  movedText?: (title: string, place: number, count: number) => string;
  /** What shows of an item. Else its title. */
  children?: (item: T) => ReactNode;
  /** At the end of each row, where they stay while the text wraps: a button, a menu. */
  actions?: (item: T) => ReactNode;
};

/** Its one list has no name that anyone sees. */
const LIST = 'items';

/**
 * Items that the user puts in order: by dragging a handle, with the arrow keys on it, or, after a
 * press on it, with two buttons for those who can neither drag nor type.
 */
export function SortableList<T extends { id: string; title: string }>(props: SortableListProps<T>) {
  const words = useWords();
  const { label, items, onOrder, moveLabel = words.move, movedText = words.moved } = props;
  const { upLabel = words.moveUp, downLabel = words.moveDown } = props;
  const { children = ({ title }: T) => title, actions } = props;
  const listRef = useRef<HTMLUListElement>(null);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const { area, said } = useDragArea(listRef, {
    onMove: (move) => onOrder(moveItems(items, move)),
    words: { ...words, moved: movedText },
  });
  const onKeyDown = (e: ListKeyEvent): void => {
    if (e.key !== 'Escape' || picked === undefined) return;
    setPicked(undefined);
    takeKey(e);
  };
  return (
    <div>
      <ul ref={listRef} className={s['list']} aria-label={label} {...dragList(LIST, label)}>
        {items.map((item, at) => {
          const { id, title } = item;
          const isLast = at === items.length - 1;
          return (
            <li key={id} className={s['row']} {...dragItem(id, { title })}>
              <IconButton
                className={s['handle']}
                icon={<GripIcon />}
                label={moveLabel(title)}
                {...dragHandle(title)}
                aria-pressed={ariaBool(picked === id)}
                onClick={() => setPicked(picked === id ? undefined : id)}
                onKeyDown={onKeyDown}
              />
              <div className={s['content']}>{children(item)}</div>
              {picked === id ? (
                <span className={s['buttons']}>
                  <IconButton
                    icon={<ChevronUpIcon />}
                    label={upLabel}
                    aria-disabled={at === 0 ? 'true' : undefined}
                    onClick={() => void area.move(id, 'previous')}
                  />
                  <IconButton
                    icon={<ChevronDownIcon />}
                    label={downLabel}
                    aria-disabled={isLast ? 'true' : undefined}
                    onClick={() => void area.move(id, 'next')}
                  />
                </span>
              ) : null}
              {actions === undefined ? null : <div className={s['actions']}>{actions(item)}</div>}
            </li>
          );
        })}
      </ul>
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
