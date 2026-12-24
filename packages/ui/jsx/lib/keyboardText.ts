/**
 * What a key of the on-screen keyboard does to a text, apart from any field: which part of the text
 * is replaced by what. `start` and `end` are the selection, or twice the caret.
 */

export type TextEdit = { start: number; end: number; text: string };

/** The last character as a reader sees it: a letter with its marks, an emoji of several parts. */
export function lastCharacter(text: string): string {
  // No more than the end is looked at, so that a long text costs nothing at each key
  const tail = text.slice(-32);
  if (typeof Intl.Segmenter === 'function') {
    const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(tail)];
    return parts.at(-1)?.segment ?? '';
  }
  return /.$/su.exec(tail)?.[0] ?? '';
}

/** The text after the edit, and where the caret then is: right behind what was put in. */
export function edited(value: string, { start, end, text }: TextEdit): [string, number] {
  return [value.slice(0, start) + text + value.slice(end), start + text.length];
}

/** Takes away what is selected, or the character before the caret. Undefined where there is nothing to take. */
export function deleting(value: string, start: number, end: number): TextEdit | undefined {
  if (start !== end) return { start, end, text: '' };
  const before = lastCharacter(value.slice(0, start));
  return before === '' ? undefined : { start: start - before.length, end: start, text: '' };
}

/**
 * Changes the character before the caret to what `change` has for it: か to が. Undefined where
 * something is selected, or the character is not one that changes.
 */
export function changing(
  value: string,
  start: number,
  end: number,
  change: Readonly<Record<string, string>>,
): TextEdit | undefined {
  if (start !== end) return undefined;
  const before = lastCharacter(value.slice(0, start));
  const text = before === '' || !Object.hasOwn(change, before) ? undefined : change[before];
  return text === undefined ? undefined : { start: start - before.length, end: start, text };
}
