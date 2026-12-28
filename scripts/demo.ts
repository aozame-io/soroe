/**
 * Soroe の機能を、マウスと字幕つきで順に見せるデモ（`mise run demo`）。試験ではないので、合否は見ない。
 *
 * 窓を出してその場で動かすか、`--record` で説明用の動画（demo-videos/<言語>/ の MP4）にする。台本は demo/chapters.ts。
 * 動画は窓を開かずに撮る。人が見る窓にだけ、言語の切り替えを足す。
 * 題材はショーケースの写しで立てる dev サーバーなので、手元のファイルは変わらない。
 *
 * 使い方: bun scripts/demo.ts [--record] [--locale ja|en|zh] [--speed 1.5] [--list] [章の名前...]
 */
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium, type Browser } from '@playwright/test';

import { CHAPTERS, type Chapter } from './demo/chapters';
import {
  addLocalePicker,
  createStage,
  declineTranslation,
  drawClicks,
  isLocale,
  showTitle,
  type Stage,
} from './demo/stage';
import { startDevShowcase, type DevShowcase } from './screenshots/devShowcase';
import { ffmpeg, startFilm } from './screenshots/film';
import { drawPointer } from './screenshots/hand';
import { createUi, LOCALES, waitForPreview, type Locale } from './screenshots/ui';

const root = resolve(import.meta.dir, '..');
const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    record: { type: 'boolean', default: false },
    locale: { type: 'string', default: 'ja' },
    speed: { type: 'string', default: '1' },
    list: { type: 'boolean', default: false },
  },
});

/** 使い方の間違いを言って終わる */
function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

const { locale, record } = values;
if (!isLocale(locale)) fail(`--locale は ${Object.keys(LOCALES).join(' | ')}`);
const speed = Number(values.speed);
if (!(speed > 0)) fail('--speed は 0 より大きい数（2 で倍の速さ）');
const names = CHAPTERS.map(({ name }) => name);
const unknown = positionals.filter((name) => !names.includes(name));
if (unknown.length > 0) fail(`${unknown.join(', ')} という章は無い。ある章: ${names.join(', ')}`);
if (values.list) {
  console.log(CHAPTERS.map(({ name, title }) => `${name.padEnd(16)}${title[locale]}`).join('\n'));
  process.exit(0);
}
const chapters = CHAPTERS.filter(
  ({ name }) => positionals.length === 0 || positionals.includes(name),
);
const out = join(root, 'demo-videos', locale);

/** 動画は大きめに撮る。窓は、ノート PC の画面に収まる大きさにする */
const SIZE = record ? { width: 1600, height: 900 } : { width: 1360, height: 800 };
const CENTER = { x: SIZE.width / 2, y: SIZE.height / 2 };
const TITLE_TIME = 1800;

/** 章を 1 つ見せる。途中で言語が選ばれたら、そこで止めて、選ばれた言語を返す */
async function play(
  browser: Browser,
  { url, dir }: DevShowcase,
  chapter: Chapter,
  language: Locale,
): Promise<Locale | undefined> {
  const context = await browser.newContext({
    viewport: SIZE,
    locale: LOCALES[language].browser,
    colorScheme: 'light',
  });
  await context.addInitScript(drawPointer);
  await context.addInitScript(drawClicks);
  await context.addInitScript(declineTranslation);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const ui = createUi(page, language);
  let stage: Stage | undefined;
  const picked: { locale?: Locale } = {};
  try {
    await page.goto(`${url}/?${chapter.query}`);
    await waitForPreview(ui);
    stage = await createStage({ ui, start: CENTER, speed, dir });
    const hideTitle = await showTitle(page, chapter.title[language]);
    if (!record) {
      await addLocalePicker(page, language, (chosen) => {
        picked.locale = chosen;
        void context.close();
      });
    }
    await ui.settle();
    await page.mouse.move(CENTER.x, CENTER.y);
    const film = record ? await startFilm(page) : undefined;
    await page.waitForTimeout(TITLE_TIME / speed);
    await hideTitle();
    await chapter.act(stage);
    const file = join(out, `${chapter.name}.mp4`);
    await film?.save(file);
    console.log(film === undefined ? `✓ ${chapter.title[language]}` : file);
  } catch (error) {
    // 言語を選ぶと窓を閉じるので、動かしている途中の操作が落ちる
    if (picked.locale === undefined) throw error;
  } finally {
    await context.close();
    await stage?.restore();
  }
  return picked.locale;
}

/** 言語が選ばれるたびに、同じ章を選ばれた言語で初めから見せる。返すのは、最後に見せた言語 */
async function show(
  browser: Browser,
  showcase: DevShowcase,
  chapter: Chapter,
  language: Locale,
): Promise<Locale> {
  const chosen = await play(browser, showcase, chapter, language);
  return chosen === undefined ? language : show(browser, showcase, chapter, chosen);
}

if (record) {
  // 撮り終わってから気づかないように、先に確かめる
  await ffmpeg();
  await mkdir(out, { recursive: true });
}
const chrome = process.env['BUN_CHROME_PATH'];
const browser = await chromium.launch({
  headless: record,
  ...(chrome === undefined || chrome === '' ? {} : { executablePath: chrome }),
});
let showcase: DevShowcase | undefined;
/** 窓で選んだ言語は、次の章にも続ける */
let language: Locale = locale;
try {
  showcase = await startDevShowcase(root);
  // oxlint-disable-next-line no-restricted-syntax -- 1 章ずつ順に見せる。窓を閉じたら、そこで終わる
  for (const chapter of chapters) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      language = await show(browser, showcase, chapter, language);
    } catch (error) {
      if (!browser.isConnected() || String(error).includes('has been closed')) {
        console.log('窓が閉じられたので終わる');
        break;
      }
      // 1 章でつまずいても残りは見せる。台本が画面に合わなくなった所を、まとめて見られる
      console.error(`${chapter.name} の途中で止まった:`, error);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
  await showcase?.stop();
}
