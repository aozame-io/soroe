/** サイドバーの幅を、つまみのドラッグとキーボードで変える。長い一覧はスクロールできる。 */
import { devices, type Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';
import { urlOf } from './servers';

async function sidebarWidth(page: Page): Promise<number> {
  const box = await page.locator(part('sidebar')).boundingBox();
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

  test('should keep the size of the mark, and only the mark when narrow', async ({ catalog }) => {
    const { page } = catalog;
    const home = page.locator(part('logo'));
    const mark = home.locator(part('logo-mark'));
    const title = home.locator(part('logo-title'));
    await expect(home).toHaveAttribute('title', (await title.textContent()) ?? '');
    // A name that does not fit on one line once made the mark thinner
    await title.evaluate((el) => {
      el.textContent = 'A design system with a long name';
    });
    const titleWidth = async (): Promise<number | undefined> => {
      const box = await title.boundingBox();
      return box?.width;
    };
    const sizeAt = async (width: number): Promise<(number | undefined)[]> => {
      await drag(page, await sidebarWidth(page), width);
      const box = await mark.boundingBox();
      return [box?.width, box?.height];
    };
    expect(await sizeAt(420)).toEqual([24, 24]);
    expect(await sizeAt(300)).toEqual([24, 24]);
    expect(await titleWidth()).toBeGreaterThan(100);
    expect(await sizeAt(240)).toEqual([24, 24]);
    expect(await titleWidth()).toBe(1);
    await expect(home).toHaveAccessibleName('A design system with a long name');
  });

  test('should hide at the window edge and come back', async ({ catalog }) => {
    const { page } = catalog;
    await drag(page, await sidebarWidth(page), 5);
    await expect(page.locator(part('sidebar'))).toBeHidden();
    await drag(page, 2, 300);
    await expect(page.locator(part('sidebar'))).toBeVisible();
    expect(await sidebarWidth(page)).toBe(300);
  });

  [1280, 390].forEach((width) => {
    test(`should show the hidden sidebar from the header, ${width}px wide`, async ({ catalog }) => {
      const { page } = catalog;
      const sidebar = page.locator(part('sidebar'));
      const edge = page.locator(part('show-sidebar'));
      const cases = [
        ['/story/components-button--primary', /^Toggle sidebar/u],
        ['/docs/components-button--docs', /^Toggle sidebar/u],
        ['/settings/about', /^Show sidebar/u],
      ] as const;
      await page.setViewportSize({ width, height: 700 });
      // The choice is kept for the next pages
      await page.locator('body').press('Alt+s');
      // oxlint-disable-next-line no-restricted-syntax -- 1 つのページで順番に開く
      for (const [path, name] of cases) {
        /* oxlint-disable no-await-in-loop -- 1 つのページで順番に開く */
        await page.goto(`${urlOf('react', catalog.mode)}/?path=${path}`);
        const button = page.getByRole('button', { name });
        await expect(button).toBeInViewport({ ratio: 1 });
        await expect(sidebar).toBeHidden();
        await expect(edge).toBeHidden();
        const contentWidth = await page.locator('#app').evaluate((el) => el.scrollWidth);
        expect(contentWidth).toBe(width); // else the button could be scrolled out of sight
        await button.click();
        await expect(sidebar).toBeVisible();
        await page.locator('body').press('Alt+s');
        await expect(sidebar).toBeHidden();
        /* oxlint-enable no-await-in-loop */
      }
    });
  });

  test('should offer a button on the edge when the toolbar is hidden', async ({ catalog }) => {
    const { page } = catalog;
    const sidebar = page.locator(part('sidebar'));
    const edge = page.locator(part('show-sidebar'));
    await page.locator('body').press('Alt+s');
    await expect(sidebar).toBeHidden();
    await expect(edge).toBeHidden();
    await page.locator('body').press('Alt+t'); // no toolbar
    await page.reload();
    await edge.click();
    await expect(sidebar).toBeVisible();
    await expect(edge).toBeHidden();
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

  test('should stay on the left of the canvas however narrow the window is', async ({
    catalog,
  }) => {
    const { page } = catalog;
    const sidebar = page.locator(part('sidebar'));
    // oxlint-disable-next-line no-restricted-syntax -- 1 つの窓を順番に狭める
    for (const width of [760, 500, 320]) {
      /* oxlint-disable no-await-in-loop -- 1 つの窓を順番に狭める */
      await page.setViewportSize({ width, height: 700 });
      await expect(sidebar).toBeVisible();
      await expect(page.getByRole('region', { name: 'Navigation' })).toBeHidden(); // the bar of a phone
      const [side, main] = [
        await sidebar.boundingBox(),
        await page.locator(part('main')).boundingBox(),
      ];
      expect(side?.x).toBe(0);
      expect(main?.x).toBe(side?.width);
      expect((main?.x ?? 0) + (main?.width ?? 0)).toBe(width);
      await expect(catalog.tool('Toggle sidebar')).toBeInViewport({ ratio: 1 });
      await expect(catalog.tool('Toggle addons panel')).toBeInViewport({ ratio: 1 });
      /* oxlint-enable no-await-in-loop */
    }
    await page.setViewportSize({ width: 500, height: 700 });
    await sidebar.locator('[data-id="components-button--danger"]').click();
    await expect(page).toHaveURL(/components-button--danger/u);
    await expect(sidebar).toBeVisible();
    await drag(page, await sidebarWidth(page), 290);
    expect(await sidebarWidth(page)).toBe(290);

    // hidden and shown from the top left, as in a wide window
    await catalog.tool('Toggle sidebar').click();
    await expect(sidebar).toBeHidden();
    const button = await catalog.tool('Toggle sidebar').boundingBox();
    expect(button?.x).toBeLessThan(20);
    expect(button?.y).toBeLessThan(20);
    await catalog.tool('Toggle sidebar').click();
    await expect(sidebar).toBeVisible();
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

  test('should keep the page in place when scrolling past its end', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    // The elastic scrolling itself only exists on macOS and iOS: check what turns it off
    await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'none');
    await expect(page.locator('body')).toHaveCSS('position', 'fixed');
    await page.locator(part('sidebar')).hover();
    await page.mouse.wheel(0, 5000);
    const sidebar = await page.locator(part('sidebar')).boundingBox();
    expect(sidebar?.y).toBe(0);
  });

  test('should scroll a menu that is longer than the window', async ({ catalog }) => {
    const { page } = catalog;
    await page.setViewportSize({ width: 1280, height: 320 });
    await page.goto(`${urlOf('react', catalog.mode)}/?path=/story/components-button--primary`);
    await page.getByRole('button', { name: 'Settings' }).click();
    const last = page.locator(part('sidebar-menu')).getByRole('menuitem').last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test('should not show a scrollbar on the rows of tabs', async ({ catalog }) => {
    const { page } = catalog;
    // oxlint-disable-next-line no-restricted-syntax -- 1 つのページで順番に開く
    for (const path of ['/settings/about', '/story/components-button--primary']) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await page.goto(`${urlOf('react', catalog.mode)}/?path=${path}`);
      const tabs = page.getByRole('tablist').first();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await expect(tabs).toBeVisible();
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await tabs.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0);
    }
  });
});

test.describe('sidebar on a phone', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent });

  test('should lie over the canvas only while it is in use', async ({ catalog }) => {
    const { page } = catalog;
    const sidebar = page.locator(part('sidebar'));
    await catalog.open('react', 'path=/story/components-button--primary');
    await page.setViewportSize({ width: 600, height: 500 });
    await expect(sidebar).toBeHidden();
    const main = await page.locator(part('main')).boundingBox();
    expect(main?.width).toBe(600);
    const toggle = page.getByRole('button', { name: /: Show sidebar$/u });
    await toggle.click();
    await expect(sidebar).toBeVisible();
    await page.mouse.click(560, 300);
    await expect(sidebar).toBeHidden();
    await toggle.click();
    await sidebar.locator('[data-id="components-button--danger"]').click();
    await expect(sidebar).toBeHidden();
    await expect(page).toHaveURL(/components-button--danger/u);
    await page.setViewportSize({ width: 1280, height: 700 });
    await expect(sidebar).toBeVisible();
  });
});
