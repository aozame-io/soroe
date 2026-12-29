/**
 * Soroe の機能を、マウスと字幕つきで順に見せるデモ（`mise run demo`）。試験ではないので、合否は見ない。
 *
 * 窓を出してその場で動かすか、`--record` で説明用の動画（demo-videos/<言語>/ の MP4）にする。台本は demo/chapters/。
 * 動画は窓を開かずに撮る。人が見る窓にだけ、言語の切り替えを足す。
 * 題材はショーケースの写しで立てる dev サーバーなので、手元のファイルは変わらない。変更前後を比べる章だけは、
 * 変更前と変更後をビルドしたカタログで見せる。
 *
 * 日本語のデモは、字幕を声でも読み上げる（demo/voice.ts）。
 *
 * `--guide` は、ガイドのページ（docs/get-started/video-tour.md）に載せる動画を docs/images/ に撮る。
 *
 * 使い方: bun scripts/demo.ts [--record | --guide] [--locale ja|en|zh] [--speed 0.7] [--voice mio|yamato|none] [--list] [章か人の名前...]
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { chromium, type Browser, type CDPSession, type Page } from '@playwright/test';

import { CHAPTERS, PEOPLE, type Chapter } from './demo/chapters';
import {
  addLocalePicker,
  coverPage,
  DARK,
  declineTranslation,
  drawClicks,
  fadeOut,
  isLocale,
  onLocaleChosen,
  playSound,
  showTitle,
} from './demo/overlay';
import { createStage, type Spoken } from './demo/stage';
import { isVoice, loadVoice } from './demo/voice';
import { buildReviewedShowcase } from './reviewedShowcase';
import { startDevShowcase } from './screenshots/devShowcase';
import { ffmpeg, startFilm, type Film } from './screenshots/film';
import { drawPointer } from './screenshots/hand';
import { serveFolder } from './screenshots/serveFolder';
import { secondsOf, toWav } from './screenshots/sound';
import { createUi, LOCALES, saveData, waitForPreview, type Locale } from './screenshots/ui';
import { injectWebFonts } from './screenshots/webFonts';

const root = resolve(import.meta.dir, '..');
const { values, positionals } = parseArgs({
  args: process.argv.slice(2),
  allowPositionals: true,
  options: {
    record: { type: 'boolean', default: false },
    guide: { type: 'boolean', default: false },
    locale: { type: 'string', default: 'ja' },
    // 1 だと、初めて見る人が字幕を読みながら目で追うには速い
    speed: { type: 'string', default: '0.7' },
    voice: { type: 'string', default: 'mio' },
    list: { type: 'boolean', default: false },
  },
});

/** 使い方の間違いを言って終わる */
function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

const { locale, guide } = values;
const record = values.record || guide;
if (!isLocale(locale)) fail(`--locale は ${Object.keys(LOCALES).join(' | ')}`);
const speed = Number(values.speed);
if (!(speed > 0)) fail('--speed は 0 より大きい数（既定は 0.7。大きいほど速い）');
const { voice } = values;
if (voice !== 'none' && !isVoice(voice)) fail('--voice は mio | yamato | none');
const names = [...Object.keys(PEOPLE), ...CHAPTERS.map(({ name }) => name)];
const unknown = positionals.filter((name) => !names.includes(name));
if (unknown.length > 0)
  fail(`${unknown.join(', ')} という章も人も無い。選べるもの: ${names.join(', ')}`);
const line = (name: string, title: string): string => `${name.padEnd(16)}${title}`;
if (values.list) {
  // 台本は人ごとに並んでいるので、人が変わる所で見出しを出す
  const lines = CHAPTERS.map(({ name, title, who }, at) => {
    const head = CHAPTERS[at - 1]?.who === who ? '' : `${line(who, PEOPLE[who][locale])}\n`;
    return `${head}${line(`  ${name}`, `  ${title[locale]}`)}`;
  });
  console.log(lines.join('\n'));
  process.exit(0);
}
const chapters = CHAPTERS.filter(
  ({ name, who }) =>
    positionals.length === 0 || positionals.includes(name) || positionals.includes(who),
);
const out = guide
  ? join(root, 'docs/images', locale === 'en' ? '' : locale, 'demo')
  : join(root, 'demo-videos', locale);

