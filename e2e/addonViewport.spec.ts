/** ビューポート: 選ぶと iframe の大きさが変わり、回転・ドラッグ・数値・矢印キーで変えられる。 */
import { expect, test } from './fixtures';

test.describe('addon-viewport', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should have viewport button in the toolbar', async ({ catalog }) => {
    await expect(catalog.toolSelect('Viewport')).toHaveText('Viewport');
  });

  test('iframe width should be changed when a mobile viewport is selected', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Small mobile/u);
    await expect(catalog.iframe()).toHaveCSS('width', '320px');
    await expect(catalog.iframe()).toHaveCSS('height', '568px');
  });

  test('should rotate the viewport', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Small mobile/u);
    await catalog.page.getByRole('button', { name: 'Rotate viewport' }).click();
    await expect(catalog.iframe()).toHaveCSS('width', '568px');
    await expect(catalog.iframe()).toHaveCSS('height', '320px');
  });

  test('should reset the viewport', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Tablet/u);
    await expect(catalog.iframe()).toHaveCSS('width', '834px');
    await catalog.pickTool('Viewport', 'Reset viewport');
    await expect(catalog.page.getByRole('group', { name: 'Viewport size' })).toHaveCount(0);
    await expect(catalog.iframe()).not.toHaveCSS('width', '834px');
  });

  test('should offer real devices under headings', async ({ catalog }) => {
    await catalog.toolSelect('Viewport').click();
    const list = catalog.page.getByRole('listbox');
    await expect(list.getByRole('group', { name: 'iPad' }).getByRole('option')).not.toHaveCount(0);
    await list.getByRole('option', { name: 'iPhone 17 402×874' }).click();
    await expect(catalog.iframe()).toHaveCSS('width', '402px');
    await expect(catalog.toolSelect('Viewport')).toHaveText('iPhone 17');
  });

  test('should follow the drag of an edge and of the corner', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^Small mobile/u);
    const box = async (): Promise<{ x: number; y: number; width: number; height: number }> =>
      (await catalog.iframe().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const start = await box();
    // 端はプレビューのすぐ外。中央に置かれているので、右端を 50px 引くと幅は 100px 増え、端は指に付いてくる
    await page.mouse.move(start.x + start.width + 8, start.y + 100);
    await page.mouse.down();
    await page.mouse.move(start.x + start.width + 58, start.y + 150, { steps: 5 });
    expect(await box()).toMatchObject({ width: 420, height: 568, x: start.x - 50 });
    await page.mouse.up();
    await expect(page.getByRole('textbox', { name: 'Viewport width' })).toHaveValue('420');
    await expect(page).toHaveURL(/viewport\.value:420-568/u);
    await page.reload();
    await catalog.waitUntilLoaded();
    await expect(catalog.iframe()).toHaveCSS('width', '420px');
    await page
      .getByRole('button', { name: 'Back to', exact: false })
      .waitFor({ state: 'detached' });
  });

  test('should take typed sizes and keep a ratio', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', 'Custom size');
    const width = page.getByRole('textbox', { name: 'Viewport width' });
    await width.fill('800');
    await width.press('Enter');
    await expect(catalog.iframe()).toHaveCSS('width', '800px');
    await page.getByRole('button', { name: 'Aspect ratio' }).click();
    await page.getByRole('option', { name: '16:9', exact: true }).click();
    await expect(catalog.iframe()).toHaveCSS('height', '450px');
    const edge = page.getByRole('separator', { name: 'Viewport height handle' });
    await edge.press('ArrowDown');
    await expect(catalog.iframe()).toHaveCSS('height', '460px');
    await expect(catalog.iframe()).toHaveCSS('width', '818px');
  });
});
