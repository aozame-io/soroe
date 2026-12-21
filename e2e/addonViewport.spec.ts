/** ビューポート: 選ぶと iframe の大きさが変わり、回転できる。 */
import { expect, test } from './fixtures';

test.describe('addon-viewport', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should have viewport button in the toolbar', async ({ catalog }) => {
    await expect(catalog.toolSelect('Viewport')).toHaveValue('responsive');
  });

  test('iframe width should be changed when a mobile viewport is selected', async ({ catalog }) => {
    await catalog.toolSelect('Viewport').selectOption('mobile1');
    await expect(catalog.iframe()).toHaveCSS('width', '320px');
    await expect(catalog.iframe()).toHaveCSS('height', '568px');
  });

  test('should rotate the viewport', async ({ catalog }) => {
    await catalog.toolSelect('Viewport').selectOption('mobile1');
    await catalog.tool('Rotate viewport').click();
    await expect(catalog.iframe()).toHaveCSS('width', '568px');
    await expect(catalog.iframe()).toHaveCSS('height', '320px');
  });

  test('should go back to responsive', async ({ catalog }) => {
    await catalog.toolSelect('Viewport').selectOption('tablet');
    await expect(catalog.iframe()).toHaveCSS('width', '834px');
    await catalog.toolSelect('Viewport').selectOption('responsive');
    await expect(catalog.tool('Rotate viewport')).toHaveCount(0);
    await expect(catalog.iframe()).not.toHaveCSS('width', '834px');
  });
});
