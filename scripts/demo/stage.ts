/** デモの舞台。字幕の帯と、押した所の波紋を足し、台本（chapters.ts）に渡す道具をまとめる。 */
import type { Page } from '@playwright/test';

import { createHand, type Hand } from '../screenshots/hand';
import { LOCALES, type Locale, type Ui } from '../screenshots/ui';

export const isLocale = (value: string): value is Locale => Object.keys(LOCALES).includes(value);

/** 3 つの言語で書いた文 */
export type Text = Record<Locale, string>;

export type Stage = Ui &
  Hand & {
    /** 字幕を出し、読み終わるくらいまで待つ。次の字幕まで出したままにする */
    say: (text: Text) => Promise<void>;
    /** ファイルを書き換える（dev サーバーが追いつくのを見せる）。直す行も画面に出す。パスはカタログから */
    edit: (file: string, from: string, to: string) => Promise<void>;
    /** 画面の操作で書き換わるファイルを覚えておく。返す関数に渡した文字の入った行を、書き換わった行として画面に出す */
    watchFile: (file: string) => Promise<(words: string) => Promise<void>>;
    /** 書き換えたファイルを元に戻す。章の途中で終わっても、次の章に残さない */
    restore: () => Promise<void>;
  };

/** 字幕の帯の高さ（ピクセル）。カタログはその分だけ縮めるので、字幕が画面を隠さない */
const BAND = 72;

/** 1 文字を読むのにかかる時間（ミリ秒）。日本語と中国語は 1 文字の中身が多い */
const PER_LETTER: Record<Locale, number> = { en: 45, ja: 110, zh: 130 };
const SHORTEST = 1400;

/**
 * ブラウザーの中で動く。Chrome の「このページを翻訳しますか」を、窓の右上に出させない。
 * Chrome の表示言語と違う言語の画面（英語と中国語）で出る。
 */
export function declineTranslation(): void {
  document.addEventListener('DOMContentLoaded', () => {
    const meta = document.createElement('meta');
    meta.name = 'google';
    meta.content = 'notranslate';
    document.head.append(meta);
  });
}

/** ブラウザーの中で動く。押した所に波紋を出す（iframe の中のクリックも、外の画面に描く） */
export function drawClicks(): void {
  globalThis.addEventListener(
    'pointerdown',
    (event) => {
      // ストーリーのテストが起こしたクリックには出さない
      if (!(event instanceof PointerEvent) || !event.isTrusted || globalThis.top === null) return;
      const frame = globalThis.frameElement?.getBoundingClientRect();
      const ring = globalThis.top.document.createElement('div');
      const x = event.clientX + (frame?.x ?? 0);
      const y = event.clientY + (frame?.y ?? 0);
      ring.style.cssText = `position:fixed;left:${String(x - 18)}px;top:${String(y - 18)}px;z-index:2147483646;width:36px;height:36px;border:3px solid #7c7cf0;border-radius:50%;box-sizing:border-box;pointer-events:none`;
      globalThis.top.document.body.append(ring);
      const spread = ring.animate(
        [
          { transform: 'scale(.3)', opacity: 1 },
          { transform: 'scale(1.4)', opacity: 0 },
        ],
        { duration: 500, easing: 'ease-out' },
      );
      spread.addEventListener('finish', () => {
        ring.remove();
      });
    },
    true,
  );
}

/** カタログを帯の分だけ縮め、下に字幕の帯を置く */
async function addBand(page: Page): Promise<void> {
  await page.evaluate((band) => {
    const style = document.createElement('style');
    style.textContent = `
      body { height: calc(100% - ${String(band)}px) !important; }
      #demo-caption {
        position: fixed; inset: auto 0 0; z-index: 2147483645; box-sizing: border-box; height: ${String(band)}px;
        display: grid; place-items: center; padding: 0 240px; background: #17171c; color: #fff;
        font: 600 22px/1.4 system-ui, "Hiragino Sans", "Noto Sans CJK JP", sans-serif; text-align: center;
        text-wrap: balance; pointer-events: none;
      }
      #demo-code {
        position: fixed; inset: auto 32px ${String(band + 24)}px auto; z-index: 2147483645; padding: 14px 18px;
        border-radius: 10px; background: #17171c; color: #a9a9b8; box-shadow: 0 8px 30px #0004;
        font: 15px/1.7 ui-monospace, Menlo, monospace; white-space: pre; pointer-events: none;
      }
      #demo-code :nth-child(2) { color: #ff9b9b; }
      #demo-code :nth-child(3) { color: #8fe3a5; }
      #demo-title {
        position: fixed; inset: 0; z-index: 2147483645; display: grid; place-content: center; gap: 12px;
        background: #17171c; color: #fff; text-align: center; pointer-events: none;
        font: 700 48px/1.3 system-ui, "Hiragino Sans", "Noto Sans CJK JP", sans-serif;
      }
      #demo-title small { font-size: 24px; font-weight: 400; opacity: .75; }
      #demo-locale {
        position: fixed; right: 16px; bottom: ${String((band - 36) / 2)}px; z-index: 2147483646;
        display: flex; gap: 2px; height: 36px;
      }
      #demo-locale button {
        padding: 0 12px; border: 0; border-radius: 999px; cursor: pointer; background: transparent; color: #fff;
        font: 600 13px system-ui, sans-serif;
      }
      #demo-locale button[aria-pressed="true"] { background: #5b5bd6; }
    `;
    document.head.append(style);
    const caption = document.createElement('div');
    caption.id = 'demo-caption';
    document.body.append(caption);
    // 高さが変わったことを、開いている画面に知らせる
    globalThis.dispatchEvent(new Event('resize'));
  }, BAND);
}

