/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- a row has no name but its place in the diff */
import { useMemo, useRef, useState, type ReactNode } from '#jsx';
import { VisuallyHidden } from '#soroe-ui';

import { colorsOf, type Line } from './colors';
import { cx, styleOf } from './cx';
import { pairsOf } from './diffPairs';
import { piecesOf, runsOf, type Block, type FileDiff, type Row, type Side } from './diffRows';
import { PART } from './lines';
import { Pieces } from './pieces';
import { useLanguage } from './useColors';
import { useSeen } from './useSeen';
import type { CodeWords } from './words';

import c from './code.module.css';
import s from './diff.module.css';

/** A place in a diff: plain data, to keep with what the app says about a line. */
export type DiffPlace = {
  /** The text the line is in. A line that did not change is in both; its place is the one after. */
  side: Side;
  /** Its number there. */
  line: number;
  /** The name of the file, when the diff says it: a patch can hold several. */
  file?: string;
};

type Own = ((place: DiffPlace) => ReactNode) | undefined;
type Drawn = {
  isSplit: boolean;
  gutter: Own;
  file: string | undefined;
  words: CodeWords;
  colors: Readonly<Record<Side, ReadonlyMap<number, Line>>>;
};
/** What stands in one place: a line, or the two lines beside each other. */
type Slot = {
  before?: Row | undefined;
  after?: Row | undefined;
  /** The rows that begin a run of changes: before these a screen reader hears what the lines are. */
  firsts: readonly (Row | undefined)[];
};

const isSame = (row: Row): boolean => row.before !== undefined && row.after !== undefined;

/** Rows in the order they are drawn. In one column each has a place of its own. */
function slotsOf(rows: readonly Row[], isSplit: boolean): Slot[] {
  // oxlint-disable-next-line oxc/no-map-spread -- the arrays are new here: nothing is copied that somebody keeps
  return runsOf(rows).flatMap(({ same, removed, added }): Slot[] => {
    if (same !== undefined) return [{ before: same, after: same, firsts: [] }];
    const firsts = [removed[0], added[0]];
    if (isSplit)
      return pairsOf(removed, added).map(([before, after]) => ({
        before,
        after,
        firsts,
      }));
    return [
      ...removed.map((before) => ({ before, firsts })),
      ...added.map((after) => ({ after, firsts })),
    ];
  });
}

type CellProps = Drawn & { row: Row; side: Side; isFirst: boolean };

/** A line of one of the texts, with its numbers. */
function Cell({ row, side, isFirst, isSplit, gutter, file, words, colors }: CellProps) {
  const line = row[side] ?? 0;
  const isChange = !isSame(row);
  return (
    <span
      className={cx(s['cell'], isChange && s[side === 'before' ? 'is-removed' : 'is-added'])}
      data-side={side}
      data-line={line}
    >
      <span className={s['gutter']}>
        {gutter === undefined ? null : (
          <span className={c['own']}>
            {isSplit && side === 'before' && !isChange
              ? null
              : gutter({ side, line, ...(file === undefined ? {} : { file }) })}
          </span>
        )}
        {isSplit ? (
          <span className={c['number']} data-number={line} />
        ) : (
          <>
            <span className={c['number']} data-number={row.before ?? ''} />
            <span className={c['number']} data-number={row.after ?? ''} />
          </>
        )}
        <span className={s['sign']} />
      </span>
      <span className={c['text']}>
        {isFirst && isChange ? (
          <span className={s['said']}>
            <VisuallyHidden>{side === 'before' ? words.removed : words.added} </VisuallyHidden>
          </span>
        ) : null}
        <Pieces line={piecesOf(row, colors[side].get(line))} />
        {'\n'}
        {row.isEnd === true ? <span className={s['end']}>{words.noEnd}</span> : null}
      </span>
    </span>
  );
}

function Slots({ slots, ...drawn }: Drawn & { slots: readonly Slot[] }) {
  return (
    <>
      {slots.map(({ before, after, firsts }, at) => {
        if (drawn.isSplit)
          return (
            <span key={at} className={s['pair']}>
              {(['before', 'after'] as const).map((side) => {
                const row = side === 'before' ? before : after;
                return row === undefined ? (
                  <span key={side} className={s['none']} data-side={side} />
                ) : (
                  <Cell key={side} isFirst={firsts.includes(row)} {...{ row, side, ...drawn }} />
                );
              })}
            </span>
          );
        const row = after ?? before;
        const side = after === undefined ? 'before' : 'after';
        return row === undefined ? null : (
          <Cell key={at} isFirst={firsts.includes(row)} {...{ row, side, ...drawn }} />
        );
      })}
    </>
  );
}

