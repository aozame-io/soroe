/**
 * サイトは、Soroe と Soroe UI（docs/ui/ と訳の ui/）を別々のサイトとして見せる。ビルドは 1 つで、
 * どちらの側のページかをここで決め、設定（config.ts の uiSites）と画面（theme/）が切り替える。
 */
import { translationOf } from './locales';

/** 目次のあるフォルダ。サイトはこの単位で分かれていて、トップページ・ヘッダー・サイドバー・検索がそれぞれにある */
export const PARTS = ['', 'ui/'] as const;
export type Part = (typeof PARTS)[number];

/** docs/ のページ（訳も）が、どちらの側のものか */
export const partOf = (page: string): Part =>
  (translationOf(page)?.source ?? page).startsWith('ui/') ? 'ui/' : '';

type UiLabels = {
  description: string;
  guide: string;
  components: string;
  icons: string;
  catalog: string;
  /** Soroe のサイトへ戻るリンク */
  soroe: string;
};

/** Soroe UI の側のヘッダーと、検索エンジンに出す説明。キーは言語で、英語は `root` */
export const UI_LABELS: Record<string, UiLabels> & { root: UiLabels } = {
  root: {
    description:
      'Accessible UI components for React, Preact and hono/jsx, with no dependencies and no CSS to import.',
    guide: 'Guide',
    components: 'Components',
    icons: 'Icons',
    catalog: 'Catalog',
    soroe: 'Go to Soroe',
  },
  ja: {
    description:
      'React、Preact、hono/jsx で使える、アクセシブルな UI 部品。依存パッケージも CSS の読み込みも要りません。',
    guide: 'ガイド',
    components: '部品',
    icons: 'アイコン',
    catalog: 'カタログ',
    soroe: 'Soroe のサイトへ',
  },
  zh: {
    description: '用于 React、Preact 和 hono/jsx 的无障碍 UI 组件，没有依赖，也不用导入 CSS。',
    guide: '指南',
    components: '组件',
    icons: '图标',
    catalog: '目录',
    soroe: '前往 Soroe',
  },
};
