/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { SearchIcon } from '#icons';
import { useEffect, useId, useMemo, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { TextField } from '../field';
import { isComposing, takeKey, type ListKeyEvent } from '../listNav';
import { lookOf, type LookProps } from '../look';
import { useLocale, useWords } from './context';
import { EmojiBar } from './emojiBar';
import { EmojiCells, type EmojiSection } from './emojiCells';
import { EMOJI_FONT } from './emojiDrawn';
import { emojiMove } from './emojiKeys';
import {
  drawnOnly,
  EMOJI_GROUPS,
  emojiOf,
  handIn,
  recentWith,
  searchEmoji,
  type EmojiTone,
} from './emojiList';
import { emojiLanguage } from './emojiLoad';
import { inputOf, type FieldEvent } from './input';
import { VisuallyHidden } from './layout';
import { Spinner } from './progress';
import { useEmoji } from './useEmoji';

import s from './emojiPicker.module.css';

/** What was chosen: the emoji as it is put in, its name in the language of the picker, and the emoji without a skin tone. */
export type EmojiChoice = { emoji: string; name: string; plain: string };

export type EmojiPickerProps = Omit<LookProps, 'size'> & {
  /** Called with the emoji that was chosen, in the skin tone that is set. */
  onSelect: (emoji: string, choice: EmojiChoice) => void;
  /** The name of the picker for screen readers. `Emoji` in the language of the app without it. */
  label?: string;
  /** The language of the names and of the search: Japanese, Chinese, or English for any other. */
  locale?: string;
  /** The skin tone: 0 as the emoji are, 1 (light) to 5 (dark). With it, change it in `onToneChange`. */
  tone?: EmojiTone;
  defaultTone?: EmojiTone;
  onToneChange?: (tone: EmojiTone) => void;
  /** The emoji used lately, the newest first. With it, keep the list that `onRecentChange` gives. */
  recent?: readonly string[];
  defaultRecent?: readonly string[];
  /** Called after a choice with the new list, to keep it: in the browser, on a server. */
  onRecentChange?: (recent: string[]) => void;
  /** Puts the focus in the search field when the picker shows: in a popup of the app's own. */
  autoFocus?: boolean;
};

const NONE: readonly string[] = [];
/** Two rows of the ones used lately. */
const RECENT = 16;

const cellsIn = (body: Element | null): HTMLElement[] =>
  body === null ? [] : [...body.querySelectorAll<HTMLElement>('[data-emoji]')];

/**
 * All emoji to choose from: a search by name in the language of the app, groups, the ones used lately,
 * and skin tones. The device draws the emoji, so none is shown that it has no picture for. The names
 * load when the picker first shows. For a button that opens it, take `EmojiButton`.
 */
export function EmojiPicker({
  onSelect,
  label,
  locale,
  tone,
  defaultTone = 0,
  onToneChange,
  recent,
  defaultRecent = NONE,
  onRecentChange,
  autoFocus = false,
  ...look
}: EmojiPickerProps) {
  const words = useWords();
  const id = useId();
  const language = emojiLanguage(useLocale(locale));
  const { set, drawn, isFailed, retry } = useEmoji(language);
  const [query, setQuery] = useState('');
  const [ownTone, setOwnTone] = useState(defaultTone);
  const [ownRecent, setOwnRecent] = useState(defaultRecent);
  const [isToneOpen, setIsToneOpen] = useState(false);
  const [group, setGroup] = useState<string | undefined>(undefined);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  /** The one emoji the Tab key stops at. */
  const stopRef = useRef<HTMLElement | null>(null);
  const toneNow = tone ?? ownTone;
  const recentNow = recent ?? ownRecent;
  const isSearching = query.trim() !== '';

  const sections = useMemo((): EmojiSection[] => {
    if (set === undefined) return [];
    const shown = drawnOnly(set.all, drawn, set.probed);
    if (isSearching)
      return [{ id: 'found', title: words.emojiGroup('found'), items: searchEmoji(shown, query) }];
    return [
      { id: 'recent', title: words.emojiGroup('recent'), items: emojiOf(shown, recentNow) },
      ...EMOJI_GROUPS.map((own) => ({
        id: own,
        title: words.emojiGroup(own),
        items: shown.filter((item) => item.group === own),
      })),
    ].filter((section) => section.items.length > 0);
  }, [set, drawn, isSearching, query, recentNow, words]);
  const cells = useMemo(
    () =>
      set === undefined ? null : (
        <EmojiCells id={id} sections={sections} tone={toneNow} drawn={drawn} probed={set.probed} />
      ),
    [id, sections, toneNow, drawn, set],
  );
  const count = sections.reduce((sum, section) => sum + section.items.length, 0);

  const stopAt = (cell: HTMLElement | undefined): void => {
    if (stopRef.current !== null && stopRef.current !== cell) stopRef.current.tabIndex = -1;
    stopRef.current = cell ?? null;
    if (cell !== undefined) cell.tabIndex = 0;
  };
  // A framework may write the attribute again when it draws, and a search takes the emoji away
  useEffect(() => {
    const now = stopRef.current;
    stopAt(now?.isConnected === true ? now : cellsIn(bodyRef.current)[0]);
  });
  useEffect(() => {
    stopAt(cellsIn(bodyRef.current)[0]);
    if (bodyRef.current !== null) bodyRef.current.scrollTop = 0;
  }, [query]);
  useEffect(() => {
    if (autoFocus) rootRef.current?.querySelector('input')?.focus();
  }, [autoFocus]);

  const choose = (cell: HTMLElement): void => {
    const { emoji = '', plain = '' } = cell.dataset;
    stopAt(cell);
    const next = recentWith(recentNow, plain, RECENT);
    setOwnRecent(next);
    onRecentChange?.(next);
    onSelect(emoji, { emoji, plain, name: cell.getAttribute('aria-label') ?? '' });
  };
  const setTone = (next: EmojiTone): void => {
    setOwnTone(next);
    onToneChange?.(next);
    setIsToneOpen(false);
    rootRef.current?.querySelector<HTMLElement>('[data-tone]')?.focus();
  };
  const goTo = (section: string): void => {
    const body = bodyRef.current;
    const found = body?.querySelector<HTMLElement>(`[data-section="${section}"]`);
    if (body === null || found === null || found === undefined) return;
    body.scrollTop = found.offsetTop;
    stopAt(cellsIn(found)[0]);
    setGroup(section);
  };
  const onScroll = (): void => {
    const body = bodyRef.current;
    if (body === null) return;
    const passed = [...body.querySelectorAll<HTMLElement>('[data-section]')].findLast(
      (section) => section.offsetTop <= body.scrollTop + 1,
    );
    setGroup(passed?.dataset['section']);
  };
  const onCellKey = (e: ListKeyEvent & { target: unknown }): void => {
    const all = cellsIn(bodyRef.current);
    const at = e.target instanceof HTMLElement ? all.indexOf(e.target) : -1;
    if (at === -1 || !/^(?:Arrow|Home$|End$)/u.test(e.key)) return;
    const isRtl = getComputedStyle(all[at] ?? document.body).direction === 'rtl';
    const to = emojiMove(
      e.key,
      at,
      all.length,
      (i) => {
        const { left, top } = (all[i] ?? document.body).getBoundingClientRect();
        return { left, top };
      },
      isRtl,
    );
    takeKey(e);
    if (to !== undefined) {
      stopAt(all[to]);
      all[to]?.focus();
    } else if (e.key === 'ArrowUp') rootRef.current?.querySelector('input')?.focus();
  };
  const onSearchKey = (e: ListKeyEvent): void => {
    if (isComposing(e)) return;
    const first = cellsIn(bodyRef.current)[0];
    if (first === undefined) return;
    if (e.key === 'ArrowDown') (stopRef.current ?? first).focus();
    else if (e.key === 'Enter' && isSearching) choose(first);
    else return;
    takeKey(e);
  };

  const said = isFailed
    ? words.emojiFailed
    : set === undefined
      ? words.loading
      : isSearching
        ? words.found(count)
        : '';
  return (
    <div
      {...lookOf(s['picker'], look)}
      ref={rootRef}
      role="group"
      aria-label={label ?? words.emoji}
    >
      <div className={s['head']}>
        <TextField
          className={s['search']}
          type="search"
          aria-label={words.searchEmoji}
          placeholder={words.searchEmoji}
          autoComplete="off"
          enterKeyHint="search"
          before={<SearchIcon />}
          value={query}
          onInput={(e: FieldEvent) => setQuery(inputOf(e)?.value ?? '')}
          onKeyDown={onSearchKey}
        />
        <button
          type="button"
          className={cx(s['cell'], s['tone'])}
          style={{ fontFamily: EMOJI_FONT }}
          aria-label={`${words.skinTone}: ${words.skinToneOf(toneNow)}`}
          title={words.skinTone}
          aria-expanded={isToneOpen ? 'true' : 'false'}
          aria-controls={`${id}-tones`}
          data-tone=""
          onClick={() => setIsToneOpen(!isToneOpen)}
        >
          {handIn(toneNow)}
        </button>
      </div>
      <EmojiBar
        id={`${id}-tones`}
        tone={isToneOpen ? toneNow : undefined}
        onTone={setTone}
        found={isSearching && set !== undefined ? words.found(count) : undefined}
        sections={sections}
        active={group ?? sections[0]?.id}
        onGo={goTo}
      />
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- the buttons in it are pressed; this hears them all */}
      <div
        ref={bodyRef}
        className={s['body']}
        style={{ fontFamily: EMOJI_FONT }}
        aria-busy={set === undefined && !isFailed ? 'true' : undefined}
        onScroll={onScroll}
        onKeyDown={onCellKey}
        onClick={(e: { target: unknown }) => {
          const cell = e.target instanceof Element ? e.target.closest('[data-emoji]') : null;
          if (cell instanceof HTMLElement) choose(cell);
        }}
      >
        {cells}
        {isFailed ? (
          <div className={s['state']}>
            <span>{words.emojiFailed}</span>
            <Button size="s" onClick={retry}>
              {words.retry}
            </Button>
          </div>
        ) : null}
        {set === undefined && !isFailed ? (
          <div className={cx(s['state'], s['is-late'])}>
            <Spinner />
            <span>{words.loading}</span>
          </div>
        ) : null}
      </div>
      <VisuallyHidden status>{said}</VisuallyHidden>
    </div>
  );
}
