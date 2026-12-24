/** The words for the rules that change the look of things by their data, in each language. */
import type { RuleSign } from './rule';

/** The ways in which a value can stand to another one, in words that follow the name of the value. */
type SignWords = Readonly<Record<RuleSign | 'scale', string>>;
export type RuleWords = {
  /** The title of the part of the panel, and of the window. */
  rules: string;
  /** What they are for, at the top of the window. */
  rulesHint: string;
  editRules: string;
  /** In the panel: how many there are. */
  ruleCount: (count: number) => string;
  rule: (number: number) => string;
  addRule: string;
  removeRule: (number: number) => string;
  /** The rule counts before the one above it from then on; after the one below it. */
  ruleUp: (number: number) => string;
  ruleDown: (number: number) => string;
  /** The name of the value that is looked at. */
  ruleData: string;
  ruleSign: string;
  ruleSigns: SignWords;
  ruleValue: string;
  /** How many shapes and lines of the page it is for. */
  ruleFits: (count: number) => string;
  /** What else a rule from a file changes: the names are those of the file. */
  ruleAlso: (names: string) => string;
  /** A rule that is only for things with one of these tags. */
  ruleTags: (tags: string) => string;
  scaleFrom: string;
  scaleTo: string;
  scaleTarget: string;
  scaleColor: (number: number) => string;
  addScaleColor: string;
  removeScaleColor: (number: number) => string;
  /** A drawing that says what the colors mean. */
  legend: string;
  addLegend: string;
  close: string;
  /** Over the look of a thing that is drawn otherwise. */
  byRule: string;
};

export const RULE_WORDS: Readonly<Record<'en' | 'ja' | 'zh', RuleWords>> = {
  en: {
    rules: 'Style rules',
    rulesHint:
      'Shapes and lines look different when their data matches a rule. Where two rules set the same thing, the upper one wins.',
    editRules: 'Edit the rules…',
    ruleCount: (count) => `${String(count)} ${count === 1 ? 'rule' : 'rules'} on this page`,
    rule: (number) => `Rule ${String(number)}`,
    addRule: 'Add a rule',
    removeRule: (number) => `Delete rule ${String(number)}`,
    ruleUp: (number) => `Move rule ${String(number)} up`,
    ruleDown: (number) => `Move rule ${String(number)} down`,
    ruleData: 'Data',
    ruleSign: 'Condition',
    ruleSigns: {
      '=': 'is',
      '!=': 'is not',
      '<': 'is less than',
      '<=': 'is at most',
      '>': 'is more than',
      '>=': 'is at least',
      contains: 'contains',
      empty: 'is empty',
      notEmpty: 'is not empty',
      scale: 'colors by number',
    },
    ruleValue: 'Value',
    ruleFits: (count) => (count === 1 ? 'Matches 1' : `Matches ${String(count)}`),
    ruleAlso: (names) => `Also changes: ${names}`,
    ruleTags: (tags) => `Only with one of these tags: ${tags}`,
    scaleFrom: 'From',
    scaleTo: 'To',
    scaleTarget: 'What is colored',
    scaleColor: (number) => `Color ${String(number)}`,
    addScaleColor: 'Add a color',
    removeScaleColor: (number) => `Delete color ${String(number)}`,
    legend: 'Legend',
    addLegend: 'Add a legend to the page',
    close: 'Close',
    byRule: 'A style rule of the page changes how this looks.',
  },
  ja: {
    rules: 'スタイルのルール',
    rulesHint:
      'データがルールに合う図形と線の見た目を変えます。同じ所を変えるルールが 2 つあるときは、上のルールを使います。',
    editRules: 'ルールを編集…',
    ruleCount: (count) => `このページのルール: ${String(count)} 件`,
    rule: (number) => `ルール ${String(number)}`,
    addRule: 'ルールを追加',
    removeRule: (number) => `ルール ${String(number)} を削除`,
    ruleUp: (number) => `ルール ${String(number)} を上へ`,
    ruleDown: (number) => `ルール ${String(number)} を下へ`,
    ruleData: 'データ',
    ruleSign: '条件',
    ruleSigns: {
      '=': '同じ',
      '!=': '違う',
      '<': 'より小さい',
      '<=': '以下',
      '>': 'より大きい',
      '>=': '以上',
      contains: '含む',
      empty: '空',
      notEmpty: '空でない',
      scale: '数で色を変える',
    },
    ruleValue: '値',
    ruleFits: (count) => `合うもの: ${String(count)} 個`,
    ruleAlso: (names) => `ほかに変えるもの: ${names}`,
    ruleTags: (tags) => `次のタグのどれかが付いたものだけ: ${tags}`,
    scaleFrom: '最小',
    scaleTo: '最大',
    scaleTarget: '色を付ける所',
    scaleColor: (number) => `色 ${String(number)}`,
    addScaleColor: '色を追加',
    removeScaleColor: (number) => `色 ${String(number)} を削除`,
    legend: '凡例',
    addLegend: '凡例をページに追加',
    close: '閉じる',
    byRule: 'ページのルールで見た目が変わっています。',
  },
  zh: {
    rules: '样式规则',
    rulesHint: '数据符合规则的图形和线条会改变外观。两条规则设置同一项时，以上面的规则为准。',
    editRules: '编辑规则…',
    ruleCount: (count) => `本页规则：${String(count)} 条`,
    rule: (number) => `规则 ${String(number)}`,
    addRule: '添加规则',
    removeRule: (number) => `删除规则 ${String(number)}`,
    ruleUp: (number) => `上移规则 ${String(number)}`,
    ruleDown: (number) => `下移规则 ${String(number)}`,
    ruleData: '数据',
    ruleSign: '条件',
    ruleSigns: {
      '=': '等于',
      '!=': '不等于',
      '<': '小于',
      '<=': '小于或等于',
      '>': '大于',
      '>=': '大于或等于',
      contains: '包含',
      empty: '为空',
      notEmpty: '不为空',
      scale: '按数值变化颜色',
    },
    ruleValue: '值',
    ruleFits: (count) => `符合的有 ${String(count)} 个`,
    ruleAlso: (names) => `还会改变：${names}`,
    ruleTags: (tags) => `仅限带有以下任一标签的对象：${tags}`,
    scaleFrom: '最小',
    scaleTo: '最大',
    scaleTarget: '着色部分',
    scaleColor: (number) => `颜色 ${String(number)}`,
    addScaleColor: '添加颜色',
    removeScaleColor: (number) => `删除颜色 ${String(number)}`,
    legend: '图例',
    addLegend: '在页面上添加图例',
    close: '关闭',
    byRule: '本页的样式规则改变了它的外观。',
  },
};
