/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useMemo, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import { SheetHead, SheetRow } from './sheetCells';
import { SheetCopy } from './sheetCopy';
import {
  areaOf,
  copiedCells,
  isTooLargeToCopy,
  placeForKey,
  scrolledTo,
  type SheetPlace,
} from './sheetNav';
import { cellOf, isKeyFocus, pressedLink, useDragging } from './sheetPress';
import { drawnOf, heldOf, spanOf, tracksOf, type SheetMerge } from './sheetTracks';
import {
  cellId,
  HEAD,
  NUMBERS,
  type SheetCells,
  type SheetColumn,
  type SheetStyle,
} from './sheetTypes';
import type { Sort } from './tableRows';
import { SEEN_STEP, useSheetSeen } from './useSheetSeen';
import { ValueBar } from './valueBar';

import s from './sheetView.module.css';

export type SheetViewProps = {
  /** What is in it, for screen readers. */
  label: string;
  columns: readonly SheetColumn[];
  /** The texts of the cells, row by row; or how many rows there are and a function that gives a text. */
  rows:
    | readonly (readonly string[])[]
    | { count: number; text: (row: number, column: number) => string };
  /** What stands in front of a row, else its number from 1. */
  rowTitle?: ((row: number) => string) | undefined;
  /** The height of the rows in pixels, or of each one. With 0 a row is hidden. Else 28. */
  rowHeight?: number | ((row: number) => number) | undefined;
  /** Draws what is in a cell, in place of its text. */
  cell?: ((text: string, row: number, column: number) => ReactNode) | undefined;
  /** The look of a cell: its color, its lines, how its text is aligned. */
  cellStyle?: ((row: number, column: number) => SheetStyle) | undefined;
  /** Cells that are one. Rows and columns count from 0. */
  merges?: readonly SheetMerge[] | undefined;
  /** The first rows and columns that stay in sight. Not where they would take more than half of it. */
  frozen?: { rows?: number | undefined; columns?: number | undefined } | undefined;
  /** Light in the dark theme too, for cells that bring their own colors. */
  paper?: boolean | undefined;
  /** Words to mark in the cells. */
  query?: string | readonly string[] | undefined;
  /** Which column the rows are sorted by, for the arrow in its head. */
  sort?: Sort | null | undefined;
  /** The head of a column was pressed. Without it the heads only name the columns. */
  onSort?: ((sort: Sort) => void) | undefined;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

const NONE: readonly SheetMerge[] = [];
/** How many rows and columns are drawn past each edge, so that a quick scroll does not show a gap. */
const SPARE = { rows: 6, columns: 2 };

type On = { target: EventTarget | null };
type KeyEvent = ListKeyEvent & On;
type PressEvent = On & { shiftKey: boolean };
type CopyEvent = { clipboardData: DataTransfer | null; preventDefault: () => void };

/**
 * A large table to look at, as a spreadsheet shows it: the head and the numbers of the rows stay in
 * sight, the arrows go from cell to cell, and what is chosen can be copied into a spreadsheet. The
 * whole text of a cell shows below. It draws only what is in sight, so hundreds of thousands of rows
 * are fine. To change cells, use `DataGrid`; for a short list of things, `DataTable`.
 */
export function SheetView(props: SheetViewProps) {
  const { label, columns, rows, rowHeight = 28, merges = NONE, frozen, sort, onSort } = props;
  const { paper = false, query = '', className } = props;
  const words = useWords();
  const id = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const seen = useSheetSeen(scrollRef);
  const [chosen, setChosen] = useState<{ at: SheetPlace; from: SheetPlace } | undefined>(undefined);
  const isDraggingRef = useDragging();
  const isList = !('text' in rows);
  const count = isList ? rows.length : rows.count;
  const textIn = (row: number, column: number): string => {
    if (row < 0) return columns[column]?.title ?? '';
    return isList ? (rows[row]?.[column] ?? '') : rows.text(row, column);
  };
  const rowTitle = props.rowTitle ?? ((row: number): string => String(row + 1));
  const rowTracks = useMemo(() => tracksOf(count, rowHeight), [count, rowHeight]);
  const columnTracks = useMemo(
    () => tracksOf(columns.length, (i) => columns[i]?.width ?? 120),
    [columns],
  );
  // What is chosen may be past the end of fewer rows
  const kept = ({ row, column }: SheetPlace): SheetPlace => ({
    row: Math.min(row, count - 1),
    column: Math.max(0, Math.min(column, columns.length - 1)),
  });
  const at = chosen === undefined ? undefined : kept(chosen.at);
  const area = chosen === undefined ? undefined : areaOf(kept(chosen.from), kept(chosen.at));

  const heldRows = heldOf(rowTracks, frozen?.rows, seen.height - HEAD);
  const heldColumns = heldOf(columnTracks, frozen?.columns, seen.width - NUMBERS);
  const rowSpan = spanOf(rowTracks, seen.top, seen.top + SEEN_STEP + seen.height, SPARE.rows);
  const columnSpan = spanOf(
    columnTracks,
    seen.start,
    seen.start + SEEN_STEP + seen.width,
    SPARE.columns,
  );
  const tracks = { rows: rowTracks, columns: columnTracks };
  const spans = { rows: rowSpan, columns: columnSpan };
  const drawn = drawnOf(merges, tracks, spans, { rows: heldRows, columns: heldColumns });

  const show = (to: SheetPlace): void => {
    const box = scrollRef.current;
    if (box === null) return;
    const lines = rowTracks.start(heldRows);
    if (to.row >= heldRows)
      box.scrollTop =
        scrolledTo(box.scrollTop + lines, box.clientHeight - HEAD - lines, {
          start: rowTracks.start(to.row),
          end: rowTracks.start(to.row + 1),
        }) - lines;
    if (to.column < heldColumns) return;
    const aside = columnTracks.start(heldColumns);
    const start =
      scrolledTo(Math.abs(box.scrollLeft) + aside, box.clientWidth - NUMBERS - aside, {
        start: columnTracks.start(to.column),
        end: columnTracks.start(to.column + 1),
      }) - aside;
    box.scrollLeft = getComputedStyle(box).direction === 'rtl' ? -start : start;
  };
  const choose = (to: SheetPlace, isMore: boolean): void =>
    setChosen((before) => ({ at: to, from: isMore ? (before?.from ?? to) : to }));
  const sortBy = (column: number): void => {
    const own = columns[column]?.id;
    if (own === undefined) return;
    const isTurned = sort?.column === own && sort.direction === 'ascending';
    onSort?.({ column: own, direction: isTurned ? 'descending' : 'ascending' });
  };

  const onKeyDown = (e: KeyEvent): void => {
    // The keys of a link in a cell are its own
    if (!(e.target instanceof Element) || e.target !== scrollRef.current) return;
    const now = at ?? { row: 0, column: 0 };
    const isAll = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a';
    if (isAll)
      setChosen({
        from: { row: -1, column: 0 },
        at: { row: count - 1, column: columns.length - 1 },
      });
    else if (e.key === 'Enter' || e.key === ' ') {
      if (now.row < 0) sortBy(now.column);
      else
        document
          .querySelector<HTMLElement>(`#${CSS.escape(cellId(id, now))} :is(a, button)`)
          ?.click();
    } else {
      const rtl = getComputedStyle(e.target).direction === 'rtl';
      const page = Math.max(0, seen.height - HEAD - rowTracks.start(heldRows));
      const to = placeForKey(e, now, { ...tracks, merges }, { page, rtl });
      if (to === undefined) return;
      choose(to, e.shiftKey);
      show(to);
    }
    takeKey(e);
  };
  const press = (e: PressEvent): void => {
    const on = cellOf(e.target);
    if (on === undefined || pressedLink(e.target)) return;
    if (on.column !== undefined) choose({ row: on.row, column: on.column }, e.shiftKey);
    else if (on.row >= 0)
      setChosen((before) => ({
        from: { row: e.shiftKey ? (before?.from.row ?? on.row) : on.row, column: 0 },
        at: { row: on.row, column: columns.length - 1 },
      }));
  };
  const isOne = area !== undefined && area.top === area.bottom && area.left === area.right;
  const cells: SheetCells = {
    id,
    columns,
    text: textIn,
    rowTitle,
    cell: props.cell,
    cellStyle: props.cellStyle,
    query,
    rowTracks,
    columnTracks,
    merges: drawn.near,
    held: heldColumns,
    heldDrawn: drawn.held.columns,
    drawn: drawn.rest.columns,
    at,
    area,
    sort,
    canSort: onSort !== undefined,
  };
  const isDrawn =
    at !== undefined &&
    (at.row < heldRows || drawn.rest.rows.includes(at.row)) &&
    (at.column < heldColumns || drawn.rest.columns.includes(at.column));
  const placeName = (place: SheetPlace): string =>
    [columns[place.column]?.title, place.row < 0 ? '' : rowTitle(place.row)].join(' ').trim();
  return (
    <div className={cx(s['sheet'], className)}>
      {/* The colors of the light theme, for this part of the page only */}
      <div
        ref={scrollRef}
        className={s['scroll']}
        data-soroe-theme={paper ? 'light' : undefined}
        role="grid"
        aria-label={label}
        aria-readonly="true"
        aria-multiselectable="true"
        aria-rowcount={count + 1}
        aria-colcount={columns.length + 1}
        aria-activedescendant={isDrawn ? cellId(id, at) : undefined}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onFocus={({ target }: On) => {
          // With the keys: the cell they are on shows, which is what says where the focus is
          if (!isKeyFocus(target, scrollRef.current)) return;
          const here = at ?? { row: 0, column: 0 };
          if (at === undefined) choose(here, false);
          show(here);
        }}
        onCopy={(e: CopyEvent) => {
          if (area === undefined) return;
          e.preventDefault();
          if (isTooLargeToCopy(area)) return;
          e.clipboardData?.setData('text/plain', copiedCells(area, textIn));
        }}
        // A finger scrolls, and chooses with a tap
        onPointerDown={(e: PressEvent & { pointerType: string; button: number }) => {
          if (e.pointerType !== 'mouse' || e.button !== 0 || (cellOf(e.target)?.row ?? -1) < 0)
            return;
          isDraggingRef.current = true;
          press(e);
        }}
        onPointerMove={({ target }: On) => {
          const on = isDraggingRef.current ? cellOf(target) : undefined;
          if (on?.column === undefined || on.row < 0) return;
          choose({ row: on.row, column: on.column }, true);
        }}
        onClick={(e: PressEvent) => {
          const on = cellOf(e.target);
          if (on?.row === -1 && on.column !== undefined && onSort !== undefined) sortBy(on.column);
          else press(e);
        }}
      >
        <div
          className={s['space']}
          role="none"
          style={{
            width: `${String(NUMBERS + columnTracks.total)}px`,
            height: `${String(HEAD + rowTracks.total)}px`,
          }}
        >
          <div
            className={s['head']}
            role="rowgroup"
            style={{ height: `${String(HEAD + rowTracks.start(heldRows))}px` }}
          >
            <SheetHead sheet={cells} />
            {drawn.held.rows.map((row) => (
              <SheetRow key={row} sheet={cells} row={row} top={HEAD + rowTracks.start(row)} />
            ))}
          </div>
          <div role="rowgroup">
            {drawn.rest.rows.map((row) => (
              <SheetRow key={row} sheet={cells} row={row} top={HEAD + rowTracks.start(row)} />
            ))}
          </div>
        </div>
      </div>
      <ValueBar
        name={
          area === undefined || at === undefined
            ? words.chooseCell
            : isOne
              ? placeName(at)
              : words.chosenCells(area.bottom - area.top + 1, area.right - area.left + 1)
        }
        text={at === undefined ? '' : textIn(at.row, at.column)}
      >
        <SheetCopy area={area} text={textIn} />
      </ValueBar>
    </div>
  );
}
