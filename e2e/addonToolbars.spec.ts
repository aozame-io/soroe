/** ツールバー: ズーム、ユーザー定義の globals（globalTypes）、ストーリーで固定した globals。 */
import { expect, test } from './fixtures';

test.describe('addon-toolbars', () => {
  test('should zoom in, out and reset', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.tool('Zoom in').click();
    await expect(catalog.iframe()).toHaveCSS('transform', 'matrix(1.25, 0, 0, 1.25, 0, 0)');
    await catalog.tool('Zoom out').click();
    await catalog.tool('Zoom out').click();
    await expect(catalog.iframe()).toHaveCSS('transform', 'matrix(0.8, 0, 0, 0.8, 0, 0)');
    await catalog.tool('Reset zoom').click();
    await expect(catalog.iframe()).toHaveCSS('transform', 'none');
  });

  test('should change a global from the toolbar', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute(
      'data-theme',
      'light',
    );
    await catalog.pickTool('Theme', 'Dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    // 例の暗いテーマは、部品の周りだけでなくキャンバス全体を塗る
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
    await expect(catalog.page).toHaveURL(/globals=.*theme/u);
  });

  test('should open and close the list of a global', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    const theme = catalog.toolSelect('Theme');
    const list = page.getByRole('listbox', { name: 'Theme' });
    await theme.click();
    await expect(list).toBeInViewport({ ratio: 1 });
    await theme.click();
    await expect(list).toHaveCount(0);
    await theme.click();
    await catalog.previewBody().click({ position: { x: 5, y: 5 } }); // the canvas is another document
    await expect(list).toHaveCount(0);
    // キーボードだけで選べて、描き直されたボタンにフォーカスが残る
    await theme.press('Enter');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(theme).toHaveText('Theme: Dark');
    await expect(theme).toBeFocused();
  });

  test('should read globals from the URL', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary&globals=theme:dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.toolSelect('Theme')).toHaveText('Theme: Dark');
  });

  test('should lock globals set by the story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--on-dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.toolSelect('Theme')).toBeDisabled();
    await expect(catalog.toolSelect('Background color')).toBeDisabled();
    await catalog.navigateToStory('components-button--primary');
    await expect(catalog.toolSelect('Theme')).toBeEnabled();
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute(
      'data-theme',
      'light',
    );
  });

  test('should remount the story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
    await catalog.previewRoot().locator('input').fill('changed');
    await catalog.tool('Remount component').click();
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
  });
});
