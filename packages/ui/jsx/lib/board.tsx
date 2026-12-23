/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  GripIcon,
} from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import type { IconLike } from '../icon';
import { takeKey, type ListKeyEvent } from '../listNav';
import {
  placeAt,
  placeForGap,
  placeForKey,
  placeOf,
  withCard,
  type ColumnBox,
  type Place,
} from './boardPlaces';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { followDrag } from './reorder';
import { Skeleton } from './skeleton';

import s from './board.module.css';

export type BoardColumn = { id: string; title: string };

export type BoardProps<T extends { id: string; title: string; column: string }> = LoadProps & {
  /** What is on it, for screen readers. */
  label: string;
  /** From the first step to the last. */
  columns: readonly BoardColumn[];
  /** The cards of all columns. Those of one column are in their order. */
  items: readonly T[];
  /** Called with all cards, the moved one in its new column and place, and with where that is. */
  onMove: (items: T[], to: { id: string; column: string; index: number }) => void;
  /** The name of the handle: `(title) => "Move " + title`. */
  moveLabel?: (title: string) => string;
  /** The buttons that take a card to another column: `(column) => "Move to " + column`. */
  moveToLabel?: (column: string) => string;
  /** `Up` */
  upLabel?: string;
  /** `Down` */
  downLabel?: string;
  /** Said after a move: `(title, column, place, count) => title + ", " + column + ", " + place + " of " + count`. */
  movedText?: (title: string, column: string, place: number, count: number) => string;
  /** What shows of a card. Else its title. */
  children?: (item: T) => ReactNode;
};

type Pointer = { button: number; clientX: number; clientY: number };
type Step = 'handle' | 'up' | 'down' | 'previous' | 'next';

const orderOf = (items: readonly { id: string; column: string }[]): string =>
  items.map(({ id, column }) => `${column}/${id}`).join(' ');

/**
 * Cards in columns, such as tasks by their state. A card goes to another place or column by dragging
 * its handle, with the arrow keys on it, or, after a press on it, with buttons.
 */
