/** The words of the viewer, in English, Japanese and Chinese. `words` of the viewer replaces any of them. */
import type { PdfErrorKind } from './engine';
export type PdfWords = {
  /** The name of the bar of buttons. */
  tools: string;
  previous: string;
  next: string;
  /** The name of the field with the page number. */
  page: string;
  zoomIn: string;
  zoomOut: string;
  /** The name of the list of scales. */
  zoom: string;
  fitWidth: string;
  fitPage: string;
  download: string;
  /** The button that shows the small pictures of the pages, and the name of their column. */
  thumbnails: string;
  /** The button that opens the search, and the name of its row. */
  find: string;
  /** The name of the field of the search, and what it says while it is empty. */
  findField: string;
  findPrevious: string;
  findNext: string;
  closeFind: string;
  /** Which of the found places the reader is at: `3 of 12`. */
  matches: (current: number, count: number) => string;
  noMatches: string;
  searching: string;
  /** The name of the part that scrolls, with the pages in it. */
  document: string;
  /** The name of one page: `Page 3`. */
  pageName: (page: number) => string;
  loading: string;
  retry: string;
  /** In place of a page that could not be painted. */
  failedPage: string;
  /** The name of a link in a page that leads to another page: `Go to page 3`. */
  goToPage: (page: number) => string;
  /** While the reader points at the place of a comment, and the button for the whole page. */
  pickHint: string;
  commentOnPage: (page: number) => string;
  /** Why the file could not be opened. */
  errors: Readonly<Record<PdfErrorKind, string>>;
};

export const en: PdfWords = {
  tools: 'PDF tools',
  previous: 'Previous page',
  next: 'Next page',
  page: 'Page',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoom: 'Zoom',
  fitWidth: 'Fit width',
  fitPage: 'Fit page',
  download: 'Download',
  thumbnails: 'Pages',
  find: 'Find in the file',
  findField: 'Text to find',
  findPrevious: 'Previous match',
  findNext: 'Next match',
  closeFind: 'Close the search',
  matches: (current, count) => `${current} of ${count}`,
  noMatches: 'Nothing found',
  searching: 'Searching…',
  document: 'Pages of the PDF',
  pageName: (page) => `Page ${page}`,
  loading: 'Loading the PDF…',
  retry: 'Try again',
  failedPage: 'This page could not be shown.',
  goToPage: (page) => `Go to page ${page}`,
  pickHint: 'Select text, or press the place to comment on.',
  commentOnPage: (page) => `Comment on page ${page}`,
  errors: {
    missing: 'The PDF was not found.',
    network: 'The PDF could not be loaded. Check the connection and try again.',
    invalid: 'This file is not a PDF, or it is damaged.',
    password: 'This PDF is protected by a password.',
    engine: 'The PDF viewer could not be loaded.',
    unknown: 'The PDF could not be shown.',
  },
};

export const ja: PdfWords = {
  tools: 'PDF の操作',
  previous: '前のページ',
  next: '次のページ',
  page: 'ページ',
  zoomIn: '拡大',
  zoomOut: '縮小',
  zoom: '表示倍率',
  fitWidth: '幅に合わせる',
  fitPage: 'ページ全体',
  download: 'ダウンロード',
  thumbnails: 'ページの一覧',
  find: 'ファイル内を検索',
  findField: '検索する文字',
  findPrevious: '前の結果',
  findNext: '次の結果',
  closeFind: '検索を閉じる',
  matches: (current, count) => `${current} / ${count} 件`,
  noMatches: '見つかりません',
  searching: '検索しています…',
  document: 'PDF の内容',
  pageName: (page) => `${page} ページ`,
  loading: 'PDF を読み込んでいます…',
  retry: 'もう一度試す',
  failedPage: 'このページを表示できませんでした。',
  goToPage: (page) => `${page} ページへ移動`,
  pickHint: '文字を選ぶか、コメントを付ける場所を押してください。',
  commentOnPage: (page) => `${page} ページにコメント`,
  errors: {
    missing: 'PDF が見つかりません。',
    network: 'PDF を読み込めませんでした。接続を確かめて、もう一度試してください。',
    invalid: 'このファイルは PDF ではないか、壊れています。',
    password: 'この PDF はパスワードで保護されています。',
    engine: 'PDF を表示する仕組みを読み込めませんでした。',
    unknown: 'PDF を表示できませんでした。',
  },
};

export const zh: PdfWords = {
  tools: 'PDF 工具',
  previous: '上一页',
  next: '下一页',
  page: '页码',
  zoomIn: '放大',
  zoomOut: '缩小',
  zoom: '缩放',
  fitWidth: '适合宽度',
  fitPage: '适合页面',
  download: '下载',
  thumbnails: '页面列表',
  find: '在文件中查找',
  findField: '要查找的文字',
  findPrevious: '上一个结果',
  findNext: '下一个结果',
  closeFind: '关闭查找',
  matches: (current, count) => `第 ${current} 个，共 ${count} 个`,
  noMatches: '未找到',
  searching: '正在查找…',
  document: 'PDF 内容',
  pageName: (page) => `第 ${page} 页`,
  loading: '正在加载 PDF…',
  retry: '重试',
  failedPage: '此页无法显示。',
  goToPage: (page) => `前往第 ${page} 页`,
  pickHint: '请选择文字，或点按要评论的位置。',
  commentOnPage: (page) => `评论第 ${page} 页`,
  errors: {
    missing: '未找到 PDF。',
    network: '无法加载 PDF。请检查网络连接后重试。',
    invalid: '此文件不是 PDF，或已损坏。',
    password: '此 PDF 受密码保护。',
    engine: '无法加载 PDF 查看器。',
    unknown: '无法显示 PDF。',
  },
};

/** Words of the app's own: any of ours, and any of the reasons of a failure. */
export type PdfOwnWords = Partial<Omit<PdfWords, 'errors'>> & {
  errors?: Partial<PdfWords['errors']>;
};

const KNOWN: Readonly<Record<string, PdfWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: PdfOwnWords | undefined): PdfWords {
  const words = KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
  return own === undefined
    ? words
    : { ...words, ...own, errors: { ...words.errors, ...own.errors } };
}

/** A scale as people read it: `125%`. */
export function percentOf(scale: number, locale: string): string {
  const options = { style: 'percent', maximumFractionDigits: 0 } as const;
  try {
    return new Intl.NumberFormat(locale, options).format(scale);
  } catch {
    // A locale that `Intl` does not take
    return new Intl.NumberFormat('en', options).format(scale);
  }
}

/** The name a saved file gets: the app's, that of the address, or `document.pdf`. */
export function fileNameOf(given: string | boolean | undefined, source: unknown): string {
  if (typeof given === 'string' && given !== '') return given;
  if (typeof source === 'string' || source instanceof URL) {
    const path = String(source).split(/[?#]/u)[0] ?? '';
    const last = path.split('/').findLast((part) => part !== '') ?? '';
    let name = last;
    try {
      name = decodeURIComponent(last);
    } catch {
      // Not what `encodeURIComponent` writes: kept as it is
    }
    if (/\.pdf$/iu.test(name)) return name;
  }
  return 'document.pdf';
}
