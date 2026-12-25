/** A piece of a text, and whether it is one of the words that were looked for. */
export type Part = { text: string; hit: boolean };

const escaped = (word: string): string => word.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

/**
 * A text cut where the words are found, whatever their case. The pieces put together are the text
 * again. Of two words at the same place the longer one counts, and an empty word finds nothing.
 */
export function partsOf(text: string, query: string | readonly string[]): Part[] {
  const words = (typeof query === 'string' ? [query] : [...query])
    .filter((word) => word !== '')
    .toSorted((a, b) => b.length - a.length);
  if (words.length === 0 || text === '') return text === '' ? [] : [{ text, hit: false }];
  const found = new RegExp(words.map(escaped).join('|'), 'giu');
  const parts: Part[] = [];
  let end = 0;
  [...text.matchAll(found)].forEach((match) => {
    if (match[0] === '') return;
    if (match.index > end) parts.push({ text: text.slice(end, match.index), hit: false });
    parts.push({ text: match[0], hit: true });
    end = match.index + match[0].length;
  });
  if (end < text.length) parts.push({ text: text.slice(end), hit: false });
  return parts;
}
