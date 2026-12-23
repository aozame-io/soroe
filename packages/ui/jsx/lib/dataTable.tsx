/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronUpIcon, ChevronsUpDownIcon } from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';

import { checkedOf, cx } from '../../src/dom';
import { Icon } from '../icon';
import { useWords } from './context';
import { Table } from './table';

import s from './dataTable.module.css';

export type Column<Row> = {
  id: string;
  title: string;
  cell: (row: Row) => ReactNode;
  /** Its title becomes a button that sorts by it. */
  sortable?: boolean;
  /** For numbers: at the end, so that the digits stand under each other. */
  end?: boolean;
  /** Keeps it on one line. For short values, which a narrow window would break, Japanese ones most of all. */
  nowrap?: boolean;
};

export type Sort = { column: string; direction: 'ascending' | 'descending' };

export type DataTableProps<Row extends { id: string }> = {
  /** What the rows are, for screen readers. */
  label: string;
  /** The first one names the row. */
  columns: readonly Column<Row>[];
  /** Already in their order: sorting is up to you, or to your server. */
  rows: readonly Row[];
  sort?: Sort | undefined;
  onSort?: (sort: Sort) => void;
  /** The ids of the chosen rows. With `onSelect`, each row has a checkbox. */
  selected?: readonly string[];
  onSelect?: (selected: string[]) => void;
  /** `Choose all` */
  selectAllLabel?: string;
  /** `(row) => "Choose " + row.name` */
  selectLabel?: (row: Row) => string;
  /** Shown when there are no rows: an `Empty`. */
  empty?: ReactNode;
};

/** A checkbox for all of them, which also says when it is only some. */
function AllBox({ label, count, of, onChange }: AllBoxProps) {
  const boxRef = useRef<HTMLInputElement>(null);
  const isSome = count > 0 && count < of;
  useEffect(() => {
    if (boxRef.current !== null) boxRef.current.indeterminate = isSome;
  }, [isSome]);
  return (
    <input
      ref={boxRef}
      type="checkbox"
      aria-label={label}
      checked={of > 0 && count === of}
      onChange={(e: { target: EventTarget | null }) => onChange(checkedOf(e))}
    />
  );
}
type AllBoxProps = { label: string; count: number; of: number; onChange: (on: boolean) => void };

/** A table whose rows can be sorted by a column and chosen. For a plain one use `Table`. */
export function DataTable<Row extends { id: string }>(props: DataTableProps<Row>) {
  const { label, columns, rows, sort, onSort, selected = [], onSelect, empty } = props;
  const words = useWords();
  const { selectAllLabel = words.selectAll, selectLabel = ({ id }) => id } = props;
  const count = rows.filter(({ id }) => selected.includes(id)).length;
  const isEmpty = rows.length === 0 && empty !== undefined;
  /** What is chosen on another page stays chosen. */
  const elsewhere = (): string[] => selected.filter((id) => !rows.some((row) => row.id === id));
  const select = (id: string, on: boolean): void => {
    const others = selected.filter((other) => other !== id);
    onSelect?.(on ? [...others, id] : others);
  };
  const sortBy = (column: string): void => {
    const isTurned = sort?.column === column && sort.direction === 'ascending';
    onSort?.({ column, direction: isTurned ? 'descending' : 'ascending' });
  };
  const cellClass = ({ end, nowrap }: Column<Row>): string | undefined =>
    cx(end === true && s['is-end'], nowrap === true && s['is-nowrap']);
  const head = (column: Column<Row>): ReactNode => {
    const { id, title, sortable } = column;
    const direction = sort?.column === id ? sort.direction : undefined;
    return (
      <th key={id} scope="col" aria-sort={direction} className={cellClass(column)}>
        {sortable === true ? (
          <button className={s['sort']} type="button" onClick={() => sortBy(id)}>
            {title}
            <span className={cx(s['arrows'], direction !== undefined && s[`is-${direction}`])}>
              <Icon name={direction === undefined ? ChevronsUpDownIcon : ChevronUpIcon} size="s" />
            </span>
          </button>
        ) : (
          title
        )}
      </th>
    );
  };
  return (
    <Table label={label}>
      <thead>
        <tr>
          {onSelect === undefined ? null : (
            <th scope="col" className={s['box']}>
              <AllBox
                label={selectAllLabel}
                count={count}
                of={rows.length}
                onChange={(on) =>
                  onSelect([...elsewhere(), ...(on ? rows.map(({ id }) => id) : [])])
                }
              />
            </th>
          )}
          {columns.map(head)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const isSelected = selected.includes(row.id);
          return (
            <tr key={row.id} className={cx(isSelected && s['is-selected'])}>
              {onSelect === undefined ? null : (
                <td className={s['box']}>
                  <input
                    type="checkbox"
                    aria-label={selectLabel(row)}
                    checked={isSelected}
                    onChange={(e: { target: EventTarget | null }) => select(row.id, checkedOf(e))}
                  />
                </td>
              )}
              {columns.map((column, i) =>
                i === 0 ? (
                  <th key={column.id} scope="row" className={cellClass(column)}>
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.id} className={cellClass(column)}>
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          );
        })}
        {isEmpty ? (
          <tr>
            <td colSpan={columns.length + (onSelect === undefined ? 0 : 1)}>{empty}</td>
          </tr>
        ) : null}
      </tbody>
    </Table>
  );
}
