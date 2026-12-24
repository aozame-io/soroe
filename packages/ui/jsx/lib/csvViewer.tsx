/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useState } from '#jsx';

import { cx } from '../../src/dom';
import { CommentArea } from './commentArea';
import { CommentToggle } from './commentMarks';
import type { Comments } from './commentTypes';
import { useLocale, useWords } from './context';
import { numberIn, parseCsv } from './csv';
import type { CsvPlace } from './csvPlaces';
import { csvSheet, matchingRows } from './csvSheet';
import { wordsIn } from './foldText';
import { inputOf, type FieldEvent } from './input';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { NoText } from './noText';
import { SheetView } from './sheetView';
import { sortRows, type Sort } from './tableRows';
import { SearchField } from './textFields';
import { useCsvComments } from './useCsvComments';

import s from './textViewer.module.css';

export type CsvViewerProps = LoadProps & {
  /** What is in the file: its text, not its address. */
  text: string;
  /** What the file is, in a few words: the name of the table for screen readers. */
  label: string;
  /** What is between the cells. Left out, it is told from the first rows: `,`, a tab, `;` or `|`. */
  separator?: string | undefined;
  /** `false` when the first row is data too. The columns are then called A, B, C. */
  header?: boolean | undefined;
  /** `false` takes away the field that searches the rows. */
  search?: boolean | undefined;
  /** Comments on the cells: the app keeps them, and the viewer shows them. */
  comments?: Comments<CsvPlace> | undefined;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

/**
 * Shows a table that is kept as text (CSV or TSV) as a spreadsheet does: sorted by a press on the head
 * of a column, searched, and copied from. The file is only read, never changed.
 */
export function CsvViewer(props: CsvViewerProps) {
  const { text, label, separator, header = true, search = true, comments, className } = props;
  const words = useWords();
  const locale = useLocale(undefined);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort | null>(null);
  const state = loadState(words, props);
  const sheet = useMemo(
    () => csvSheet(parseCsv(text, separator).rows, header),
    [text, separator, header],
  );
  const { columns, rows } = sheet;
  // The order stays while somebody types, and the other way round
  const sorted = useMemo(() => {
    const own = columns.map(({ id, end }, i) => ({
      id,
      value: (row: number) => {
        const cell = rows[row]?.[i] ?? '';
        return end === true ? numberIn(cell) : cell;
      },
    }));
    return sortRows([...rows.keys()], own, sort, locale);
  }, [columns, rows, sort, locale]);
  const looked = useMemo(() => wordsIn(query), [query]);
  const shown = useMemo(() => matchingRows(rows, sorted, looked), [rows, sorted, looked]);
  const noted = useCsvComments(comments, { sheet, sorted, shown, onShowAll: () => setQuery('') });
  const isFound = looked.length > 0;
  const count = isFound ? words.found(shown.length) : words.tableSize(rows.length, columns.length);
  if (columns.length === 0) return <NoText {...props} state={state} />;
  return (
    <div className={cx(s['viewer'], className)} aria-busy={state.busy}>
      <div className={s['bar']}>
        {search ? (
          <SearchField
            aria-label={words.searchIn(label)}
            size="s"
            className={s['search']}
            value={query}
            onInput={(e: FieldEvent) => setQuery(inputOf(e)?.value ?? '')}
          />
        ) : null}
        <span className={s['count']} role="status">
          {state.said ?? count}
        </span>
        {comments === undefined ? null : (
          <span className={s['end']}>
            <CommentToggle comments={comments} state={noted.area.state} />
          </span>
        )}
      </div>
      <LoadLine state={state} onRetry={props.onRetry} />
      <CommentArea {...noted.area}>
        <SheetView
          className={s['content']}
          label={label}
          rows={{
            count: shown.length,
            text: (row, column) => rows[shown[row] ?? 0]?.[column] ?? '',
          }}
          rowTitle={(row) => String((shown[row] ?? 0) + 1)}
          query={looked}
          sort={sort}
          onSort={setSort}
          {...noted.table}
        />
      </CommentArea>
    </div>
  );
}
