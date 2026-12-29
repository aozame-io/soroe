/**
 * 機能の画面（scripts/screenshots/features.ts）と動画（videos.ts）を撮るときの、カタログの画面の操作。
 *
 * 画面の言葉は言語で変わるので、ボタンは英語の文言（`src/client/locales` のキー）で指し、ここで訳してから探す。
 */
import type { FrameLocator, Locator, Page } from '@playwright/test';

import { part } from '../../e2e/part';
import { ja } from '../../src/client/locales/ja';
import { zhCn } from '../../src/client/locales/zhCn';

/** 英語の文言。カタログの UI の辞書のキー */
type Words = keyof typeof ja;

/** ガイドの言語と、その画面を撮るブラウザーの言語、UI の辞書 */
export const LOCALES = {
  en: { browser: 'en-US', words: undefined },
  ja: { browser: 'ja-JP', words: ja },
  zh: { browser: 'zh-CN', words: zhCn },
} as const;

export type Locale = keyof typeof LOCALES;

/** 切り出す範囲。画面のどの部分かを、左上と右下の部品で言う */
export type Region = 'window' | 'sidebar' | 'main' | 'canvas' | 'panel';

const REGIONS: Record<Exclude<Region, 'window'>, string> = {
  sidebar: 'aside',
  main: 'main',
  canvas: part('canvas-area'),
  panel: `section${part('panel')}`,
};

export type Ui = {
  page: Page;
  /** ストーリーやドキュメントが描かれる iframe */
  preview: FrameLocator;
  locale: Locale;
  /** 英語の文言を、撮っている言語の画面の文言にする */
  t: (text: Words) => string;
  /** ツールバーのボタン。ショートカット（`[M]`）や選んだ値（`: Phone`）が後ろに付いていても見つける */
  tool: (label: Words) => Locator;
  /** 名前で探すボタン（サイドバーやメニューの中） */
  button: (label: Words) => Locator;
  /** アドオンパネルのタブを開く。`id` はタブの `data-panel` */
  openPanel: (id: string) => Promise<void>;
  /** 開いているアドオンパネルの中身 */
  panelBody: Locator;
  /** プレビューの中の要素の、ページ全体での位置（マウスを動かす先） */
  pointIn: (target: Locator, at?: { x: number; y: number }) => Promise<{ x: number; y: number }>;
  /** 描画が落ち着くのを待つ */
  settle: () => Promise<void>;
};

export function createUi(page: Page, locale: Locale): Ui {
  const { words } = LOCALES[locale];
  const t = (text: Words): string => words?.[text] ?? text;
  const preview = page.frameLocator('#storybook-preview-iframe');
  const panelBody = page.locator(part('panel-body'));
  return {
    page,
    preview,
    locale,
    t,
    // メニューを開くツールには、button ではなく details の summary のものがある
    tool: (label) =>
      page
        .getByRole('toolbar')
        .locator(`:is(button, summary)[aria-label^="${t(label)}"]`)
        .first(),
    button: (label) => page.getByRole('button', { name: t(label), exact: true }),
    panelBody,
    async openPanel(id) {
      const tab = page.locator(`[role="tab"][data-panel="${id}"]`);
      if (!(await tab.isVisible())) {
        // 幅が足りないと、後ろのタブは「ほかのパネル」の一覧に入る
        const name = (await tab.textContent()) ?? '';
        await page.getByRole('button', { name: t('More panels') }).click();
        await page.getByRole('option', { name }).click();
        return;
      }
      await tab.click();
    },
    async pointIn(target, at) {
      const box = await target.boundingBox();
      if (box === null) throw new Error('要素が画面に無い');
      return { x: box.x + (at?.x ?? box.width / 2), y: box.y + (at?.y ?? box.height / 2) };
    },
    async settle() {
      // 一覧（grid）は枠が多く、既定の 10 秒では読み終わらないことがある
      await page.waitForLoadState('networkidle', { timeout: 30_000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve();
            });
          });
        });
      });
    },
  };
}

/** 意味の近いものを探すアドオンは、初めの 1 回だけモデルの用意に時間がかかる。「準備しています…」が消えるまで待つ */
export async function searchIsReady(page: Page): Promise<void> {
  const hits = page.locator('#soroe-search [data-kind="page"]');
  await hits.first().waitFor();
  await page
    .locator('#soroe-search')
    .getByText(/Getting ready…|準備しています…|正在准备…/u)
    .waitFor({ state: 'hidden', timeout: 30_000 });
}

/** `region` の範囲（CSS ピクセル）。`window` は画面全体なので undefined */
export async function boxOf(
  page: Page,
  region: Region,
): Promise<{ x: number; y: number; width: number; height: number } | undefined> {
  if (region === 'window') return undefined;
  const box = await page.locator(REGIONS[region]).first().boundingBox();
  if (box === null) throw new Error(`${region} が画面に無い`);
  return box;
}

/** ストーリーかドキュメントが描かれるまで待つ */
export async function waitForPreview(ui: Ui): Promise<void> {
  await ui.preview
    .locator('#storybook-root:not(:empty), #docs-root:not([hidden])')
    .first()
    .waitFor();
}