/** 動画は大きめに撮る。窓は、ノート PC の画面に収まる大きさにする */
const SIZE = record ? { width: 1600, height: 900 } : { width: 1360, height: 800 };
const CENTER = { x: SIZE.width / 2, y: SIZE.height / 2 };
const TITLE_TIME = 1800;

/** 見せるカタログ */
type Catalog = { url: string; stop: () => Promise<void> };

/** 変更前のカタログと、変わったストーリーの一覧が付いたカタログ */
async function startReviewedShowcase(): Promise<Catalog> {
  const work = await mkdtemp(join(tmpdir(), 'soroe-demo-'));
  const dir = join(work, 'showcase');
  await buildReviewedShowcase(root, dir, { refs: false });
  const server = serveFolder(dir);
  return {
    url: `http://localhost:${String(server.port)}`,
    async stop() {
      await server.stop(true);
      await rm(work, { recursive: true, force: true });
    },
  };
}

const isReviewed = ({ reviewed }: Chapter): boolean => reviewed === true;

/** デモを映す窓。章ごとに開き直すと、窓が閉じて開くのがちらつきに見えるので、言語が変わるまで使い回す */
type Screen = {
  page: Page;
  session: CDPSession;
  language: Locale;
  /** 途中で選ばれた言語。選ばれたら窓は閉じている */
  picked: () => Locale | undefined;
};

/** ページがまだ描かれていない間の色。`undefined` で元の白に戻す */
async function setBlankColor(session: CDPSession, color?: string): Promise<void> {
  const part = (at: number): number => Number.parseInt((color ?? '').slice(at, at + 2), 16);
  await session.send(
    'Emulation.setDefaultBackgroundColorOverride',
    color === undefined ? {} : { color: { r: part(1), g: part(3), b: part(5), a: 1 } },
  );
}

async function openScreen(browser: Browser, language: Locale): Promise<Screen> {
  const context = await browser.newContext({
    viewport: SIZE,
    locale: LOCALES[language].browser,
    colorScheme: 'light',
  });
  await context.addInitScript(saveData);
  await injectWebFonts(context, language);
  await context.addInitScript(coverPage, DARK);
  await context.addInitScript(drawPointer, 42);
  await context.addInitScript(drawClicks);
  await context.addInitScript(declineTranslation);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const session = await context.newCDPSession(page);
  await setBlankColor(session, DARK);
  let chosen: Locale | undefined;
  await onLocaleChosen(page, (value) => {
    if (value === language) return;
    chosen = value;
    void context.close();
  });
  return { page, session, language, picked: () => chosen };
}

/** 前の章で変えた設定（テーマ、パネルの幅など）を消す。窓を使い回しても、どの章も同じ画面から始まる */
async function forget({ page, session }: Screen, url: string): Promise<void> {
  await fadeOut(page);
  await setBlankColor(session, DARK);
  await page.goto('about:blank');
  await session.send('Storage.clearDataForOrigin', {
    origin: new URL(url).origin,
    storageTypes: 'all',
  });
}

