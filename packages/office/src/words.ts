/** The words of the viewers, in English, Japanese and Chinese. `words` of a viewer replaces any of them. */
import type { OfficeErrorKind } from './errors';

export type OfficeWords = {
  /** The name of the bar with the buttons. */
  tools: string;
  download: string;
  loading: string;
  retry: string;
  /** The name of the row with the sheets of a workbook. */
  sheets: string;
  /** A sheet with nothing in it. */
  emptySheet: string;
  /** Under a sheet with pictures or charts. */
  noDrawings: string;
  /** Under a file with more than the viewer reads. */
  cut: string;
  /** The name of a picture that the file says nothing about. */
  picture: string;
  /** In place of a picture, and of a chart or a drawing. */
  noPicture: string;
  noDrawing: string;
  /** The name of the list of notes, of a sign in the text and of the way back to it. */
  notes: string;
  note: (number: number) => string;
  backToText: (number: number) => string;
  /** Where a comment is. */
  paragraph: (number: number) => string;
  table: string;
  /** While the reader points at the place of a comment, and the button for a place without pointing. */
  pickHint: string;
  pickCell: string;
  commentOn: (place: string) => string;
  /** Why the file could not be shown. */
  errors: Readonly<Record<OfficeErrorKind, string>>;
};

export const en: OfficeWords = {
  tools: 'File tools',
  download: 'Download',
  loading: 'Loading the file…',
  retry: 'Try again',
  sheets: 'Sheets',
  emptySheet: 'This sheet is empty.',
  noDrawings: 'Pictures and charts of this sheet are not shown here.',
  cut: 'This file is too long to show whole. The rest is left out here.',
  picture: 'Picture',
  noPicture: 'A picture that cannot be shown here',
  noDrawing: 'A chart or a drawing that cannot be shown here',
  notes: 'Notes',
  note: (number) => `Note ${number}`,
  backToText: (number) => `Back to the text of note ${number}`,
  paragraph: (number) => `Paragraph ${number}`,
  table: 'Table',
  pickHint: 'Select text, or press the paragraph to comment on.',
  pickCell: 'Press the cell to comment on.',
  commentOn: (place) => `Comment on ${place}`,
  errors: {
    missing: 'The file was not found.',
    network: 'The file could not be loaded. Check the connection and try again.',
    invalid: 'This file is damaged, or it is of another kind.',
    password: 'This file is protected by a password.',
    old: 'This is a file of Office 97 to 2003. Save it in the new format to see it here.',
    large: 'This file is too large to show here.',
    unknown: 'The file could not be shown.',
  },
};

export const ja: OfficeWords = {
  tools: 'ファイルの操作',
  download: 'ダウンロード',
  loading: 'ファイルを読み込んでいます…',
  retry: 'もう一度試す',
  sheets: 'シート',
  emptySheet: 'このシートは空です。',
  noDrawings: 'このシートの画像とグラフは、ここには表示されません。',
  cut: 'ファイルが長いため、途中までを表示しています。',
  picture: '画像',
  noPicture: 'ここでは表示できない画像',
  noDrawing: 'ここでは表示できないグラフや図形',
  notes: '注',
  note: (number) => `注 ${number}`,
  backToText: (number) => `注 ${number} の本文へ戻る`,
  paragraph: (number) => `段落 ${number}`,
  table: '表',
  pickHint: 'コメントする文字を選ぶか、段落を押してください。',
  pickCell: 'コメントするセルを押してください。',
  commentOn: (place) => `${place}${/\d$/u.test(place) ? ' ' : ''}にコメント`,
  errors: {
    missing: 'ファイルが見つかりません。',
    network: 'ファイルを読み込めませんでした。接続を確かめて、もう一度試してください。',
    invalid: 'ファイルが壊れているか、別の種類のファイルです。',
    password: 'このファイルはパスワードで保護されています。',
    old: 'Office 97〜2003 の形式のファイルです。新しい形式で保存し直すと表示できます。',
    large: 'ファイルが大きすぎるため、ここでは表示できません。',
    unknown: 'ファイルを表示できませんでした。',
  },
};

export const zh: OfficeWords = {
  tools: '文件工具',
  download: '下载',
  loading: '正在加载文件…',
  retry: '重试',
  sheets: '工作表',
  emptySheet: '此工作表为空。',
  noDrawings: '此工作表中的图片和图表不会在这里显示。',
  cut: '文件过长，这里只显示前面的部分。',
  picture: '图片',
  noPicture: '无法在这里显示的图片',
  noDrawing: '无法在这里显示的图表或图形',
  notes: '注释',
  note: (number) => `注释 ${number}`,
  backToText: (number) => `返回注释 ${number} 的正文`,
  paragraph: (number) => `第 ${number} 段`,
  table: '表格',
  pickHint: '请选择文字，或点按要评论的段落。',
  pickCell: '请点按要评论的单元格。',
  commentOn: (place) => `评论${/^[A-Z]/u.test(place) ? ' ' : ''}${place}`,
  errors: {
    missing: '未找到文件。',
    network: '无法加载文件。请检查网络连接后重试。',
    invalid: '文件已损坏，或属于其他类型。',
    password: '此文件受密码保护。',
    old: '这是 Office 97–2003 格式的文件。另存为新格式后即可在这里查看。',
    large: '文件过大，无法在这里显示。',
    unknown: '无法显示文件。',
  },
};

/** Words of the app's own: any of ours, and any of the reasons of a failure. */
export type OfficeOwnWords = Partial<Omit<OfficeWords, 'errors'>> & {
  errors?: Partial<OfficeWords['errors']>;
};

const KNOWN: Readonly<Record<string, OfficeWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: OfficeOwnWords | undefined): OfficeWords {
  const words = KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
  return own === undefined
    ? words
    : { ...words, ...own, errors: { ...words.errors, ...own.errors } };
}
