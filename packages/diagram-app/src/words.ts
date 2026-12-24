/** The words around the editor, which has its own. In the languages it has: English, Japanese, Simplified Chinese. */
export type Words = {
  readonly app: string;
  readonly untitled: string;
  /** The name of the first page of a new drawing. */
  readonly page: string;
  /** The kind of file, in the window that chooses one. */
  readonly files: string;
  readonly edited: string;
  readonly create: string;
  readonly open: string;
  readonly save: string;
  readonly saveAs: string;
  readonly install: string;
  readonly notOpened: string;
  /** The file comes from a later version of the app. */
  readonly newer: string;
  readonly notSaved: string;
  readonly discard: Asked;
  readonly overwrite: Asked;
  readonly cancel: string;
};
type Asked = { readonly title: string; readonly text: string; readonly yes: string };

const en: Words = {
  app: 'Soroe Diagram',
  untitled: 'Untitled',
  page: 'Page 1',
  files: 'Diagrams',
  edited: 'Edited',
  create: 'New',
  open: 'Open',
  save: 'Save',
  saveAs: 'Save as',
  install: 'Install the app',
  notOpened: 'This file could not be opened. It may be damaged, or no diagram.',
  newer:
    'This file was saved by a newer version of the app. Open the app again to update it, then try once more.',
  notSaved: 'The file could not be saved. “Save as” puts the diagram in another place.',
  discard: {
    title: 'Discard your changes?',
    text: 'The changes since the last time you saved will be lost.',
    yes: 'Discard',
  },
  overwrite: {
    title: 'Replace the file?',
    text: 'It was changed by another program or window after you opened it. Those changes will be lost.',
    yes: 'Replace',
  },
  cancel: 'Cancel',
};
const ja: Words = {
  app: 'Soroe Diagram',
  untitled: '無題',
  page: 'ページ 1',
  files: '図',
  edited: '未保存の変更あり',
  create: '新規',
  open: '開く',
  save: '保存',
  saveAs: '名前を付けて保存',
  install: 'アプリをインストール',
  notOpened: 'このファイルは開けませんでした。壊れているか、図のファイルではない可能性があります。',
  newer:
    'このファイルは、新しいバージョンのアプリで保存されています。アプリを開き直して更新してから、もう一度開いてください。',
  notSaved: 'ファイルを保存できませんでした。「名前を付けて保存」で別の場所に保存できます。',
  discard: {
    title: '変更を破棄しますか？',
    text: '最後に保存したあとの変更が失われます。',
    yes: '破棄する',
  },
  overwrite: {
    title: 'ファイルを上書きしますか？',
    text: '開いたあとに、ほかのアプリかウィンドウがこのファイルを変更しました。上書きすると、その変更が失われます。',
    yes: '上書きする',
  },
  cancel: 'キャンセル',
};
const zh: Words = {
  app: 'Soroe Diagram',
  untitled: '未命名',
  page: '第 1 页',
  files: '图表',
  edited: '有未保存的更改',
  create: '新建',
  open: '打开',
  save: '保存',
  saveAs: '另存为',
  install: '安装应用',
  notOpened: '无法打开此文件。文件可能已损坏，或者不是图表文件。',
  newer: '此文件由更新版本的应用保存。请重新打开应用以更新，然后再试一次。',
  notSaved: '无法保存文件。可以用“另存为”保存到其他位置。',
  discard: { title: '放弃更改？', text: '上次保存之后的更改将会丢失。', yes: '放弃' },
  overwrite: {
    title: '覆盖此文件？',
    text: '打开之后，其他程序或窗口更改了此文件。覆盖后，那些更改将会丢失。',
    yes: '覆盖',
  },
  cancel: '取消',
};

export type Language = 'en' | 'ja' | 'zh-Hans';
export const wordsIn = (language: Language): Words => ({ en, ja, 'zh-Hans': zh })[language];

/** The first of the reader's languages that we have. */
export function languageOf(wanted: readonly string[]): Language {
  for (const tag of wanted) {
    const [base] = tag.toLowerCase().split('-');
    if (base === 'en' || base === 'ja') return base;
    if (base === 'zh') return 'zh-Hans';
  }
  return 'en';
}