/** A part that was never near the window: plain text, which the search of the browser finds. */
function Far({ slots, isSplit }: { slots: readonly Slot[]; isSplit: boolean }) {
  const textOf = (side: Side): string =>
    slots.map((slot) => `${slot[side]?.text ?? ''}\n`).join('');
  if (!isSplit)
    return <>{slots.map(({ before, after }) => `${(after ?? before)?.text ?? ''}\n`).join('')}</>;
  return (
    <span className={s['pair']}>
      <span className={s['far-side']}>{textOf('before')}</span>
      <span className={s['far-side']}>{textOf('after')}</span>
    </span>
  );
}

/** The colors of the lines of both texts, by their numbers. */
function useDiffColors(
  { scraps }: FileDiff,
  language: string | undefined,
): Readonly<Record<Side, ReadonlyMap<number, Line>>> {
  const ready = useLanguage(language);
  return useMemo(() => {
    const colors = { before: new Map<number, Line>(), after: new Map<number, Line>() };
    for (const { side, first, text } of scraps)
      for (const [at, line] of (colorsOf(text, ready) ?? []).entries())
        colors[side].set(first + at, line);
    return colors;
  }, [scraps, ready]);
}

/** So many lines are drawn at once. Of a longer diff, only the parts near the window are. */
const SHORT = 500;

type Part = { id: string; slots: readonly Slot[] };

/** The rows in parts, so that a long diff is drawn a part at a time. */
const partsOf = (rows: readonly Row[], block: number, isSplit: boolean): Part[] => {
  const slots = slotsOf(rows, isSplit);
  return Array.from({ length: Math.ceil(slots.length / PART) }, (_, at) => ({
    id: `${block}.${at}`,
    slots: slots.slice(at * PART, (at + 1) * PART),
  }));
};

export type DiffFileProps = Omit<Drawn, 'colors'> & {
  diff: FileDiff;
  language: string | undefined;
  isWrapped: boolean;
  /** Called after lines were opened: their button had the focus and is gone. */
  onUnfold: () => void;
};

/** The changes of one file. */
export function DiffFile(props: DiffFileProps) {
  const { diff, language, isWrapped, onUnfold, words, isSplit, gutter, file } = props;
  const [open, setOpen] = useState<ReadonlySet<Block>>(new Set());
  const bodyRef = useRef<HTMLElement>(null);
  const colors = useDiffColors(diff, language);
  const drawn = { isSplit, gutter, file, words, colors };
  const shown = useMemo(
    () =>
      diff.blocks.map((block, at) => ({
        block,
        parts:
          block.kind === 'gap' || (block.kind === 'fold' && !open.has(block))
            ? []
            : partsOf(block.rows, at, isSplit),
      })),
    [diff, open, isSplit],
  );
  const seen = useSeen(
    bodyRef,
    shown.flatMap(({ parts }) => parts.map(({ id }) => id)),
  );
  const isShort =
    shown.reduce(
      (sum, { parts }) => sum + parts.reduce((all, { slots }) => all + slots.length, 0),
      0,
    ) <= SHORT;
  const [longest, last] = useMemo(() => {
    let [length, line] = [0, 1];
    for (const block of diff.blocks)
      for (const row of block.kind === 'gap' ? [] : block.rows) {
        length = Math.max(length, row.text.length);
        line = Math.max(line, row.before ?? 0, row.after ?? 0);
      }
    return [length, line];
  }, [diff]);

  return (
    <code
      ref={bodyRef}
      dir="ltr"
      className={cx(
        c['body'],
        s['rows'],
        isSplit && s['is-split'],
        (isWrapped || isSplit) && c['is-wrapped'],
      )}
      style={styleOf({ '--digits': String(String(last).length), '--longest': String(longest) })}
      // Selecting in one of the two columns leaves the other one out of the copy
      onPointerDown={({ target }: { target: EventTarget | null }) => {
        const cell = target instanceof Element ? target.closest<HTMLElement>('[data-side]') : null;
        if (bodyRef.current !== null)
          bodyRef.current.dataset['selecting'] = cell?.dataset['side'] ?? '';
      }}
    >
      {shown.map(({ block, parts }, at) => {
        if (block.kind === 'gap')
          return (
            <span key={`${at}`} className={s['gap']}>
              {words.from(block.line)}
              {'\n'}
            </span>
          );
        if (parts.length === 0)
          return (
            <button
              key={`${at}`}
              type="button"
              className={s['fold']}
              onClick={() => {
                setOpen((before) => new Set([...before, block]));
                onUnfold();
              }}
            >
              <span className={s['fold-text']}>{words.unfold(block.rows.length)}</span>
            </button>
          );
        return parts.map(({ id, slots }) => {
          const isNear = isShort || seen.has(id);
          return (
            <span
              key={id}
              className={cx(c['part'], !isNear && c['is-far'], !isNear && s['is-far'])}
              data-part={id}
              style={styleOf({ '--lines': String(slots.length) })}
            >
              {isNear ? <Slots {...{ slots, ...drawn }} /> : <Far {...{ slots, isSplit }} />}
            </span>
          );
        });
      })}
    </code>
  );
}
