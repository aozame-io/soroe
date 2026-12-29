/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The search (⌘K): one window in the middle that is typed in and lists what it finds, in the names of
 * components and stories and in the catalog's texts. The focus stays in the box: the arrow keys choose a
 * row, Enter opens it. While nothing is typed, it lists what was opened last.
 */
import { useEffect, useRef, useState } from '#preact';
import { cx } from '#ui';
import { CloseIcon, TrashIcon } from '#ui/icons';
import { Dialog, Empty, IconButton, SearchField } from '#ui/jsx';

import { t } from '../../i18n';
import { isSlim, watchSlim } from '../narrow';
import { sidebarData } from '../sidebar/sidebarData';
import { clearRecent } from './recent';
import { SearchPreview } from './searchPreview';
import { SearchResults } from './searchResults';
import type { SearchRow } from './searchRows';
import {
  firstRow,
  focusSearch,
  LIST,
  rowId,
  searchSections,
  showTexts,
  watchSearch,
} from './searchSections';

import s from './searchWindow.module.css';

/** Spread, because SearchField passes a role on but its type does not name it. */
const COMBOBOX = { role: 'combobox', 'aria-autocomplete': 'list' } as const;

/** Rows are drawn as the reader gets to them: a short word can be in thousands of texts. */
const STEP = 50;

export type SearchWindowProps = {
  /** The words, and the row that is chosen: the first one where it is left out. */
  start: { query: string; at?: number | undefined };
  /** Tells where the reader is, for the next time. */
  onMove: (query: string, at: number) => void;
  onOpen: (row: SearchRow) => void;
  close: () => void;
};

export function SearchWindow({ start, onMove, onOpen, close }: SearchWindowProps) {
  const [query, setQuery] = useState(start.query);
  const { index } = sidebarData();
  const { sections, loading } = searchSections(index, query);
  const rows = sections.flatMap((section) => section.rows);
  const [chosen, setChosen] = useState(start.at);
  const at = Math.max(0, Math.min(chosen ?? firstRow(rows, query), rows.length - 1));
  const [limit, setLimit] = useState(STEP);
  const drawn = Math.max(limit, at + STEP / 2);
  const [, redraw] = useState({});
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = (): void => redraw({});
    const unwatch = [watchSearch(update), watchSlim(update)];
    focusSearch();
    return () => {
      unwatch.forEach((stop) => {
        stop();
      });
    };
  }, []);
  useEffect(() => {
    if (query.trim() !== '') void showTexts();
  }, [query]);
  useEffect(() => {
    onMove(query, at);
    document.querySelector(`#${rowId(at)}`)?.scrollIntoView({ block: 'nearest' });
  }, [query, at, onMove]);

  const open = (row: SearchRow): void => {
    close();
    onOpen(row);
  };
  const onKey = (e: KeyboardEvent): void => {
    // The keys of an input method are about the word that is being written
    if (e.isComposing) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter') {
      const row = rows[at];
      if (row !== undefined) open(row);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length > 0) {
      setChosen((at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const isEmpty = query.trim() !== '' && !loading && rows.length === 0;
  const n = rows.length;
  return (
    <Dialog
      id="soroe-search"
      className={cx(s['window'], isSlim() && s['is-slim'])}
      title={t('Search')}
      onClick={(e) => {
        // The backdrop belongs to the dialog itself; what is in it covers the rest
        if (e.target === e.currentTarget) close();
      }}
    >
      <div class={s['frame']}>
        <div class={s['head']}>
          <SearchField
            {...COMBOBOX}
            aria-label={t('Search')}
            aria-expanded={n > 0 ? 'true' : 'false'}
            aria-controls={LIST}
            aria-activedescendant={n > 0 ? rowId(at) : undefined}
            autoComplete="off"
            spellcheck={false}
            placeholder={t('Find components, stories and text in docs')}
            clearLabel={t('Clear search')}
            value={query}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setChosen(undefined);
              setLimit(STEP);
              list.current?.scrollTo({ top: 0 });
            }}
            onKeyDown={onKey}
          />
          <IconButton icon={<CloseIcon />} label={t('Close search')} onClick={close} />
        </div>
        <div class={s['found']}>
          <div
            ref={list}
            class={s['list']}
            onScroll={({ currentTarget: el }) => {
              if (drawn < n && el.scrollTop + 2 * el.clientHeight >= el.scrollHeight)
                setLimit(drawn + STEP);
            }}
          >
            <SearchResults
              sections={sections}
              drawn={drawn}
              chosen={at}
              onChoose={setChosen}
              onOpen={open}
            />
            {loading ? <p class={s['note']}>{t('Searching docs and descriptions…')}</p> : null}
            {isEmpty ? <Empty>{t('Nothing found.')}</Empty> : null}
          </div>
          {isSlim() ? null : <SearchPreview row={rows[at]} />}
        </div>
        <div class={s['foot']}>
          <span role="status">
            {query.trim() === '' || loading
              ? ''
              : isEmpty
                ? t('Nothing found.')
                : t(n === 1 ? '{n} result' : '{n} results', { n })}
          </span>
          <span class={s['keys']} aria-hidden="true">
            <kbd>↑</kbd> <kbd>↓</kbd> {t('to choose')} <kbd>↵</kbd> {t('to open')} <kbd>esc</kbd>{' '}
            {t('to close')}
          </span>
          {query.trim() === '' && n > 1 ? (
            <IconButton
              icon={<TrashIcon />}
              label={t('Clear recently opened items')}
              onClick={() => {
                clearRecent();
                setChosen(undefined);
                redraw({});
              }}
            />
          ) : null}
        </div>
      </div>
    </Dialog>
  );
}
