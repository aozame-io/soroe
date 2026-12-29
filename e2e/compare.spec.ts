/** 変更前のカタログと見比べる画面（`compare`）。例の react は自分自身を「変更前」にして立てる（servers.ts）。 */
import type { FrameLocator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';

const other = (page: Page): FrameLocator => page.frameLocator('iframe[title^="Before"]');

test.describe('compare before and after', () => {
  test('should go into the compare mode from the sidebar and back, and mark the view on screen', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    const mode = page.locator(part('sidebar')).getByRole('button', { name: 'Compare mode' });
    const views = page.getByRole('radiogroup', { name: 'Compare before and after' });
    await expect(mode).toHaveAttribute('aria-pressed', 'false');
    await expect(views).toBeHidden();
    await mode.click();
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    await expect(views.getByRole('radio', { name: 'Slider' })).toBeChecked();
    await views.getByText('After', { exact: true }).click();
    await expect(views.getByRole('radio', { name: 'After' })).toBeChecked();
    await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '0');
    // ドキュメントのページでもモードはそのままで、同じページを見比べられる
    await catalog.navigateToStory('components-button--docs');
    await expect(mode).toHaveAttribute('aria-pressed', 'true');
    await expect(other(page).locator('#docs-root h1').first()).toContainText('Button');
    await expect(views.getByRole('radio', { name: 'After' })).toBeChecked();
    await mode.click();
    await expect(mode).toHaveAttribute('aria-pressed', 'false');
  });

  test('should show the story twice with the same args, and follow the drag', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.useTool('Compare before and after');
    await expect(other(page).locator('#storybook-root button')).toBeVisible();
    await catalog.controlRow('label').locator('textarea, input').first().fill('Pay now');
    await expect(other(page).locator('#storybook-root')).toContainText('Pay now');
    await expect(catalog.previewRoot()).toContainText('Pay now');

    const slider = page.getByRole('slider', { name: 'Compare before and after' });
    const canvas = await page.locator(part('frame-wrap')).boundingBox();
    const box = await slider.boundingBox();
    if (canvas === null || box === null) throw new Error('nothing to drag');
    await page.mouse.move(box.x + box.width / 2, box.y + 20);
    await page.mouse.down();
    await page.mouse.move(canvas.x + canvas.width / 4, box.y + 40, { steps: 5 });
    await page.mouse.up();
    await expect(slider).toHaveAttribute('aria-valuenow', '25');
    await slider.press('End');
    await expect(slider).toHaveAttribute('aria-valuenow', '100');
  });

  test('should show another story on both sides without loading the other version again', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary&compare=slider');
    await expect(other(page).locator('#storybook-root button')).toBeVisible();
    // 読み込み直すと消える目印
    await other(page)
      .locator('body')
      .evaluate(() => {
        Object.assign(globalThis, { keptSinceOpened: true });
      });
    await catalog.navigateToStory('components-badge--info');
    await expect(other(page).locator('#storybook-root')).toContainText('New');
    await expect(catalog.previewRoot()).toContainText('New');
    await catalog.controlRow('text').locator('textarea, input').first().fill('Fresh');
    await expect(other(page).locator('#storybook-root')).toContainText('Fresh');
    expect(
      await other(page)
        .locator('body')
        .evaluate(() => 'keptSinceOpened' in globalThis),
    ).toBe(true);
  });

  test('should keep the width of the canvas side by side, and scroll both', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    const width = await catalog.previewBody().evaluate(() => innerWidth);
    await catalog.open('react', 'path=/story/components-button--primary&compare=side');
    await expect(other(page).locator('#storybook-root button')).toBeVisible();
    const both = [catalog.previewBody(), other(page).locator('body')];
    // oxlint-disable-next-line no-restricted-syntax -- 高さを変えるともう片方の幅も動きうるので、1 つずつ変える
    for (const body of both) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await body.evaluate(() => innerWidth)).toBe(width);
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await body.evaluate((el) => {
        el.style.minHeight = '3000px';
      });
    }
    await catalog.previewBody().hover({ position: { x: 5, y: 5 } });
    await page.mouse.wheel(0, 200);
    await expect
      .poll(() =>
        other(page)
          .locator('body')
          .evaluate(() => scrollY),
      )
      .toBeGreaterThan(100);
    // 同じ所まで。1px でもずれると、差分の表示は一面に光る
    const [after, before] = both.map((body) => () => body.evaluate(() => scrollY));
    if (after === undefined || before === undefined) throw new Error('two frames');
    await expect.poll(async () => (await before()) - (await after())).toBe(0);
    await other(page)
      .locator('body')
      .hover({ position: { x: 5, y: 5 } });
    await page.mouse.wheel(0, -77);
    await expect.poll(before).toBeLessThan(200);
    await expect.poll(async () => (await before()) - (await after())).toBe(0);
  });
});
