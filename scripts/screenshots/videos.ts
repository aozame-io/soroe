/**
 * ガイドに載せる短い動画。動かして初めて伝わる機能（値を変えると描き直る、スライダーで見比べる、など）だけを撮る。
 *
 * 録画のしかたとマウスの動きは @aozame/dev-tools/film。
 * 機能の画面と同じく、ガイドの 3 つの言語の画面で撮る（英語は docs/images/、ほかは docs/images/<言語>/）。
 */
import { basename, join } from 'node:path';

import { createHand, showPointer, startRecording, type Hand } from '@aozame/dev-tools/film';
import type { Browser } from '@playwright/test';

import { SHOWCASE_EXAMPLE } from './feature';
import { findFfmpeg } from './film';
import { createUi, LOCALES, saveData, waitForPreview, type Locale, type Ui } from './ui';
import { checkFonts, injectWebFonts } from './webFonts';

export type Video = {
  /** docs/images/<name>.mp4（訳のページ用は docs/images/ja/ と docs/images/zh/ の同じ名前） */
  name: string;
  /** カタログの URL の `?` より後ろ */
  query: string;
  /** 撮るカタログ。省くとショーケース */
  example?: string;
  act: (ui: Ui, hand: Hand) => Promise<void>;
};

const SIZE = { width: 1280, height: 720 };
const CENTER = { x: SIZE.width / 2, y: SIZE.height / 2 };
const story = (id: string, more = ''): string => `path=/story/${id}${more}`;

/** コントロールに打ち込むラベル。画面の言葉と同じ言語で書く */
const LABEL = { en: 'Add a subtask', ja: 'サブタスクを足す', zh: '添加子任务' } as const;

export const VIDEOS: Video[] = [
  {
    name: 'controls',
    query: story('components-button--primary'),
    async act({ page, panelBody, locale }, hand) {
      const label = panelBody.getByRole('textbox').first();
      await hand.click(label);
      await page.keyboard.press('ControlOrMeta+A');
      await hand.type(LABEL[locale]);
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'danger' }));
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'ghost' }));
      await hand.pause(500);
      await hand.click(panelBody.getByRole('radio', { name: 'primary' }));
      await hand.pause(900);
    },
  },
  {
    name: 'compare',
    query: story('components-promobanner--playground', '&compare=slider&panel=false'),
    async act({ page, t }, hand) {
      const handle = page.getByRole('slider').first();
      const box = await handle.boundingBox();
      if (box === null) throw new Error('スライダーが無い');
      const y = box.y + box.height / 2;
      const x = box.x + box.width / 2;
      await hand.drag([
        { x, y },
        { x: x - 190, y },
        { x: x + 190, y },
        { x, y },
      ]);
      await hand.pause(400);
      await hand.click(page.getByText(t('Side by side'), { exact: true }));
      await hand.pause(1200);
      await hand.click(page.getByText(t('Difference'), { exact: true }));
      await hand.pause(1500);
    },
  },
  {
    name: 'viewport',
    query: story('pages-projects--default', '&panel=false'),
    async act({ page, tool, button }, hand) {
      await hand.click(tool('Viewport'));
      await hand.click(page.locator('[role="option"][data-value="phone"]'));
      await hand.pause(900);
      await hand.click(button('Device frame'));
      await hand.pause(900);
      await hand.click(button('Rotate viewport'));
      await hand.pause(1400);
    },
  },
  {
    name: 'search',
    query: story('pages-dashboard--default'),
    async act({ page, preview, t }, hand) {
      await hand.click(page.locator('aside button', { hasText: t('Search') }).first());
      await hand.type('milestone');
      const result = page.locator('#soroe-search [role="option"]').last();
      await hand.pause(700);
      await hand.click(result);
      await preview.locator('#docs-root:not([hidden])').waitFor();
      await hand.pause(1800);
    },
  },
  {
    name: 'draw',
    // サイドバーを閉じないと、道具がツールバーに入りきらない
    query: story('components-statcard--down', '&panel=false&nav=false'),
    async act({ preview, tool, button, pointIn }, hand) {
      await hand.click(tool('Draw'));
      const { x, y } = await pointIn(preview.locator('.stat__value').first());
      const circle = Array.from({ length: 25 }, (_, step) => {
        const angle = (step / 24) * Math.PI * 2.1 - Math.PI;
        return { x: x + Math.cos(angle) * 92, y: y + Math.sin(angle) * 34 };
      });
      await hand.drag(circle);
      await hand.pause(300);
      await hand.click(button('Arrow'));
      await hand.drag([
        { x: x + 260, y: y - 120 },
        { x: x + 110, y: y - 30 },
      ]);
      await hand.pause(1400);
    },
  },
  {
    name: 'interactions',
    query: story('pages-newproject--from-name-to-invite'),
    async act({ openPanel, button }, hand) {
      await openPanel('interactions');
      await hand.pause(600);
      await hand.click(button('Rerun'));
      await hand.pause(3500);
    },
  },
];

/** `video` を撮って、docs/images/<name>.mp4 に書く。返すのは書いたファイル（リポジトリからのパス）。 */
export async function record(
  browser: Browser,
  base: string,
  video: Video,
  root: string,
  locale: Locale,
): Promise<string> {
  const context = await browser.newContext({ viewport: SIZE, locale: LOCALES[locale].browser });
  try {
    await context.addInitScript(saveData);
    await injectWebFonts(context, locale);
    await showPointer(context, 20);
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const ui = createUi(page, locale);
    await page.goto(`${base}/${basename(video.example ?? SHOWCASE_EXAMPLE)}/?${video.query}`);
    await waitForPreview(ui);
    await ui.settle();
    await page.mouse.move(CENTER.x, CENTER.y);

    const film = await startRecording(page, { ffmpeg: await findFfmpeg() });
    await page.waitForTimeout(500);
    await video.act(ui, createHand(page, { start: CENTER }));
    await checkFonts(page);
    const file = `docs/images/${locale === 'en' ? '' : `${locale}/`}${video.name}.mp4`;
    await film.save(join(root, file));
    return file;
  } finally {
    await context.close();
  }
}
