/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useWords } from './context';
import type { JsonMistake as Mistake } from './json';
import { LoadError } from './loadParts';

import s from './jsonViewer.module.css';

/** So many lines in front of the mistake, and so many letters around it on its line. */
const LINES = 2;
const AROUND = 60;

/** Where a text stops being JSON, with the lines before it and a sign below the place. */
export function JsonMistake({ text, mistake }: { text: string; mistake: Mistake }) {
  const words = useWords();
  const { line, column } = mistake;
  const lines = text.split(/\r\n?|\n/u).slice(Math.max(0, line - 1 - LINES), line);
  const from = Math.max(0, column - 1 - AROUND);
  const cut = lines.map((one) => one.slice(from, from + 2 * AROUND).replaceAll('\t', ' '));
  return (
    <div className={s['mistake']}>
      <LoadError>{words.notJson(line, column)}</LoadError>
      <pre
        className={s['code']}
        dir="ltr"
        role="group"
        aria-label={words.notJson(line, column)}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 横に長い行を、キーボードでスクロールできるように
        tabIndex={0}
      >
        {[...cut, `${' '.repeat(Math.max(0, column - 1 - from))}^`].join('\n')}
      </pre>
    </div>
  );
}
