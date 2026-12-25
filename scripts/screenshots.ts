/**
 * README と docs/ に載せるカタログの画面を撮り直す（`mise run docs:screenshots`）。
 *
 * 例のカタログを静的にビルドして配信し、ヘッドレス Chrome で docs/images/*.png に書き出す。
 * 静的ビルドで撮るのは、dev だけの表示（git の変更の印など）が手元の状態しだいで写り込むのを防ぐため。
 * OS とフォントで画素が変わるので CI では回さない。UI の見た目を変えたら手で撮り直してコミットする。
 * ギャラリーの画面写真（site/gallery/*.jpg）も撮る。公開プロジェクトの分は、先に `mise run site:catalogs` でビルドしておく。
 *
 * 機能ごとの画面（scripts/screenshots/features.ts）と動画（videos.ts。PATH に ffmpeg が要る）は、ガイドの 3 つの言語で撮る
 * （docs/images/ と、docs/images/ja/・docs/images/zh/ の同じ名前）。前からある PNG と同じ名前のもの（controls など）は、
 * 名前だけで選ぶと全部を撮る。片方だけなら features/<名前>・videos/<名前> と書く。
 *
 * 使い方: bun scripts/screenshots.ts [--locale en|ja|zh] [撮る画像の名前...]
 * 名前を省くと全部。gallery/<id> か、まとめて gallery・features・videos でも選べる
 */
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import { chromium, type Browser, type Page } from '@playwright/test';

import { part } from '../e2e/part';
import { CATALOG_DIR, OPEN_SOURCE, SAMPLES, THEMED } from '../site/gallery';
import { DEMOS } from '../site/meta';
import { buildReviewedShowcase } from './reviewedShowcase';
import { createCapture, type Capture } from './screenshots/capture';
import { SHOWCASE_EXAMPLE, type Feature } from './screenshots/feature';
import { FEATURES } from './screenshots/features';
import { LOCALES, type Locale } from './screenshots/ui';
import { record, VIDEOS, type Video } from './screenshots/videos';

type Shot = {
  /** docs/images/<name>.png。`gallery/<id>` は site/gallery/<id>.jpg（一覧に小さく並べる） */
  name: string;
  /** カタログの URL の `?` より後ろ */
  query: string;
  /** 撮るカタログ。省くと EXAMPLE */
  example?: string;
  /** `example` の代わりに、ビルド済みのカタログ（リポジトリからのパス）を撮る */
  built?: string;
  colorScheme?: 'light' | 'dark';
  /** 開くアドオンパネルのタブ */
  panel?: string;
  /** 撮る前に出そろうのを待つ文字（パネルの中） */
  waitFor?: string;
  /** ドキュメントのページで、上端に合わせる見出し。その節の iframe が出そろうまで待つ */
  heading?: string;
};

/** 撮るカタログ（実アプリ風の例） */
const EXAMPLE = 'examples/apps/react';

const DASHBOARD = 'path=/story/pages-dashboard--default';

/** サイトのトップと README の先頭に出す、機能を盛ったカタログ */
const SHOWCASE = {
  example: SHOWCASE_EXAMPLE,
  query: DASHBOARD,
  panel: 'Controls',
};

const SHOTS: Shot[] = [
  { name: 'showcase-light', ...SHOWCASE },
  { name: 'showcase-dark', ...SHOWCASE, colorScheme: 'dark' },
  { name: 'overview-light', query: DASHBOARD },
  {
    name: 'overview-dark',
    query: `${DASHBOARD}&globals=theme:dark`,
    colorScheme: 'dark',
  },
  {
    name: 'controls',
    query: 'path=/story/components-button--primary',
    panel: 'Controls',
  },
  {
    name: 'interactions',
    query: 'path=/story/forms-loginform--shows-validation-errors',
    panel: 'Interactions',
    waitFor: 'Pass',
  },
  {
    name: 'accessibility',
    query: 'path=/story/components-textfield--default&args=label:;placeholder:',
    panel: 'Accessibility',
    waitFor: 'Form elements must have labels',
  },
  {
    name: 'baseline',
    example: 'examples/vanilla',
    query: 'path=/story/html-tip--default',
    panel: 'Baseline',
    waitFor: 'text-wrap: pretty',
  },
  {
    name: 'screen-flow',
    example: 'examples/showcase',
    query: 'path=/docs/pages-order-flow--docs',
  },
  {
    name: 'interaction-flow',
    example: 'examples/showcase',
    query: 'path=/docs/pages-checkout--docs',
    heading: 'Interaction flow',
  },
  {
    name: 'compose-screens',
    example: 'examples/showcase',
    query: 'path=/story/pages-overview--screen',
    panel: 'Compose',
    waitFor: 'On the screen',
  },
  { name: 'autodocs', query: 'path=/docs/components-statusbadge--docs' },
  ...[...SAMPLES, ...THEMED].map(({ id, shot }) => ({
    name: `gallery/${id}`,
    query: `${shot}&panel=false`,
    example: DEMOS[id] ?? EXAMPLE,
  })),
  ...OPEN_SOURCE.map(({ id, shot }) => ({
    name: `gallery/${id}`,
    query: `${shot}&panel=false`,
    built: `site/.vitepress/${CATALOG_DIR}/${id}`,
  })),
];

