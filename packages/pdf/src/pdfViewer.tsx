/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon, DownloadIcon, ZoomInIcon, ZoomOutIcon } from '#icons';
import { useEffect, useRef, useState } from '#jsx';
import { Button, Spinner, ToolButton, ToolSeparator, useLocale } from '#soroe-ui';

import { cx, styleOf } from './cx';
import type { PdfEngine, PdfError, PdfSource } from './engine';
import { MAX_SCALE, MIN_SCALE, type PdfZoom } from './layout';
import { pdfjsEngine } from './pdfjs';
import { saveBytes } from './save';
import { createViewer, type Viewer, type ViewerState } from './viewer';
import { fileNameOf, percentOf, wordsOf, type PdfOwnWords } from './words';

import s from './pdf.module.css';

export type PdfViewerProps = {
  /** The PDF: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same. */
  src: PdfSource;
  /** What the file is, in a few words: the name of the viewer for screen readers. */
  label: string;
  /** The page to show, from 1. When it changes, the viewer goes there. Left out, the first. */
  page?: number;
  /** The page that fills most of the viewer changed, by scrolling or by the buttons. */
  onPageChange?: (page: number) => void;
  /** `width` fills the width, `page` shows a whole page, a number is a scale (1 is 100%). Left out, `width`. */
  zoom?: PdfZoom;
  /** The reader chose another scale or fit. */
  onZoomChange?: (zoom: PdfZoom) => void;
  /** A button that saves the file. A text is the name of the saved file. */
  download?: boolean | string;
  /** The address of a copy of pdf.js's `pdf.worker.min.mjs`. Left out, a large file holds the page up while it opens. */
  worker?: string;
  /** The address of a folder with copies of `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/` of `pdfjs-dist`. */
  assets?: string;
  /** For a file that is protected by a password. */
  password?: string;
  /** Sends the app's cookies along when the file is on another origin. */
  withCredentials?: boolean;
  /** The file is open: how many pages it has. */
  onLoad?: (file: { pages: number }) => void;
  /** The file could not be opened. `error.kind` says why: `missing`, `network`, `invalid`, `password`… */
  onError?: (error: PdfError) => void;
  /** What reads the PDF. Left out, pdf.js (`pdfjs-dist`, which the app installs). */
  engine?: PdfEngine;
  /** A locale for the words and the numbers, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ download: 'Save' }`. */
  words?: PdfOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

const START: ViewerState = {
  status: 'loading',
  progress: undefined,
  error: undefined,
  pages: 0,
  page: 1,
  zoom: 'width',
  scale: 1,
};

/** The scales in the list. One that the buttons or a pinch came to is added while it is the chosen one. */
const SCALES = [0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

/** What is used of an event, which each framework types in its own way. */
type FieldEvent = { currentTarget: EventTarget | null };
type KeyEvent = FieldEvent & { key: string; preventDefault: () => void };

const valueOf = (zoom: PdfZoom): string => (typeof zoom === 'number' ? String(zoom) : zoom);

function zoomOf(value: string): PdfZoom {
  if (value === 'width' || value === 'page') return value;
  const scale = Number(value);
  return Number.isFinite(scale) && scale >= MIN_SCALE && scale <= MAX_SCALE ? scale : 'width';
}

/**
 * Shows a PDF: its pages one below the other, with buttons to turn them, to zoom and to save the file.
 * The text can be selected, copied and read by screen readers. A long file stays light, as only the
 * pages in sight are painted. Scripts inside the PDF never run.
 */
export function PdfViewer(props: PdfViewerProps) {
  const { src, label, page, zoom, download = false, worker, assets, password } = props;
  const { withCredentials, engine, className } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const [state, setState] = useState<ViewerState>(START);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const scalesRef = useRef<HTMLSelectElement>(null);
  const viewerRef = useRef<Viewer | undefined>(undefined);
  // What the viewer calls later is what the app passes now
  const latestRef = useRef({ props, words, state: START });
  useEffect(() => {
    latestRef.current.props = props;
    latestRef.current.words = words;
  });

  useEffect(() => {
    const element = scrollerRef.current;
    if (element === null) return undefined;
    const now = latestRef.current;
    const made = createViewer(element, {
      engine: engine ?? pdfjsEngine({ worker, assets }),
      source: src,
      password,
      withCredentials,
      page: now.props.page ?? 1,
      zoom: now.props.zoom ?? 'width',
      classes: {
        list: s['list'] ?? '',
        page: s['page'] ?? '',
        canvas: s['canvas'] ?? '',
        text: s['text'] ?? '',
        end: s['end'] ?? '',
        selecting: s['is-selecting'] ?? '',
        failed: s['failed'] ?? '',
      },
      labels: { page: now.words.pageName, failed: now.words.failedPage },
      onState(next) {
        const before = now.state;
        now.state = next;
        setState(next);
        if (next.status === 'ready' && before.status !== 'ready')
          now.props.onLoad?.({ pages: next.pages });
        if (next.status !== 'ready') return;
        if (next.page !== before.page) now.props.onPageChange?.(next.page);
        if (next.zoom !== before.zoom) now.props.onZoomChange?.(next.zoom);
      },
      onError(error) {
        now.props.onError?.(error);
      },
    });
    viewerRef.current = made;
    return () => {
      made.destroy();
      viewerRef.current = undefined;
      now.state = START;
    };
  }, [src, engine, worker, assets, password, withCredentials]);

  useEffect(() => {
    if (page !== undefined) viewerRef.current?.goTo(page);
  }, [page]);
  useEffect(() => {
    if (zoom !== undefined) viewerRef.current?.setZoom(zoom);
  }, [zoom]);
  useEffect(() => {
    viewerRef.current?.setLabels({ page: words.pageName, failed: words.failedPage });
  }, [words.pageName, words.failedPage]);

  // The two fields are the browser's own: what they show is set here, not drawn, so that typing a
  // page number is not undone by a draw in between
  useEffect(() => {
    if (numberRef.current !== null)
      numberRef.current.value = state.pages === 0 ? '' : String(state.page);
  }, [state.page, state.pages]);
  const chosen = valueOf(state.zoom);
  useEffect(() => {
    if (scalesRef.current !== null) scalesRef.current.value = chosen;
  }, [chosen, locale]);

  const ready = state.status === 'ready';
  const typed = (event: FieldEvent): void => {
    const field = event.currentTarget;
    if (!(field instanceof HTMLInputElement)) return;
    const to = Number.parseInt(field.value, 10);
    if (Number.isFinite(to)) viewerRef.current?.goTo(to);
    field.value = String(latestRef.current.state.page);
  };
  const save = async (): Promise<void> => {
    const bytes = await viewerRef.current?.data();
    if (bytes !== undefined) saveBytes(bytes, fileNameOf(download, src));
  };
  const listed = typeof state.zoom === 'number' && !SCALES.includes(state.zoom);

  return (
    <section className={cx(s['viewer'], className)} aria-label={label}>
      <div className={s['bar']} role="group" aria-label={words.tools}>
        <ToolButton
          icon={<ChevronUpIcon />}
          label={words.previous}
          disabled={!ready || state.page <= 1}
          onClick={() => viewerRef.current?.goTo(state.page - 1)}
        />
        <ToolButton
          icon={<ChevronDownIcon />}
          label={words.next}
          disabled={!ready || state.page >= state.pages}
          onClick={() => viewerRef.current?.goTo(state.page + 1)}
        />
        <span className={s['where']}>
          <input
            ref={numberRef}
            className={s['number']}
            style={styleOf({ '--digits': String(String(state.pages).length) })}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label={words.page}
            disabled={!ready}
            onBlur={typed}
            onKeyDown={(event: KeyEvent) => {
              if (event.key !== 'Enter') return;
              event.preventDefault();
              typed(event);
            }}
          />
          <span>/ {ready ? state.pages : '–'}</span>
        </span>
        <ToolSeparator />
        <span className={s['scale']}>
          <ToolButton
            icon={<ZoomOutIcon />}
            label={words.zoomOut}
            disabled={!ready || state.scale <= MIN_SCALE}
            onClick={() => viewerRef.current?.zoomOut()}
          />
          <select
            ref={scalesRef}
            className={s['zoom']}
            aria-label={words.zoom}
            disabled={!ready}
            onChange={(event: FieldEvent) => {
              const field = event.currentTarget;
              if (field instanceof HTMLSelectElement)
                viewerRef.current?.setZoom(zoomOf(field.value));
            }}
          >
            <option value="width">{words.fitWidth}</option>
            <option value="page">{words.fitPage}</option>
            {listed ? <option value={chosen}>{percentOf(state.scale, locale)}</option> : null}
            {SCALES.map((scale) => (
              <option key={scale} value={String(scale)}>
                {percentOf(scale, locale)}
              </option>
            ))}
          </select>
          <ToolButton
            icon={<ZoomInIcon />}
            label={words.zoomIn}
            disabled={!ready || state.scale >= MAX_SCALE}
            onClick={() => viewerRef.current?.zoomIn()}
          />
        </span>
        {download === false ? null : <span className={s['space']} />}
        {download === false ? null : (
          <ToolButton
            icon={<DownloadIcon />}
            label={words.download}
            disabled={!ready}
            onClick={() => {
              void save();
            }}
          />
        )}
      </div>
      <div className={s['body']}>
        {/* The pages are put in here by viewer.ts: nothing is drawn inside */}
        <div
          ref={scrollerRef}
          className={s['pages']}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what scrolls has to take the keyboard: the arrow keys and Page Down move the pages
          tabIndex={0}
          role="group"
          aria-label={words.document}
          aria-busy={state.status === 'loading' ? 'true' : undefined}
        />
        <div className={s['cover']} hidden={ready}>
          <p
            className={cx(s['status'], state.status === 'error' ? s['is-error'] : s['is-loading'])}
            role="status"
          >
            {state.status === 'loading' ? <Spinner /> : null}
            {state.status === 'loading' ? (
              <span>
                {words.loading}
                {state.progress === undefined || state.progress >= 1
                  ? ''
                  : ` ${percentOf(state.progress, locale)}`}
              </span>
            ) : null}
            {state.status === 'error' ? words.errors[state.error ?? 'unknown'] : null}
          </p>
          {state.status === 'error' && state.error !== 'password' ? (
            <Button onClick={() => viewerRef.current?.retry()}>{words.retry}</Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
