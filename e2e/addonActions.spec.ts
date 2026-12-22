/** Actions パネル: fn() の呼び出しが記録され、数が出て、消せて、次のストーリーで空になる。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('addon-actions', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Actions');
  });

  test('should trigger an action', async ({ catalog }) => {
    await catalog.previewRoot().getByRole('button').click();
    const item = catalog
      .panelContent()
      .locator(`${part('log')} li`)
      .first();
    await expect(item.locator(part('log-name'))).toHaveText('onClick');
    await expect(item.locator(part('log-text'))).toContainText('clickEvent');
  });

  test('should count repeated calls and show the count on the tab', async ({ catalog }) => {
    const button = catalog.previewRoot().getByRole('button');
    await button.click();
    await button.click();
    await button.click();
    await expect(catalog.panelContent()).toContainText('3 calls');
    await expect(catalog.page.getByRole('tab', { name: /^Actions/u })).toContainText(/\d/u);
  });

  test('should clear the log', async ({ catalog }) => {
    await catalog.previewRoot().getByRole('button').click();
    await catalog.panelContent().getByRole('button', { name: 'Clear' }).click();
    await expect(catalog.panelContent()).toContainText('No actions yet');
  });

  test('should start empty on the next story', async ({ catalog }) => {
    await catalog.previewRoot().getByRole('button').click();
    await expect(catalog.panelContent().locator(`${part('log')} li`)).toHaveCount(1);
    await catalog.navigateToStory('components-button--secondary');
    await expect(catalog.panelContent()).toContainText('No actions yet');
  });
});