const root = resolve(import.meta.dir, '..');
const args = process.argv.slice(2);
const localeAt = args.indexOf('--locale');
const onlyLocale = localeAt === -1 ? undefined : args[localeAt + 1];
if (onlyLocale !== undefined && !Object.keys(LOCALES).includes(onlyLocale)) {
  console.error(`--locale は ${Object.keys(LOCALES).join(' | ')}`);
  process.exit(2);
}
const locales = Object.keys(LOCALES).filter(
  (locale): locale is Locale => onlyLocale === undefined || locale === onlyLocale,
);
const only = args.filter((_, index) => localeAt === -1 || index < localeAt || index > localeAt + 1);
/** 撮り方を直している間だけ使う。ビルド済みのカタログを配っているアドレス（下に showcase/ などが並ぶ）で撮り、ビルドを省く */
const served = process.env['SCREENSHOTS_BASE'];
const pick = <T extends { name: string }>(all: T[], group?: string): T[] =>
  only.length === 0
    ? all
    : all.filter(
        ({ name }) =>
          only.includes(name) ||
          only.includes(group ?? name.split('/')[0] ?? name) ||
          (group !== undefined && only.includes(`${group}/${name}`)),
      );
const shots = pick(SHOTS);
const features = pick(FEATURES, 'features');
const videos = pick(VIDEOS, 'videos');
if (shots.length + features.length + videos.length === 0) {
  console.error(`撮れる画像: ${[...SHOTS, ...FEATURES, ...VIDEOS].map((s) => s.name).join(', ')}`);
  process.exit(2);
}

/** 描画と、フォント・画像の読み込みまで済むのを待つ。 */
async function settle(page: Page, shot: Shot): Promise<void> {
  const preview = page.frameLocator('#storybook-preview-iframe');
  await preview.locator('#storybook-root:not(:empty), #docs-root:not([hidden])').first().waitFor();
  if (shot.panel !== undefined) {
    await page.getByRole('tab', { name: shot.panel }).click();
  }
  if (shot.waitFor !== undefined) {
    await page.locator(part('panel-body')).getByText(shot.waitFor).first().waitFor();
  }
  await page.waitForLoadState('networkidle');
  // play が動かしたスクロールとフォーカスを戻す
  await preview.locator('body').evaluate((body) => {
    const { activeElement } = body.ownerDocument;
    if (activeElement instanceof HTMLElement) activeElement.blur();
    body.ownerDocument.defaultView?.scrollTo(0, 0);
  });
  if (shot.heading === undefined) return;
  const heading = preview.getByRole('heading', { name: shot.heading });
  await heading.evaluate((el) => {
    el.scrollIntoView();
  });
  const section = preview.locator('section', { has: heading });
  await section.getByRole('status').waitFor({ state: 'detached' });
  await heading.evaluate((el) => {
    el.scrollIntoView();
  });
  // 図の箱は 1 つずつ順に動く
  await section.locator('iframe:not([src])').first().waitFor({ state: 'detached' });
  await page.waitForLoadState('networkidle');
}

const folderOf = ({ built, example = EXAMPLE }: Shot): string => basename(built ?? example);

