/** サイドバーの一覧が、スクロールした位置にとどまるか。 */
import type { Locator } from '@playwright/test';

import { expect, test, type CatalogPage } from './fixtures';
import { part } from './part';

const placeOf = (sidebar: Locator): Promise<number> =>
  sidebar.evaluate((el) => Math.round(el.scrollTop));

/** The component that filtering by the name of another one takes away. */
const badge = (catalog: CatalogPage): Locator =>
  catalog.page.getByRole('treeitem', { name: 'Badge', exact: true });

/** Scrolls the list all the way down without a wheel, as with the scrollbar in Safari. */
async function scrolledDown(catalog: CatalogPage): Promise<[Locator, number]> {
  const sidebar = catalog.page.locator(part('sidebar-body'));
  await sidebar.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const place = await placeOf(sidebar);
  expect(place).toBeGreaterThan(100);
  return [sidebar, place];
}

test.describe('scrolled sidebar', () => {
  // Low enough for the list to be longer than its box
  test.use({ viewport: { width: 1200, height: 520 } });

  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should not go back to the selected story when the list grows', async ({ catalog }) => {
    const [sidebar, place] = await scrolledDown(catalog);
    await catalog.page
      .locator('[role="treeitem"][aria-level="2"][aria-expanded="false"]')
      .last()
      .locator(`:scope > ${part('row')} > ${part('node')}`)
      // The list grows without a press on it, as it does when rows are drawn late
      .dispatchEvent('click');
    await catalog.page.waitForTimeout(300);
    expect(await placeOf(sidebar)).toBeGreaterThanOrEqual(place - 1);
  });

  test('should be where it was after filtering', async ({ catalog }) => {
    const [sidebar, place] = await scrolledDown(catalog);
    const filter = catalog.filter();
    await filter.fill('badge');
    await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
    await filter.press('Escape');
    await expect(catalog.sidebarItem('components-button--primary')).toBeAttached();
    await expect.poll(() => placeOf(sidebar)).toBeGreaterThan(place - 30);
  });

  test('should show the story that was opened from the filter', async ({ catalog }) => {
    await scrolledDown(catalog);
    const filter = catalog.filter();
    await filter.fill('button');
    await expect(badge(catalog)).toHaveCount(0);
    await catalog.sidebarItem('components-button--danger').click();
    await expect(catalog.page).toHaveURL(/components-button--danger/u);
    await filter.press('Escape');
    await expect(badge(catalog)).toBeAttached();
    await expect(
      catalog.page.locator(`${part('sidebar')} ${part('is-selected')}`),
    ).toBeInViewport();
  });

  test('should show the story on screen when it is chosen from the filter', async ({ catalog }) => {
    await scrolledDown(catalog);
    const filter = catalog.filter();
    await filter.fill('button');
    await expect(badge(catalog)).toHaveCount(0);
    await catalog.sidebarItem('components-button--primary').click();
    await catalog.page.getByRole('button', { name: 'Clear filter' }).click();
    await filter.press('Escape');
    await expect(catalog.sidebarItem('components-button--primary')).toBeInViewport();
  });

  test('should be where it was after the page with all components', async ({ catalog }) => {
    const [sidebar, place] = await scrolledDown(catalog);
    const grid = catalog.page.getByRole('button', { name: 'Show all components in a grid' });
    await grid.click();
    await expect(catalog.page).toHaveURL(/path=\/grid\//u);
    await grid.click();
    await expect(catalog.page).toHaveURL(/path=\/story\//u);
    await catalog.page.waitForTimeout(300);
    expect(await placeOf(sidebar)).toBeGreaterThanOrEqual(place - 1);
  });
});
