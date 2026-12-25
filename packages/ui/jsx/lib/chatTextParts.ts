/** Finds the addresses of pages and the names that are mentioned in the text of a message. */

export type TextPart =
  | { kind: 'text'; text: string }
  | { kind: 'link'; text: string }
  /** `text` has the sign in it, `name` does not. */
  | { kind: 'mention'; text: string; name: string };

/** Up to a space, a quotation mark or a sign of Japanese and Chinese, which take no space before them. */
const LINK = /https?:\/\/[^\s<>"「」『』【】（）、。，！？；：]+/giu;
/** Scripts that write a space between words: `@Ada` is not in `@Adam`, but `@葵` is in `@葵さん`. */
const SPACED = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Nd}_]$/u;
/** Of what comes right before: not the middle of a word, such as in an address of a mail. */
const isWord = (letter: string | undefined): boolean => letter !== undefined && SPACED.test(letter);

const count = (text: string, sign: string): number => text.split(sign).length - 1;

/** `(see https://example.com/a).`: the end of the sentence is not of the address, unless `(` is in it. */
function withoutEnd(link: string): string {
  let end = link;
  // oxlint-disable-next-line no-restricted-syntax -- each sign that goes can change whether the next one belongs to the address
  for (;;) {
    const last = end.at(-1) ?? '';
    const isOpen = last === ')' && count(end, '(') >= count(end, ')');
    if (!/[.,:;!?'*_~)\]}]/u.test(last) || isOpen) return end;
    end = end.slice(0, -1);
  }
}

/** The name that is mentioned at a sign, the longest one that fits. */
function nameAt(text: string, at: number, names: readonly string[]): string | undefined {
  if (isWord(text[at - 1])) return undefined;
  return names.find((name) => {
    if (name === '' || !text.startsWith(name, at + 1)) return false;
    const last = /.$/u.exec(name)?.[0];
    return !(isWord(last) && isWord(text[at + 1 + name.length]));
  });
}

/** The parts of a text in their order. Together they are the text again. */
export function textPartsOf(text: string, mentions: readonly string[] = []): TextPart[] {
  const parts: TextPart[] = [];
  const names = mentions.toSorted((a, b) => b.length - a.length);
  let from = 0;
  const add = (at: number, part: TextPart): void => {
    if (at > from) parts.push({ kind: 'text', text: text.slice(from, at) });
    parts.push(part);
    from = at + part.text.length;
  };
  const links = Array.from(text.matchAll(LINK), (found) => ({
    at: found.index,
    text: withoutEnd(found[0]),
  })).filter((link) => URL.canParse(link.text));
  const lookForNames = (end: number): void => {
    // oxlint-disable-next-line no-restricted-syntax -- a name that is found moves the place on by its length
    for (let at = from; at < end; at += 1) {
      const name = /[@＠]/u.test(text[at] ?? '') ? nameAt(text, at, names) : undefined;
      if (name === undefined || at + 1 + name.length > end) continue;
      add(at, { kind: 'mention', text: text.slice(at, at + 1 + name.length), name });
      at = from - 1;
    }
  };
  links.forEach((link) => {
    lookForNames(link.at);
    add(link.at, { kind: 'link', text: link.text });
  });
  lookForNames(text.length);
  if (from < text.length) parts.push({ kind: 'text', text: text.slice(from) });
  return parts;
}
