/** draw アドオン。画面を見せながらのレビューで、ストーリーとドキュメントの上に描いて消せるところまでを通す。 */
import type { Locator } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

const layer = (catalog: CatalogPage): Locator => catalog.preview().locator('[data-soroe-draw]');
const glass = (catalog: CatalogPage): Locator => layer(catalog).locator('.glass');
/** 描いたもの（文字と図形）。 */
const shapes = (catalog: CatalogPage): Locator => layer(catalog).locator('.board > *');
const bar = (catalog: CatalogPage): Locator =>
  catalog.page.getByRole('group', { name: 'Drawing tools' });
const press = (catalog: CatalogPage, name: string): Promise<void> =>
  bar(catalog).getByRole('button', { name, exact: true }).click();
/** 道具を選び、キャンバスに届くまで待つ。 */
async function take(catalog: CatalogPage, name: string, tool: string): Promise<void> {
  await press(catalog, name);
  await expect(glass(catalog)).toHaveAttribute('data-tool', tool);
}
const button = (catalog: CatalogPage): Locator => catalog.previewRoot().getByRole('button').first();

type Box = { x: number; y: number; width: number; height: number };
async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('not on screen');
  return box;
}

/** 要素を囲むようにドラッグする。 */
async function dragAround(catalog: CatalogPage, target: Locator): Promise<void> {
  const { mouse } = catalog.page;
  const { x, y, width, height } = await boxOf(target);
  await mouse.move(x - 10, y - 10);
  await mouse.down();
  await mouse.move(x + width / 2, y + height, { steps: 4 });
  await mouse.move(x + width + 10, y + height + 10, { steps: 4 });
  await mouse.up();
}

const middle = ({ x, width }: Box): number => x + width / 2;

test.describe('addon-draw', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--plain');
    await catalog.useTool('Draw');
    await expect(glass(catalog)).toBeVisible();
  });

  ['Pen', 'Line', 'Arrow', 'Rectangle', 'Ellipse'].forEach((tool) => {
    test(`should draw with the tool ${tool}, undo, redo and erase it`, async ({ catalog }) => {
      const { keyboard } = catalog.page;
      await take(catalog, tool, tool.toLowerCase());
      await dragAround(catalog, button(catalog));
      await expect(shapes(catalog)).toHaveCount(1);
      // 描いた後はキャンバスにフォーカスがある
      await keyboard.press('ControlOrMeta+z');
      await expect(shapes(catalog)).toHaveCount(0);
      await keyboard.press('ControlOrMeta+Shift+z');
      await expect(shapes(catalog)).toHaveCount(1);
      // バーを押した後は、キーはカタログの画面に届く
      await take(catalog, 'Eraser', 'eraser');
      await keyboard.press('ControlOrMeta+z');
      await expect(shapes(catalog)).toHaveCount(0);
      await press(catalog, 'Redo');
      await expect(shapes(catalog)).toHaveCount(1);
      await dragAround(catalog, button(catalog));
      await expect(shapes(catalog)).toHaveCount(0);
      await press(catalog, 'Undo');
      await expect(shapes(catalog)).toHaveCount(1);
      await press(catalog, 'Erase everything');
      await expect(shapes(catalog)).toHaveCount(0);
    });
  });

  test('should not let the story see the pointer, until its turn', async ({ catalog }) => {
    await button(catalog).evaluate((el) => {
      el.addEventListener('click', () => {
        el.dataset['clicked'] = '';
      });
    });
    const { x, y } = await boxOf(button(catalog));
    await catalog.page.mouse.click(x + 5, y + 5);
    await expect(shapes(catalog)).toHaveCount(1);
    await expect(button(catalog)).not.toHaveAttribute('data-clicked');
    await take(catalog, 'Use the page', 'none');
    await catalog.page.mouse.click(x + 5, y + 5);
    await expect(button(catalog)).toHaveAttribute('data-clicked');
    await expect(shapes(catalog)).toHaveCount(1);
  });

  test('should write a text of several lines', async ({ catalog }) => {
    const { page } = catalog;
    await take(catalog, 'Text', 'text');
    const { x, y } = await boxOf(button(catalog));
    await page.mouse.click(x + 100, y + 60);
    const field = layer(catalog).getByRole('textbox', { name: 'Text' });
    await expect(field).toBeFocused();
    // D や M はショートカットの字でもある
    await page.keyboard.type('Dim');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('More');
    await page.keyboard.press('Enter');
    await expect(field).toHaveCount(0);
    await expect(shapes(catalog)).toHaveText('Dim\nMore');
    await expect(bar(catalog)).toBeVisible();
    await page.mouse.click(x + 100, y + 160);
    await page.keyboard.type('dropped');
    await page.keyboard.press('Escape');
    await expect(shapes(catalog)).toHaveCount(1);
  });

  test('should draw from click to click, and with the keyboard alone', async ({ catalog }) => {
    const { page } = catalog;
    await take(catalog, 'Rectangle', 'rectangle');
    await page.mouse.click(400, 200);
    await page.mouse.move(500, 260);
    await page.mouse.click(500, 260);
    await expect(shapes(catalog)).toHaveCount(1);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(shapes(catalog)).toHaveCount(2);
    const path = shapes(catalog).last().locator('path').last();
    expect(await path.evaluate((el: SVGPathElement) => el.getBBox().width)).toBe(50);
    await page.keyboard.press('Escape');
    await expect(bar(catalog)).toHaveCount(0);
    await expect(layer(catalog)).toHaveCount(0);
  });

  test('should show the laser pointer without leaving a drawing', async ({ catalog }) => {
    await take(catalog, 'Laser pointer', 'laser');
    const { x, y } = await boxOf(button(catalog));
    await catalog.page.mouse.move(x, y);
    await catalog.page.mouse.move(x + 60, y + 20, { steps: 5 });
    await expect(layer(catalog).locator('[data-laser] circle')).toBeVisible();
    await expect(shapes(catalog)).toHaveCount(0);
    await catalog.toolbar().hover();
    await expect(layer(catalog).locator('[data-laser]')).toHaveCount(0);
  });

  test('should keep the drawing of each story, on the element it was drawn on', async ({
    catalog,
  }) => {
    await take(catalog, 'Ellipse', 'ellipse');
    await dragAround(catalog, button(catalog));
    // 要素が動いたら付いていく
    await catalog.previewBody().evaluate((el) => {
      el.style.paddingLeft = '150px';
      el.style.paddingTop = '90px';
    });
    const around = shapes(catalog).locator('path').last();
    await expect
      .poll(async () =>
        Math.abs(middle(await boxOf(around)) - middle(await boxOf(button(catalog)))),
      )
      .toBeLessThan(2);
    await catalog.navigateToStory('parts-card--fixed-theme');
    await expect(glass(catalog)).toBeVisible();
    await expect(shapes(catalog)).toHaveCount(0);
    await catalog.navigateToStory('parts-card--plain');
    await expect(shapes(catalog)).toHaveCount(1);
    // 閉じると隠れ、開くと戻る
    await press(catalog, 'Close');
    await expect(layer(catalog)).toHaveCount(0);
    // Draw のボタン。「…」の箱に入っているときは「…」
    await expect(catalog.toolbar().locator(':focus')).toBeVisible();
    await catalog.page.keyboard.press('d');
    await expect(shapes(catalog)).toHaveCount(1);
  });

  test('should write over a modal dialog of the story', async ({ catalog }) => {
    await catalog.previewRoot().evaluate((el) => {
      const dialog = document.createElement('dialog');
      dialog.textContent = 'Really?';
      el.append(dialog);
      dialog.showModal();
    });
    const dialog = catalog.preview().getByRole('dialog');
    await dragAround(catalog, dialog);
    await expect(shapes(catalog)).toHaveCount(1);
    await take(catalog, 'Text', 'text');
    await dialog.click({ force: true });
    await catalog.page.keyboard.type('No');
    await catalog.page.keyboard.press('Enter');
    await expect(shapes(catalog)).toHaveCount(2);
    await dialog.evaluate((el: HTMLDialogElement) => el.close());
    await expect(glass(catalog)).toBeVisible();
  });

  test('should draw on a docs page, and scroll with it', async ({ catalog }) => {
    await catalog.page.setViewportSize({ width: 1000, height: 500 });
    await catalog.navigateToStory('parts-card--docs');
    const heading = catalog.docsRoot().getByRole('heading', { level: 1 });
    await take(catalog, 'Rectangle', 'rectangle');
    await dragAround(catalog, heading);
    await expect(shapes(catalog)).toHaveCount(1);
    const above = async (): Promise<number> => {
      const [box, title] = await Promise.all([
        boxOf(shapes(catalog).locator('path').last()),
        boxOf(heading),
      ]);
      return box.y - title.y;
    };
    const before = await above();
    await catalog.page.mouse.wheel(0, 200);
    await expect
      .poll(() => catalog.previewBody().evaluate(() => globalThis.scrollY))
      .toBeGreaterThan(50);
    // The two boxes are read one after the other, and the page may still be moving between them
    // (WebKit: seen once as exactly 2px). The promise is about where the drawing is once it rests.
    await expect.poll(async () => Math.abs((await above()) - before)).toBeLessThan(2);
  });
});

