/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useMemo, useRef } from '#jsx';
import { useLocale } from '#soroe-ui';

import { CodeBody, type CodePlace, type CodeViewerProps } from './codeBody';
import { drawNotes } from './drawNotes';
import { linesOf } from './lines';
import { sheetOf, type LineSpan } from './places';
import { useNotes, type Ground } from './useNotes';
import { wordsOf } from './words';

/** The lines as places for comments. A key is the number of a line. */
const groundOf = (plain: string, first: number, count: number): Ground<CodePlace> => {
  const sheet = sheetOf([{ first, text: plain }]);
  return {
    sheetOf: () => sheet,
    keyOf: (_, line) => (line >= first && line < first + count ? String(line) : undefined),
    placeOf: (key) => ({ line: Number(key) }),
    orderOf: Number,
  };
};
/** The viewer with comments on its lines. An app without comments never fetches this file. */
export function NotedCode(props: CodeViewerProps) {
  const { text, startLine = 1, comments } = props;
  const words = wordsOf(useLocale(undefined));
  const scrollRef = useRef<HTMLPreElement>(null);
  const ground = useMemo(() => {
    const lines = linesOf(text);
    return groundOf(lines.join('\n'), startLine, lines.length);
  }, [text, startLine]);
  const notes = useNotes(comments, scrollRef, ground);
  const label = (_: CodePlace, span: LineSpan): string => words.lines(...span);
  return <CodeBody {...props} notes={drawNotes({ comments, notes, words, label, scrollRef })} />;
}
