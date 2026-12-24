/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** The comments of an `XlsxViewer`: which cells have one, and what the table and the list need for them. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';
import {
  Button,
  CommentPin,
  useComments,
  type CommentAreaProps,
  type Comments,
  type SheetPlace,
  type SheetViewProps,
} from '#soroe-ui';

import type { SheetData } from './sheet';
import { placeOf } from './sheetPlaces';
import type { OfficeWords } from './words';
import type { Workbook } from './workbook';
import {
  cellName,
  firstOf,
  locateCells,
  placeOfCell,
  type CellSpot,
  type XlsxPlace,
} from './xlsxPlaces';

type Options = {
  comments: Comments<XlsxPlace> | undefined;
  book: Workbook | undefined;
  /** The sheet that is open: which one, and its cells once they are read. */
  at: number | undefined;
  data: SheetData | undefined;
  words: OfficeWords;
  /** Opens another sheet, where a comment is. */
  onSheet: (at: number) => void;
};

export type XlsxComments = {
  area: Omit<CommentAreaProps<XlsxPlace>, 'children'>;
  /** For the `SheetView`. */
  table: Pick<SheetViewProps, 'mark' | 'onChoose' | 'onPick' | 'goTo' | 'actions'>;
  /** Whether a cell is commented on, or is being so. */
  isNoted: (row: number, column: number) => boolean;
  /** The reader went to another sheet: nothing is chosen there. */
  leave: () => void;
};

/** A pin that fits in a row of Excel's usual height. The list has a larger button for the same comment. */
const SMALL = { display: 'inline-flex', '--soroe-control-s': '18px' };

const NOWHERE: ReadonlyMap<string, CellSpot> = new Map();
const keyOf = ({ row, column }: SheetPlace): string => `${row} ${column}`;

export function useXlsxComments(options: Options): XlsxComments {
  const { comments, book, at, data, words, onSheet } = options;
  const state = useComments<XlsxPlace>();
  const { draft, selected } = state;
  const name = at === undefined ? undefined : book?.sheets[at];
  const sheet = useMemo(
    () => (book === undefined || data === undefined ? undefined : { book, data }),
    [book, data],
  );
  const [chosen, setChosen] = useState<SheetPlace | undefined>(undefined);
  const [wanted, setWanted] = useState<{ id: string; sheet: string } | undefined>(undefined);
  const [found, setFound] = useState({ book, located: NOWHERE });
  const threads = comments?.threads;
  const threadsRef = useRef(threads);
  useEffect(() => {
    threadsRef.current = threads;
  });

  // An app may make the list anew with every draw: the sheet is searched again only for other places
  const places = useMemo(
    () => JSON.stringify(threads?.map(({ id, place }) => ({ id, place })) ?? []),
    [threads],
  );
  useEffect(() => {
    const own = (threadsRef.current ?? []).filter(({ place }) => place.sheet === name);
    if (sheet === undefined || own.length === 0) return undefined;
    const giveUp = new AbortController();
    const run = async (): Promise<void> => {
      try {
        const located = await locateCells(sheet, own, giveUp.signal);
        if (giveUp.signal.aborted) return;
        // What was found on the other sheets of this file stays known
        setFound((now) => ({
          book: sheet.book,
          located: new Map([...(now.book === sheet.book ? now.located : []), ...located]),
        }));
      } catch (error) {
        if (!giveUp.signal.aborted) throw error;
      }
    };
    void run();
    return () => giveUp.abort();
  }, [places, sheet, name]);
  const located = found.book === book ? found.located : NOWHERE;

  /** One mark for a cell: that of the chosen thread, else of the first. The list has the others beside it. */
  const marked = useMemo(() => {
    const own = new Map<string, ReactNode>();
    for (const thread of threads ?? []) {
      const spot = located.get(thread.id);
      const isChosen = thread.id === selected;
      if (sheet === undefined || typeof spot !== 'object' || thread.place.sheet !== name) continue;
      if (thread.resolved === true && !isChosen) continue;
      const key = keyOf(firstOf(sheet, spot));
      if (isChosen || !own.has(key))
        own.set(
          key,
          <span style={SMALL}>
            <CommentPin thread={thread} state={state} />
          </span>,
        );
    }
    return own;
  }, [threads, located, state, selected, sheet, name]);
  const drafted = draft === undefined || draft.sheet !== name ? undefined : placeOf(draft.cell);
  const draftKey = drafted === undefined ? undefined : keyOf(drafted);

  // The sheet of a comment may still have to be read, and the comment to be found in it. By name, as a search
  // for another comment gives the same cell anew
  const spot = wanted?.sheet === name ? located.get(wanted?.id ?? '') : undefined;
  const target =
    sheet === undefined || typeof spot !== 'object' ? '' : cellName(firstOf(sheet, spot));
  const goTo = useMemo(
    () => placeOf(target),
    // oxlint-disable-next-line react/exhaustive-deps -- anew for each press in the list, also on the same comment
    [target, wanted],
  );

  const nameOf = (own: string, cell: string): string =>
    (book?.sheets.length ?? 0) > 1 ? `${own}!${cell}` : cell;
  const cellAt = (place: XlsxPlace, id: string | undefined): SheetPlace | undefined => {
    const now = located.get(id ?? '');
    return typeof now === 'object' ? now : placeOf(place.cell);
  };
  const placeAt = (cell: SheetPlace | undefined): XlsxPlace | undefined =>
    cell === undefined || cell.row < 0 || sheet === undefined || name === undefined
      ? undefined
      : placeOfCell(sheet, name, firstOf(sheet, cell));
  const start = (cell: SheetPlace | undefined): void => {
    const place = placeAt(cell);
    if (place !== undefined) state.start(place);
  };
  const canAdd = comments?.onAdd !== undefined;
  const own = canAdd && chosen !== undefined && chosen.row >= 0 ? chosen : undefined;
  const label = own === undefined ? '' : words.commentOn(cellName(own));
  return {
    area: {
      comments,
      state,
      placeLabel: (place, thread) => {
        const cell = cellAt(place, thread?.id);
        return nameOf(place.sheet, cell === undefined ? place.cell : cellName(cell));
      },
      orderOf: ({ id, place }) => {
        const { row, column } = cellAt(place, id) ?? { row: 0, column: 0 };
        const index = book?.sheets.indexOf(place.sheet) ?? -1;
        // More rows and columns than a sheet can have
        return ((index === -1 ? 1000 : index) * 2 ** 21 + row) * 2 ** 15 + column;
      },
      isLost: ({ id, place }) =>
        located.get(id) === 'lost' || book?.sheets.includes(place.sheet) === false,
      onShow: ({ id, place }) => {
        const index = book?.sheets.indexOf(place.sheet) ?? -1;
        if (index === -1) return;
        setWanted({ id, sheet: place.sheet });
        if (index !== at) onSheet(index);
      },
      onNew: () => {
        if (own === undefined) state.pick(true);
        else start(own);
      },
      pickHint: words.pickCell,
      whole: undefined,
    },
    table:
      comments === undefined
        ? {}
        : {
            mark: (row, column) => marked.get(keyOf({ row, column })) ?? null,
            onChoose: setChosen,
            onPick:
              canAdd && state.isPicking
                ? (cell) => {
                    start(cell);
                  }
                : undefined,
            goTo,
            actions: own === undefined ? null : <Button onClick={() => start(own)}>{label}</Button>,
          },
    isNoted: (row, column) => {
      const key = keyOf({ row, column });
      return marked.has(key) || key === draftKey;
    },
    leave() {
      setChosen(undefined);
      setWanted(undefined);
    },
  };
}
