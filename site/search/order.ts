/** 検索の窓で、言葉の結果と意味の近い結果のどちらを上に置くか */

const flat = (text: string): string =>
  text
    .toLowerCase()
    .replaceAll(/[\s\p{P}]+/gu, ' ')
    .trim();

/** 空白で分けて 2 語までの英数字、4 文字までの漢字、かたかなを含むひと続きの名詞（ひらがなが入るとたいてい文） */
const SHORT =
  /^(?:[\w@./-]+(?:\s[\w@./-]+)?|\p{sc=Han}{1,4}|(?=.*\p{sc=Kana})[\p{sc=Han}\p{sc=Kana}ー・\w\s]{1,16})$/u;

/**
 * 今の検索でよく当たる聞き方なら true。言葉の結果を上のままにする。
 * - 1 つか 2 つの単語だけ（`MSW`・`staticDirs`・「visual tests」・「印刷」・「スクリーンリーダー」）
 * - 聞いた言葉が、言葉の結果の見出しにそのまま載っている（「ビジュアルテスト」）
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
