/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon, GripIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { LIST_MOVES, takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { followDrag, gapAt, withMoved } from './reorder';
import { useGlide } from './useGlide';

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
};

/**
 * Items that the user puts in order: by dragging a handle, with the arrow keys on it, or, after a
 * press on it, with two buttons for those who can neither drag nor type.
 */
export function SortableList<T extends { id: string; title: string }>(props: SortableListProps<T>) {
  const words = useWords();
  const { label, items, onOrder, moveLabel = words.move, movedText = words.moved } = props;
  const { upLabel = words.moveUp, downLabel = words.moveDown } = props;
  const { children = ({ title }: T) => title } = props;
  const listRef = useRef<HTMLUListElement>(null);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const [drag, setDrag] = useState<{ id: string; gap: number } | undefined>(undefined);
  const [said, setSaid] = useState('');
  /** The browser also clicks a handle that is let go over itself. */
  const isDraggedRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);
  /** What had the focus when its row went to another place in the page. */
  const heldRef = useRef<HTMLElement | undefined>(undefined);
  const order = items.map(({ id }) => id).join(' ');
  const hold = useGlide(listRef, order);
  useEffect(() => {
    // Unless the user has already gone on
    if (document.activeElement === document.body) heldRef.current?.focus();
    heldRef.current = undefined;
  }, [order]);

  const move = (from: number, to: number): void => {
    const item = items[from];
    if (item === undefined || from === to || to < 0 || to >= items.length) return;
    const { activeElement } = document;
    if (activeElement instanceof HTMLElement && listRef.current?.contains(activeElement) === true)
      heldRef.current = activeElement;
    hold();
    onOrder(withMoved(items, from, to));
    setSaid(movedText(item.title, to + 1, items.length));
  };
  const onKeyDown = (e: ListKeyEvent, at: number): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = LIST_MOVES[e.key];
    if (key !== undefined)
      move(at, { previous: at - 1, next: at + 1, first: 0, last: items.length - 1 }[key]);
    else if (e.key === 'Escape' && picked !== undefined) setPicked(undefined);
    else return;
    takeKey(e);
  };
  const middles = (): number[] =>
    [...(listRef.current?.children ?? [])].map((row) => {
      const { top, height } = row.getBoundingClientRect();
      return top + height / 2;
    });
  const onPointerDown = (e: { button: number; clientY: number }, id: string, at: number): void => {
    if (e.button !== 0) return;
    isDraggedRef.current = false;
    stopRef.current = followDrag(e.clientY, {
      move: (y) => {
        isDraggedRef.current = true;
        setDrag({ id, gap: gapAt(middles(), y) });
      },
      drop: (y) => {
        const gap = gapAt(middles(), y);
        // Its own place is empty then, so what is after it moves up
        move(at, gap > at ? gap - 1 : gap);
      },
      stop: () => {
        stopRef.current = undefined;
        setDrag(undefined);
      },
    });
  };
  return (
    <div>
      <ul ref={listRef} className={s['list']} aria-label={label}>
        {items.map((item, at) => {
          const { id, title } = item;
          const isLast = at === items.length - 1;
          return (
            <li
              key={id}
              className={cx(
                s['row'],
                drag?.id === id && s['is-dragged'],
                drag?.gap === at && s['is-before'],
                isLast && drag?.gap === items.length && s['is-after'],
              )}
            >
              <IconButton
                className={s['handle']}
                icon={<GripIcon />}
                label={moveLabel(title)}
                aria-pressed={ariaBool(picked === id)}
                onClick={() => {
                  if (!isDraggedRef.current) setPicked(picked === id ? undefined : id);
                  isDraggedRef.current = false;
                }}
                onKeyDown={(e: ListKeyEvent) => onKeyDown(e, at)}
                onPointerDown={(e: { button: number; clientY: number }) => onPointerDown(e, id, at)}
              />
              <div className={s['content']}>{children(item)}</div>
              {picked === id ? (
                <span className={s['buttons']}>
                  <IconButton
                    icon={<ChevronUpIcon />}
                    label={upLabel}
                    aria-disabled={at === 0 ? 'true' : undefined}
                    onClick={() => move(at, at - 1)}
                  />
                  <IconButton
                    icon={<ChevronDownIcon />}
                    label={downLabel}
                    aria-disabled={isLast ? 'true' : undefined}
                    onClick={() => move(at, at + 1)}
                  />
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
