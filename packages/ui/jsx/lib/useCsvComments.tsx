/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MessageIcon } from '#icons';
/** The comments of a `CsvViewer`: which cells have one, and what the table and the list need for them. */
import { useMemo, useState, type ReactNode } from '#jsx';

import { Button } from '../button';
import { Icon } from '../icon';
import type { CommentAreaProps } from './commentArea';
import { CommentPin } from './commentMarks';
import type { Comments } from './commentTypes';
import { useWords } from './context';
import { locateCells, placeOfCell, type CsvPlace } from './csvPlaces';
import type { CsvSheet } from './csvSheet';
import type { SheetPlace } from './sheetNav';
import type { SheetViewProps } from './sheetProps';
import { useComments } from './useComments';

type Table = {
  sheet: CsvSheet;
  /** The rows in their order, and those of them that show: a search leaves some out. */
  sorted: readonly number[];
  shown: readonly number[];
  /** Ends the search, so that all rows show. */
  onShowAll: () => void;
};
type Noted = {
  area: Omit<CommentAreaProps<CsvPlace>, 'children'>;
  /** For the `SheetView`. */
  table: Pick<
    SheetViewProps,
    'columns' | 'mark' | 'cellStyle' | 'onChoose' | 'onPick' | 'goTo' | 'actions'
  >;
};

/** How much wider a column is for the marks in it, so that they cover no text. */
const MARK = 28;
const NOTED = { backgroundColor: 'var(--soroe-warning-soft)' };
const keyOf = ({ row, column }: SheetPlace): string => `${String(row)} ${String(column)}`;

export function useCsvComments(comments: Comments<CsvPlace> | undefined, table: Table): Noted {
  const { sheet, sorted, shown, onShowAll } = table;
  const words = useWords();
  const state = useComments<CsvPlace>();
  const { draft, selected } = state;
  /** The chosen cell, by the rows that show. */
  const [at, setAt] = useState<SheetPlace | undefined>(undefined);
  const [goTo, setGoTo] = useState<SheetPlace | undefined>(undefined);
  const threads = comments?.threads;
  const located = useMemo(() => locateCells(sheet, threads ?? []), [sheet, threads]);
  /** One mark for a cell: that of the chosen thread, else of the first. The list has the others beside it. */
  const marked = useMemo(() => {
    const own = new Map<string, ReactNode>();
    for (const thread of threads ?? []) {
      const spot = located.get(thread.id);
      const isChosen = thread.id === selected;
      if (spot === undefined || spot === 'lost' || (thread.resolved === true && !isChosen))
        continue;
      const key = keyOf(spot);
      if (isChosen || !own.has(key)) own.set(key, <CommentPin thread={thread} state={state} />);
    }
    return own;
  }, [threads, located, state, selected]);
  // Kept while no mark comes or goes: all widths are read anew for other columns
  const wide = [...new Set([...marked.keys()].map((key) => key.split(' ')[1]))]

    .join(' ');
  const columns = useMemo(() => {
    const own = new Set(wide.split(' '));
    return sheet.columns.map((column, i) =>
      own.has(String(i)) ? { ...column, width: (column.width ?? 0) + MARK } : column,
    );
  }, [sheet, wide]);
  const drafted =
    draft === undefined ? undefined : keyOf({ row: draft.row - 1, column: draft.column - 1 });

  /** The place in the file of a cell that shows. */
  const inFile = ({ row, column }: SheetPlace): SheetPlace | undefined => {
    const own = row < 0 ? -1 : shown[row];
    return own === undefined ? undefined : { row: own, column };
  };
  const nameOf = ({ row, column }: SheetPlace): string => {
    const title = sheet.columns[column]?.title ?? '';
    return row < 0 ? words.columnTitle(title) : `${title} ${String(row + 1)}`.trim();
  };
  const start = (cell: SheetPlace): void => {
    const own = inFile(cell);
    if (own !== undefined) state.start(placeOfCell(sheet, own));
  };
  const chosen = at === undefined ? undefined : inFile(at);
  const isOpen = comments?.onAdd !== undefined;
  const label = chosen === undefined ? '' : words.commentOnPlace(nameOf(chosen));
  return {
    area: {
      comments,
      state,
      placeLabel: (place, thread) => {
        const spot = thread === undefined ? undefined : located.get(thread.id);
        const own = { row: place.row - 1, column: place.column - 1 };
        return nameOf(typeof spot === 'object' ? spot : own);
      },
      orderOf: ({ id, place }) => {
        const spot = located.get(id);
        const { row, column } = typeof spot === 'object' ? spot : place;
        return row + column / (sheet.columns.length + 1);
      },
      isLost: ({ id }) => located.get(id) === 'lost',
      onShow: ({ id }) => {
        const spot = located.get(id);
        if (typeof spot !== 'object') return;
        const row = spot.row < 0 ? -1 : shown.indexOf(spot.row);
        const isLeftOut = spot.row >= 0 && row < 0;
        if (isLeftOut) onShowAll();
        setGoTo({ row: isLeftOut ? sorted.indexOf(spot.row) : row, column: spot.column });
      },
      onNew: () => {
        if (at === undefined || chosen === undefined) state.pick(true);
        else start(at);
      },
      pickHint: words.pressCell,
      whole: chosen === undefined ? undefined : { label, place: placeOfCell(sheet, chosen) },
    },
    table:
      comments === undefined
        ? { columns }
        : {
            columns,
            mark: (row, column) => {
              const own = inFile({ row, column });
              return own === undefined ? null : marked.get(keyOf(own));
            },
            cellStyle: (row, column) => {
              const own = inFile({ row, column });
              const key = own === undefined ? '' : keyOf(own);
              return marked.has(key) || key === drafted ? NOTED : undefined;
            },
            onChoose: setAt,
            onPick: isOpen && state.isPicking ? start : undefined,
            goTo,
            actions:
              isOpen && at !== undefined && chosen !== undefined ? (
                <Button aria-label={label} onClick={() => start(at)}>
                  <Icon name={MessageIcon} />
                  {words.commentOn}
                </Button>
              ) : null,
          },
  };
}
