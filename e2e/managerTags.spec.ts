/** サイドバーのタグの絞り込み（Storybook のフィルターパネルと同じ操作、URL の tags=）。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('tag filters', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-badge--info');
  });

  test('should include and exclude stories by tag and keep it in the URL', async ({ catalog }) => {
    const { page } = catalog;
    await page.getByRole('button', { name: 'Tag filters' }).click();
    await page.getByRole('checkbox', { name: 'tag filter: beta' }).check();
    await expect(page).toHaveURL(/tags=beta/u);
    await expect(catalog.sidebarItem('components-badge--square')).toBeVisible();
    await expect(catalog.sidebarItem('components-badge--info')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '1 active tag filter' })).toBeVisible();

    await page.getByRole('button', { name: 'Exclude tag: beta' }).click();
    await expect(page).toHaveURL(/tags=!beta/u);
    await expect(catalog.sidebarItem('components-badge--square')).toHaveCount(0);
    await expect(catalog.sidebarItem('components-badge--info')).toBeVisible();

    // the selection survives a reload, and "Clear filters" empties it
    await page.reload();
    await expect(catalog.sidebarItem('components-badge--square')).toHaveCount(0);
    await page.getByRole('button', { name: '1 active tag filter' }).click();
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(catalog.sidebarItem('components-badge--square')).toBeVisible();
  });

  test('should filter docs pages with the built-in Documentation filter', async ({ catalog }) => {
    const { page } = catalog;
    await page.getByRole('button', { name: 'Tag filters' }).click();
    await page.getByRole('checkbox', { name: 'built-in filter: Documentation' }).check();
    await expect(page).toHaveURL(/tags=\$docs/u);
    await expect(
      page.locator(`${part('sidebar-body')} ${part('leaf')}[data-nodetype="story"]`),
    ).toHaveCount(0);
    // Button has a docs page, Badge none: only Button's branch is left
    await expect(page.getByRole('tree')).toContainText('Button');
    await expect(page.getByRole('tree')).not.toContainText('Badge');
  });
});
