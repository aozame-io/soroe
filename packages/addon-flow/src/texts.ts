/** The page's texts in the languages of the catalog UI, by the English text. */

const ja = {
  Zoom: '表示倍率',
  'Zoom out': '縮小',
  'Zoom in': '拡大',
  Fit: '全体を表示',
  Scenario: 'シナリオ',
  All: 'すべて',
  'Screen flow': '画面遷移図',
  'Story of {screen}': '{screen}のストーリー',
  'No story yet': 'ストーリーはまだありません',
  'There is no story "{id}"': 'ストーリー「{id}」がありません',
  'This flow has no screens yet.': 'この図にはまだ画面がありません。',
  'Moves as a list': '遷移の一覧',
  'Interaction flow': '操作の流れ',
  'Playing the interactions…': 'インタラクションを再生しています…',
  '“{story}” did not play to its end: {error}':
    '「{story}」は最後まで再生できませんでした：{error}',
  Start: '最初',
  'Screen {n}': '画面 {n}',
  '{from} to {to}': '{from} から {to} へ',
  '{from} to {to}: {label}': '{from} から {to} へ：{label}',
} as const;

type Text = keyof typeof ja;

const zhCn: Record<Text, string> = {
  Zoom: '缩放',
  'Zoom out': '缩小',
  'Zoom in': '放大',
  Fit: '适应窗口',
  Scenario: '场景',
  All: '全部',
  'Screen flow': '页面流程图',
  'Story of {screen}': '{screen}的故事',
  'No story yet': '尚无故事',
  'There is no story "{id}"': '没有故事“{id}”',
  'This flow has no screens yet.': '此流程图中还没有页面。',
  'Moves as a list': '跳转列表',
  'Interaction flow': '交互流程',
  'Playing the interactions…': '正在运行交互…',
  '“{story}” did not play to its end: {error}': '“{story}”未能运行到最后：{error}',
  Start: '起始',
  'Screen {n}': '页面 {n}',
  '{from} to {to}': '从 {from} 到 {to}',
  '{from} to {to}: {label}': '从 {from} 到 {to}：{label}',
};

/** The language of the catalog UI around the canvas; English when the canvas is on its own. */
export function uiLanguage(): string {
  try {
    const { lang } = globalThis.parent.document.documentElement;
    return globalThis.parent !== globalThis.window && ['ja', 'zh-CN'].includes(lang) ? lang : 'en';
  } catch {
    return 'en'; // the catalog is embedded in a page of another origin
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
