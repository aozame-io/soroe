import {
  enGuideEditor,
  jaGuideEditor,
  zhHansGuideEditor,
  type GuideEditorWords,
} from './wordsGuideEditor';

/** The words of a guide over the screen. They are part of `Words` (./words.ts). */
export type GuideWords = GuideEditorWords & {
  guideNext: string;
  guideBack: string;
  /** Said when what the step is about is not on the screen. */
  guideMissing: string;
  /** Said when the field of the step is still empty. */
  guideFill: string;
};

export const enGuide: GuideWords = {
  ...enGuideEditor,
  guideNext: 'Next',
  guideBack: 'Back',
  guideMissing: 'This is not on the screen right now.',
  guideFill: 'Fill this in first.',
};

export const jaGuide: GuideWords = {
  ...jaGuideEditor,
  guideNext: '次へ',
  guideBack: '戻る',
  guideMissing: '説明する場所が、いまの画面に見つかりません。',
  guideFill: '先にここを入力してください。',
};

export const zhHansGuide: GuideWords = {
  ...zhHansGuideEditor,
  guideNext: '下一步',
  guideBack: '上一步',
  guideMissing: '当前画面上没有找到要说明的位置。',
  guideFill: '请先填写此处。',
};
