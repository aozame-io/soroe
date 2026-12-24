/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ChevronDownIcon,
  ChevronUpIcon,
  DownloadIcon,
  PanelLeftIcon,
  SearchIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '#icons';
import { useEffect, useRef, type ReactNode } from '#jsx';
import { ToolButton, ToolSeparator } from '#soroe-ui';

import { styleOf } from './cx';
import { MAX_SCALE, MIN_SCALE, type PdfZoom } from './layout';
import type { ViewerState } from './viewerTypes';
import { percentOf, type PdfWords } from './words';

import s from './pdf.module.css';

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

export type PdfBarProps = {
  state: ViewerState;
  words: PdfWords;
  locale: string;
  download: boolean;
  /** Whether the small pictures of the pages are shown; left out, there is no button for them. */
  listing: boolean | undefined;
  onList: () => void;
  /** Whether the search is open; left out, there is no button for it. */
  finding: boolean | undefined;
  /** The page of this very moment, which a draw may not have shown yet. */
  pageNow: () => number;
  onGoTo: (page: number) => void;
  onZoom: (zoom: PdfZoom) => void;
  onZoomStep: (by: 1 | -1) => void;
  onSave: () => void;
  onFind: () => void;
  /** At the end of the bar: the button of the comments. */
  children?: ReactNode;
};

/** The bar of the viewer: the page, the zoom, the search and the button that saves the file. */
export function PdfBar(props: PdfBarProps) {
  const { state, words, locale, download, finding, listing, pageNow } = props;
  const { onGoTo, onZoom, onZoomStep, onSave, onFind, onList, children } = props;
  const numberRef = useRef<HTMLInputElement>(null);
  const scalesRef = useRef<HTMLSelectElement>(null);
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
    if (Number.isFinite(to)) onGoTo(to);
    field.value = String(pageNow());
  };
  const hasMore = children !== undefined && children !== null;
  const listed = typeof state.zoom === 'number' && !SCALES.includes(state.zoom);

  return (
    <div className={s['bar']} role="group" aria-label={words.tools}>
      {listing === undefined ? null : (
        <ToolButton
          icon={<PanelLeftIcon />}
          label={words.thumbnails}
          pressed={listing}
          disabled={!ready}
          onClick={onList}
        />
      )}
      {listing === undefined ? null : <ToolSeparator />}
      <ToolButton
        icon={<ChevronUpIcon />}
        label={words.previous}
        disabled={!ready || state.page <= 1}
        onClick={() => onGoTo(state.page - 1)}
      />
      <ToolButton
        icon={<ChevronDownIcon />}
        label={words.next}
        disabled={!ready || state.page >= state.pages}
        onClick={() => onGoTo(state.page + 1)}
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
          onClick={() => {
            onZoomStep(-1);
          }}
        />
        <select
          ref={scalesRef}
          className={s['zoom']}
          aria-label={words.zoom}
          disabled={!ready}
          onChange={(event: FieldEvent) => {
            const field = event.currentTarget;
            if (field instanceof HTMLSelectElement) onZoom(zoomOf(field.value));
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
          onClick={() => {
            onZoomStep(1);
          }}
        />
      </span>
      {finding === undefined ? null : <ToolSeparator />}
      {finding === undefined ? null : (
        <ToolButton
          icon={<SearchIcon />}
          label={words.find}
          pressed={finding}
          disabled={!ready}
          onClick={onFind}
        />
      )}
      {download || hasMore ? <span className={s['space']} /> : null}
      {children}
      {download ? (
        <ToolButton
          icon={<DownloadIcon />}
          label={words.download}
          disabled={!ready}
          onClick={onSave}
        />
      ) : null}
    </div>
  );
}
