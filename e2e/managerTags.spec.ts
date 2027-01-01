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
    await expect(page.locator(`${part('sidebar-body')} a[href*="/story/"]`)).toHaveCount(0);
    // Button has a docs page, Badge none: only Button's branch is left
    await expect(page.getByRole('tree')).toContainText('Button');
    await expect(page.getByRole('tree')).not.toContainText('Badge');
  });

  // The press is an event of the canvas's document, which the manager does not see
  test('closes the tag filter when the canvas is pressed', async ({ catalog }) => {
    await catalog.page.getByRole('button', { name: 'Tag filters' }).click();
    const panel = catalog.page.getByRole('dialog', { name: 'Tag filters' });
    await expect(panel).toBeVisible();
    await catalog.iframe().click();
    await expect(panel).toBeHidden();
  });

  test('closes the tag filter with Escape and a press elsewhere', async ({ catalog }) => {
    const { page } = catalog;
    const button = page.getByRole('button', { name: 'Tag filters' });
    const panel = page.getByRole('dialog', { name: 'Tag filters' });
    await button.click();
    await page.keyboard.press('Tab');
    await expect(panel.getByRole('button', { name: 'Select all' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(button).toBeFocused();
    await button.click();
    await expect(panel).toBeVisible();
    await catalog.filter().click();
    await expect(panel).toBeHidden();
  });
});
