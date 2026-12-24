/** The words of the editor: the names of its buttons. English, Japanese and Chinese are known. */
export type MarkdownEditorWords = {
  /** The name of the row of buttons. */
  formatting: string;
  bold: string;
  italic: string;
  strikethrough: string;
  heading: string;
  quote: string;
  code: string;
  link: string;
  bulletedList: string;
  numberedList: string;
  taskList: string;
  /** The button that shows the text as it will be read, and the name of that view. */
  preview: string;
};

/** The words of the rich text editor: those of the buttons, and those for a link and a task. */
export type RichTextEditorWords = Omit<MarkdownEditorWords, 'preview'> & {
  /** The name of the field for the address of a link. */
  linkAddress: string;
  apply: string;
  removeLink: string;
  cancel: string;
  /** The name of the box of a task. */
  done: string;
};

const en: MarkdownEditorWords = {
  formatting: 'Formatting',
  bold: 'Bold',
  italic: 'Italic',
  strikethrough: 'Strikethrough',
  heading: 'Heading',
  quote: 'Quote',
  code: 'Code',
  link: 'Link',
  bulletedList: 'Bulleted list',
  numberedList: 'Numbered list',
  taskList: 'Task list',
  preview: 'Preview',
};

const ja: MarkdownEditorWords = {
  formatting: '書式',
  bold: '太字',
  italic: '斜体',
  strikethrough: '打ち消し線',
  heading: '見出し',
  quote: '引用',
  code: 'コード',
  link: 'リンク',
  bulletedList: '箇条書き',
  numberedList: '番号付きリスト',
  taskList: 'タスクリスト',
  preview: 'プレビュー',
};

const zh: MarkdownEditorWords = {
  formatting: '格式',
  bold: '粗体',
  italic: '斜体',
  strikethrough: '删除线',
  heading: '标题',
  quote: '引用',
  code: '代码',
  link: '链接',
  bulletedList: '无序列表',
  numberedList: '有序列表',
  taskList: '任务列表',
  preview: '预览',
};

type RichOnly = Omit<RichTextEditorWords, keyof MarkdownEditorWords>;

const richEn: RichOnly = {
  linkAddress: 'Link address',
  apply: 'Apply',
  removeLink: 'Remove link',
  cancel: 'Cancel',
  done: 'Done',
};

const RICH: Partial<Record<string, RichOnly>> = {
  en: richEn,
  ja: {
    linkAddress: 'リンク先のアドレス',
    apply: '適用',
    removeLink: 'リンクを外す',
    cancel: 'キャンセル',
    done: '完了',
  },
  zh: {
    linkAddress: '链接地址',
    apply: '应用',
    removeLink: '移除链接',
    cancel: '取消',
    done: '已完成',
  },
};

const WORDS: Partial<Record<string, MarkdownEditorWords>> = { en, ja, zh };

const languageOf = (locale: string): string => locale.split('-')[0]?.toLowerCase() ?? '';

/** The words in the language of `locale`, with those the app gave in their place. */
export const editorWordsOf = (
  locale: string,
  own: Partial<MarkdownEditorWords> = {},
): MarkdownEditorWords => ({
  ...(WORDS[languageOf(locale)] ?? en),
  ...own,
});

/** The same for the rich text editor. */
export const richWordsOf = (
  locale: string,
  own: Partial<RichTextEditorWords> = {},
): RichTextEditorWords => {
  const { preview: _, ...shared } = WORDS[languageOf(locale)] ?? en;
  return { ...shared, ...(RICH[languageOf(locale)] ?? richEn), ...own };
};
