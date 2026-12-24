/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { textPartsOf } from './chatTextParts';

import s from './chatText.module.css';

const NONE: readonly string[] = [];

export type ChatTextProps = {
  /** What was written, as plain text. */
  children: string;
  /** The names that can be mentioned: `['Ada Lovelace', 'everyone']`. `@Ada Lovelace` then stands out. */
  mentions?: readonly string[];
  /** Those of them that mean the person at the screen, which stand out more. */
  me?: readonly string[];
};

/**
 * The plain text of a message, in a `ChatMessage`: addresses of pages become links that open a new
 * tab, and `@` with a name stands out. For headings, lists and code, draw Markdown in its place.
 */
export function ChatText({ children, mentions = NONE, me = NONE }: ChatTextProps) {
  return (
    <>
      {textPartsOf(children, [...mentions, ...me]).map((part, i) => {
        if (part.kind === 'text') return part.text;
        if (part.kind === 'link') {
          return (
            // oxlint-disable-next-line react/no-array-index-key -- the parts have no other name
            <a key={i} className={s['link']} href={part.text} target="_blank" rel="noreferrer">
              {part.text}
            </a>
          );
        }
        return (
          // oxlint-disable-next-line react/no-array-index-key -- the parts have no other name
          <span key={i} className={cx(s['mention'], me.includes(part.name) && s['is-me'])}>
            {part.text}
          </span>
        );
      })}
    </>
  );
}
