/** The words of the parts, in English, Japanese and Chinese. */
export type CodeWords = {
  /** The name of a text that has none. */
  code: string;
  /** The button that breaks long lines at the edge. */
  wrap: string;
  /** The name of a diff that has none. */
  diff: string;
  /** The two ways to show a diff, and what the choice is about. */
  view: string;
  unified: string;
  split: string;
  /** Before lines that are only in one of the two texts, for screen readers. */
  removed: string;
  added: string;
  /** What the numbers in the bar say. */
  counts: (added: number, removed: number) => string;
  files: (count: number) => string;
  /** The button in the place of lines that did not change. */
  unfold: (count: number) => string;
  /** Before a piece of a file, whose lines before it are not in the diff. */
  from: (line: number) => string;
  same: string;
  sameLines: string;
  noEnd: string;
  binary: string;
  noLines: string;
  created: string;
  deleted: string;
  /** Where a comment is: one line, or several. */
  lines: (first: number, last: number) => string;
  /** The same in the text before the change. */
  linesBefore: (first: number, last: number) => string;
  /** What to do to choose the lines for a comment. */
  pick: string;
  /** The button that chooses the line the arrow keys have come to. */
  commentOn: (place: string) => string;
};

const en: CodeWords = {
  code: 'Code',
  wrap: 'Wrap lines',
  diff: 'Changes',
  view: 'View',
  unified: 'Unified',
  split: 'Side by side',
  removed: 'Removed:',
  added: 'Added:',
  counts: (added, removed) => `Lines added: ${added}, removed: ${removed}`,
  files: (count) => (count === 1 ? '1 file' : `${count} files`),
  unfold: (count) => (count === 1 ? 'Show 1 unchanged line' : `Show ${count} unchanged lines`),
  from: (line) => `From line ${line}`,
  same: 'Nothing changed.',
  sameLines: 'The lines are the same. Only the characters that end them changed.',
  noEnd: 'No line break at the end of the file',
  binary: 'This file is not text, so its changes are not shown.',
  noLines: 'No lines changed.',
  created: 'New file',
  deleted: 'Deleted file',
  lines: (first, last) => (first === last ? `Line ${first}` : `Lines ${first}–${last}`),
  linesBefore: (first, last) =>
    first === last ? `Line ${first} before the change` : `Lines ${first}–${last} before the change`,
  pick: 'Press a line, or choose one with the up and down arrow keys.',
  commentOn: (place) => `Comment on: ${place}`,
};
const ja: CodeWords = {
  code: 'コード',
  wrap: '行を折り返す',
  diff: '変更',
  view: '表示',
  unified: '1 列',
  split: '左右に並べる',
  removed: '削除:',
  added: '追加:',
  counts: (added, removed) => `追加 ${added} 行、削除 ${removed} 行`,
  files: (count) => `${count} 個のファイル`,
  unfold: (count) => `変更のない ${count} 行を表示`,
  from: (line) => `${line} 行目から`,
  same: '変更はありません。',
  sameLines: '行の内容は同じです。行の終わりの文字だけが変わっています。',
  noEnd: 'ファイルの最後に改行がありません',
  binary: 'テキストではないファイルなので、変更は表示できません。',
  noLines: '行の変更はありません。',
  created: '新しいファイル',
  deleted: '削除されたファイル',
  lines: (first, last) => (first === last ? `${first} 行目` : `${first}〜${last} 行目`),
  linesBefore: (first, last) =>
    first === last ? `変更前の ${first} 行目` : `変更前の ${first}〜${last} 行目`,
  pick: '行を押すか、上下の矢印キーで選んでください。',
  commentOn: (place) => `${place}にコメント`,
};
const zh: CodeWords = {
  code: '代码',
  wrap: '自动换行',
  diff: '更改',
  view: '视图',
  unified: '单列',
  split: '左右并排',
  removed: '删除：',
  added: '添加：',
  counts: (added, removed) => `添加 ${added} 行，删除 ${removed} 行`,
  files: (count) => `${count} 个文件`,
  unfold: (count) => `显示 ${count} 行未更改的内容`,
  from: (line) => `从第 ${line} 行开始`,
  same: '没有更改。',
  sameLines: '各行内容相同，只有行尾的字符发生了变化。',
  noEnd: '文件末尾没有换行符',
  binary: '此文件不是文本，无法显示更改。',
  noLines: '没有更改任何行。',
  created: '新文件',
  deleted: '已删除的文件',
  lines: (first, last) => (first === last ? `第 ${first} 行` : `第 ${first}–${last} 行`),
  linesBefore: (first, last) =>
    first === last ? `更改前的第 ${first} 行` : `更改前的第 ${first}–${last} 行`,
  pick: '按下某一行，或用上下方向键选择。',
  commentOn: (place) => `评论${place}`,
};
const KNOWN: Readonly<Record<string, CodeWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`. English for what we do not know. */
export const wordsOf = (locale: string): CodeWords =>
  KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
