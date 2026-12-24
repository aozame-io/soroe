/** @jsxImportSource #jsx */
import {
  DragArea,
  DragHandle,
  dragItem,
  dragList,
  moveItems,
  type DragMove,
} from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './drag.module.css';

type Column = { id: string; title: string };
export type SheetProps = {
  columns: readonly Column[];
  rows: readonly { id: string; cells: Record<string, string> }[];
};

/** The rows and the columns of a table. */
export function Sheet(first: SheetProps) {
  const [columns, setColumns] = useState(first.columns);
  const [rows, setRows] = useState(first.rows);
  const onMove = (move: DragMove): void => {
    if (move.to.list === 'columns') setColumns(moveItems(columns, move));
    else setRows(moveItems(rows, move));
  };
  return (
    <DragArea onMove={onMove}>
      <div className={s['wide']}>
        <table className={s['sheet']}>
          <thead>
            <tr {...dragList('columns', 'Columns', { group: 'columns' })}>
              {columns.map(({ id, title }) => (
                <th key={id} scope="col" {...dragItem(id)}>
                  <span className={s['cell']}>
                    <DragHandle title={title} />
                    {title}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody {...dragList('rows', 'Rows')}>
            {rows.map(({ id, cells }) => (
              <tr key={id} {...dragItem(id)}>
                {columns.map((column, i) => (
                  <td key={column.id}>
                    <span className={s['cell']}>
                      {i === 0 ? <DragHandle title={id} /> : null}
                      {cells[column.id]}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DragArea>
  );
}
