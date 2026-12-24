/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/* oxlint-disable react/no-array-index-key -- a patch can name the same file twice */
import { useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';
import { SegmentedControl, ToggleButton, useLocale, VisuallyHidden } from '#soroe-ui';

import { CodeViewer } from './codeViewer';
import { cx } from './cx';
import { DiffFile, type DiffPlace } from './diffFile';
import { diffOf, patchOf, type FileDiff } from './diffRows';
import { languageOf } from './languages';
import { wordsOf, type CodeWords } from './words';

import c from './code.module.css';
import s from './diff.module.css';

export type { DiffPlace } from './diffFile';
/** In one column, or the two texts beside each other. */
export type DiffView = 'unified' | 'split';

export type DiffViewerProps = {
  /** The text before the change. */
  before?: string | undefined;
  /** The text after it. */
  after?: string | undefined;
  /** In place of the two texts: what `git diff` or `diff -u` wrote, of one file or of several. */
  patch?: string | undefined;
  /** The name of the file, shown over the changes. It tells the language. A patch says the names itself. */
  name?: string | undefined;
  /** The language, when no name tells it: `tsx`, `python`. */
  language?: string | undefined;
  /** What the changes are, for screen readers, when `name` does not say it. */
  label?: string;
  /** One column (`unified`), or before and after side by side (`split`). The user can change it. In a narrow place it is always one column. */
  defaultView?: DiffView;
  /** So many lines that did not change stay around each change. The others wait behind a button. `Infinity` shows all. */
  context?: number;
  /** Breaks long lines at the edge from the start, in one column. Side by side they always break. */
  defaultWrap?: boolean;
  /** `false` leaves out the bar with the name, the counts and the buttons. */
  bar?: boolean;
  /** More buttons for the bar. */
  actions?: ReactNode;
  /** Something of yours before the numbers of a line, such as a mark or a small button. */
  gutter?: ((place: DiffPlace) => ReactNode) | undefined;
  /** As high as the box it is in, and scrolls inside. Else it is as high as the changes. */
  fill?: boolean;
  className?: string | undefined;
};

/** Two columns narrower than this hold too few words each. */
const NARROW = 640;

/** Whether the element is too narrow for two columns. No until it is measured. */
function useNarrow(ref: { readonly current: HTMLElement | null }): boolean {
  const [isNarrow, setIsNarrow] = useState(false);
  useEffect(() => {
    if (ref.current === null || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(([entry]) => {
      if (entry !== undefined && entry.contentRect.width > 0)
        setIsNarrow(entry.contentRect.width < NARROW);
    });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref]);
  return isNarrow;
}

type CountsProps = { added: number; removed: number; words: CodeWords };

function Counts({ added, removed, words }: CountsProps) {
  return (
    <span className={s['counts']}>
      <span aria-hidden="true" className={s['added']}>{`+${added}`}</span>
      <span aria-hidden="true" className={s['removed']}>{`−${removed}`}</span>
      <VisuallyHidden>{words.counts(added, removed)}</VisuallyHidden>
    </span>
  );
}

function Name({ diff, words }: { diff: FileDiff; words: CodeWords }) {
  return (
    <span className={c['name']}>
      {diff.was === undefined ? null : `${diff.was} → `}
      {diff.name ?? words.diff}
      {diff.state === undefined ? null : ` (${words[diff.state]})`}
    </span>
  );
}

/** The changes of files that were read already. */
function Diffs(props: DiffViewerProps & { diffs: readonly FileDiff[] }) {
  const { diffs, name, language, defaultView = 'unified', defaultWrap = false, gutter } = props;
  const { bar = true, actions, fill = false, className } = props;
  const words = wordsOf(useLocale(undefined));
  const [view, setView] = useState<DiffView>(defaultView);
  const [isWrapped, setIsWrapped] = useState(defaultWrap);
  const viewerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNarrow = useNarrow(viewerRef);
  const isSplit = view === 'split' && !isNarrow;
  const [only] = diffs;
  const isOne = diffs.length === 1 && only !== undefined;
  const total = (key: 'added' | 'removed'): number =>
    diffs.reduce((sum, diff) => sum + diff[key], 0);
  const title = name ?? (isOne ? only.name : undefined);
  return (
    <div ref={viewerRef} className={cx(c['viewer'], fill && c['is-filling'], className)}>
      {bar ? (
        <div className={c['bar']}>
          {isOne && only.name !== undefined ? (
            <Name diff={only} words={words} />
          ) : (
            <span className={c['name']}>
              {name ?? (diffs.length > 1 ? words.files(diffs.length) : words.diff)}
            </span>
          )}
          <Counts added={total('added')} removed={total('removed')} words={words} />
          {actions}
          {isSplit ? null : (
            <ToggleButton quiet size="s" pressed={isWrapped} onChange={setIsWrapped}>
              {words.wrap}
            </ToggleButton>
          )}
          {isNarrow ? null : (
            <SegmentedControl
              size="s"
              label={words.view}
              selected={view}
              onSelect={setView}
              items={[
                { id: 'unified', title: words.unified },
                { id: 'split', title: words.split },
              ]}
            />
          )}
        </div>
      ) : null}
      <div
        ref={scrollRef}
        className={cx(c['scroll'], s['scroll'])}
        role="group"
        aria-label={props.label ?? title ?? words.diff}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- はみ出した行を、キーボードでスクロールできるように
        tabIndex={0}
      >
        {diffs.length === 0 ? <p className={s['note']}>{words.same}</p> : null}
        {diffs.map((diff, at) => (
          <div key={`${at}`} className={s['file']}>
            {isOne ? null : (
              <div className={s['head']}>
                <Name diff={diff} words={words} />
                {diff.note === undefined ? (
                  <Counts added={diff.added} removed={diff.removed} words={words} />
                ) : null}
              </div>
            )}
            {diff.note === undefined ? (
              <DiffFile
                {...{ diff, words, isSplit, isWrapped, gutter }}
                file={diff.name ?? name}
                language={languageOf(language) ?? languageOf(diff.name ?? name)}
                onUnfold={() => scrollRef.current?.focus({ preventScroll: true })}
              />
            ) : (
              <p className={s['note']}>{words[diff.note]}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * What changed between two texts, or what a patch says: in one column or side by side, in the colors
 * of the language, with the changed words marked. Lines that did not change wait behind a button.
 */
export function DiffViewer(props: DiffViewerProps) {
  const { before = '', after = '', patch, context = 3, name, label, fill = false } = props;
  const diffs = useMemo(
    () => (patch === undefined ? [diffOf(before, after, context)] : patchOf(patch)),
    [before, after, patch, context],
  );
  if (diffs !== undefined) return <Diffs {...props} diffs={diffs} />;
  // Not a patch, or one that was cut off: the text is shown as it is
  return (
    <CodeViewer
      {...{ text: patch ?? '', name, fill, className: props.className }}
      {...(label === undefined ? {} : { label })}
      language="diff"
    />
  );
}
