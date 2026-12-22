/** ツールバー: ズーム、ユーザー定義の globals（globalTypes）、ストーリーで固定した globals。 */
import { expect, test } from './fixtures';

test.describe('addon-toolbars', () => {
  test('should zoom in, out and reset', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.useTool('Zoom in');
    await expect(catalog.iframe()).toHaveCSS('transform', 'matrix(1.25, 0, 0, 1.25, 0, 0)');
    await catalog.useTool('Zoom out');
    await catalog.useTool('Zoom out');
    await expect(catalog.iframe()).toHaveCSS('transform', 'matrix(0.8, 0, 0, 0.8, 0, 0)');
    await catalog.useTool('Reset zoom');
    await expect(catalog.iframe()).toHaveCSS('transform', 'none');
  });

  test('should change a global from the toolbar', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute(
      'data-theme',
      'light',
    );
    await catalog.useTool('Change components to dark mode');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    // 例の暗いテーマは、部品の周りだけでなくキャンバス全体を塗る
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
    await expect(catalog.page).toHaveURL(/globals=.*theme/u);
  });

  test('should open and close the list of a tool', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary');
    const locale = catalog.toolSelect('Locale');
    const list = page.getByRole('listbox', { name: 'Locale' });
    await locale.click();
    await expect(list).toBeInViewport({ ratio: 1 });
    await locale.click();
    await expect(list).toHaveCount(0);
    await locale.click();
    await catalog.previewBody().click({ position: { x: 5, y: 5 } }); // the canvas is another document
    await expect(list).toHaveCount(0);
    // キーボードだけで選べて、描き直されたボタンにフォーカスが残る
    await locale.press('Enter');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(locale).toHaveAccessibleName(/^Locale: (?!English)/u);
    await expect(locale).toBeFocused();
  });

  test('should read globals from the URL', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary&globals=theme:dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.tool('Change components to light mode')).toBeVisible();
  });

  test('should lock globals set by the story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--on-dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.tool('Dark mode, set by this story')).toBeDisabled();
    await expect(catalog.toolSelect('Background color')).toBeDisabled();
    await catalog.navigateToStory('components-button--primary');
    await expect(catalog.tool('Change components to dark mode')).toBeEnabled();
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute(
      'data-theme',
      'light',
    );
  });

  test('should remount the story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
    await catalog.previewRoot().locator('input').fill('changed');
    await catalog.useTool('Remount component');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
  });
});
