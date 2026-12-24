/** The addon's texts in the languages of the catalog UI, by the English text. */

const ja = {
  Compose: '組み立て',
  Parts: '部品',
  'Find a component': 'コンポーネントを探す',
  'No component has this name.': 'この名前のコンポーネントはありません。',
  'Add {part}': '{part} を追加',
  Layout: 'レイアウト',
  Column: '縦に並べる',
  Row: '横に並べる',
  Grid: 'グリッド',
  Heading: '見出し',
  Text: '文章',
  'On the screen': '画面にあるもの',
  'Move up': '前へ',
  'Move down': '後ろへ',
  'Move out': '外に出す',
  'Move into the one before': '1 つ前の中に入れる',
  Delete: '削除',
  Props: 'プロパティ',
  'Reset {name}': '{name} を元に戻す',
  'Nothing to change here.': 'ここで変えられるものはありません。',
  'This story draws itself, so its props cannot be changed here.':
    'このストーリーは独自に描画しているため、ここではプロパティを変えられません。',
  'There is no story "{id}"': 'ストーリー「{id}」がありません',
  'This is not valid JSON.': 'JSON として正しくありません。',
  Code: 'コード',
  'Copy the code': 'コードをコピー',
  'Copy the screen file': '画面のファイルをコピー',
  Copied: 'コピーしました',
  Undo: '元に戻す',
  Redo: 'やり直す',
  Save: '保存',
  Saved: '保存しました',
  'Not saved yet': '未保存の変更があります',
  'Save as a new screen': '新しい画面として保存',
  'Name of the new screen': '新しい画面の名前',
  'Saved as {name}': '「{name}」として保存しました',
  'Could not save: {error}': '保存できませんでした: {error}',
  'Start the dev server to save screens.': '画面を保存するには、開発サーバーで開いてください。',
  '{title}, {place} of {count}': '{title}、{count} 件中 {place} 番目',
  '{title}, {list}, {place} of {count}': '{title}、{list}、{count} 件中 {place} 番目',
  '{title}, {list}': '{title}、{list}へ移動しました',
  'Drop a component here': 'ここにコンポーネントを置く',
  'Drawing the screen…': '画面を描画しています…',
} as const;

export type Text = keyof typeof ja;

const zhCn: Record<Text, string> = {
  Compose: '搭建',
  Parts: '组件',
  'Find a component': '查找组件',
  'No component has this name.': '没有这个名称的组件。',
  'Add {part}': '添加 {part}',
  Layout: '布局',
  Column: '纵向排列',
  Row: '横向排列',
  Grid: '网格',
  Heading: '标题',
  Text: '文本',
  'On the screen': '页面内容',
  'Move up': '前移',
  'Move down': '后移',
  'Move out': '移到外层',
  'Move into the one before': '移入前一项',
  Delete: '删除',
  Props: '属性',
  'Reset {name}': '重置 {name}',
  'Nothing to change here.': '此处没有可更改的内容。',
  'This story draws itself, so its props cannot be changed here.':
    '此故事使用自己的渲染函数，因此无法在此更改属性。',
  'There is no story "{id}"': '没有故事“{id}”',
  'This is not valid JSON.': '不是有效的 JSON。',
  Code: '代码',
  'Copy the code': '复制代码',
  'Copy the screen file': '复制页面文件',
  Copied: '已复制',
  Undo: '撤销',
  Redo: '重做',
  Save: '保存',
  Saved: '已保存',
  'Not saved yet': '有未保存的更改',
  'Save as a new screen': '另存为新页面',
  'Name of the new screen': '新页面的名称',
  'Saved as {name}': '已保存为“{name}”',
  'Could not save: {error}': '无法保存：{error}',
  'Start the dev server to save screens.': '要保存页面，请在开发服务器中打开。',
  '{title}, {place} of {count}': '{title}，第 {place} 项，共 {count} 项',
  '{title}, {list}, {place} of {count}': '{title}，{list}，第 {place} 项，共 {count} 项',
  '{title}, {list}': '{title}，已移到{list}',
  'Drop a component here': '将组件拖到此处',
  'Drawing the screen…': '正在渲染页面…',
};

/** The language of the catalog UI: of this page, and for the canvas, of the page around it. */
export function uiLanguage(): string {
  try {
    const inCanvas = document.querySelector('#storybook-root') !== null;
    return (inCanvas ? globalThis.parent : globalThis).document.documentElement.lang;
  } catch {
    return 'en'; // the canvas is in a page of another origin
  }
}

export function t(text: Text, params: Record<string, string> = {}): string {
  const lang = uiLanguage();
  const words = lang === 'ja' ? ja : lang === 'zh-CN' ? zhCn : undefined;
  return (words?.[text] ?? text).replaceAll(
    /\{(?<name>\w+)\}/gu,
    (whole, name: string) => params[name] ?? whole,
  );
}
