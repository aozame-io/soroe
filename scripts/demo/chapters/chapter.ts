/** デモの章の形と、それを見せる相手。 */
import type { Stage, Text } from '../stage';

/** だれの、どんな場面か。コマンドでは、この名前でまとめて選べる */
export const PEOPLE = {
  basics: { en: 'The basics', ja: '基本の使い方', zh: '基本用法' },
  designer: { en: 'Checking the design', ja: 'デザインを確認する人', zh: '确认设计的人' },
  reviewer: { en: 'Reviewing a change', ja: '変更をレビューする人', zh: '评审变更的人' },
  developer: { en: 'Building it', ja: '実装する人', zh: '负责实现的人' },
} as const satisfies Record<string, Text>;

export type Chapter = {
  /** コマンドで選ぶ名前。動画のファイル名にもなる */
  name: string;
  who: keyof typeof PEOPLE;
  /** 変更前のカタログと、変わったストーリーの一覧が要る章。ビルドしたカタログで見せる */
  reviewed?: true;
  /** ストーリーやドキュメントの出ないページ（変更の一覧）なら false */
  preview?: false;
  title: Text;
  /** カタログの URL の `?` より後ろ */
  query: string;
  act: (stage: Stage) => Promise<void>;
};

/** ボタンに打ち込むラベル。画面の言葉と同じ言語で書く */
export const LABEL = { en: 'Buy two bags', ja: '2 袋まとめて買う', zh: '一次买两袋' } as const;
