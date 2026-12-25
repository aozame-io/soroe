/** The search of the emoji picker and of the icon picker: by a name and by other words for it. */

/** `words` has the name first, then the search words, all as `fold` gives them. */
export type Named = { words: readonly string[] };

/**
 * As a search compares: no difference between capitals and small letters, wide and narrow forms,
 * or katakana and hiragana (`すまいる` finds `スマイル`).
 */
export const fold = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll(/[\u30A1-\u30F6]/gu, (kana) =>
      String.fromCodePoint((kana.codePointAt(0) ?? 0) - 96),
    );

/** How well a word of the search fits an item: 0 its name starts with it, 1 a word does, 2 it is inside one. */
function fit(item: Named, word: string): number | undefined {
  if (item.words[0]?.startsWith(word) === true) return 0;
  if (item.words.some((own) => own.startsWith(word))) return 1;
  return item.words.some((own) => own.includes(word)) ? 2 : undefined;
}

/**
 * The items that fit all words of a search, the best first, and in the order of the list among equals:
 * the one with that name, the ones whose name starts so, the ones with that search word, then by how
 * each word fits. `isMeant` says that an item fits for another reason than its words.
 */
export function searchNamed<T extends Named>(
  all: readonly T[],
  query: string,
  isMeant: (item: T) => boolean = () => false,
): T[] {
  const words = fold(query).split(/\s+/u).filter(Boolean);
  if (words.length === 0) return [];
  const whole = words.join(' ');
  const found: { item: T; score: number }[] = [];
  all.forEach((item) => {
    const isNamed = item.words[0]?.startsWith(whole) === true;
    if (isMeant(item) || isNamed || item.words.includes(whole)) {
      found.push({ item, score: item.words[0] === whole ? -3 : isNamed ? -2 : -1 });
      return;
    }
    let score = 0;
    // oxlint-disable-next-line no-restricted-syntax -- runs for every item on every key: stops at the first word that does not fit
    for (const word of words) {
      const own = fit(item, word);
      if (own === undefined) {
        score = Number.NaN;
        break;
      }
      score += own;
    }
    if (!Number.isNaN(score)) found.push({ item, score });
  });
  // Array.prototype.sort keeps the order of equals
  return found.toSorted((a, b) => a.score - b.score).map(({ item }) => item);
}
