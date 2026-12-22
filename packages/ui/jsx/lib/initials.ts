const letters = /* @__PURE__ */ new Intl.Segmenter();
const first = (word = ''): string =>
  letters.segment(word)[Symbol.iterator]().next().value?.segment ?? '';

/** The first letter of the first and the last word; of a name without spaces, its first one. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/u);
  const ends = words.length > 1 ? [words[0], words.at(-1)] : words;
  return ends.map(first).join('').toUpperCase();
}
