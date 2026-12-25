/**
 * export アドオン。ツールバーの一覧から、いま見ているストーリーを画像・SVG・PDF として保存し、ビルドした
 * カタログでは、カタログそのものを ZIP で落とせるところまでを、本物のブラウザーで通す。
 */
import { readFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

import type { Download, Page } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

/** 一覧を開いて 1 つ選ぶ。キーで選ぶので、ポインターはキャンバスの上に来ない（ホバーの見た目が写らない）。 */
async function pick(catalog: CatalogPage, group: string, name: string): Promise<void> {
  await catalog.useTool('Save as a file');
  const list = catalog.page.getByRole('listbox', { name: 'Save as a file' });
  await list.getByRole('group', { name: group }).getByRole('option', { name }).press('Enter');
}

async function download(catalog: CatalogPage, group: string, name: string): Promise<Download> {
  const [file] = await Promise.all([
    catalog.page.waitForEvent('download'),
    pick(catalog, group, name),
  ]);
  return file;
}

const bytesOf = async (file: Download): Promise<Buffer> => readFile(await file.path());

const textOf = async (file: Download): Promise<string> => {
  const bytes = await bytesOf(file);
  return bytes.toString();
};

const byName = (a: string, b: string): number => a.localeCompare(b);

const namesIn = (listed: unknown): string[] =>
  Array.isArray(listed) ? listed.filter((name) => typeof name === 'string') : [];

/** PNG の IHDR にある幅と高さ。 */
const pngSize = (png: Buffer): [number, number] => [png.readUInt32BE(16), png.readUInt32BE(20)];

/** SVG を、ブラウザーに 1 枚の画像として描かせる（`<img>` の中の SVG は、外のファイルもスクリプトも読まない）。 */
async function drawSvg(page: Page, svg: string): Promise<{ width: number; height: number }> {
  const draw = await page.context().newPage();
  await draw.setContent(
    `<img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`,
  );
  const size = await draw.locator('img').evaluate((img: HTMLImageElement) => ({
    width: img.naturalWidth,
    height: img.naturalHeight,
  }));
  await draw.close();
  return size;
}

test.describe('addon-export', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--plain');
  });

  test('コンポーネントを PNG と WebP で保存できる。大きさは、描いたものを囲む箱の 2 倍', async ({
    catalog,
    browserName,
  }) => {
    const card = await catalog.previewRoot().locator('.card').boundingBox();
    const frame = await catalog.page.locator('#storybook-preview-iframe').boundingBox();
    if (card === null || frame === null) throw new Error('not on screen');
    const png = await download(catalog, 'Component', 'PNG picture');
    expect(png.suggestedFilename()).toBe('parts-card--plain.png');
    const bytes = await bytesOf(png);
    expect(bytes.subarray(1, 4).toString()).toBe('PNG');
    // 箱の周りに 16px ずつ。ただしページの端は越えない
    const left = Math.max(0, Math.floor(card.x - frame.x - 16));
    const width = Math.min(frame.width, Math.ceil(card.x - frame.x + card.width + 16)) - left;
    const [w, h] = pngSize(bytes);
    expect(w).toBe(Math.round(width * 2));
    expect(h).toBeGreaterThan(card.height * 2);
    expect(h).toBeLessThanOrEqual(Math.round((card.height + 32 + 1) * 2));

    // WebP を書けないブラウザー（macOS と iOS の Safari）では、一覧に出ない
    const writes = await catalog.page.evaluate(() =>
      document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'),
    );
    if (!writes) {
      await catalog.useTool('Save as a file');
      await expect(catalog.page.getByRole('option', { name: 'PNG picture' })).toHaveCount(2);
      await expect(catalog.page.getByRole('option', { name: 'WebP picture' })).toHaveCount(0);
      return;
    }
    // Playwright の Firefox は、.webp を落としても download を知らせない（Soroe の無い空のページでも同じ。
    // .png は知らせる）。一覧に出ることだけを見る
    if (browserName === 'firefox') {
      await catalog.useTool('Save as a file');
      await expect(catalog.page.getByRole('option', { name: 'WebP picture' })).toHaveCount(2);
      return;
    }
    const webp = await download(catalog, 'Component', 'WebP picture');
    expect(webp.suggestedFilename()).toBe('parts-card--plain.webp');
    const head = await bytesOf(webp);
    expect([head.subarray(0, 4).toString(), head.subarray(8, 12).toString()]).toEqual([
      'RIFF',
      'WEBP',
    ]);
  });

  test('SVG は図形と文字でできていて、HTML を包んだだけのものではない', async ({ catalog }) => {
    const file = await download(catalog, 'Component', 'SVG drawing (shapes and text)');
    expect(file.suggestedFilename()).toBe('parts-card--plain.svg');
    const svg = await textOf(file);
    expect(svg).not.toContain('foreignObject');
    // カードの枠（2px の線）と、中の文字とボタンの文字
    expect(svg).toMatch(/<rect [^>]*stroke="#003c78" stroke-width="2"/u);
    expect(svg).toMatch(/<text [^>]*fill="#003c78"[^>]*>Hello<\/text>/u);
    expect(svg).toMatch(/<text [^>]*>Press<\/text>/u);
    // 保存のあと、ページは元のまま（::before を置き換えた要素などが残らない）
    await expect(catalog.previewRoot().locator('[data-soroe-export-pseudo]')).toHaveCount(0);
    // ブラウザーが絵として描ける、ちゃんとした SVG
    const frame = await catalog.page.locator('#storybook-preview-iframe').boundingBox();
    const { width } = await drawSvg(catalog.page, svg);
    expect(width).toBe(frame?.width);
  });

  test('ページ全体は、スクロールして見えない所まで入る', async ({ catalog }) => {
    await catalog.open('addons', 'path=/docs/parts-card--docs');
    const html = catalog.preview().locator('html');
    const measure = (): Promise<{ width: number; height: number }> =>
      html.evaluate((el) => ({ width: el.scrollWidth, height: el.scrollHeight }));
    // ページは、中のストーリーが描かれるたびに伸びる。伸びなくなるのを待つ
    let before = await measure();
    await expect
      .poll(async () => {
        const last = before;
        before = await measure();
        return before.height === last.height;
      })
      .toBe(true);
    const size = before;
    const frame = await catalog.page.locator('#storybook-preview-iframe').boundingBox();
    expect(size.height).toBeGreaterThan(frame?.height ?? 0);
    // ドキュメントのページには、1 つのコンポーネントという単位が無い
    await catalog.useTool('Save as a file');
    await expect(catalog.page.getByRole('group', { name: 'Component' })).toHaveCount(0);
    await catalog.page.keyboard.press('Escape');
    const png = await bytesOf(await download(catalog, 'Whole page', 'PNG picture'));
    expect(pngSize(png)).toEqual([size.width * 2, size.height * 2]);
    const svg = await textOf(
      await download(catalog, 'Whole page', 'SVG drawing (shapes and text)'),
    );
    expect(await drawSvg(catalog.page, svg)).toEqual(size);
    // 閉じている「Show code」の中身は写らない
    expect(svg).toContain('>Show code</text>');
    expect(svg).not.toContain('&lt;Card');
  });

  test('PDF は印刷ダイアログを開く。紙の大きさは保存する箱と同じで、あとには何も残らない', async ({
    catalog,
  }) => {
    // 本物のダイアログは試験から閉じられないので、印刷の呼び出しを、その時の印刷用のスタイルの記録に替える
    await catalog
      .preview()
      .locator('html')
      .evaluate(() => {
        globalThis.print = () => {
          document.documentElement.dataset['printed'] =
            [...document.querySelectorAll('style')]
              .map((s) => s.textContent)
              .find((css) => css.includes('@page')) ?? '';
          globalThis.dispatchEvent(new Event('afterprint'));
        };
      });
    await pick(catalog, 'Component', 'PDF (opens the print dialog)');
    const html = catalog.preview().locator('html');
    await expect(html).toHaveAttribute('data-printed', /@page\{size:\d+px \d+px;margin:0\}/u);
    await expect(html).toHaveAttribute('data-printed', /print-color-adjust:exact/u);
    expect(
      await html.evaluate(() =>
        [...document.querySelectorAll('style')].some((s) => s.textContent.includes('@page{size')),
      ),
    ).toBe(false);
  });

  test('ビルドしたカタログは、まるごと ZIP で落とせる。dev サーバーには、落とすものが無い', async ({
    catalog,
  }) => {
    await catalog.useTool('Save as a file');
    const group = catalog.page.getByRole('group', { name: 'This catalog' });
    if (catalog.mode === 'dev') {
      await expect(catalog.page.getByRole('group', { name: 'Whole page' })).toBeVisible();
      await expect(group).toHaveCount(0);
      return;
    }
    await expect(group.getByRole('option', { name: 'ZIP archive' })).toBeVisible();
    await catalog.page.keyboard.press('Escape');
    const file = await download(catalog, 'This catalog', 'ZIP archive');
    expect(file.suggestedFilename()).toBe('Addons fixture.zip');
    const zip = await bytesOf(file);
    // 末尾の目録から、入っているファイルの名前と中身を読む
    const end = zip.length - 22;
    expect(zip.readUInt32LE(end)).toBe(0x06_05_4b_50);
    const files = new Map<string, Buffer>();
    let at = zip.readUInt32LE(end + 16);
    // oxlint-disable-next-line no-restricted-syntax -- 次の項目の位置は、前の項目の名前の長さを読むまで分からない
    for (let i = 0; i < zip.readUInt16LE(end + 10); i += 1) {
      const nameLength = zip.readUInt16LE(at + 28);
      const local = zip.readUInt32LE(at + 42);
      const from = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const stored = zip.subarray(from, from + zip.readUInt32LE(at + 20));
      files.set(
        zip.subarray(at + 46, at + 46 + nameLength).toString(),
        // oxlint-disable-next-line node/no-sync -- 試験の中で 1 度だけ開く
        zip.readUInt16LE(at + 10) === 8 ? inflateRawSync(stored) : stored,
      );
      at += 46 + nameLength;
    }
    // ビルドが書いた一覧のファイルが全部と、開き方の説明
    const list = await fetch(`${catalog.url('addons')}/soroe-files.json`);
    const listed: unknown = await list.json();
    expect([...files.keys()].toSorted(byName)).toEqual(
      ['HOW-TO-OPEN.txt', ...namesIn(listed)].toSorted(byName),
    );
    expect(files.has('index.html')).toBe(true);
    // staticDirs から写したファイルも、中身ごと入る
    const page = await fetch(`${catalog.url('addons')}/index.html`);
    expect(files.get('index.html')?.toString()).toBe(await page.text());
  });
});

test.describe('addon-export（日本語の画面）', () => {
  test.use({ locale: 'ja-JP' });

  test('一覧も日本語で出る', async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--plain');
    await catalog.useTool('ファイルに保存');
    await expect(
      catalog.page
        .getByRole('group', { name: 'ページ全体' })
        .getByRole('option', { name: 'PNG 画像' }),
    ).toBeVisible();
  });
});
