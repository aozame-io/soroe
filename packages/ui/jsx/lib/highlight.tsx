/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { partsOf } from './highlightParts';

import s from './marked.module.css';

export type HighlightProps = {
  /** The text, as plain text. */
  children: string;
  /** What was looked for: one word or several. Upper and lower case are the same. */
  query: string | readonly string[];
};

/** A text with the words that were searched for marked in it, as in a list of results. */
export function Highlight({ children, query }: HighlightProps) {
  return (
    <>
      {partsOf(children, query).map((part, i) =>
        part.hit ? (
          // oxlint-disable-next-line react/no-array-index-key -- the pieces of one text have no other name
          <mark key={i} className={s['mark']}>
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
