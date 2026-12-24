/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronDownIcon, ChevronUpIcon } from '#icons';
import { useEffect, useMemo, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { isComposing, takeKey, type ListKeyEvent } from '../listNav';
import { Tree } from '../tree';
import { useWords } from './context';
import { CopyButton } from './copyButton';
import { wordsIn } from './foldText';
import { inputOf, type FieldEvent } from './input';
import { readJson } from './json';
import {
  aroundOf,
  copiedText,
  itemWith,
  jsonHits,
  jsonItems,
  openedTo,
  type JsonItem,
} from './jsonItems';
import { JsonMistake } from './jsonMistake';
import { jsonRow } from './jsonRow';
import { LoadLine } from './loadParts';
import { loadState, type LoadProps } from './loadState';
import { NoText } from './noText';
import { SearchField } from './textFields';
import { ValueBar } from './valueBar';

import s from './jsonViewer.module.css';
import v from './textViewer.module.css';

export type JsonViewerProps = LoadProps & {
  /**
   * What is in the file: its text, not its address. Several values on a line each (JSON Lines) are
   * fine too. For a value of your program give `JSON.stringify(value)`.
   */
  text: string;
  /** What the file is, in a few words: the name of the tree for screen readers. */
  label: string;
  /** How many levels are open at first, else 1. */
  open?: number | undefined;
  /** `false` takes away the field that searches keys and values. */
  search?: boolean | undefined;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

/** Rows that `Open all` shows at the most, and values that a search finds: more help nobody. */
const MOST_ROWS = 5000;
const MOST_HITS = 10_000;

/** What was done with one file. Another one starts anew. */
type View = {
  items: readonly JsonItem[];
  expanded: readonly string[];
  selected: string | undefined;
  query: string;
  hits: readonly string[];
  /** Which of the hits is shown. */
  hit: number;
};

/**
 * Shows JSON as a tree that opens and closes. Numbers, the order of the keys and keys that are there
 * twice show as they are written. The chosen value shows whole below, with the way to it, and both can
 * be copied. Where the text is not JSON, it says in which line. Large files are fine: a list of more
 * than 100 values comes in groups.
 */
export function JsonViewer(props: JsonViewerProps) {
  const { text, label, open = 1, search = true, className } = props;
  const words = useWords();
  const state = loadState(words, props);
  const { root, mistake } = useMemo(() => readJson(text), [text]);
  const items = useMemo(() => (root === undefined ? [] : jsonItems(root)), [root]);
  const [own, setOwn] = useState<View | undefined>(undefined);
  const fresh = useMemo<View>(() => {
    const expanded = openedTo(items, open, MOST_ROWS);
    return { items, expanded, selected: undefined, query: '', hits: [], hit: 0 };
  }, [items, open]);
  const view = own?.items === items ? own : fresh;
  const change = (to: Partial<View>): void => setOwn({ ...view, ...to });
  const { selected, query, hits, hit } = view;
  const looked = useMemo(() => wordsIn(query), [query]);
  const row = useMemo(() => jsonRow(text, words, looked), [text, words, looked]);

  const boxRef = useRef<HTMLDivElement>(null);
  /** The value a search went to. It comes into sight once it is drawn. */
  const wantedRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const [box, id] = [boxRef.current, wantedRef.current];
    if (box === null || id === undefined) return;
    wantedRef.current = undefined;
    const [seen, at] = [
      box.getBoundingClientRect(),
      box.querySelector(`[data-item="${CSS.escape(id)}"]`)?.getBoundingClientRect(),
    ];
    if (at !== undefined && (at.top < seen.top || at.bottom > seen.bottom))
      box.scrollTop += at.top - seen.top - seen.height / 3;
  });

  if (state.said !== null && text === '') return <NoText {...props} state={state} />;
  if (text.trim() === '') return <NoText className={className} state={state} />;
  /** Shows one of the hits. Behind the last comes the first. */
  const showHit = (all: readonly string[], to: number, more: Partial<View> = {}): void => {
    const next = all.length === 0 ? 0 : (to + all.length) % all.length;
    const found = all[next];
    const around = root === undefined || found === undefined ? [] : aroundOf(root, found);
    wantedRef.current = found;
    change({
      ...more,
      hit: next,
      selected: found ?? selected,
      expanded: [...new Set([...view.expanded, ...around])],
    });
  };
  const look = (typed: string): void => {
    const all = root === undefined ? [] : jsonHits(text, root, wordsIn(typed), MOST_HITS);
    showHit(all, 0, { query: typed, hits: all });
  };
  const chosen = itemWith(items, selected);
  const node = chosen === undefined ? root : chosen.node;
  const path = chosen?.path ?? '$';
  const inside = node?.entries?.length;
  return (
    <div className={cx(v['viewer'], className)} aria-busy={state.busy}>
      {root === undefined ? null : (
        <div className={v['bar']}>
          {search ? (
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 中の欄の Enter を、ここで受ける
            <span
              className={v['find']}
              role="search"
              onKeyDown={(e: ListKeyEvent) => {
                if (e.key !== 'Enter' || isComposing(e) || hits.length === 0) return;
                showHit(hits, hit + (e.shiftKey ? -1 : 1));
                takeKey(e);
              }}
            >
              <SearchField
                aria-label={words.searchIn(label)}
                size="s"
                className={v['search']}
                value={query}
                onInput={(e: FieldEvent) => look(inputOf(e)?.value ?? '')}
              />
            </span>
          ) : null}
          {looked.length === 0 ? null : (
            <span className={v['hits']}>
              <IconButton
                icon={<ChevronUpIcon />}
                label={words.previousHit}
                disabled={hits.length < 2}
                onClick={() => showHit(hits, hit - 1)}
              />
              <IconButton
                icon={<ChevronDownIcon />}
                label={words.nextHit}
                disabled={hits.length < 2}
                onClick={() => showHit(hits, hit + 1)}
              />
            </span>
          )}
          <span className={v['count']} role="status">
            {state.said ??
              (looked.length === 0
                ? null
                : hits.length === 0
                  ? words.found(0)
                  : words.outOf(hit + 1, hits.length))}
          </span>
          <span className={v['end']}>
            <Button
              quiet
              size="s"
              onClick={() => change({ expanded: openedTo(items, Infinity, MOST_ROWS) })}
            >
              {words.openAll}
            </Button>
            <Button quiet size="s" onClick={() => change({ expanded: [] })}>
              {words.closeAll}
            </Button>
          </span>
        </div>
      )}
      <LoadLine state={state} onRetry={props.onRetry} />
      {mistake === undefined ? (
        <div ref={boxRef} className={s['tree']}>
          <Tree
            label={label}
            items={items}
            expanded={view.expanded}
            onExpand={(expanded, id) => change({ expanded, selected: id })}
            selected={selected}
            onSelect={(id) => change({ selected: id })}
          >
            {row}
          </Tree>
        </div>
      ) : (
        <JsonMistake text={text} mistake={mistake} />
      )}
      {node === undefined ? null : (
        <ValueBar
          name={path}
          text={
            inside === undefined
              ? copiedText(text, node)
              : node.kind === 'object'
                ? words.jsonKeys(inside)
                : words.jsonValues(inside)
          }
        >
          <CopyButton label={words.copyPath} text={path} />
          <CopyButton text={() => copiedText(text, node)} />
        </ValueBar>
      )}
    </div>
  );
}
