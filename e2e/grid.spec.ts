/** コンポーネントを並べて見る画面: 全部が本物で、ツールバーの選択でまとめて変わる。 */
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';

const GRID = 'path=/grid/';

/** 並んでいる preview のうち、描画の済んだもの（隠れているものは含めない）。 */
const previews = (page: Page) => page.locator(part('grid-preview')).filter({ visible: true });

test.describe('grid of components', () => {
  test('should show each component live, and change them all with the toolbar', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    await expect(page.getByRole('heading', { name: 'All components' })).toBeVisible();
    const links = page.locator(part('grid-name'));
    const count = await links.count();
    expect(count).toBeGreaterThan(3);
    await expect(previews(page)).toHaveCount(count);

    await catalog.useTool('Change components to dark mode');
    const all = await page.locator(part('grid-frame')).all();
    await Promise.all(
      all.map((frame) =>
        expect(frame.contentFrame().locator('.acme-root').first()).toHaveAttribute(
          'data-theme',
          'dark',
        ),
      ),
    );
    await expect(page).toHaveURL(/globals=theme:dark/u);
  });

  test('should open a story from its cell, and come back to the same place', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await page.setViewportSize({ width: 900, height: 420 });
    await catalog.open('react', 'path=/story/components-button--primary');
    await page.getByRole('button', { name: 'Show all components in a grid' }).click();
    const grid = page.locator(`section${part('over-canvas')}`);
    const last = page.locator(part('grid-name')).last();
    await last.scrollIntoViewIfNeeded();
    await expect(previews(page).last()).toBeVisible();
    const top = await grid.evaluate((el) => el.scrollTop);
    expect(top).toBeGreaterThan(0);
    await last.click();
    await expect(grid).toBeHidden();
    await catalog.waitUntilLoaded();
    await page.goBack();
    await expect(previews(page).first()).toBeVisible();
    expect(await grid.evaluate((el) => el.scrollTop)).toBe(top);
  });

  test('should keep the keyboard on the links, not in the previews', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    const links = page.locator(part('grid-name'));
    await expect(previews(page)).toHaveCount(await links.count());
    await links.first().focus();
    await page.keyboard.press('Tab');
    await expect(links.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/path=\/story\//u);
  });

  test('should zoom every component as a zoomed browser does', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    const frame = page.locator(part('grid-frame')).first();
    await expect(previews(page).first()).toBeVisible();
    const width = (): Promise<number> =>
      frame
        .contentFrame()
        .locator('body')
        .evaluate(() => innerWidth);
    const usual = await width();
    await page.goto(`${catalog.url('react')}/?${GRID}&globals=rendering.browserZoom:2`);
    await expect(previews(page).first()).toBeVisible();
    // The page of a cell is half as wide, and fills the cell as before
    await expect.poll(width).toBe(Math.round(usual / 2));
    const [box, cell] = await Promise.all([
      frame.boundingBox(),
      page.locator(part('grid-preview')).first().boundingBox(),
    ]);
    // Half a pixel of the page is one on screen
    expect(Math.abs((box?.width ?? 0) - (cell?.width ?? 0))).toBeLessThanOrEqual(2);
  });

  test('should fit a phone without scrolling sideways', async ({ catalog }) => {
    const { page } = catalog;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    await expect(previews(page).first()).toBeVisible();
    const grid = page.locator(`section${part('over-canvas')}`);
    expect(await grid.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const [first, second] = await Promise.all(
      [0, 1].map((i) => page.locator(part('grid-cell')).nth(i).boundingBox()),
    );
    expect(second?.y).toBe(first?.y);
  });
});
