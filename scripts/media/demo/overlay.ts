/** デモの画面に足す絵。題、字幕の帯、押す所の枠と波紋、言語の切り替え。 */
import type { CDPSession, Locator, Page } from '@playwright/test';

import { LOCALES, type Locale } from '../screenshots/ui';

export const isLocale = (value: string): value is Locale => Object.keys(LOCALES).includes(value);

/** 字幕の帯の高さ（ピクセル）。カタログはその分だけ縮めるので、字幕が画面を隠さない */
export const BAND = 116;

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

/** ブラウザーの中で動く。押す所の枠を消し、押した所に波紋を出す（iframe の中のクリックも、外の画面に描く） */
export function drawClicks(): void {
  globalThis.addEventListener(
    'pointerdown',
    (event) => {
      // ストーリーのテストが起こしたクリックには出さない
      if (!(event instanceof PointerEvent) || !event.isTrusted || globalThis.top === null) return;
      globalThis.top.document.querySelector('#demo-frame')?.remove();
      const frame = globalThis.frameElement?.getBoundingClientRect();
      const ring = globalThis.top.document.createElement('div');
      const x = event.clientX + (frame?.x ?? 0);
      const y = event.clientY + (frame?.y ?? 0);
      ring.style.cssText = `position:fixed;left:${String(x - 40)}px;top:${String(y - 40)}px;z-index:2147483646;width:80px;height:80px;border:7px solid #ff5a1f;border-radius:50%;box-sizing:border-box;pointer-events:none`;
      globalThis.top.document.body.append(ring);
      const spread = ring.animate(
        [
          { transform: 'scale(.3)', opacity: 1 },
          { transform: 'scale(1.4)', opacity: 0 },
        ],
        { duration: 700, easing: 'ease-out' },
      );
      spread.addEventListener('finish', () => {
        ring.remove();
      });
    },
    true,
  );
}

/** カタログを帯の分だけ縮め、下に字幕の帯を置く */
export async function addBand(page: Page, locale: Locale): Promise<void> {
  await page.evaluate(
    ([band, lang]) => {
      const style = document.createElement('style');
      style.textContent = `
      body { height: calc(100% - ${String(band)}px) !important; }
      #demo-caption {
        position: fixed; inset: auto 0 0; z-index: 2147483645; box-sizing: border-box; height: ${String(band)}px;
        display: grid; place-items: center; padding: 0 200px; background: #17171c; color: #fff;
        font: 700 35px/1.35 var(--soroe-font); text-align: center;
        text-wrap: balance; word-break: auto-phrase; pointer-events: none;
      }
      #demo-frame {
        position: fixed; z-index: 2147483644; box-sizing: border-box; border: 5px solid #ff5a1f; border-radius: 12px;
        box-shadow: 0 0 0 3px #fff, 0 0 24px 6px #ff5a1f66; pointer-events: none;
      }
      #demo-title {
        position: fixed; inset: 0; z-index: 2147483647; display: grid; place-content: center; gap: 12px;
        background: #17171c; color: #fff; text-align: center; pointer-events: none;
        font: 700 76px/1.3 var(--soroe-font);
      }
      #demo-title small { font-size: 36px; font-weight: 400; opacity: .75; }
      #demo-locale {
        position: fixed; right: 16px; bottom: ${String((band - 36) / 2)}px; z-index: 2147483646;
        display: flex; gap: 2px; height: 36px;
      }
      #demo-locale button {
        padding: 0 12px; border: 0; border-radius: 999px; cursor: pointer; background: transparent; color: #fff;
        font: 600 13px var(--soroe-font);
      }
      #demo-locale button[aria-pressed="true"] { background: #5b5bd6; }
    `;
      document.head.append(style);
      const caption = document.createElement('div');
      caption.id = 'demo-caption';
      // 日本語を文節で折り返すのに要る
      caption.lang = lang;
      document.body.append(caption);
      // 高さが変わったことを、開いている画面に知らせる
      globalThis.dispatchEvent(new Event('resize'));
    },
    [BAND, locale] as const,
  );
}