export function Board<T extends { id: string; title: string; column: string }>(
  props: BoardProps<T>,
) {
  const words = useWords();
  const { label, columns, items, onMove, children = ({ title }: T) => title } = props;
  const { moveLabel = words.move, moveToLabel = words.moveTo, movedText = words.movedTo } = props;
  const { upLabel = words.moveUp, downLabel = words.moveDown } = props;
  const state = loadState(words, props);
  /** With no card yet, the columns show the shape of what comes. With cards, they stay and a line follows. */
  const isFirstLoad = state.isLoading && items.length === 0;
  const boardRef = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<string | undefined>(undefined);
  const [drag, setDrag] = useState<{ id: string; gap: Place } | undefined>(undefined);
  const [said, setSaid] = useState('');
  /** The browser also clicks a handle that is let go over itself. */
  const isDraggedRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);
  /** The button that had the focus when its card went to another column, where it is a new element. */
  const heldRef = useRef<{ id: string; step: Step; order: string } | undefined>(undefined);
  const order = orderOf(items);
  useEffect(() => {
    const held = heldRef.current;
    // An effect may run late, after the next move: only once the cards are where that move put them
    if (held?.order !== order) return;
    heldRef.current = undefined;
    // Unless the user has already gone on
    if (document.activeElement !== document.body) return;
    const card = [...(boardRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])].find(
      (el) => el.dataset['card'] === held.id,
    );
    const button =
      card?.querySelector<HTMLElement>(`[data-step="${held.step}"]`) ??
      card?.querySelector<HTMLElement>('[data-step="handle"]');
    button?.focus();
  }, [order]);

  const ids = columns.map(({ id }) => id);
  const cardsOf = (column: string): T[] => items.filter((item) => item.column === column);
  const titleOf = (column: string): string =>
    columns.find(({ id }) => id === column)?.title ?? column;

  const move = (item: T, to: Place | undefined, step: Step = 'handle'): void => {
    const from = placeOf(items, item.id);
    if (to === undefined || from === undefined) return;
    if (to.column === from.column && to.index === from.index) return;
    const next = withCard(items, item.id, to);
    if (boardRef.current?.contains(document.activeElement) === true)
      heldRef.current = { id: item.id, step, order: orderOf(next) };
    onMove(next, { id: item.id, ...to });
    const count = next.filter(({ column }) => column === to.column).length;
    setSaid(movedText(item.title, titleOf(to.column), to.index + 1, count));
  };
  const isRtl = (): boolean =>
    boardRef.current !== null && getComputedStyle(boardRef.current).direction === 'rtl';
  const onKeyDown = (e: ListKeyEvent, item: T, from: Place): void => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const to = placeForKey(e.key, from, ids, (column) => cardsOf(column).length, isRtl());
    const isMove = e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End';
    if (isMove) move(item, to);
    else if (e.key === 'Escape' && picked !== undefined) setPicked(undefined);
    else return;
    takeKey(e);
  };
  const boxes = (): ColumnBox[] =>
    [...(boardRef.current?.querySelectorAll<HTMLElement>('[data-column]') ?? [])].map((el) => {
      const { left, right } = el.getBoundingClientRect();
      const middles = [...el.querySelectorAll('[data-card]')].map((card) => {
        const { top, height } = card.getBoundingClientRect();
        return top + height / 2;
      });
      return { id: el.dataset['column'] ?? '', left, right, middles };
    });
  const onPointerDown = (e: Pointer, item: T, from: Place): void => {
    if (e.button !== 0) return;
    isDraggedRef.current = false;
    stopRef.current = followDrag(
      e.clientY,
      {
        move: (y, x) => {
          isDraggedRef.current = true;
          const gap = placeAt(boxes(), x, y);
          setDrag(gap === undefined ? undefined : { id: item.id, gap });
        },
        drop: (y, x) => {
          const gap = placeAt(boxes(), x, y);
          if (gap !== undefined) move(item, placeForGap(from, gap));
        },
        stop: () => {
          stopRef.current = undefined;
          setDrag(undefined);
        },
      },
      e.clientX,
    );
  };

  const card = (item: T, index: number, count: number): ReactNode => {
    const { id, title, column } = item;
    const from = { column, index };
    const at = ids.indexOf(column);
    const gap = drag?.gap.column === column ? drag.gap.index : undefined;
    const step = (to: Place | undefined, name: Step, text: string, icon: IconLike): ReactNode => (
      <IconButton
        className={name === 'previous' || name === 'next' ? s['aside'] : undefined}
        icon={icon}
        label={text}
        data-step={name}
        aria-disabled={to === undefined ? 'true' : undefined}
        onClick={() => move(item, to, name)}
      />
    );
    const beside = (by: 1 | -1): Place | undefined => {
      const next = ids[at + by];
      if (at === -1 || next === undefined) return undefined;
      return { column: next, index: Math.min(index, cardsOf(next).length) };
    };
    const [previous, next] = [beside(-1), beside(1)];
    return (
      <li
        key={id}
        data-card={id}
        className={cx(
          s['card'],
          drag?.id === id && s['is-dragged'],
          gap === index && s['is-before'],
          index === count - 1 && gap === count && s['is-after'],
        )}
      >
        <IconButton
          className={s['handle']}
          icon={<GripIcon />}
          label={moveLabel(title)}
          data-step="handle"
          aria-pressed={ariaBool(picked === id)}
          onClick={() => {
            if (!isDraggedRef.current) setPicked(picked === id ? undefined : id);
            isDraggedRef.current = false;
          }}
          onKeyDown={(e: ListKeyEvent) => onKeyDown(e, item, from)}
          onPointerDown={(e: Pointer) => onPointerDown(e, item, from)}
        />
        <div className={s['content']}>{children(item)}</div>
        {picked === id ? (
          <span className={s['buttons']}>
            {step(
              previous,
              'previous',
              moveToLabel(titleOf(previous?.column ?? column)),
              <ChevronLeftIcon />,
            )}
            {step(
              index > 0 ? { column, index: index - 1 } : undefined,
              'up',
              upLabel,
              <ChevronUpIcon />,
            )}
            {step(
              index < count - 1 ? { column, index: index + 1 } : undefined,
              'down',
              downLabel,
              <ChevronDownIcon />,
            )}
            {step(next, 'next', moveToLabel(titleOf(next?.column ?? column)), <ChevronRightIcon />)}
          </span>
        ) : null}
      </li>
    );
  };
  return (
    <div>
      <div
        ref={boardRef}
        className={s['board']}
        role="group"
        aria-label={label}
        aria-busy={state.busy}
      >
        {columns.map(({ id, title }) => {
          const cards = cardsOf(id);
          const isOver = drag?.gap.column === id;
          return (
            <div
              key={id}
              data-column={id}
              className={cx(s['column'], isOver && s['is-over'])}
              role="group"
              aria-label={title}
            >
              <div className={s['head']}>
                <span className={s['title']}>{title}</span>
                <span className={s['count']}>{cards.length}</span>
              </div>
              <ul className={cx(s['cards'], isOver && cards.length === 0 && s['is-into'])}>
                {cards.map((item, index) => card(item, index, cards.length))}
                {isFirstLoad ? (
                  <li className={cx(s['card'], s['is-coming'])} aria-hidden="true">
                    <Skeleton lines={2} />
                  </li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>
      {isFirstLoad ? null : <LoadLine state={state} onRetry={props.onRetry} />}
      <VisuallyHidden status>{state.said ?? said}</VisuallyHidden>
    </div>
  );
}
