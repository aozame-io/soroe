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
    await catalog.toolSelect('Theme').selectOption({ label: 'Theme: Dark' });
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    // 例の暗いテーマは、部品の周りだけでなくキャンバス全体を塗る
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
    await expect(catalog.page).toHaveURL(/globals=.*theme/u);
  });

  test('should read globals from the URL', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary&globals=theme:dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.toolSelect('Theme')).toHaveValue('"dark"');
  });

  test('should lock globals set by the story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--on-dark');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.toolSelect('Theme')).toBeDisabled();
    await expect(catalog.toolSelect('Background')).toBeDisabled();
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
