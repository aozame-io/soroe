/** Which results go on top: those that have the words, or those that are near in meaning. */

const flat = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll(/[\s\p{P}]+/gu, ' ')
    .trim();

/** Up to two words of Latin letters, up to four kanji, or one noun with katakana (with hiragana it is mostly a sentence). */
const SHORT =
  /^(?:[\w@./-]+(?:\s[\w@./-]+)?|\p{sc=Han}{1,4}|(?=.*\p{sc=Kana})[\p{sc=Han}\p{sc=Kana}ー・\w\s]{1,16})$/u;

/**
 * True for what the search by words finds well, so its results stay on top:
 * - one word or two (`MSW`, `staticDirs`, "visual tests", 「印刷」, 「スクリーンリーダー」)
 * - words that stand in a heading of its results (「ビジュアルテスト」)
 */
export function wordsComeFirst(query: string, headings: readonly string[]): boolean {
  if (SHORT.test(query.trim())) return true;
  const asked = flat(query);
  return headings.some((heading) => {
    const text = flat(heading);
    return (
      text.includes(asked) || asked.split(' ').every((word) => ` ${text} `.includes(` ${word} `))
    );
  });
}
