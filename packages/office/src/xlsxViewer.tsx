/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useState } from '#jsx';
import { CommentArea, CommentToggle, Spinner, Tabs, useLocale, type Comments } from '#soroe-ui';

import { officeError } from './errors';
import type { SheetData } from './sheet';
import { useOpened } from './useOpened';
import { useXlsxComments } from './useXlsxComments';
import { ViewerFrame, type OfficeViewerProps } from './viewerFrame';
import { wordsOf } from './words';
import { openWorkbook, type Workbook } from './workbook';
import type { XlsxPlace } from './xlsxPlaces';
import { XlsxSheet } from './xlsxSheet';

import s from './office.module.css';

export type XlsxViewerProps = OfficeViewerProps & {
  /** The sheet to show, by its name. When it changes, the viewer goes there. Left out, the one that was open when the file was saved. */
  sheet?: string;
  /** The reader went to another sheet. */
  onSheetChange?: (sheet: string) => void;
  /** The file is open: the names of its sheets, without the hidden ones. */
  onLoad?: (file: { sheets: string[] }) => void;
  /**
   * Comments on the file, which the app keeps: the threads, and what to do with a new one, a reply and the
   * rest. Left out, there is nothing about comments in the viewer.
   */
  comments?: Comments<XlsxPlace>;
};

/** A workbook with the sheet it opens at, so that the first sheet comes with the file. */
type Opening = { book: Workbook; first: SheetData };

const open = async (bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal): Promise<Opening> => {
  const book = await openWorkbook(bytes, { signal });
  return { book, first: await book.sheet(book.first) };
};

type Shown = { book: Workbook; at: number; data: SheetData | undefined };

/**
 * Shows an Excel file (`.xlsx`) to read: its sheets with their values as Excel writes them, colors, lines,
 * merged cells and frozen rows. Formulas show the result that was saved with the file. Macros never run,
 * and nothing outside the file is fetched.
 */
export function XlsxViewer(props: XlsxViewerProps) {
  const { src, withCredentials, sheet, onSheetChange, onLoad, onError, comments } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const [shown, setShown] = useState<Shown | undefined>(undefined);
  const [failed, setFailed] = useState<{ book: Workbook; at: number } | undefined>(undefined);
  const { state, retry } = useOpened({
    src,
    withCredentials,
    open,
    onOpen: ({ book, first }) => {
      setShown({ book, at: book.first, data: first });
      onLoad?.({ sheets: book.sheets });
    },
    onError,
  });
  const book = state.status === 'ready' ? state.file.book : undefined;
  const current = shown?.book === book ? shown : undefined;

  const goTo = (to: number): void => {
    if (book !== undefined) setShown({ book, at: to, data: undefined });
  };
  useEffect(() => {
    const at = sheet === undefined ? -1 : (book?.sheets.indexOf(sheet) ?? -1);
    if (at !== -1 && book !== undefined)
      setShown((now) =>
        now?.book === book && now.at === at ? now : { book, at, data: undefined },
      );
  }, [sheet, book]);

  // A sheet is read when it is first asked for
  const [at, isMissing] = [current?.at, current !== undefined && current.data === undefined];
  useEffect(() => {
    if (book === undefined || at === undefined || !isMissing) return undefined;
    let isOver = false;
    const read = async (): Promise<void> => {
      try {
        const data = await book.sheet(at);
        if (!isOver) setShown({ book, at, data });
      } catch (error) {
        if (isOver) return;
        setFailed({ book, at });
        onError?.(officeError(error));
      }
    };
    void read();
    return () => {
      isOver = true;
    };
    // oxlint-disable-next-line react/exhaustive-deps -- a new function of the app is no reason to read again
  }, [book, at, isMissing]);

  const data = current?.data;
  const go = (to: number): void => {
    goTo(to);
    onSheetChange?.(book?.sheets[to] ?? '');
  };
  const noted = useXlsxComments({ comments, book, at, data, words, onSheet: go });
  const hasFailed = failed !== undefined && failed.book === book && failed.at === at;
  return (
    <ViewerFrame
      viewer={props}
      ending="xlsx"
      state={state}
      retry={retry}
      words={words}
      tools={
        comments === undefined ? null : (
          <CommentToggle
            comments={comments}
            state={noted.area.state}
            disabled={book === undefined}
          />
        )
      }
    >
      {book === undefined || at === undefined ? null : (
        <CommentArea {...noted.area}>
          <div className={s['workbook']}>
            <div className={s['sheet']}>
              {data === undefined ? (
                <p className={s['hint']} role="status">
                  {hasFailed ? words.errors.invalid : <Spinner label={words.loading} />}
                </p>
              ) : (
                <XlsxSheet
                  key={`${at} ${locale}`}
                  book={book}
                  data={data}
                  label={book.sheets[at] ?? props.label}
                  locale={locale}
                  empty={words.emptySheet}
                  noted={noted}
                />
              )}
            </div>
            {data?.isCut === true ? <p className={s['hint']}>{words.cut}</p> : null}
            {data?.hasDrawing === true ? <p className={s['hint']}>{words.noDrawings}</p> : null}
            <Tabs
              className={s['sheets']}
              label={words.sheets}
              items={book.sheets.map((title, id) => ({ id: String(id), title }))}
              selected={String(at)}
              onSelect={(id) => {
                noted.leave();
                go(Number(id));
              }}
            />
          </div>
        </CommentArea>
      )}
    </ViewerFrame>
  );
}
