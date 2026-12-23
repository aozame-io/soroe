/**
 * README と docs/ に載せるカタログの画面を撮り直す（`mise run docs:screenshots`）。
 *
 * 例のカタログを静的にビルドして配信し、ヘッドレス Chrome で docs/images/*.png に書き出す。
 * 静的ビルドで撮るのは、dev だけの表示（git の変更の印など）が手元の状態しだいで写り込むのを防ぐため。
 * OS とフォントで画素が変わるので CI では回さない。UI の見た目を変えたら手で撮り直してコミットする。
 * ギャラリーの画面写真（site/gallery/*.jpg）も撮る。公開プロジェクトの分は、先に `mise run site:catalogs` でビルドしておく。
 * 使い方: bun scripts/screenshots.ts [撮る画像の名前...]（省くと全部。gallery/<id> か、まとめて gallery）
 */
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

import { chromium, type Browser, type Page } from '@playwright/test';

import { part } from '../e2e/part';
import { CATALOG_DIR, OPEN_SOURCE, SAMPLES } from '../site/gallery';
import { DEMOS } from '../site/meta';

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
  example: 'examples/showcase',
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
  ...SAMPLES.map(({ id, shot }) => ({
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
const only = process.argv.slice(2);
const isWanted = ({ name }: Shot): boolean =>
  only.includes(name) || only.includes(name.split('/')[0] ?? name);
const shots = only.length === 0 ? SHOTS : SHOTS.filter(isWanted);
if (shots.length === 0) {
  console.error(`撮れる画像: ${SHOTS.map((s) => s.name).join(', ')}`);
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

const work = await mkdtemp(join(tmpdir(), 'soroe-screenshots-'));
const chrome = process.env['BUN_CHROME_PATH'];
const browser = await chromium.launch(
  chrome === undefined || chrome === '' ? {} : { executablePath: chrome },
);
try {
  const examples = new Set(
    shots.flatMap(({ built, example }) => (built === undefined ? [example ?? EXAMPLE] : [])),
  );
  // ショーケースのサイドバーには、隣に置いた Vue と Svelte のカタログも並ぶ（refs）
  if (examples.has(SHOWCASE.example)) examples.add('examples/apps/vue').add('examples/apps/svelte');
  await Promise.all(
    [...examples].map((example) =>
      Bun.$`bun src/cli.ts build --cwd ${example} -o ${join(work, basename(example))}`
        .cwd(root)
        .quiet(),
    ),
  );
  await Promise.all(
    shots.flatMap(({ built }) =>
      built === undefined
        ? []
        : [cp(join(root, built), join(work, basename(built)), { recursive: true })],
    ),
  );
  const server = serve(work);
  /* oxlint-disable no-await-in-loop -- 1 枚ずつ撮る（並べると描画の待ちが揺れる） */
  for (const shot of shots) await take(browser, `http://localhost:${String(server.port)}`, shot);
  await server.stop(true);
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}
