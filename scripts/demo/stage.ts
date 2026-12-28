/** デモの舞台。台本（chapters/）に渡す道具をまとめる。画面に足す絵は overlay.ts。 */
import { createHand, type Hand } from '../screenshots/hand';
import type { Locale, Ui } from '../screenshots/ui';
import { hideCard, revealRow, showCard, type Card } from './card';
import { addBand, frameTarget, showCode } from './overlay';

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
    /** ファイルを書き換える（dev サーバーが追いつくのを見せる）。直す行も画面に出す。パスはカタログから */
    edit: (file: string, from: string, to: string) => Promise<void>;
    /** 数字の札を、カタログの上に出す。行は `reveal` で 1 つずつ見せる */
    card: (card: Card) => Promise<void>;
    /** 札の次の行を見せる。字幕に `|` があれば、そこまで読んだときに見せる */
    reveal: () => Promise<void>;
    /** 札を片づける */
    putAway: () => Promise<void>;
    /** 話し終わるのを待つ */
    quiet: () => Promise<void>;
    /** 書き換えたファイルを元に戻す。章の途中で終わっても、次の章に残さない */
    restore: () => Promise<void>;
  };

/** 1 文字を読むのにかかる時間（ミリ秒）。日本語と中国語は 1 文字の中身が多い */
const PER_LETTER: Record<Locale, number> = { en: 45, ja: 110, zh: 130 };
const SHORTEST = 1400;
/** 読み上げが終わってから、次に動くまでの間（ミリ秒） */
const BREATH = 350;

/** 言葉より、これだけ遅れて操作したら知らせる（ミリ秒）。台本の `|` が早すぎる */
const LATE = 300;

/** 直す行を見せてから、保存するまでの間（ミリ秒） */
const CODE_TIME = 2200;

/** 話している文の、`|` を読む時刻と、読み終わる時刻（`Date.now()` の値） */
export type Spoken = { cues: number[]; ends: number };

export type StageOptions = {
  ui: Ui;
  /** マウスを置いておく所 */
  start: { x: number; y: number };
  speed: number;
  /** カタログのフォルダ */
  dir: string;
  /** 文を読み上げ始める。声が無ければ undefined を返す */
  speak: (words: string) => Promise<Spoken | undefined>;
};

export async function createStage({ ui, start, speed, dir, speak }: StageOptions): Promise<Stage> {
  const { page, locale } = ui;
  await addBand(page, locale);
  /** 書き換える前の中身 */
  const originals = new Map<string, string>();
  /** いま話している文 */
  let talk: Spoken & { words: string } = { cues: [], ends: 0, words: '' };
  const until = (time: number): Promise<void> =>
    page.waitForTimeout(Math.max(0, time - Date.now()));
  const next = (): number | undefined => talk.cues.shift();
  const done = (due: number): void => {
    const late = Date.now() - due;
    if (late > LATE) console.warn(`操作が言葉より ${String(late)} ミリ秒遅い: ${talk.words}`);
  };
  /** 言葉に合わせる所ならそこまで、そうでなければ `otherwise` だけ待つ */
  const beat = async (otherwise: number): Promise<void> => {
    const due = next();
    if (due === undefined) await page.waitForTimeout(otherwise / speed);
    else {
      await until(due);
      done(due);
    }
  };
  const quiet = (): Promise<void> => until(talk.ends);
  const hand = createHand(page, start, speed, { next, done });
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
      await quiet();
      const words = text[locale].replaceAll('|', '');
      await page.locator('#demo-caption').evaluate((caption, shown) => {
        caption.textContent = shown;
      }, words);
      const reading = Math.max(SHORTEST, words.length * PER_LETTER[locale]) / speed;
      const spoken = await speak(text[locale]);
      if (spoken === undefined) {
        await page.waitForTimeout(reading);
        return;
      }
      talk = { cues: spoken.cues, ends: spoken.ends + BREATH, words };
      if (talk.cues.length === 0) await quiet();
    },
    async edit(file, from, to) {
      const path = `${dir}/${file}`;
      const text = await Bun.file(path).text();
      if (!text.includes(from)) throw new Error(`${file} に「${from}」が無い。台本も直す`);
      if (!originals.has(path)) originals.set(path, text);
      await showCode(page, file, from, to);
      await beat(CODE_TIME);
      await Bun.write(
        path,
        text.replace(from, () => to),
      );
    },
    async card(card) {
      await quiet();
      await showCard(page, card, locale);
    },
    async reveal() {
      await beat(0);
      await revealRow(page);
    },
    async putAway() {
      await quiet();
      await hideCard(page);
    },
    async restore() {
      await Promise.all([...originals].map(([path, text]) => Bun.write(path, text)));
    },
  };
}
