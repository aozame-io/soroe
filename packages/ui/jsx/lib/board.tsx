/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  GripIcon,
} from '#icons';
import { useRef, useState, type ReactNode } from '#jsx';

import { dragHandle, dragItem, dragList, type DragStep } from '../../drag/index';
import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import type { IconLike } from '../icon';
import { takeKey, type ListKeyEvent } from '../listNav';
import { withCard } from './boardPlaces';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { Skeleton } from './skeleton';
import { useDragArea } from './useDragArea';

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
  const { area, said } = useDragArea(boardRef, {
    onMove: ({ ids: [id = ''], to }) => {
      const place = { column: to.list, index: to.index };
      onMove(withCard(items, id, place), { id, ...place });
    },
    words: {
      ...words,
      moved: (title, place, count, column) => movedText(title, column, place, count),
      movedTo: movedText,
    },
  });
  const ids = columns.map(({ id }) => id);
  const titleOf = (column: string): string =>
    columns.find(({ id }) => id === column)?.title ?? column;
  const onKeyDown = (e: ListKeyEvent): void => {
    if (e.key !== 'Escape' || picked === undefined) return;
    setPicked(undefined);
    takeKey(e);
  };

  const card = (item: T, index: number, count: number): ReactNode => {
    const { id, title, column } = item;
    const at = ids.indexOf(column);
    const button = (
      to: DragStep,
      isThere: boolean,
      text: string,
      icon: IconLike,
      className?: string,
    ): ReactNode => (
      <IconButton
        className={className}
        icon={icon}
        label={text}
        aria-disabled={isThere ? undefined : 'true'}
        onClick={() => void area.move(id, to)}
      />
    );
    const beside = (by: 1 | -1, icon: IconLike): ReactNode => {
      const next = at === -1 ? undefined : ids[at + by];
      const text = moveToLabel(titleOf(next ?? column));
      return button({ to: next ?? column }, next !== undefined, text, icon, s['aside']);
    };
    return (
      <li key={id} className={s['card']} {...dragItem(id, { title })}>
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
            {beside(-1, <ChevronLeftIcon />)}
            {button('previous', index > 0, upLabel, <ChevronUpIcon />)}
            {button('next', index < count - 1, downLabel, <ChevronDownIcon />)}
            {beside(1, <ChevronRightIcon />)}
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
          const cards = items.filter(({ column }) => column === id);
          return (
            <div key={id} className={s['column']} role="group" aria-label={title}>
              <div className={s['head']}>
                <span className={s['title']}>{title}</span>
                <span className={s['count']}>{cards.length}</span>
              </div>
              <ul className={s['cards']} {...dragList(id, title)}>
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
