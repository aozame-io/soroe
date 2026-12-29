/** デモの章の形と、それを見せる相手。 */
import type { Locator, Page } from '@playwright/test';

import type { Stage, Text } from '../stage';

/** だれの、どんな場面か。コマンドでは、この名前でまとめて選べる */
export const PEOPLE = {
  intro: { en: 'Introduction', ja: 'はじめに', zh: '简介' },
  basics: { en: 'The basics', ja: '基本の使い方', zh: '基本用法' },
  designer: {
    en: 'Use case: checking the design',
    ja: '使う場面：デザインを確認する',
    zh: '使用场景：确认设计',
  },
  reviewer: {
    en: 'Use case: reviewing a change',
    ja: '使う場面：変更をレビューする',
    zh: '使用场景：评审变更',
  },
  developer: {
    en: 'Use case: fixing a failed test',
    ja: '使う場面：落ちたテストを直す',
    zh: '使用场景：修复失败的测试',
  },
} as const satisfies Record<string, Text>;

export type Chapter = {
  /** コマンドで選ぶ名前。動画のファイル名にもなる */
  name: string;
  who: keyof typeof PEOPLE;
  /** 変更前のカタログと、変わったストーリーの一覧が要る章。ビルドしたカタログで見せる */
  reviewed?: true;
  title: Text;
  /** 題の上に、だれの場面かの代わりに出す言葉と、題の代わりに読み上げる文（声は日本語だけ） */
  opening?: { over: Text; words: string };
  /** カタログの URL の `?` より後ろ */
  query: string;
  /** 始める前に開いておくアドオンパネル（タブの `data-panel`） */
  panel?: string;
  act: (stage: Stage) => Promise<void>;
};

/** ボタンに打ち込むラベル。画面の言葉と同じ言語で書く */
export const LABEL = { en: 'Add a subtask', ja: 'サブタスクを足す', zh: '添加子任务' } as const;

/** サイドバーの部品の行。閉じているので、押して中のストーリーを出す */
export const branch = (page: Page, name: string): Locator =>
  page.locator('aside').getByRole('treeitem').getByRole('button', { name, exact: true });
