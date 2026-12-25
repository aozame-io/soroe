/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- a row has no name but its place in the diff */
import { useMemo, useRef, useState, type ReactNode } from '#jsx';
import { VisuallyHidden } from '#soroe-ui';

import { colorsOf, type Line } from './colors';
import { cx, styleOf } from './cx';
import { keyOfRow, type DiffPlace } from './diffKeys';
import { piecesOf, type Block, type FileDiff, type Row, type Side } from './diffRows';
import { hasAny, hasSlot, isSame, partsOf, type Slot } from './diffSlots';
import type { DrawnNotes } from './drawnNotes';
import { Pieces } from './pieces';
import { useLanguage } from './useColors';
import { useSeen } from './useSeen';
import type { CodeWords } from './words';

import c from './code.module.css';
import s from './diff.module.css';

type Own = ((place: DiffPlace) => ReactNode) | undefined;
type Drawn = {
  isSplit: boolean;
  gutter: Own;
  file: string | undefined;
  /** The how manieth file of the diff it is: with it a line has its key. */
  at: number;
  /** Left out where the app has no comments. */
  notes: DrawnNotes<HTMLDivElement> | undefined;
  words: CodeWords;
  colors: Readonly<Record<Side, ReadonlyMap<number, Line>>>;
};
type CellProps = Drawn & { row: Row; side: Side; isFirst: boolean };

/** A line of one of the texts, with its numbers. */
function Cell(props: CellProps) {
  const { row, side, isFirst, isSplit, gutter, file, at, notes, words, colors } = props;
  const line = row[side] ?? 0;
  const isChange = !isSame(row);
  /** The left one of two that are the same: the marks are at the other. */
  const isTwin = isSplit && side === 'before' && !isChange;
  const key = keyOfRow(at, row);
  return (
    <span
      className={cx(
        s['cell'],
        isChange && s[side === 'before' ? 'is-removed' : 'is-added'],
        notes?.isActive(key) === true && s['is-chosen'],
      )}
      data-side={side}
      data-line={line}
      data-at={notes === undefined || isTwin ? undefined : key}
      data-twin={notes !== undefined && isTwin ? key : undefined}
    >
      <span className={s['gutter']}>
        {notes?.pins(isTwin ? undefined : key)}
        {gutter === undefined ? null : (
          <span className={c['own']}>
            {isTwin ? null : gutter({ side, line, ...(file === undefined ? {} : { file }) })}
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
      {slots.map(({ before, after, firsts }, place) => {
        if (drawn.isSplit)
          return (
            <span key={place} className={s['pair']}>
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
          <Cell key={place} isFirst={firsts.includes(row)} {...{ row, side, ...drawn }} />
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
    scraps.forEach(({ side, first, text }) => {
      (colorsOf(text, ready) ?? []).forEach((line, at) => {
        colors[side].set(first + at, line);
      });
    });
    return colors;
  }, [scraps, ready]);
}

/** So many lines are drawn at once. Of a longer diff, only the parts near the window are. */
const SHORT = 500;

const NONE: ReadonlySet<string> = new Set();
export type DiffFileProps = Omit<Drawn, 'colors'> & {
  diff: FileDiff;
  language: string | undefined;
  isWrapped: boolean;
  /** Called after lines were opened: their button had the focus and is gone. */
  onUnfold: () => void;
};

/** The changes of one file. */
export function DiffFile(props: DiffFileProps) {
  const { diff, language, isWrapped, onUnfold, words, isSplit, gutter, file, at, notes } = props;
  const [open, setOpen] = useState<ReadonlySet<Block>>(new Set());
  const bodyRef = useRef<HTMLElement>(null);
  const colors = useDiffColors(diff, language);
  const drawn = { isSplit, gutter, file, at, notes, words, colors };
  const wanted = notes?.wanted ?? NONE;
  /** Folds with a comment in them are open, or nobody would see it. */
  const noted = useMemo(
    () =>
      new Set(
        wanted.size === 0
          ? []
          : diff.blocks.filter((block) => block.kind === 'fold' && hasAny(block.rows, at, wanted)),
      ),
    [diff, at, wanted],
  );
  const shown = useMemo(
    () =>
      diff.blocks.map((block, index) => ({
        block,
        parts:
          block.kind === 'gap' || (block.kind === 'fold' && !open.has(block) && !noted.has(block))
            ? []
            : partsOf(block.rows, index, isSplit),
      })),
    [diff, open, noted, isSplit],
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
    diff.blocks.forEach((block) => {
      (block.kind === 'gap' ? [] : block.rows).forEach((row) => {
        length = Math.max(length, row.text.length);
        line = Math.max(line, row.before ?? 0, row.after ?? 0);
      });
    });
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
      {shown.map(({ block, parts }, index) => {
        if (block.kind === 'gap')
          return (
            <span key={`${index}`} className={s['gap']}>
              {words.from(block.line)}
              {'\n'}
            </span>
          );
        if (parts.length === 0)
          return (
            <button
              key={`${index}`}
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
          const isNear =
            isShort ||
            seen.has(id) ||
            (wanted.size > 0 && slots.some((slot) => hasSlot(slot, at, wanted)));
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
