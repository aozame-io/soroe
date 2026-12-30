/** 機能の画面 1 枚の決め方と、一覧（features*.ts）が使う小さな道具。 */
import type { Page } from '@playwright/test';

import type { Locale, Region, Ui } from './ui';

export type Feature = {
  /** docs/images/<name>.webp（訳のページ用は docs/images/ja/ と docs/images/zh/ の同じ名前） */
  name: string;
  /** カタログの URL の `?` より後ろ */
  query: string;
  /** 撮るカタログ。省くとショーケース */
  example?: string;
  /** ビルドしたカタログではなく、ショーケースの dev サーバー（scripts/media/screenshots/devShowcase.ts）で撮る */
  dev?: true;
  /** 撮る言語。省くと 3 つとも */
  locales?: readonly Locale[];
  colorScheme?: 'light' | 'dark';
  viewport?: { width: number; height: number };
  /** スマートフォンとして開く。窓を狭めただけでは、スマートフォンの並びにならない（src/ui/manager/narrow.ts） */
  phone?: true;
  /** 切り出す範囲。省くと画面全体 */
  region?: Region;
  /** ストーリーやドキュメントの無いページ（一覧など）は false */
  preview?: false;
  /** カタログを開く前の用意 */
  prepare?: (page: Page) => Promise<void>;
  /** 開いてから撮るまでの操作 */
  act?: (ui: Ui) => Promise<void>;
};

export const SHOWCASE_EXAMPLE = 'examples/showcase';

export const story = (id: string, more = ''): string => `path=/story/${id}${more}`;

export const docs = (id: string): string => `path=/docs/${id}`;

/** 道具が多いショーケースでも、ボタンが「ほかのツール」に畳まれない幅 */
export const WIDE = { width: 1600, height: 800 };

/** ツールを入れてから、プレビューの中がそのツールの動きになるまでの待ち（ミリ秒）。外から見える印が無い */
export const TOOL_STARTS = 300;
