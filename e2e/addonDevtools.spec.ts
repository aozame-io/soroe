/** devtools アドオン（要素の検査・表示環境の切り替え・Console）。ブラウザの CSS と matchMedia が本当に変わるかを見る。 */
import { expect, test } from './fixtures';

test.describe('addon-devtools', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--secondary');
  });

  test('should show the styles of the hovered element', async ({ catalog }) => {
    await catalog.tool('Inspect on hover').click();
    await catalog.previewRoot().getByRole('button').hover();
    const label = catalog.preview().locator('[data-soroe-inspect]');
    await expect(label).toContainText('button.acme-btn');
    await expect(label).toContainText('✓ AAA');
    await expect(label).toContainText('--acme-surface');
  });

  test('should emulate media features, and keep them in the URL', async ({ catalog }) => {
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveCSS('border-top-color', 'rgb(227, 230, 234)');
    const menu = catalog.toolbar().locator('details', { hasText: 'Reduced motion' });
    await menu.locator('summary').click();
    await menu.getByLabel('More contrast').check();
    await expect(button).toHaveCSS('border-top-color', 'rgb(29, 35, 48)');
    // The menu is still open for the next choice
    await menu.getByLabel('Color scheme').selectOption('Dark');
    await expect(catalog.page).toHaveURL(/rendering\.colorScheme:dark;rendering\.contrast:more/u);
    const isDark = (): Promise<boolean> =>
      catalog.previewBody().evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    expect(await isDark()).toBe(true);

    await catalog.page.reload();
    await catalog.waitUntilLoaded();
    await expect(button).toHaveCSS('border-top-color', 'rgb(29, 35, 48)');
    expect(await isDark()).toBe(true);
  });

  test('should list console messages of the story', async ({ catalog }) => {
    await catalog.viewAddonPanel('Console');
    await expect(catalog.panelContent()).toContainText('What the story writes to the console');
    await catalog.previewBody().evaluate(() => {
      console.warn('careful %s', 'now');
    });
    await expect(catalog.panelContent()).toContainText('careful now');
    await catalog.navigateToStory('components-button--danger');
    await expect(catalog.panelContent()).not.toContainText('careful now');
  });
});
