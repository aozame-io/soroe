/** Finds the name that is being written after an `@` in a field. */
import { matching, type ListItem } from '../listNav';

/** Longer than this it is a sentence, not a name. */
const LONGEST = 40;
/** Not in the middle of a word, as in the address of a mail. Japanese and Chinese write no space before it. */
const INSIDE_WORD = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Nd}._-]$/u;

export type Mention<T extends ListItem> = {
  /** Where the sign is. */
  from: number;
  /** Who may be meant, for what is written so far. */
  items: readonly T[];
};

/** Undefined where no name is being written, or nobody has such a one. */
export function mentionAt<T extends ListItem>(
  text: string,
  caret: number,
  people: readonly T[],
): Mention<T> | undefined {
  const before = text.slice(0, caret);
  const from = Math.max(before.lastIndexOf('@'), before.lastIndexOf('＠'));
  if (from === -1 || INSIDE_WORD.test(before.slice(0, from))) return undefined;
  const written = before.slice(from + 1);
  if (written.length > LONGEST || /^\s|\n/u.test(written)) return undefined;
  // A whole name with a space after it is done
  if (people.some(({ title }) => written.startsWith(`${title} `))) return undefined;
  const items = matching(people, written);
  return items.length === 0 ? undefined : { from, items };
}
