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
import { Dialog, Empty, IconButton, Kbd, SearchField } from '#ui/jsx';

import { t } from '../../common/i18n';
import { isSlim, watchSlim } from '../narrow';
import { sidebarData } from '../sidebar/sidebarData';
import { clearRecent } from './recent';
import { SearchPreview } from './searchPreview';
import { SearchResults } from './searchResults';
import type { SearchRow } from './searchRows';
import { focusSearch, LIST, rowId, searchFor, searchSections, watchSearch } from './searchSections';

import s from './searchWindow.module.css';

/** Spread, because SearchField passes a role on but its type does not name it. */
const COMBOBOX = { role: 'combobox', 'aria-autocomplete': 'list' } as const;

/** Rows are drawn as the reader gets to them: a short word can be in thousands of texts. */
const STEP = 50;
/** Results that arrive late push the others down: a click just then was meant for another row. */
const GUARD = 400;

export type SearchWindowProps = {
  /** The words, and the key of the row that is chosen. */
  start: { query: string; row?: string | undefined };
  /** Tells where the reader is, for the next time. */
  onMove: (query: string, row: string | undefined) => void;
  onOpen: (row: SearchRow) => void;
  close: () => void;
};

export function SearchWindow({ start, onMove, onOpen, close }: SearchWindowProps) {
  const [query, setQuery] = useState(start.query);
  const { index } = sidebarData();
  const { sections, loading, first, staleUntil, isWaiting } = searchSections(index, query);
  const rows = sections.flatMap((section) => section.rows);
  const [chosen, setChosen] = useState(start.row);
  const place = rows.findIndex(({ key }) => key === chosen);
  const at = place === -1 ? first : place;
  const chosenKey = rows[at]?.key;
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
    void searchFor(query);
  }, [query]);
  useEffect(() => {
    onMove(query, chosenKey);
    document.querySelector(`#${rowId(at)}`)?.scrollIntoView({ block: 'nearest' });
  }, [query, at, chosenKey, onMove]);

  const open = (row: SearchRow): void => {
    close();
    onOpen(row);
  };
  const guardedUntil = useRef(0);
  const isLate = sections.some(({ note }) => note !== undefined);
  useEffect(() => {
    if (!isLate) return undefined;
    return () => {
      guardedUntil.current = performance.now() + GUARD;
    };
  }, [isLate]);
  /** Enter was pressed while every row is about to be replaced. */
  const [opensNext, setOpensNext] = useState(false);
  const isAboutToChange = isWaiting && !isLate && rows.length <= staleUntil;
  useEffect(() => {
    const row = rows[at];
    if (opensNext && !isAboutToChange && row !== undefined) open(row);
  });
  const onKey = (e: KeyboardEvent): void => {
    // The keys of an input method are about the word that is being written
    if (e.isComposing) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter') {
      const row = rows[at];
      if (isAboutToChange) setOpensNext(true);
      else if (row !== undefined) open(row);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length > 0) {
      const next = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
      setChosen(rows[next]?.key);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const isEmpty = query.trim() !== '' && !loading && !isWaiting && rows.length === 0;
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
              setOpensNext(false);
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
              onChoose={(row) => setChosen(row.key)}
              onOpen={(row) => {
                if (performance.now() >= guardedUntil.current) open(row);
              }}
            />
            {loading ? <p class={s['note']}>{t('Searching docs and descriptions…')}</p> : null}
            {isEmpty ? <Empty>{t('Nothing found.')}</Empty> : null}
          </div>
          {isSlim() ? null : <SearchPreview row={rows[at]} />}
        </div>
        <div class={s['foot']}>
          <span role="status">
            {query.trim() === '' || loading || (isWaiting && n === 0)
              ? ''
              : isEmpty
                ? t('Nothing found.')
                : t(n === 1 ? '{n} result' : '{n} results', { n })}
          </span>
          <span class={s['keys']} aria-hidden="true">
            <Kbd>↑</Kbd> <Kbd>↓</Kbd> {t('to choose')} <Kbd>↵</Kbd> {t('to open')} <Kbd>esc</Kbd>{' '}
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
