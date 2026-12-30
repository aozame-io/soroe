/** デモの舞台。台本（chapters/）に渡す道具をまとめる。画面に足す絵は overlay.ts。 */
import {
  createHand,
  createNarrator,
  type Hand,
  type Sound,
  type Voice,
} from '@aozame/dev-tools/film';

import type { Locale, Ui } from '../screenshots/ui';
import { checkFonts } from '../screenshots/webFonts';
import { revealRow, showCard, type Card } from './card';
import { addBand, frameTarget } from './overlay';

/** 3 つの言語で書いた文 */
export type Text = Record<Locale, string>;

export type Stage = Ui &
  Hand & {
    /**
     * 字幕を出して読み上げる。次の字幕まで出したままにする。
     *
     * 日本語の文の `|` は、次の操作をする所。マウスは話している間に動き、`|` まで読んだときに押す。`|` があれば
     * 読み終わりを待たずに台本を先へ進め、無ければ読み終わるまで待つ。
     */
    say: (text: Text) => Promise<void>;
    /** 数字の札を、カタログの上に出す。行は `reveal` で 1 つずつ見せる */
    card: (card: Card) => Promise<void>;
    /** 札の次の行を見せる。その行の話を始める前に呼ぶ */
    reveal: () => Promise<void>;
    /** 話し終わるのを待つ */
    quiet: () => Promise<void>;
  };

/** 1 文字を読むのにかかる時間（ミリ秒）。日本語と中国語は 1 文字の中身が多い */
const PER_LETTER: Record<Locale, number> = { en: 45, ja: 110, zh: 130 };
const SHORTEST = 1400;

export type StageOptions = {
  ui: Ui;
  /** マウスを置いておく所 */
  start: { x: number; y: number };
  speed: number;
  /** 読み上げる声。無ければ、読むのにかかる時間だけ字幕を見せる */
  voice: Voice | undefined;
  /** 声を鳴らし始める */
  play: (sound: Sound) => unknown;
};

export async function createStage({ ui, start, speed, voice, play }: StageOptions): Promise<Stage> {
  const { page, locale } = ui;
  await addBand(page, locale);
  const narrator = createNarrator({
    page,
    ...(voice === undefined ? {} : { voice }),
    play,
    check: checkFonts,
    show: (words) =>
      page.locator('#demo-caption').evaluate((caption, shown) => {
        caption.textContent = shown;
      }, words),
    reading: (words) => Math.max(SHORTEST, words.length * PER_LETTER[locale]) / speed,
  });
  const { quiet, beat } = narrator;
  const hand = createHand(page, { start, speed, beat });
  return {
    ...ui,
    ...hand,
    quiet,
    async click(target) {
      await frameTarget(page, target);
      await hand.click(target);
    },
    async openPanel(id) {
      // 幅が足りずにメニューに入ったタブは、マウスを動かさずに開く
      const tab = page.locator(`[role="tab"][data-panel="${id}"]`);
      if (!(await tab.isVisible())) {
        await ui.openPanel(id);
        return;
      }
      await frameTarget(page, tab);
      await hand.click(tab);
    },
    async say(text) {
      await narrator.say(text[locale]);
    },
    async card(card) {
      await quiet();
      await showCard(page, card, locale);
    },
    async reveal() {
      const due = beat.next();
      if (due !== undefined) {
        await page.waitForTimeout(Math.max(0, due - Date.now()));
        beat.done(due);
      }
      await revealRow(page);
    },
  };
}