/** ページで WAV を鳴らし始める。鳴り終わるのは待たない */
export async function playSound(page: Page, wav: Uint8Array): Promise<void> {
  await page.evaluate(async (data) => {
    await new Audio(data).play();
  }, `data:audio/wav;base64,${wav.toBase64()}`);
}

/** 枠と、押す所との間（ピクセル） */
const ROOM = 8;

/** これから押す所を枠で囲む。押した瞬間に消える（drawClicks） */
export async function frameTarget(page: Page, target: Locator): Promise<void> {
  await target.waitFor();
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (box === null) throw new Error('要素が画面に無い');
  await page.evaluate(
    ({ left, top, width, height }) => {
      document.querySelector('#demo-frame')?.remove();
      const frame = document.createElement('div');
      frame.id = 'demo-frame';
      frame.style.cssText = `left:${String(left)}px;top:${String(top)}px;width:${String(width)}px;height:${String(height)}px`;
      document.body.append(frame);
      frame.animate(
        [
          { opacity: 0, transform: 'scale(1.25)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 300, easing: 'ease-out' },
      );
    },
    {
      left: box.x - ROOM,
      top: box.y - ROOM,
      width: box.width + ROOM * 2,
      height: box.height + ROOM * 2,
    },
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
      // 題が画面いっぱいに出たので、幕はもう要らない（coverPage）
      const uncover: unknown = Reflect.get(globalThis, 'demoUncover');
      if (typeof uncover === 'function') Reflect.apply(uncover, undefined, []);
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

/** 題と幕の地の色。章の間は、画面がずっとこの色になる */
export const DARK = '#17171c';

/** ページがまだ描かれていない間の色。`undefined` で元の白に戻す */
export async function setBlankColor(session: CDPSession, color?: string): Promise<void> {
  const part = (at: number): number => Number.parseInt((color ?? '').slice(at, at + 2), 16);
  await session.send(
    'Emulation.setDefaultBackgroundColorOverride',
    color === undefined ? {} : { color: { r: part(1), g: part(3), b: part(5), a: 1 } },
  );
}

/**
 * ブラウザーの中で動く。ページを読み込み始めたときから、画面を幕で覆う。題（`showTitle`）が出たら外れる。
 * 覆わないと、章が変わるたびに、描きかけのカタログが一瞬見える。
 * 幕の下で、始める前に開いておくタブを押すので、クリックは通す。
 */
export function coverPage(color: string): void {
  if (globalThis.top !== globalThis.self) return;
  const sheet = new CSSStyleSheet();
  // oxlint-disable-next-line node/no-sync -- ブラウザーの CSS の関数。最初の描画より前に当てる
  sheet.replaceSync(
    `html::after { content: ""; position: fixed; inset: 0; z-index: 2147483647; background: ${color}; pointer-events: none; }`,
  );
  document.adoptedStyleSheets.push(sheet);
  Reflect.set(globalThis, 'demoUncover', () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((other) => other !== sheet);
  });
}

/** 章の終わりに、画面を暗くする。次の題まで、この色のまま続く */
export async function fadeOut(page: Page): Promise<void> {
  await page.evaluate(async (color) => {
    const cover = document.createElement('div');
    cover.style.cssText = `position:fixed;inset:0;z-index:2147483647;background:${color}`;
    document.body.append(cover);
    await cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }).finished;
  }, DARK);
}

/** 言語の切り替えの表示。どの言語の画面でも読めるように、その言語で書く */
const NAMES: Record<Locale, string> = { ja: '日本語', en: 'English', zh: '中文' };

/** 言語の切り替えで選ばれた言語を受け取る。1 つの窓で 1 度だけ呼ぶ */
export async function onLocaleChosen(page: Page, choose: (locale: Locale) => void): Promise<void> {
  await page.exposeFunction('demoChooseLocale', (value: string) => {
    if (isLocale(value)) choose(value);
  });
}

/** 言語の切り替えを、字幕の帯の右端に出す（人が見るときだけ）。選ぶと `onLocaleChosen` に渡る */
export async function addLocalePicker(page: Page, current: Locale): Promise<void> {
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
