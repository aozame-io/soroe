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

const WORDS: Partial<Record<string, MarkdownEditorWords>> = { en, ja, zh };

/** The words in the language of `locale`, with those the app gave in their place. */
export const editorWordsOf = (
  locale: string,
  own: Partial<MarkdownEditorWords> = {},
): MarkdownEditorWords => ({
  ...(WORDS[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en),
  ...own,
});
