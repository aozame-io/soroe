/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { isComposing, takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import { cellAfter, cellForKey, isTyped, type CellAt } from './gridCells';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';

import s from './dataGrid.module.css';
import t from './table.module.css';

export type GridColumn<Row> = {
  id: string;
  title: string;
  /** The text of the cell: what is edited, and what is handed back changed. */
  value: (row: Row) => string;
  /** What shows of it while it is not edited, such as a `Badge`. Else the text. */
  cell?: (row: Row) => ReactNode;
  /**
   * How it is edited: as text, as a number, or as one of a few (`[{ id, title }]`, where `value`
   * gives the id). Without it the cells are only read.
   */
  edit?: 'text' | 'number' | readonly { id: string; title: string }[];
  /** For numbers: at the end, so that the digits stand under each other. */
  end?: boolean;
};

export type DataGridProps<Row extends { id: string }> = LoadProps & {
  /** What the rows are, for screen readers. */
  label: string;
  /** The first one names the row. */
  columns: readonly GridColumn<Row>[];
  rows: readonly Row[];
  /** A cell was changed: put the text into the row, or refuse it by leaving the row as it is. */
  onEdit: (row: Row, column: string, value: string) => void;
  /** Shown when there are no rows, and nothing is loading or failed: an `Empty`. */
  empty?: ReactNode;
};

type Editing = { row: string; column: string; text: string };
type KeyEvent = ListKeyEvent & { target: EventTarget | null; currentTarget: EventTarget | null };
type FieldEvent = { target: EventTarget | null };

const textOf = ({ target }: FieldEvent): string =>
  target instanceof HTMLInputElement || target instanceof HTMLSelectElement ? target.value : '';

/**
 * A table to work in as in a spreadsheet. The arrows go from cell to cell. Enter, F2, a double
 * click or simply typing edits a cell; Enter and Tab keep the change and go on, Escape drops it.
 * To only show, sort and choose rows, use `DataTable`.
 */
export function DataGrid<Row extends { id: string }>(props: DataGridProps<Row>) {
  const { label, columns, rows, onEdit } = props;
  const state = loadState(useWords(), props);
  const isEmpty = rows.length === 0 && state.said === null && props.empty !== undefined;
  const gridRef = useRef<HTMLTableElement>(null);
  const [at, setAt] = useState<CellAt>({ row: 0, column: 0 });
  const [editing, setEditing] = useState<Editing | undefined>(undefined);
  /** The cell or the field gets the focus once it is drawn: only after a key or a press here. */
  const wantsRef = useRef<'cell' | 'field' | 'typed' | undefined>(undefined);
  const isEndedRef = useRef(false);
  /** Whether the last thing done to a list of choices was a key. */
  const isByKeyRef = useRef(false);
  const size = { rows: rows.length, columns: columns.length };
  const here = {
    row: Math.min(at.row, size.rows - 1),
    column: Math.min(at.column, size.columns - 1),
  };
  const isEditing = editing !== undefined;
  useEffect(() => {
    const wants = wantsRef.current;
    const target = gridRef.current?.querySelector<HTMLElement>(
      wants === 'cell' ? '[tabindex="0"]' : 'input, select',
    );
    if (wants === undefined || target === undefined || target === null) return;
    wantsRef.current = undefined;
    target.focus();
    // All of it, to type over it; after a letter that started it, the caret stays behind the letter
    if (target instanceof HTMLInputElement && wants === 'field') target.select();
  }, [here.row, here.column, isEditing]);

  const go = (to: CellAt): void => {
    wantsRef.current = 'cell';
    setAt(to);
    // At once too, so that a key that follows fast finds the cell and not the page
    const cell = gridRef.current?.querySelectorAll('tbody tr')[to.row]?.children[to.column];
    if (cell instanceof HTMLElement) cell.focus();
  };
  const start = (row: Row, column: GridColumn<Row>, typed?: string): void => {
    if (column.edit === undefined) return;
    const isLetter = typed !== undefined && typeof column.edit === 'string';
    wantsRef.current = isLetter ? 'typed' : 'field';
    isEndedRef.current = false;
    setEditing({
      row: row.id,
      column: column.id,
      text: isLetter ? typed : column.value(row),
    });
  };
  /**
   * Ends the editing. `text` is what to keep, undefined to drop it. `to` is the cell that gets the
   * focus, undefined where the user took it elsewhere already.
   */
  const end = (text: string | undefined, to: CellAt | undefined): void => {
    const row = rows.find(({ id }) => id === editing?.row);
    const column = columns.find(({ id }) => id === editing?.column);
    // Taking the field away makes it lose the focus, which would end it a second time
    if (editing === undefined || isEndedRef.current) return;
    isEndedRef.current = true;
    setEditing(undefined);
    if (to !== undefined) go(to);
    if (
      row !== undefined &&
      column !== undefined &&
      text !== undefined &&
      text !== column.value(row)
    )
      onEdit(row, column.id, text);
  };
  const isRtl = (): boolean =>
    gridRef.current !== null && getComputedStyle(gridRef.current).direction === 'rtl';
  const onFieldKey = (e: KeyEvent): void => {
    if (isComposing(e)) return;
    if (e.key === 'Escape') end(undefined, here);
    else if (e.key === 'Enter' || e.key === 'Tab') {
      const isField = e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement;
      end(isField ? textOf(e) : editing?.text, cellAfter(e.key, e.shiftKey, here, size));
    } else {
      // The arrows are the field's own while it is edited
      e.stopPropagation();
      return;
    }
    takeKey(e);
  };
  const onCellKey = (e: KeyEvent): void => {
    // Not the keys of a button or a link that the app drew in a cell
    if (e.target !== e.currentTarget) return;
    if (editing !== undefined) {
      // Typed faster than the field is drawn: the keys still come here, and are the field's
      if (!isTyped(e) || isComposing(e)) onFieldKey(e);
      else {
        const isText = typeof columns[here.column]?.edit === 'string';
        // The field would have selected its text: the first letter takes its place
        const isOver = wantsRef.current === 'field';
        if (isText) wantsRef.current = 'typed';
        const { key } = e;
        if (isText) setEditing((now) => now && { ...now, text: isOver ? key : now.text + key });
        takeKey(e);
      }
      return;
    }
    const row = rows[here.row];
    const column = columns[here.column];
    const to = cellForKey(e, here, size, isRtl());
    if (to !== undefined) go(to);
    else if (row === undefined || column?.edit === undefined) return;
    else if (e.key === 'Enter' || e.key === 'F2') start(row, column);
    else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (column.value(row) !== '' && typeof column.edit === 'string') onEdit(row, column.id, '');
    } else if (isTyped(e) && !isComposing(e)) start(row, column, e.key);
    else return;
    takeKey(e);
  };
  const field = (column: GridColumn<Row>, text: string): ReactNode =>
    typeof column.edit === 'object' ? (
      <select
        className={s['field']}
        aria-label={column.title}
        onChange={(e: FieldEvent) => {
          // Chosen from the open list, it is done. The arrows on the closed one only go through it
          if (isByKeyRef.current) setEditing((now) => now && { ...now, text: textOf(e) });
          else end(textOf(e), here);
        }}
        onPointerDown={() => {
          isByKeyRef.current = false;
        }}
        onBlur={(e: FieldEvent) => end(textOf(e), undefined)}
        onKeyDown={(e: KeyEvent) => {
          isByKeyRef.current = true;
          onFieldKey(e);
        }}
      >
        {column.edit.map(({ id, title }) => (
          <option key={id} value={id} selected={id === text}>
            {title}
          </option>
        ))}
      </select>
    ) : (
      <input
        className={cx(s['field'], column.end === true && s['is-end'])}
        aria-label={column.title}
        inputMode={column.edit === 'number' ? 'decimal' : undefined}
        value={text}
        onInput={(e: FieldEvent) => setEditing((now) => now && { ...now, text: textOf(e) })}
        onBlur={(e: FieldEvent) => end(textOf(e), undefined)}
        onKeyDown={onFieldKey}
      />
    );
  const cell = (row: Row, column: GridColumn<Row>, rowAt: number, columnAt: number): ReactNode => {
    const isHere = here.row === rowAt && here.column === columnAt;
    const isEdited = editing?.row === row.id && editing.column === column.id;
    const Cell = columnAt === 0 ? 'th' : 'td';
    const content = (column.cell ?? column.value)(row);
    const shown = columnAt === 0 ? <div className={t['readable']}>{content}</div> : content;
    return (
      <Cell
        key={column.id}
        className={cx(
          s['cell'],
          column.end === true && s['is-end'],
          column.edit === undefined && s['is-fixed'],
          isEdited && s['is-edited'],
          columnAt === 0 && t['name'],
        )}
        role={columnAt === 0 ? 'rowheader' : 'gridcell'}
        scope={columnAt === 0 ? 'row' : undefined}
        tabIndex={isHere && !isEdited ? 0 : -1}
        aria-readonly={column.edit === undefined ? 'true' : undefined}
        onKeyDown={onCellKey}
        onClick={(e: { detail: number }) => {
          if (isEdited) return;
          // The second press of a double click, which the three frameworks name differently
          if (e.detail === 2) start(row, column);
          else go({ row: rowAt, column: columnAt });
        }}
      >
        {isEdited ? field(column, editing.text) : shown}
      </Cell>
    );
  };
  return (
    <div className={cx(t['scroll'], s['scroll'])}>
      <table
        ref={gridRef}
        className={s['grid']}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- 矢印で動き、セルを編集する表（ARIA の grid）
        role="grid"
        aria-label={label}
        aria-busy={state.busy}
      >
        <thead>
          <tr>
            {columns.map(({ id, title, end: isEnd }, i) => (
              <th
                key={id}
                scope="col"
                className={cx(isEnd === true && s['is-end'], i === 0 && t['name'])}
              >
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowAt) => (
            <tr key={row.id}>{columns.map((column, i) => cell(row, column, rowAt, i))}</tr>
          ))}
          {state.said === null && !isEmpty ? null : (
            <tr>
              <td colSpan={columns.length} className={cx(!isEmpty && s['state'])}>
                {isEmpty ? (
                  props.empty
                ) : (
                  <LoadLine state={state} onRetry={props.onRetry} block={rows.length === 0} />
                )}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <VisuallyHidden status>{state.said}</VisuallyHidden>
    </div>
  );
}
