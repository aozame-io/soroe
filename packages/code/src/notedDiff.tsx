/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useRef } from '#jsx';
import { useLocale } from '#soroe-ui';

import { DiffBody, type DiffBodyProps } from './diffBody';
import { diffGround } from './diffGround';
import type { DiffPlace } from './diffKeys';
import { drawNotes } from './drawNotes';
import type { LineSpan } from './places';
import { useNotes } from './useNotes';
import { wordsOf } from './words';

/** The changes with comments on their lines. An app without comments never fetches this file. */
export function NotedDiff(props: DiffBodyProps) {
  const { diffs, name, comments } = props;
  const words = wordsOf(useLocale(undefined));
  const scrollRef = useRef<HTMLDivElement>(null);
  const ground = useMemo(() => diffGround(diffs, name), [diffs, name]);
  const notes = useNotes(comments, scrollRef, ground);
  const label = ({ side, file }: DiffPlace, span: LineSpan): string => {
    const lines = words[side === 'before' ? 'linesBefore' : 'lines'](...span);
    return diffs.length === 1 || file === undefined ? lines : `${file}, ${lines}`;
  };
  return <DiffBody {...props} notes={drawNotes({ comments, notes, words, label, scrollRef })} />;
}
