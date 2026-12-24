/** The words of the calculator. They are part of `Words` (./words.ts). */
export type CalcWords = {
  /** The name of the calculator and of its display for screen readers, where the app gives none. */
  calculator: string;
  calcResult: string;
  /** The names of the keys that show a sign. */
  calcAdd: string;
  calcSubtract: string;
  calcMultiply: string;
  calcDivide: string;
  calcEquals: string;
  calcPercent: string;
  calcNegate: string;
  calcPoint: string;
  calcErase: string;
  /** Shown and said in place of a number. */
  cannotDivideByZero: string;
  tooLargeToShow: string;
  /** The button that hands the number to the app. */
  useResult: string;
};

export const enCalc: CalcWords = {
  calculator: 'Calculator',
  calcResult: 'Result',
  calcAdd: 'Add',
  calcSubtract: 'Subtract',
  calcMultiply: 'Multiply',
  calcDivide: 'Divide',
  calcEquals: 'Equals',
  calcPercent: 'Percent',
  calcNegate: 'Change sign',
  calcPoint: 'Decimal point',
  calcErase: 'Delete last digit',
  cannotDivideByZero: 'Cannot divide by zero',
  tooLargeToShow: 'Too large to show',
  useResult: 'Use this number',
};

export const jaCalc: CalcWords = {
  calculator: '電卓',
  calcResult: '結果',
  calcAdd: '足す',
  calcSubtract: '引く',
  calcMultiply: '掛ける',
  calcDivide: '割る',
  calcEquals: 'イコール',
  calcPercent: 'パーセント',
  calcNegate: '正負を入れ替える',
  calcPoint: '小数点',
  calcErase: '1 文字消す',
  cannotDivideByZero: '0 では割れません',
  tooLargeToShow: '桁が多すぎて表示できません',
  useResult: 'この数を使う',
};

export const zhHansCalc: CalcWords = {
  calculator: '计算器',
  calcResult: '结果',
  calcAdd: '加',
  calcSubtract: '减',
  calcMultiply: '乘',
  calcDivide: '除',
  calcEquals: '等于',
  calcPercent: '百分比',
  calcNegate: '正负号',
  calcPoint: '小数点',
  calcErase: '删除最后一位',
  cannotDivideByZero: '不能除以 0',
  tooLargeToShow: '位数太多，无法显示',
  useResult: '使用这个数',
};
