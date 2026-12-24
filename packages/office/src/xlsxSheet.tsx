/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState, type ReactNode } from '#jsx';
import { SheetView } from '#soroe-ui';

import { cx } from './cx';
import type { SheetData } from './sheet';
import type { XlsxComments } from './useXlsxComments';
import type { Workbook } from './workbook';
import { cellStyle, columnName } from './xlsxLook';

import s from './office.module.css';

export type XlsxSheetProps = {
  book: Workbook;
  data: SheetData;
  /** The name of the sheet. */
  label: string;
  locale: string;
  /** What is said in place of a sheet with nothing in it. */
  empty: string;
  noted: Pick<XlsxComments, 'table' | 'isNoted'>;
};

/** A line around a cell with a comment. Its color and its fill stay those of the file. On white paper, in both themes. */
const NOTED = { boxShadow: 'inset 0 0 0 2px rgb(120 60 220)' };

/** More than fits in a cell. A sheet full of the longest texts would be megabytes to lay out. */
const MOST_LETTERS = 1000;

/** One sheet as a table. Its functions stay the same while the sheet does: the table measures by them. */
function tableOf({ book, data, locale }: XlsxSheetProps) {
  const cell = (whole: string, row: number, column: number): ReactNode => {
    // The whole text stands below the table when the cell is chosen
    const text = whole.slice(0, MOST_LETTERS);
    const href = data.link(row, column);
    return href === undefined ? (
      <span className={s['cell-text']}>{text}</span>
    ) : (
      <a
        className={cx(s['cell-text'], s['cell-link'])}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {text}
      </a>
    );
  };
  return {
    columns: Array.from({ length: data.columns }, (_, column) => ({
      id: String(column),
      title: columnName(column),
      width: data.width(column),
    })),
    rows: {
      count: data.rows,
      text: (row: number, column: number) => book.shown(data.cell(row, column), locale).text,
    },
    rowHeight: data.height,
    merges: data.merges,
    frozen: data.frozen,
    cellStyle: (row: number, column: number) => cellStyle(book, data, row, column, locale),
    cell,
  };
}

/** Drawn anew (`key`) for another sheet or another language: what the table goes by is made once. */
export function XlsxSheet(props: XlsxSheetProps) {
  // oxlint-disable-next-line react/hook-use-state -- made once, and never set again
  const [table] = useState(() => tableOf(props));
  if (props.data.rows === 0) return <p className={s['hint']}>{props.empty}</p>;
  const { noted } = props;
  return (
    <SheetView
      className={s['cells']}
      label={props.label}
      paper
      {...table}
      {...noted.table}
      cellStyle={(row, column) =>
        noted.isNoted(row, column)
          ? { ...table.cellStyle(row, column), ...NOTED }
          : table.cellStyle(row, column)
      }
    />
  );
}
