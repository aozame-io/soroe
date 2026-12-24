/** The words of the window that makes a diagram of a text, in each language. */
export type FromTextWords = {
  /** The item of the File menu, and the title of the window. */
  fromText: string;
  fromTextHint: string;
  /** The name of the field for the text. */
  fromTextField: string;
  insert: string;
  cancel: string;
  /** The text is none of the kinds that are known. */
  unknownText: string;
  /** One line of it could not be read. */
  unreadLine: (line: number) => string;
};

export const FROM_TEXT_WORDS: Readonly<Record<'en' | 'ja' | 'zh', FromTextWords>> = {
  en: {
    fromText: 'Insert from text',
    fromTextHint:
      'A flowchart, state, class, entity relationship or sequence diagram of Mermaid, or CREATE TABLE of SQL.',
    fromTextField: 'Text',
    insert: 'Insert',
    cancel: 'Cancel',
    unknownText: 'This is neither one of these diagrams of Mermaid nor CREATE TABLE of SQL.',
    unreadLine: (line) => `Line ${String(line)} could not be read.`,
  },
  ja: {
    fromText: 'テキストから図を作る',
    fromTextHint:
      'Mermaid のフローチャート、状態遷移図、クラス図、ER 図、シーケンス図か、SQL の CREATE TABLE を貼り付けてください。',
    fromTextField: 'テキスト',
    insert: '図に入れる',
    cancel: 'キャンセル',
    unknownText: '対応している Mermaid の図でも、SQL の CREATE TABLE でもありません。',
    unreadLine: (line) => `${String(line)} 行目を読み取れませんでした。`,
  },
  zh: {
    fromText: '从文本生成图',
    fromTextHint:
      '请粘贴 Mermaid 的流程图、状态图、类图、ER 图或时序图，或 SQL 的 CREATE TABLE 语句。',
    fromTextField: '文本',
    insert: '插入',
    cancel: '取消',
    unknownText: '这既不是受支持的 Mermaid 图，也不是 SQL 的 CREATE TABLE 语句。',
    unreadLine: (line) => `无法读取第 ${String(line)} 行。`,
  },
};
