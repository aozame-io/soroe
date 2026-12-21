/** 背景・グリッド・アウトライン（ツールバーから preview の body に効く）。 */
import { expect, test } from './fixtures';

test.describe('addon-backgrounds', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should have a dark background', async ({ catalog }) => {
    await catalog.toolSelect('Background').selectOption('dark');
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
    await expect(catalog.page).toHaveURL(/globals=.*backgrounds/u);
  });

  test('should go back to no background', async ({ catalog }) => {
    await catalog.toolSelect('Background').selectOption('brand');
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(238, 240, 255)');
    await catalog.toolSelect('Background').selectOption('');
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(catalog.page).not.toHaveURL(/%22value%22/u);
  });

  test('should apply a grid', async ({ catalog }) => {
    await catalog.tool('Apply a grid to the preview').click();
    await expect(catalog.tool('Apply a grid to the preview')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(catalog.previewBody()).toHaveClass(/soroe-grid/u);
    await expect(catalog.previewBody()).toHaveCSS('background-image', /linear-gradient/u);
  });

  test('should outline elements', async ({ catalog }) => {
    await catalog.tool('Apply outlines to the preview').click();
    await expect(catalog.previewBody()).toHaveClass(/soroe-outline/u);
    await catalog.tool('Apply outlines to the preview').click();
    await expect(catalog.previewBody()).not.toHaveClass(/soroe-outline/u);
  });

  test('should keep the background when switching stories', async ({ catalog }) => {
    await catalog.toolSelect('Background').selectOption('dark');
    await catalog.navigateToStory('components-button--secondary');
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
  });
});
