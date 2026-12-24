/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- a line has no name but its place in the text */
import { useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';
import { CopyButton, ToggleButton, useLocale, type Comments } from '#soroe-ui';

import type { Line } from './colors';
import { cx, styleOf } from './cx';
import type { DrawnNotes } from './drawnNotes';
import { LANGUAGES, languageOf } from './languages';
import { isIn, linesOf, longestOf, PART, type LineRange } from './lines';
import { Pieces } from './pieces';
import type { LinePlace } from './places';
import { useColors } from './useColors';
import { useSeen } from './useSeen';
import { wordsOf } from './words';

import s from './code.module.css';

/** A place in a code viewer: plain data, to keep with what the app says about a line. */
export type CodePlace = LinePlace;

export type CodeViewerProps = {
  /** The code. */
  text: string;
  /** The name of the file, shown over it. It tells the language, and what the code is to a screen reader. */
  name?: string | undefined;
  /** The language, when no `name` tells it: `tsx`, `python`. Without either the text has one color. */
  language?: string | undefined;
  /** What the code is, for screen readers, when `name` does not say it. */
  label?: string;
  /** `false` leaves the numbers out, as for a few lines in a chat. */
  lineNumbers?: boolean;
  /** The number of the first line, for a piece from the middle of a file. */
  startLine?: number;
  /** Lines to point out: `[3, [8, 12]]`. */
  marked?: readonly LineRange[];
  /** Scrolls to this line, and to another one when it changes. */
  line?: number | undefined;
  /** Breaks long lines at the edge from the start. The user can change it with the button. */
  defaultWrap?: boolean;
  /** `false` leaves out the bar with the name and the buttons. */
  bar?: boolean;
  /** More buttons for the bar. */
  actions?: ReactNode;
  /** Something of yours before the number of a line, such as a mark or a small button. */
  gutter?: ((place: CodePlace) => ReactNode) | undefined;
  /** Comments on lines, which the app keeps: the threads, and what to do with a new one, a reply and the rest. */
  comments?: Comments<CodePlace> | undefined;
  /** As high as the box it is in, and scrolls inside. Else it is as high as the code. */
  fill?: boolean;
  className?: string | undefined;
};

type Drawn = DrawnNotes<HTMLPreElement>;
type PartProps = Pick<CodeViewerProps, 'gutter'> & {
  lines: readonly string[];
  colors: readonly Line[] | undefined;
  /** The number of its first line. */
  first: number;
  numbers: boolean;
  marked: readonly LineRange[];
  /** Left out where the app has no comments. */
  notes: Drawn | undefined;
};

/** Some lines, each in its row. The end of a line is in its text, so that a copy has it. */
function Rows({ lines, colors, first, numbers, marked, gutter, notes }: PartProps) {
  return (
    <>
      {lines.map((text, at) => {
        const line = first + at;
        const key = String(line);
        const isMarked = isIn(line, marked) || notes?.isActive(key) === true;
        return (
          <span
            key={at}
            className={cx(s['line'], isMarked && s['is-marked'])}
            data-line={line}
            data-at={notes === undefined ? undefined : key}
          >
            {!numbers && gutter === undefined && notes === undefined ? null : (
              <span className={s['gutter']}>
                {notes?.pins(key)}
                {gutter === undefined ? null : <span className={s['own']}>{gutter({ line })}</span>}
                {numbers ? <span className={s['number']} data-number={line} /> : null}
              </span>
            )}
            <span className={s['text']}>
              <Pieces line={colors?.[at] ?? [{ text }]} />
              {'\n'}
            </span>
          </span>
        );
      })}
    </>
  );
}

/** The viewer. `notes` ties the comments to it (`./notedCode.tsx`). */
export function CodeBody(props: CodeViewerProps & { notes?: Drawn | undefined }) {
  const { text, name, lineNumbers = true, startLine = 1, marked = [], line, gutter } = props;
  const { defaultWrap = false, bar = true, actions, fill = false, className, notes } = props;
  const words = wordsOf(useLocale(undefined));
  const language = languageOf(props.language) ?? languageOf(name);
  const lines = useMemo(() => linesOf(text), [text]);
  const plain = useMemo(() => lines.join('\n'), [lines]);
  const colors = useColors(plain, language);
  const longest = useMemo(() => longestOf(lines), [lines]);
  const [isWrapped, setIsWrapped] = useState(defaultWrap);
  const bodyRef = useRef<HTMLElement>(null);
  const count = Math.ceil(lines.length / PART);
  const seen = useSeen(
    bodyRef,
    Array.from({ length: count }, (_, part) => String(part)),
  );
  const wanted = new Set(
    Array.from(notes?.wanted ?? [], (key) => Math.floor((Number(key) - startLine) / PART)),
  );
  const target = line === undefined ? -1 : Math.floor((line - startLine) / PART);

  useEffect(() => {
    if (line === undefined) return;
    bodyRef.current
      ?.querySelector(`[data-line="${String(line)}"]`)
      ?.scrollIntoView({ block: 'center' });
  }, [line]);

  const digits = String(startLine + lines.length - 1).length;
  const title = name ?? (language === undefined ? undefined : LANGUAGES[language]?.title);
  const scroller = (
    <pre
      ref={notes?.scrollRef ?? null}
      className={s['scroll']}
      role="group"
      aria-label={props.label ?? title ?? words.code}
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- はみ出したコードを、キーボードでスクロールできるように
      tabIndex={0}
    >
      <code
        ref={bodyRef}
        dir="ltr"
        className={cx(s['body'], isWrapped && s['is-wrapped'])}
        style={styleOf({ '--digits': String(digits), '--longest': String(longest) })}
      >
        {Array.from({ length: count }, (_, part) => {
          const from = part * PART;
          const own = lines.slice(from, from + PART);
          const isNear = seen.has(String(part)) || part === target || wanted.has(part);
          return (
            <span
              key={part}
              className={cx(
                s['part'],
                !isNear && s['is-far'],
                !isNear && lineNumbers && s['is-numbered'],
              )}
              data-part={part}
              style={styleOf({ '--lines': String(own.length) })}
            >
              {isNear ? (
                <Rows
                  lines={own}
                  colors={colors?.slice(from, from + PART)}
                  first={startLine + from}
                  numbers={lineNumbers}
                  {...{ marked, gutter, notes }}
                />
              ) : (
                `${own.join('\n')}\n`
              )}
            </span>
          );
        })}
      </code>
    </pre>
  );
  return (
    <div className={cx(s['viewer'], fill && s['is-filling'], className)}>
      {bar ? (
        <div className={s['bar']}>
          <span className={s['name']}>{title ?? words.code}</span>
          {actions}
          {notes?.toggle}
          <ToggleButton quiet size="s" pressed={isWrapped} onChange={setIsWrapped}>
            {words.wrap}
          </ToggleButton>
          <CopyButton text={text} />
        </div>
      ) : null}
      {notes === undefined ? scroller : notes.around(scroller)}
    </div>
  );
}