async function take(browser: Browser, base: string, shot: Shot): Promise<void> {
  const isThumbnail = shot.name.startsWith('gallery/');
  const page = await browser.newPage({
    viewport: isThumbnail ? { width: 960, height: 600 } : { width: 1440, height: 900 },
    deviceScaleFactor: isThumbnail ? 1 : 2,
    colorScheme: shot.colorScheme ?? 'light',
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10_000);
  await page.goto(`${base}/${folderOf(shot)}/?${shot.query}`);
  await settle(page, shot);
  const file = isThumbnail ? `site/${shot.name}.jpg` : `docs/images/${shot.name}.png`;
  await page.screenshot({
    path: join(root, file),
    animations: 'disabled',
    ...(isThumbnail ? { type: 'jpeg', quality: 80 } : {}),
  });
  await page.close();
  console.log(file);
}

/** ビルドしたカタログを空いているポートで配る。 */
function serve(dir: string): Bun.Server<undefined> {
  return Bun.serve({
    port: 0,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      const file = Bun.file(join(dir, pathname.endsWith('/') ? `${pathname}index.html` : pathname));
      return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
    },
  });
}

const failed: string[] = [];
/** 1 枚でつまずいても残りは撮る。操作が UI に合わなくなった所を、まとめて見られる */
async function attempt(name: string, write: () => Promise<string>): Promise<void> {
  try {
    console.log(await write());
  } catch (error) {
    failed.push(name);
    console.error(`${name} を撮れなかった:`, error);
  }
}
let capture: Capture | undefined;
const work = await mkdtemp(join(tmpdir(), 'soroe-screenshots-'));
const chrome = process.env['BUN_CHROME_PATH'];
const browser = await chromium.launch(
  chrome === undefined || chrome === '' ? {} : { executablePath: chrome },
);
/** 撮るカタログをビルドして `work` に並べる。 */
async function build(): Promise<void> {
  const examples = new Set([
    ...shots.flatMap(({ built, example }) => (built === undefined ? [example ?? EXAMPLE] : [])),
    ...[...features, ...videos].map(({ example }: Feature | Video) => example ?? SHOWCASE_EXAMPLE),
  ]);
  // ショーケースのサイドバーには、隣に置いた Vue と Svelte のカタログも並ぶ（refs）
  if (examples.has(SHOWCASE_EXAMPLE)) examples.add('examples/apps/vue').add('examples/apps/svelte');
  await Promise.all(
    [...examples].map(async (example) => {
      const out = join(work, basename(example));
      // ショーケースは、サイトに載せるのと同じ「PR の確認用」の形にする（変更前後の比較と、変更の一覧が出る）
      await (example === SHOWCASE_EXAMPLE
        ? buildReviewedShowcase(root, out)
        : Bun.$`bun src/cli.ts build --cwd ${example} -o ${out}`.cwd(root).quiet());
    }),
  );
  await Promise.all(
    shots.flatMap(({ built }) =>
      built === undefined
        ? []
        : [cp(join(root, built), join(work, basename(built)), { recursive: true })],
    ),
  );
}

try {
  if (served === undefined) await build();
  await Promise.all(
    locales.map((locale) =>
      mkdir(join(root, 'docs/images', locale === 'en' ? '' : locale), { recursive: true }),
    ),
  );
  const server = serve(work);
  const base = served ?? `http://localhost:${String(server.port)}`;
  const capturing = createCapture(browser, base, root);
  capture = capturing;
  /* oxlint-disable no-await-in-loop, no-restricted-syntax -- 1 枚ずつ撮る（並べると描画の待ちが揺れる） */
  for (const shot of shots) await take(browser, base, shot);
  for (const feature of features) {
    for (const locale of locales) {
      if (feature.locales?.includes(locale) === false) continue;
      await attempt(`${feature.name} (${locale})`, () => capturing.take(feature, locale));
    }
  }
  for (const video of videos) {
    for (const locale of locales) {
      await attempt(`${video.name} (${locale})`, () => record(browser, base, video, root, locale));
    }
  }
  /* oxlint-enable no-await-in-loop, no-restricted-syntax */
  await server.stop(true);
  if (failed.length > 0) {
    console.error(`撮れなかった画像: ${failed.join(', ')}`);
    process.exitCode = 1;
  }
} finally {
  await capture?.close();
  await browser.close();
  await rm(work, { recursive: true, force: true });
}
