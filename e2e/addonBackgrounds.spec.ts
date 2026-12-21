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
    await expect(catalog.page).not.toHaveURL(/backgrounds/u);
  });

  test('should apply a grid', async ({ catalog }) => {
    await catalog.tool('Toggle grid').click();
    await expect(catalog.tool('Toggle grid')).toHaveAttribute('aria-pressed', 'true');
    await expect(catalog.previewBody()).toHaveClass(/wc-grid/u);
    await expect(catalog.previewBody()).toHaveCSS('background-image', /linear-gradient/u);
  });

  test('should outline elements', async ({ catalog }) => {
    await catalog.tool('Toggle outlines').click();
    await expect(catalog.previewBody()).toHaveClass(/wc-outline/u);
    await catalog.tool('Toggle outlines').click();
    await expect(catalog.previewBody()).not.toHaveClass(/wc-outline/u);
  });

  test('should keep the background when switching stories', async ({ catalog }) => {
    await catalog.toolSelect('Background').selectOption('dark');
    await catalog.navigateToStory('components-button--secondary');
    await expect(catalog.previewBody()).toHaveCSS('background-color', 'rgb(22, 22, 29)');
  });
});