/** 章を 1 つ見せる。途中で言語が選ばれたら、そこで止まる */
async function play(screen: Screen, { url }: Catalog, chapter: Chapter): Promise<void> {
  const { page, language } = screen;
  const ui = createUi(page, language);
  let film: Film | undefined;
  /** 文を読み上げる。動画には音を入れ、窓ではその場で鳴らす */
  const speak = async (words: string): Promise<Spoken | undefined> => {
    if (read === undefined || language !== 'ja') return undefined;
    const { sound, cues } = read(words);
    if (film === undefined) await playSound(page, toWav(sound));
    else film.play(sound);
    const began = Date.now();
    return {
      cues: cues.map((at) => began + at * 1000),
      ends: began + secondsOf(sound) * 1000,
    };
  };
  try {
    await page.goto(`${url}/?${chapter.query}`);
    await waitForPreview(ui);
    if (chapter.panel !== undefined) {
      // デザインのように、ストーリーを読んでから出るタブがある
      await page.locator(`[data-panel="${chapter.panel}"]`).first().waitFor({ state: 'attached' });
      if (chapter.panel === 'interactions') {
        // テストが打っている途中でタブを押すと、入力欄からフォーカスが外れて文字が欠ける。結果が出るまで待つ
        await page
          .locator('[role="tab"][data-panel="interactions"]')
          .locator('.soroe-badge-is-success, .soroe-badge-is-danger')
          .first()
          .waitFor({ state: 'attached' });
      }
      await ui.openPanel(chapter.panel);
    }
    const stage = await createStage({ ui, start: CENTER, speed, speak });
    const { title: heading, opening, who } = chapter;
    const over = opening?.over ?? PEOPLE[who];
    const hideTitle = await showTitle(page, heading[language], over[language]);
    // 地の色を書いていないカタログの画面が、暗くならないように戻す
    await setBlankColor(screen.session);
    if (!record) await addLocalePicker(page, language);
    await ui.settle();
    await page.mouse.move(CENTER.x, CENTER.y);
    film = record ? await startFilm(page) : undefined;
    const title = await speak(opening?.words ?? heading[language]);
    await page.waitForTimeout(Math.max(TITLE_TIME / speed, (title?.ends ?? 0) - Date.now()));
    await hideTitle();
    await chapter.act(stage);
    await stage.quiet();
    const file = join(out, `${chapter.name}.mp4`);
    await film?.save(file, guide);
    console.log(film === undefined ? `✓ ${chapter.title[language]}` : file);
  } catch (error) {
    // 言語を選ぶと窓を閉じるので、動かしている途中の操作が落ちる
    if (screen.picked() === undefined) throw error;
  } finally {
    if (!page.isClosed()) {
      await film?.stop();
      await forget(screen, url);
    }
  }
}

if (record) {
  // 撮り終わってから気づかないように、先に確かめる
  await ffmpeg();
  await mkdir(out, { recursive: true });
}
const chrome = process.env['BUN_CHROME_PATH'];
/** 日本語の章で使う声。窓では途中で日本語が選べるので、いつも用意する */
const read = voice === 'none' || (record && locale !== 'ja') ? undefined : await loadVoice(voice);
const browser = await chromium.launch({
  headless: record,
  // 窓を押さなくても、読み上げが鳴るようにする
  args: ['--autoplay-policy=no-user-gesture-required'],
  ...(chrome === undefined || chrome === '' ? {} : { executablePath: chrome }),
});
const started: Catalog[] = [];
try {
  /** 選んだ章に要るカタログだけを、始める前に用意する */
  const prepare = async (
    wanted: boolean,
    start: () => Promise<Catalog>,
  ): Promise<Catalog | undefined> => {
    if (!wanted) return undefined;
    const catalog = await start();
    started.push(catalog);
    return catalog;
  };
  const [dev, reviewed] = await Promise.all([
    prepare(!chapters.every(isReviewed), () => startDevShowcase(root)),
    prepare(chapters.some(isReviewed), startReviewedShowcase),
  ]);
  /** 窓で選んだ言語は、次の章にも続ける */
  let screen = await openScreen(browser, locale);
  /** 言語が選ばれるたびに、同じ章を選ばれた言語で初めから見せる */
  const show = async (catalog: Catalog, chapter: Chapter): Promise<void> => {
    await play(screen, catalog, chapter);
    const chosen = screen.picked();
    if (chosen === undefined) return;
    // つまずいても次の章がこの窓を使えるように、見せる前に入れ替える
    screen = await openScreen(browser, chosen);
    await show(catalog, chapter);
  };
  // oxlint-disable-next-line no-restricted-syntax -- 1 章ずつ順に見せる。窓を閉じたら、そこで終わる
  for (const chapter of chapters) {
    const catalog = isReviewed(chapter) ? reviewed : dev;
    if (catalog === undefined) throw new Error(`${chapter.name} のカタログが無い`);
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await show(catalog, chapter);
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
  await Promise.all(started.map(({ stop }) => stop()));
}