/** 直す行を見せてから、保存するまでの間（ミリ秒） */
const CODE_TIME = 2200;

/** 直すファイルの名前と、前後の行を、字幕の上に出す。前に出したものとは入れ替える */
async function showCode(page: Page, file: string, before: string, after: string): Promise<void> {
  await page.evaluate(
    ([name, removed, added]) => {
      document.querySelector('#demo-code')?.remove();
      const card = document.createElement('div');
      card.id = 'demo-code';
      card.append(
        ...[name, `− ${removed ?? ''}`, `+ ${added ?? ''}`].map((text) => {
          const line = document.createElement('div');
          line.textContent = text ?? '';
          return line;
        }),
      );
      document.body.append(card);
    },
    [file, before, after],
  );
}

/** 章の題を、だれの話かと一緒に、画面いっぱいに出す。返すのは消す関数 */
export async function showTitle(
  page: Page,
  title: string,
  who: string,
): Promise<() => Promise<void>> {
  await page.evaluate(
    ([big, small]) => {
      const card = document.createElement('div');
      card.id = 'demo-title';
      const under = document.createElement('small');
      under.textContent = small ?? '';
      card.append(under, big ?? '');
      document.body.append(card);
    },
    [title, who],
  );
  return async () => {
    await page.locator('#demo-title').evaluate(async (card) => {
      await card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400 }).finished;
      card.remove();
    });
  };
}

/** 言語の切り替えの表示。どの言語の画面でも読めるように、その言語で書く */
const NAMES: Record<Locale, string> = { ja: '日本語', en: 'English', zh: '中文' };

/** 言語の切り替えを、字幕の帯の右端に出す（人が見るときだけ）。選ぶと `choose` を呼ぶ */
export async function addLocalePicker(
  page: Page,
  current: Locale,
  choose: (locale: Locale) => void,
): Promise<void> {
  await page.exposeFunction('demoChooseLocale', (value: string) => {
    if (isLocale(value) && value !== current) choose(value);
  });
  await page.evaluate(
    ([names, selected]) => {
      const picker = document.createElement('div');
      picker.id = 'demo-locale';
      picker.append(
        ...Object.entries(names).map(([value, name]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = name;
          button.ariaPressed = String(value === selected);
          button.addEventListener('click', () => {
            const run: unknown = Reflect.get(globalThis, 'demoChooseLocale');
            if (typeof run === 'function') Reflect.apply(run, undefined, [value]);
          });
          return button;
        }),
      );
      document.body.append(picker);
    },
    [NAMES, current] as const,
  );
}

export type StageOptions = {
  ui: Ui;
  /** マウスを置いておく所 */
  start: { x: number; y: number };
  speed: number;
  /** カタログのフォルダ */
  dir: string;
};

export async function createStage({ ui, start, speed, dir }: StageOptions): Promise<Stage> {
  const { page, locale } = ui;
  await addBand(page);
  /** 書き換える前の中身 */
  const originals = new Map<string, string>();
  return {
    ...ui,
    ...createHand(page, start, speed),
    async say(text) {
      const words = text[locale];
      await page.locator('#demo-caption').evaluate((caption, shown) => {
        caption.textContent = shown;
      }, words);
      await page.waitForTimeout(Math.max(SHORTEST, words.length * PER_LETTER[locale]) / speed);
    },
    async edit(file, from, to) {
      const path = `${dir}/${file}`;
      const text = await Bun.file(path).text();
      if (!text.includes(from)) throw new Error(`${file} に「${from}」が無い。台本も直す`);
      if (!originals.has(path)) originals.set(path, text);
      await showCode(page, file, from, to);
      await page.waitForTimeout(CODE_TIME / speed);
      await Bun.write(
        path,
        text.replace(from, () => to),
      );
    },
    async watchFile(file) {
      const path = `${dir}/${file}`;
      const before = await Bun.file(path).text();
      if (!originals.has(path)) originals.set(path, before);
      return async (words) => {
        const [old, now] = [before, await Bun.file(path).text()].map((text) => text.split('\n'));
        const removed = old?.find((line) => now?.includes(line) === false) ?? '';
        const added = now?.find((line) => line.includes(words));
        if (added === undefined) throw new Error(`${file} が書き換わっていない`);
        await showCode(page, file, removed.trim(), added.trim());
        await page.waitForTimeout(CODE_TIME / speed);
      };
    },
    async restore() {
      await Promise.all([...originals].map(([path, text]) => Bun.write(path, text)));
    },
  };
}
