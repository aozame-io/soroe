/** コンポーネントを並べて見る画面: 全部が本物で、ツールバーの選択でまとめて変わる。 */
import { devices, type Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';

const GRID = 'path=/grid/';

/** 並んでいる preview のうち、描画の済んだもの（隠れているものは含めない）。 */
const previews = (page: Page) => page.locator(part('grid-preview')).filter({ visible: true });

const frameOf = (of: Page) => of.locator(part('grid-frame')).first();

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

  test('should close groups, find components by name, and lead back with its button', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    const button = page.getByRole('button', { name: 'Show all components in a grid' });
    await button.click();
    const links = page.locator(part('grid-name'));
    const count = await links.count();
    await expect(previews(page)).toHaveCount(count);
    const grid = page.locator(`section${part('over-canvas')}`);
    const groups = grid.locator('h2').getByRole('button');
    await groups.first().click();
    await expect(groups.first()).toHaveAttribute('aria-expanded', 'false');
    // Its previews are gone with it, and none is left over another group
    await expect(previews(page)).toHaveCount(await links.count());
    expect(await links.count()).toBeLessThan(count);

    await page.getByRole('searchbox', { name: 'Filter by name' }).fill('button');
    await expect(links.first()).toHaveText('Button');
    await expect(previews(page).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await grid.getByRole('button', { name: 'Expand all' }).click();
    await expect(links).toHaveCount(count);

    await button.click();
    await expect(grid).toBeHidden();
    await expect(page).toHaveURL(/path=\/story\/components-button--primary/u);

    await button.click();
    await groups.first().click();
    await page.reload();
    await expect(groups.first()).toHaveAttribute('aria-expanded', 'false');
  });

  test('should list a preview with each name, in the size chosen for the list, also the next time', async ({
    catalog,
  }) => {
    const { page } = catalog;
    // MSW を使わないカタログで見る。react では、読み直した直後に MSW の Service Worker が
    // 答えないことがあり、一覧とは関わりのない理由でストーリーが描かれない
    await page.goto(`${catalog.url('vanilla')}/?${GRID}`);
    const links = page.locator(part('grid-name'));
    const count = await links.count();
    await expect(previews(page)).toHaveCount(count);
    await page.getByRole('radio', { name: 'List' }).check({ force: true });
    await expect(page.locator(part('grid-row'))).toHaveCount(count);
    await expect(previews(page)).toHaveCount(count);
    const width = (): Promise<number> =>
      previews(page)
        .first()
        .evaluate((el) => el.clientWidth);
    await expect.poll(width).toBe(96);
    await page.getByRole('radio', { name: 'Large' }).check({ force: true });
    await expect.poll(width).toBe(160);

    await page.reload();
    await expect(page.locator(part('grid-row'))).toHaveCount(count);
    await expect(previews(page)).toHaveCount(count);
    await expect.poll(width).toBe(160);
    await page.getByRole('searchbox', { name: 'Filter by name' }).fill('counter');
    await expect(links.first()).toHaveText('CounterButton');
    // The whole line is the link, also over the group at its end
    const line = page.locator(part('grid-row')).first();
    const box = await line.boundingBox();
    await line.click({ position: { x: (box?.width ?? 0) - 10, y: 10 } });
    await expect(page).toHaveURL(/path=\/story\//u);
    await page.goBack();

    await page.getByRole('radio', { name: 'Cards' }).check({ force: true });
    await expect(previews(page).first()).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Medium' })).toBeChecked();
  });

  test('should zoom every component as a zoomed browser does', async ({ catalog }) => {
    const { page } = catalog;
    const width = (of: Page): Promise<number> =>
      frameOf(of)
        .contentFrame()
        .locator('body')
        .evaluate(() => innerWidth);
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    await expect(previews(page).first()).toBeVisible();
    const usual = await width(page);
    // In a tab of its own: opening it over a page that has only just started is the test below
    const zoomed = await page.context().newPage();
    await zoomed.goto(`${catalog.url('react')}/?${GRID}&globals=rendering.browserZoom:2`);
    await expect(previews(zoomed).first()).toBeVisible();
    // The page of a cell is half as wide, and fills the cell as before
    await expect.poll(() => width(zoomed)).toBe(Math.round(usual / 2));
    const [box, cell] = await Promise.all([
      frameOf(zoomed).boundingBox(),
      zoomed.locator(part('grid-preview')).first().boundingBox(),
    ]);
    // Half a pixel of the page is one on screen
    expect(Math.abs((box?.width ?? 0) - (cell?.width ?? 0))).toBeLessThanOrEqual(2);
  });

  test('should show the components when it is opened again at once', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${catalog.url('react')}/?${GRID}`);
    await expect(previews(page).first()).toBeVisible();
    // The Service Worker of the mocks (MSW) is on its way out with the page before while every cell
    // starts it again: a start that gets no answer then is given up and made again, which takes seconds
    await page.goto(`${catalog.url('react')}/?${GRID}&globals=rendering.browserZoom:2`);
    await expect(previews(page).first()).toBeVisible({ timeout: 20_000 });
  });

  test.describe('on a phone', () => {
    test.use({ userAgent: devices['iPhone 13'].userAgent });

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
});
