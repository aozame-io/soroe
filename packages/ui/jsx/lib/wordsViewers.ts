/** The words of the viewers for tables, JSON and fonts, and of the part that runs code. They are part of `Words` (./words.ts). */
import { enCode, jaCode, zhHansCode, type CodeWords } from './wordsCode';
import { enFont, jaFont, zhHansFont, type FontWords } from './wordsFont';

export type ViewerWords = FontWords &
  CodeWords & {
    /** The field that searches a file, and what it says of an empty one. */
    searchIn: (name: string) => string;
    emptyFile: string;
    /** SheetView, below the cells: before one is chosen, and when there are several. */
    chooseCell: string;
    chosenCells: (rows: number, columns: number) => string;
    tooManyCells: string;
    /** CsvViewer: how large the table is. */
    tableSize: (rows: number, columns: number) => string;
    /** JsonViewer: how much is in an object or a list. */
    jsonKeys: (count: number) => string;
    jsonValues: (count: number) => string;
    openAll: string;
    closeAll: string;
    previousHit: string;
    nextHit: string;
    copyPath: string;
    notJson: (line: number, column: number) => string;
    /** While the person points at what a comment is about, and the button for what is chosen already. */
    pressCell: string;
    pressValue: string;
    commentOnPlace: (place: string) => string;
    /** The place of a comment on the title of a column. */
    columnTitle: (title: string) => string;
  };

const english = (count: number, one: string, many = `${one}s`): string =>
  `${count.toLocaleString('en')} ${count === 1 ? one : many}`;

export const enViewers: ViewerWords = {
  ...enCode,
  ...enFont,
  searchIn: (name) => `Search in ${name}`,
  emptyFile: 'This file is empty.',
  chooseCell: 'Choose a cell to see all of it.',
  chosenCells: (rows, columns) => `${english(rows, 'row')} × ${english(columns, 'column')}`,
  tooManyCells: 'Too many cells to copy',
  tableSize: (rows, columns) => `${english(rows, 'row')}, ${english(columns, 'column')}`,
  jsonKeys: (count) => english(count, 'key'),
  jsonValues: (count) => english(count, 'value'),
  openAll: 'Open all',
  closeAll: 'Close all',
  previousHit: 'Previous result',
  nextHit: 'Next result',
  copyPath: 'Copy path',
  notJson: (line, column) =>
    `This is not valid JSON: line ${String(line)}, column ${String(column)}.`,
  pressCell: 'Press the cell to comment on.',
  pressValue: 'Press the value to comment on.',
  commentOnPlace: (place) => `Comment on ${place}`,
  columnTitle: (title) => `Title ${title}`,
};

const inJa = (count: number): string => count.toLocaleString('ja');
export const jaViewers: ViewerWords = {
  ...jaCode,
  ...jaFont,
  searchIn: (name) => `${name}の中を検索`,
  emptyFile: 'このファイルは空です。',
  chooseCell: 'セルを選ぶと、中身が全部出ます。',
  chosenCells: (rows, columns) => `${inJa(rows)} 行 × ${inJa(columns)} 列`,
  tooManyCells: 'セルが多すぎてコピーできません',
  tableSize: (rows, columns) => `${inJa(rows)} 行、${inJa(columns)} 列`,
  jsonKeys: (count) => `${inJa(count)} 個のキー`,
  jsonValues: (count) => `${inJa(count)} 個の値`,
  openAll: 'すべて開く',
  closeAll: 'すべて閉じる',
  previousHit: '前の結果',
  nextHit: '次の結果',
  copyPath: 'パスをコピー',
  notJson: (line, column) =>
    `JSON として読めません。${String(line)} 行目の ${String(column)} 文字目に誤りがあります。`,
  pressCell: 'コメントするセルを押してください。',
  pressValue: 'コメントする値を押してください。',
  commentOnPlace: (place) => `${place} にコメントする`,
  columnTitle: (title) => `列見出し ${title}`,
};

const inZh = (count: number): string => count.toLocaleString('zh-Hans');
export const zhHansViewers: ViewerWords = {
  ...zhHansCode,
  ...zhHansFont,
  searchIn: (name) => `在${name}中搜索`,
  emptyFile: '此文件为空。',
  chooseCell: '选择单元格即可查看全部内容。',
  chosenCells: (rows, columns) => `${inZh(rows)} 行 × ${inZh(columns)} 列`,
  tooManyCells: '单元格过多，无法复制',
  tableSize: (rows, columns) => `${inZh(rows)} 行，${inZh(columns)} 列`,
  jsonKeys: (count) => `${inZh(count)} 个键`,
  jsonValues: (count) => `${inZh(count)} 个值`,
  openAll: '全部展开',
  closeAll: '全部收起',
  previousHit: '上一个结果',
  nextHit: '下一个结果',
  copyPath: '复制路径',
  notJson: (line, column) =>
    `不是有效的 JSON：第 ${String(line)} 行第 ${String(column)} 个字符处有误。`,
  pressCell: '请点按要评论的单元格。',
  pressValue: '请点按要评论的值。',
  commentOnPlace: (place) => `评论 ${place}`,
  columnTitle: (title) => `列标题 ${title}`,
};
