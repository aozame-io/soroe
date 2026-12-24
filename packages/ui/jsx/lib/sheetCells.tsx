/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** A row of a `SheetView`: its number and the columns that stay, and the cells in sight. */
import { ChevronsUpDownIcon, ChevronUpIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { Highlight } from './highlight';
import { isIn } from './sheetNav';
import { mergeAt } from './sheetTracks';
import { cellId, HEAD, NUMBERS, type SheetCells } from './sheetTypes';

import s from './sheetView.module.css';

/** What stands at the end of a cell besides its text. */
function Mark({ sheet, row, column }: { sheet: SheetCells; row: number; column: number }) {
  const mark = sheet.mark?.(row, column) ?? null;
  return mark === null ? null : <span className={s['mark']}>{mark}</span>;
}

const px = (length: number): string => `${String(length)}px`;

/** The columns that stay in sight, with the number of the row in front. */
function Lead({ sheet, children }: { sheet: SheetCells; children: ReactNode }) {
  const width = NUMBERS + sheet.columnTracks.start(sheet.held);
  return (
    <div
      className={cx(s['lead'], sheet.held > 0 && s['is-held'])}
      role="none"
      style={{ width: px(width) }}
    >
      {children}
    </div>
  );
}

/** The place of a column in its row, for the cells that are drawn one by one. */
const placeOf = ({ columnTracks }: SheetCells, column: number, count = 1) => ({
  insetInlineStart: px(NUMBERS + columnTracks.start(column)),
  width: px(
    columnTracks.start(Math.min(columnTracks.count, column + count)) - columnTracks.start(column),
  ),
});

export function SheetHead({ sheet }: { sheet: SheetCells }) {
  const { id, columns, sort, canSort, at, area } = sheet;
  const head = (index: number): ReactNode => {
    const column = columns[index];
    if (column === undefined || sheet.columnTracks.size(index) === 0) return null;
    const direction = sort?.column === column.id ? sort.direction : undefined;
    const isHere = at?.row === -1 && at.column === index;
    return (
      <div
        key={index}
        id={cellId(id, { row: -1, column: index })}
        role="columnheader"
        aria-colindex={index + 2}
        aria-sort={canSort ? (direction ?? 'none') : undefined}
        data-row={-1}
        data-column={index}
        title={column.title}
        className={cx(
          s['cell'],
          s['title'],
          column.end === true && s['is-end'],
          canSort && s['is-sortable'],
          area !== undefined && index >= area.left && index <= area.right && s['is-beside'],
          isHere && s['is-here'],
        )}
        style={placeOf(sheet, index)}
      >
        <span className={s['text']}>{column.title}</span>
        {canSort ? (
          <span className={cx(s['arrow'], direction !== undefined && s[`is-${direction}`])}>
            <Icon name={direction === undefined ? ChevronsUpDownIcon : ChevronUpIcon} size="s" />
          </span>
        ) : null}
        <Mark sheet={sheet} row={-1} column={index} />
      </div>
    );
  };
  return (
    <div role="row" aria-rowindex={1} className={s['head-row']} style={{ height: px(HEAD) }}>
      <Lead sheet={sheet}>
        <div className={cx(s['cell'], s['number'], s['title'])} role="none" />
        {sheet.heldDrawn.map(head)}
      </Lead>
      {sheet.drawn.map(head)}
    </div>
  );
}

export function SheetRow({ sheet, row, top }: { sheet: SheetCells; row: number; top: number }) {
  const { id, columns, text, rowTracks, merges, at, area } = sheet;
  const cell = (index: number): ReactNode => {
    const column = columns[index];
    const merge = mergeAt(merges, row, index);
    const isHidden = rowTracks.size(row) === 0 || sheet.columnTracks.size(index) === 0;
    // A merge may begin in a hidden row and go on in one that shows
    if (column === undefined || (isHidden && merge === undefined)) return null;
    // Only the first cell of a merge is there
    if (merge !== undefined && (merge.row !== row || merge.column !== index)) return null;
    const own = text(row, index);
    const isChosen = area !== undefined && isIn(area, row, index);
    const end = Math.min(rowTracks.count, row + (merge?.rows ?? 1));
    return (
      <div
        key={index}
        id={cellId(id, { row, column: index })}
        role="gridcell"
        aria-colindex={index + 2}
        aria-rowspan={merge?.rows}
        aria-colspan={merge?.columns}
        aria-selected={ariaBool(isChosen)}
        data-row={row}
        data-column={index}
        className={cx(
          s['cell'],
          column.end === true && s['is-end'],
          isChosen && s['is-chosen'],
          at?.row === row && at.column === index && s['is-here'],
        )}
        // oxlint-disable-next-line prefer-object-spread -- a style may be a text or a signal in some frameworks, which a spread does not take
        style={Object.assign(
          { height: px(rowTracks.start(end) - rowTracks.start(row)) },
          sheet.cellStyle?.(row, index),
          placeOf(sheet, index, merge?.columns),
        )}
      >
        {sheet.cell === undefined ? (
          <span className={s['text']}>
            {sheet.query.length === 0 ? own : <Highlight query={sheet.query}>{own}</Highlight>}
          </span>
        ) : (
          sheet.cell(own, row, index)
        )}
        <Mark sheet={sheet} row={row} column={index} />
      </div>
    );
  };
  return (
    <div
      role="row"
      aria-rowindex={row + 2}
      className={s['row']}
      style={{ top: px(top), height: px(rowTracks.size(row)) }}
    >
      <Lead sheet={sheet}>
        <div
          role="rowheader"
          hidden={rowTracks.size(row) === 0}
          aria-colindex={1}
          data-row={row}
          className={cx(
            s['cell'],
            s['number'],
            area !== undefined && row >= area.top && row <= area.bottom && s['is-beside'],
          )}
        >
          {sheet.rowTitle(row)}
        </div>
        {sheet.heldDrawn.map(cell)}
      </Lead>
      {sheet.drawn.map(cell)}
    </div>
  );
}
