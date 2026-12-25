/** The deck's texts in the languages of the catalog UI, by the English text. */

const ja = {
  Slides: 'スライド',
  'Previous slide': '前のスライド',
  'Next slide': '次のスライド',
  'Slide {n} of {count}': 'スライド {n} / {count}',
  'Read as a page': 'ページとして読む',
  'Show as slides': 'スライドで見る',
  'Full screen': '全画面表示',
  'Leave full screen': '全画面表示をやめる',
  'Speaker notes': '発表者メモ',
  'No notes for this slide.': 'このスライドにメモはありません。',
  'Next: {title}': '次: {title}',
  'Last slide': '最後のスライドです',
  'Time since the window was opened': 'ウィンドウを開いてからの時間',
  'Pop-ups are blocked': 'ポップアップがブロックされています',
  'This page has no slides yet. Cut it into slides with lines (---).':
    'このページにはまだスライドがありません。区切り線（---）でスライドに分けます。',
} as const;

export type Text = keyof typeof ja;

const zhCn: Record<Text, string> = {
  Slides: '幻灯片',
  'Previous slide': '上一张幻灯片',
  'Next slide': '下一张幻灯片',
  'Slide {n} of {count}': '幻灯片 {n} / {count}',
  'Read as a page': '以页面形式阅读',
  'Show as slides': '以幻灯片形式查看',
  'Full screen': '全屏显示',
  'Leave full screen': '退出全屏',
  'Speaker notes': '演讲者备注',
  'No notes for this slide.': '这张幻灯片没有备注。',
  'Next: {title}': '下一张：{title}',
  'Last slide': '这是最后一张幻灯片',
  'Time since the window was opened': '打开窗口后经过的时间',
  'Pop-ups are blocked': '弹出窗口已被拦截',
  'This page has no slides yet. Cut it into slides with lines (---).':
    '此页面还没有幻灯片。请用分隔线（---）将其分成幻灯片。',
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
