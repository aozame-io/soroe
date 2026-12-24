/** @jsxImportSource #jsx */
import {
  DragArea,
  DragHandle,
  dragItem,
  dragList,
  moveBetween,
  moveItems,
  type DragMove,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

type Column = { id: string; title: string };
type Card = { id: string; title: string };
export type NestedBoardProps = {
  columns: readonly Column[];
  cards: Record<string, readonly Card[]>;
};

/** Cards go from column to column, and the columns are put in order themselves. */
export function NestedBoard(first: NestedBoardProps) {
  const [columns, setColumns] = useState(first.columns);
  const [cards, setCards] = useState(first.cards);
  const onMove = (move: DragMove): void => {
    if (move.to.list === 'board') setColumns(moveItems(columns, move));
    else setCards(moveBetween(cards, move));
  };
  return (
    <DragArea onMove={onMove}>
      <div className={s['board']} {...dragList('board', 'Board', { group: 'columns' })}>
        {columns.map(({ id, title }) => (
          <section key={id} className={s['column']} {...dragItem(id)}>
            <h3 className={s['head']}>
              <DragHandle title={title} />
              {title}
            </h3>
            <ul className={s['list']} {...dragList(id, title)}>
              {(cards[id] ?? []).map((card) => (
                <li key={card.id} className={s['card']} {...dragItem(card.id)}>
                  <DragHandle title={card.title} />
                  {card.title}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </DragArea>
  );
}