test('should draw on the grid of components, and leave the toolbar to the pointer', async ({
  catalog,
}) => {
  const { page } = catalog;
  await page.goto(`${catalog.url('addons')}/?path=/grid/`);
  await expect(page.getByRole('heading', { name: 'All components' })).toBeVisible();
  await catalog.useTool('Draw');
  // 並べた画面では、カタログ自身のページが絵を持つ
  const own = page.locator('[data-soroe-draw][data-within]');
  await expect(own.locator('.glass')).toHaveAttribute('data-tool', 'pen');
  const area = await boxOf(own.locator('.glass'));
  await page.mouse.move(area.x + 80, area.y + 80);
  await page.mouse.down();
  await page.mouse.move(area.x + 200, area.y + 160, { steps: 4 });
  await page.mouse.up();
  await expect(own.locator('.board > *')).toHaveCount(1);
  // バーは並べた画面の上に出て、キーでも元に戻せる
  await expect(bar(catalog)).toBeVisible();
  await page.keyboard.press('ControlOrMeta+z');
  await expect(own.locator('.board > *')).toHaveCount(0);
  // ペンを持ったままでも、ツールバーは押せる
  await bar(catalog).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(own).toHaveCount(0);
});

test('should draw on a page without a toolbar, from the button in its corner', async ({
  catalog,
}) => {
  const { page } = catalog;
  await page.goto(`${catalog.url('addons')}/?path=/settings/about`);
  // ツールバーの無いページでは、隅のボタンで開く
  await page.getByRole('button', { name: 'Draw [D]' }).click();
  const own = page.locator('[data-soroe-draw][data-within]');
  await expect(own.locator('.glass')).toHaveAttribute('data-tool', 'pen');
  await expect(bar(catalog)).toBeVisible();
  const area = await boxOf(own.locator('.glass'));
  await page.mouse.move(area.x + 120, area.y + 160);
  await page.mouse.down();
  await page.mouse.move(area.x + 260, area.y + 220, { steps: 4 });
  await page.mouse.up();
  await expect(own.locator('.board > *')).toHaveCount(1);
  // バーはページの上に重なり、図形の下にならない
  await bar(catalog).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(own).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Draw [D]' })).toBeVisible();
});
