/**
 * The sample texts in the args of the stories, in the other languages: the canvas shows these, Controls
 * the arg as the story has it. Words you type in Controls are no samples and stay as they are.
 */
const ja: Record<string, string> = {
  'Team Board': 'チームボード',
  'Add a task': 'タスクを追加',
  Save: '保存',
  'Not now': 'あとで',
  'Delete the project': 'プロジェクトを削除',
  'Open the project': 'プロジェクトを開く',
  Archived: 'アーカイブ済み',
  'Start a project': 'プロジェクトを始める',
  'Old button': '以前のボタン',
  'The yearly plan is here': '年間プランが始まりました',
  'Bring your whole company': '会社のみんなで使おう',
  'Two years, one price': '2 年間、同じ料金',
  'See the plans': 'プランを見る',
  'Free plan': '無料プラン',
  'Team plan': 'チームプラン',
  Enterprise: 'エンタープライズ',
  'Hours logged': '作業時間',
  '1,248 hr': '1,248 時間',
  Projects: 'プロジェクト',
};

const zh: Record<string, string> = {
  'Team Board': '团队看板',
  'Add a task': '添加任务',
  Save: '保存',
  'Not now': '以后再说',
  'Delete the project': '删除项目',
  'Open the project': '打开项目',
  Archived: '已归档',
  'Start a project': '新建项目',
  'Old button': '旧按钮',
  'The yearly plan is here': '年度方案上线了',
  'Bring your whole company': '让整个公司一起用',
  'Two years, one price': '两年同价',
  'See the plans': '查看方案',
  'Free plan': '免费版',
  'Team plan': '团队版',
  Enterprise: '企业版',
  'Hours logged': '工时',
  '1,248 hr': '1,248 小时',
  Projects: '项目',
};

export const sampleTexts: Record<string, Record<string, string>> = { ja, 'zh-CN': zh };

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/** `value` with every sample text in it, also in lists and objects, in the language of `texts`. */
export function inWordsOf(texts: Record<string, string>, value: unknown): unknown {
  if (typeof value === 'string') return texts[value] ?? value;
  if (Array.isArray(value)) return value.map((item) => inWordsOf(texts, item));
  if (!isPlain(value) || '$$typeof' in value) return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, inWordsOf(texts, v)]));
}
