/** The panel's texts in the languages of the catalog UI, by the English text. */

const ja = {
  Baseline: 'Baseline',
  'Checking the story…': 'ストーリーを調べています…',
  'Could not check the story: {error}': 'ストーリーを調べられませんでした：{error}',
  'The Baseline check is off for this story.': 'このストーリーでは Baseline の確認がオフです。',
  'Target: widely available': '基準：広く使える',
  'Target: newly available': '基準：新しく使える',
  'Target: Baseline {year}': '基準：Baseline {year}',
  '(fails soroe test)': '（soroe test は失敗します）',
  'Everything in the HTML and CSS meets the target.': 'HTML と CSS はすべて基準を満たしています。',
  'HTML and CSS below the target': '基準に届かない HTML と CSS',
  'Below the target, but covered': '基準に届かないが、対策済み',
  'JavaScript in the files this story imports': 'このストーリーが読み込むファイルの JavaScript',
  'For information: it never fails a test. Packages are not checked.':
    '参考用で、テストは失敗しません。パッケージの中は調べません。',
  Limited: '限定的',
  'Newly available': '新しく使える',
  'Widely available': '広く使える',
  'since {date}': '{date} から',
  'inside @supports': '@supports の中',
  'has a fallback': '代わりの値あり',
  'Show on the canvas': 'キャンバスに表示',
  Rerun: '再実行',
} as const;

type Text = keyof typeof ja;

const zhCn: Record<Text, string> = {
  Baseline: 'Baseline',
  'Checking the story…': '正在检查故事…',
  'Could not check the story: {error}': '无法检查故事：{error}',
  'The Baseline check is off for this story.': '此故事已关闭 Baseline 检查。',
  'Target: widely available': '目标：广泛可用',
  'Target: newly available': '目标：新近可用',
  'Target: Baseline {year}': '目标：Baseline {year}',
  '(fails soroe test)': '（soroe test 会失败）',
  'Everything in the HTML and CSS meets the target.': 'HTML 和 CSS 全部达到目标。',
  'HTML and CSS below the target': '未达到目标的 HTML 和 CSS',
  'Below the target, but covered': '未达到目标，但已有应对',
  'JavaScript in the files this story imports': '此故事所导入文件中的 JavaScript',
  'For information: it never fails a test. Packages are not checked.':
    '仅供参考，不会导致测试失败。不检查依赖包。',
  Limited: '有限',
  'Newly available': '新近可用',
  'Widely available': '广泛可用',
  'since {date}': '自 {date}',
  'inside @supports': '位于 @supports 中',
  'has a fallback': '有后备值',
  'Show on the canvas': '在画布中显示',
  Rerun: '重新运行',
};

/** The UI sets its language on the page before it draws any panel. */
export function t(text: Text, params: Record<string, string | number> = {}): string {
  const { lang } = document.documentElement;
  const words = lang === 'ja' ? ja : lang === 'zh-CN' ? zhCn : undefined;
  return (words?.[text] ?? text).replaceAll(/\{(?<name>\w+)\}/gu, (whole, name: string) =>
    String(params[name] ?? whole),
  );
}
