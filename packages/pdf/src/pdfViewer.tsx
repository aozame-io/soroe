/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState } from '#jsx';
import { Button, Spinner, useLocale } from '#soroe-ui';

import { THUMB_CLASSES, VIEWER_CLASSES } from './classes';
import { cx } from './cx';
import type { PdfEngine, PdfError, PdfSource } from './engine';
import { FindBar } from './findBar';
import { NOTHING_FOUND } from './finder';
import type { PdfZoom } from './layout';
import { PdfBar } from './pdfBar';
import { pdfjsEngine } from './pdfjs';
import { saveBytes } from './save';
import { sameAs } from './source';
import { createThumbs, type Thumbs } from './thumbs';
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
  /** `false` leaves out the links of the pages: those to an address open in another tab, those to a page go there. */
  links?: boolean;
  /** `false` takes away the button that shows small pictures of the pages; `'open'` shows them from the start. */
  thumbnails?: boolean | 'open';
  /** `false` takes the search away: the button, and Ctrl+F while the viewer has the keyboard. */
  search?: boolean;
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
  found: NOTHING_FOUND,
};

type ShortcutEvent = {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  preventDefault: () => void;
};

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
  const [finding, setFinding] = useState(false);
  const [listing, setListing] = useState(props.thumbnails === 'open');
  const panelRef = useRef<HTMLElement>(null);
  const thumbsRef = useRef<Thumbs | undefined>(undefined);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | undefined>(undefined);
  // What the viewer calls later is what the app passes now
  const latestRef = useRef({ props, words, state: START });
  useEffect(() => {
    latestRef.current.props = props;
    latestRef.current.words = words;
  });

  const [where, from, length] = sameAs(src);
  useEffect(() => {
    const element = scrollerRef.current;
    if (element === null) return undefined;
    const now = latestRef.current;
    const made = createViewer(element, {
      engine: engine ?? pdfjsEngine({ worker, assets }),
      source: now.props.src,
      password,
      withCredentials,
      page: now.props.page ?? 1,
      zoom: now.props.zoom ?? 'width',
      classes: VIEWER_CLASSES,
      links: now.props.links,
      labels: {
        page: now.words.pageName,
        failed: now.words.failedPage,
        link: now.words.goToPage,
        retry: now.words.retry,
      },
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
  }, [where, from, length, engine, worker, assets, password, withCredentials]);

  useEffect(() => {
    if (page !== undefined) viewerRef.current?.goTo(page);
  }, [page]);
  useEffect(() => {
    if (zoom !== undefined) viewerRef.current?.setZoom(zoom);
  }, [zoom]);
  useEffect(() => {
    const [named, failed, link] = [words.pageName, words.failedPage, words.goToPage];
    viewerRef.current?.setLabels({ page: named, failed, link, retry: words.retry });
  }, [words.pageName, words.failedPage, words.goToPage, words.retry]);

  const ready = state.status === 'ready';
  // The pictures are made anew for another file, which has other pages
  const shown = listing && ready && props.thumbnails !== false ? state.pages : 0;
  useEffect(() => {
    const [panel, opened] = [panelRef.current, viewerRef.current?.opened()];
    if (shown === 0 || panel === null || opened === undefined) return undefined;
    const now = latestRef.current;
    const made = createThumbs(panel, {
      ...opened,
      classes: THUMB_CLASSES,
      label: now.words.pageName,
      current: now.state.page,
      onPick: (to) => viewerRef.current?.goTo(to),
    });
    thumbsRef.current = made;
    return () => {
      made.destroy();
      thumbsRef.current = undefined;
    };
  }, [shown]);
  useEffect(() => {
    thumbsRef.current?.setCurrent(state.page);
  }, [state.page]);
  useEffect(() => {
    thumbsRef.current?.setLabel(words.pageName);
  }, [words.pageName]);
  const save = async (): Promise<void> => {
    const bytes = await viewerRef.current?.data();
    if (bytes !== undefined) saveBytes(bytes, fileNameOf(download, src));
  };
  const searchable = props.search !== false;
  const closeFind = (): void => {
    setFinding(false);
    viewerRef.current?.find('');
    scrollerRef.current?.focus();
  };
  /** Ctrl+F or ⌘F searches the file, which the browser's own search cannot: most pages are not painted. */
  const shortcut = (event: ShortcutEvent): void => {
    if (!searchable || !ready || finding || event.key.toLowerCase() !== 'f') return;
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    event.preventDefault();
    setFinding(true);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a shortcut for the keys that reach the viewer; the button in the bar does the same
    <section className={cx(s['viewer'], className)} aria-label={label} onKeyDown={shortcut}>
      <PdfBar
        state={state}
        words={words}
        locale={locale}
        download={download !== false}
        finding={searchable ? finding : undefined}
        listing={props.thumbnails === false ? undefined : listing}
        onList={() => {
          setListing(!listing);
        }}
        pageNow={() => latestRef.current.state.page}
        onGoTo={(to) => viewerRef.current?.goTo(to)}
        onZoom={(to) => viewerRef.current?.setZoom(to)}
        onZoomStep={(by) => (by === 1 ? viewerRef.current?.zoomIn() : viewerRef.current?.zoomOut())}
        onSave={() => {
          void save();
        }}
        onFind={() => {
          if (finding) closeFind();
          else setFinding(true);
        }}
      />
      {finding && ready ? (
        <FindBar
          words={words}
          found={state.found}
          onFind={(query) => viewerRef.current?.find(query)}
          onStep={(by) => viewerRef.current?.findStep(by)}
          onClose={closeFind}
        />
      ) : null}
      <div className={s['body']}>
        <nav
          ref={panelRef}
          className={s['thumbs']}
          aria-label={words.thumbnails}
          hidden={shown === 0}
        />
        <div className={s['main']}>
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
              className={cx(
                s['status'],
                state.status === 'error' ? s['is-error'] : s['is-loading'],
              )}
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
      </div>
    </section>
  );
}
