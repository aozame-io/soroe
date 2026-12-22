/** サイドバーの幅を、つまみのドラッグとキーボードで変える。長い一覧はスクロールできる。 */
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

async function sidebarWidth(page: Page): Promise<number> {
  const box = await page.locator('.soroe-sidebar').boundingBox();
  return Math.round(box?.width ?? 0);
}

async function drag(page: Page, from: number, to: number): Promise<void> {
  await page.mouse.move(from, 300);
  await page.mouse.down();
  await page.mouse.move((from + to) / 2, 300, { steps: 5 });
  await page.mouse.move(to, 300, { steps: 5 });
  await page.mouse.up();
}

test.describe('sidebar width', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should follow the drag over the canvas and survive a reload', async ({ catalog }) => {
    const { page } = catalog;
    await drag(page, await sidebarWidth(page), 420);
    expect(await sidebarWidth(page)).toBe(420);
    await page.reload();
    await catalog.waitUntilLoaded();
    expect(await sidebarWidth(page)).toBe(420);
    await drag(page, 420, 100);
    expect(await sidebarWidth(page)).toBe(240);
  });

  test('should hide at the window edge and come back', async ({ catalog }) => {
    const { page } = catalog;
    await drag(page, await sidebarWidth(page), 5);
    await expect(page.locator('.soroe-sidebar')).toBeHidden();
    await drag(page, 2, 300);
    await expect(page.locator('.soroe-sidebar')).toBeVisible();
    expect(await sidebarWidth(page)).toBe(300);
  });

  test('should resize with the arrow keys', async ({ catalog }) => {
    const { page } = catalog;
    const before = await sidebarWidth(page);
    const handle = page.getByRole('separator', { name: 'Sidebar resize handle' });
    await handle.press('ArrowRight');
    expect(await sidebarWidth(page)).toBe(before + 10);
    await expect(handle).toHaveAttribute('aria-valuenow', String(before + 10));
  });

  test('should leave room for the canvas when the window gets narrow', async ({ catalog }) => {
    const { page } = catalog;
    await drag(page, await sidebarWidth(page), 700);
    await page.setViewportSize({ width: 780, height: 600 });
    expect(await sidebarWidth(page)).toBe(680);
    await drag(page, 680, 300);
    expect(await sidebarWidth(page)).toBe(300);
  });
});

test.describe('sidebar scrolling', () => {
  test('should scroll the story list when it is longer than the window', async ({ catalog }) => {
    const { page } = catalog;
    await page.setViewportSize({ width: 1280, height: 450 });
    await catalog.open('react', 'path=/story/components-button--primary');
    const list = page.getByRole('navigation', { name: 'Stories' });
    await list.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test('should lie over the canvas on a narrow screen only while it is in use', async ({
    catalog,
  }) => {
    const { page } = catalog;
    const sidebar = page.locator('.soroe-sidebar');
    await catalog.open('react', 'path=/story/components-button--primary');
    await page.setViewportSize({ width: 600, height: 500 });
    await expect(sidebar).toBeHidden();
    const main = await page.locator('.soroe-main').boundingBox();
    expect(main?.width).toBe(600);
    const toggle = page.locator('.soroe-toolbar button').first();
    await toggle.click();
    await expect(sidebar).toBeVisible();
    await page.mouse.click(560, 300);
    await expect(sidebar).toBeHidden();
    await toggle.click();
    await sidebar.locator('[data-id="components-button--danger"]').click();
    await expect(sidebar).toBeHidden();
    await expect(page).toHaveURL(/components-button--danger/u);
    await page.setViewportSize({ width: 1280, height: 500 });
    await expect(sidebar).toBeVisible();
  });
});
