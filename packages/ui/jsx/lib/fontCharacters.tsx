/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon } from '#icons';
import { useEffect, useMemo, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Select, TextField } from '../field';
import { useWords } from './context';
import { CopyButton } from './copyButton';
import { DataList } from './data';
import { emojiMove } from './emojiKeys';
import { codeOf, drawnOf, findCharacters, groupCharacters, isSeen, scriptName } from './fontText';
import type { NotedCharacters } from './useFontComments';

import s from './fontViewer.module.css';

/** So many are drawn at a time: a Japanese font has twenty thousand. */
const PAGE = 240;

type FieldEvent = { currentTarget: unknown };
type Key = {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  currentTarget: unknown;
  target: unknown;
  preventDefault: () => void;
};

/** The arrows go from character to character: they are one stop of the Tab key. */
function onKeyDown(e: Key): void {
  if (e.altKey || e.ctrlKey || e.metaKey || !(e.currentTarget instanceof HTMLElement)) return;
  const cells = [...e.currentTarget.querySelectorAll('button')];
  const { target } = e;
  const at = target instanceof HTMLButtonElement ? cells.indexOf(target) : -1;
  if (at === -1) return;
  const spot = (i: number) => ({ left: cells[i]?.offsetLeft ?? 0, top: cells[i]?.offsetTop ?? 0 });
  const isRtl = getComputedStyle(e.currentTarget).direction === 'rtl';
  const to = emojiMove(e.key, at, cells.length, spot, isRtl);
  if (to === undefined) return;
  e.preventDefault();
  cells[at]?.setAttribute('tabindex', '-1');
  cells[to]?.setAttribute('tabindex', '0');
  cells[to]?.focus();
}

type Props = {
  family: string;
  characters: readonly number[];
  locale: string;
  noted: NotedCharacters | undefined;
};

/** Every character the font has, by its script, with the code of the chosen one to copy. */
export function FontCharacters({ family, characters, locale, noted }: Props) {
  const words = useWords();
  const groups = useMemo(() => groupCharacters(characters), [characters]);
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [chosen, setChosen] = useState(() => characters.find(isSeen));
  const cellsRef = useRef<HTMLDivElement>(null);
  const own = groups.find(({ id }) => id === group)?.characters ?? characters;
  const found = query.trim() === '' ? own : findCharacters(query, characters);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const shown = found.slice(page * PAGE, (page + 1) * PAGE);
  const stop = chosen !== undefined && shown.includes(chosen) ? chosen : shown[0];
  const nameOf = (id: string): string => {
    if (id === 'symbols') return words.fontSymbols;
    return id === 'other' ? words.fontOtherScripts : scriptName(id, locale);
  };
  const goTo = noted?.goTo;
  useEffect(() => {
    if (goTo === undefined) return;
    // Whatever was looked for would leave it out
    setGroup('all');
    setQuery('');
    setPage(Math.floor(Math.max(0, characters.indexOf(goTo.character)) / PAGE));
    setChosen(goTo.character);
  }, [goTo, characters]);
  const onChoose = noted?.onChoose;
  useEffect(() => {
    onChoose?.(chosen);
  }, [onChoose, chosen]);
  const wentRef = useRef<typeof goTo>(undefined);
  useEffect(() => {
    // Once it is drawn, on its page
    if (goTo === undefined || goTo === wentRef.current || chosen !== goTo.character) return;
    const cell = cellsRef.current?.querySelector('[aria-pressed="true"]');
    if (cell === null || cell === undefined) return;
    wentRef.current = goTo;
    cell.scrollIntoView({ block: 'nearest' });
  }, [goTo, chosen, page, group, query]);
  const turn = (by: 1 | -1): void => {
    const next = page + by;
    if (next < 0 || next >= pages) return;
    setPage(next);
    if (cellsRef.current !== null) cellsRef.current.scrollTop = 0;
  };
  return (
    <div className={s['characters']}>
      <div className={s['tools']}>
        {groups.length < 2 ? null : (
          <Select
            className={s['scripts']}
            aria-label={words.fontScript}
            value={group}
            disabled={query.trim() !== ''}
            onChange={(e: FieldEvent) => {
              if (e.currentTarget instanceof HTMLSelectElement) setGroup(e.currentTarget.value);
              setPage(0);
            }}
          >
            <option value="all">
              {words.fontAllScripts} ({characters.length.toLocaleString(locale)})
            </option>
            {groups.map(({ id, characters: { length } }) => (
              <option key={id} value={id}>
                {nameOf(id)} ({length.toLocaleString(locale)})
              </option>
            ))}
          </Select>
        )}
        <TextField
          className={s['find']}
          type="search"
          aria-label={words.fontFind}
          placeholder={words.fontFind}
          autoComplete="off"
          value={query}
          onInput={(e: FieldEvent) => {
            if (e.currentTarget instanceof HTMLInputElement) setQuery(e.currentTarget.value);
            setPage(0);
          }}
        />
        {pages === 1 ? null : (
          <span className={s['pages']}>
            <IconButton
              icon={<ChevronLeftIcon />}
              label={words.previousPage}
              aria-disabled={page === 0 ? 'true' : undefined}
              onClick={() => turn(-1)}
            />
            <span role="status">{words.fontPage(page + 1, pages)}</span>
            <IconButton
              icon={<ChevronRightIcon />}
              label={words.nextPage}
              aria-disabled={page === pages - 1 ? 'true' : undefined}
              onClick={() => turn(1)}
            />
          </span>
        )}
      </div>
      <div className={s['both']}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the keys come from the buttons in it, which have the focus */}
        <div
          ref={cellsRef}
          className={s['cells']}
          role="group"
          aria-label={words.fontCharacters}
          onKeyDown={onKeyDown}
        >
          {shown.map((character) => {
            const count = noted?.counts.get(character) ?? 0;
            const name = `${String.fromCodePoint(character)} ${codeOf(character)}`;
            return (
              <button
                key={character}
                type="button"
                className={cx(
                  s['cell'],
                  character === chosen && s['is-chosen'],
                  (count > 0 || character === noted?.drafted) && s['is-noted'],
                )}
                style={{ fontFamily: family }}
                tabIndex={character === stop ? 0 : -1}
                aria-pressed={character === chosen ? 'true' : 'false'}
                aria-label={count === 0 ? name : `${name}, ${words.commentCount(count)}`}
                onClick={() => setChosen(character)}
              >
                {drawnOf(character)}
              </button>
            );
          })}
          {shown.length === 0 ? <p className={s['none']}>{words.found(0)}</p> : null}
        </div>
        {chosen === undefined ? null : (
          <div className={s['chosen']}>
            <div className={s['big']} style={{ fontFamily: family }} aria-hidden="true">
              {drawnOf(chosen)}
            </div>
            <DataList
              items={[
                { name: words.fontCode, value: codeOf(chosen) },
                { name: 'HTML', value: `&#x${chosen.toString(16)};` },
                { name: 'CSS', value: `\\${chosen.toString(16)}` },
              ]}
            />
            <CopyButton key={chosen} text={String.fromCodePoint(chosen)} />
            {noted?.below(chosen)}
          </div>
        )}
      </div>
    </div>
  );
}
