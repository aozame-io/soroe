/** pin-notes アドオン。要素を指してメモを書き、ピンが出て、Markdown でコピーできるところまでを通す。 */
import type { Locator, Page } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

const pins = (catalog: CatalogPage): Locator => catalog.preview().locator('[data-soroe-pin]');
const button = (catalog: CatalogPage): Locator => catalog.previewRoot().getByRole('button').first();

async function writeNote(page: Page, text: string): Promise<void> {
  const field = page.getByRole('textbox', { name: 'Note' });
  await expect(field).toBeFocused();
  await page.keyboard.type(text);
  await page.keyboard.press('ControlOrMeta+Enter');
}

test.describe('addon-pin-notes', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--plain');
  });

  test('should pin a note to the clicked element, and keep it after a reload', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.useTool('Add a note');
    await button(catalog).click();
    // A letter of a shortcut (N picks again) is only text here
    await writeNote(page, 'Not bold enough');
    await expect(catalog.panelContent()).toContainText('Not bold enough');
    await expect(pins(catalog)).toHaveText('1');
    const at = await button(catalog).boundingBox();
    const pin = await pins(catalog).boundingBox();
    if (at === null || pin === null) throw new Error('nothing to compare');
    expect(Math.abs(pin.x + pin.width / 2 - (at.x + at.width))).toBeLessThan(3);

    await page.reload();
    await catalog.waitUntilLoaded();
    await expect(pins(catalog)).toHaveText('1');
    await catalog.navigateToStory('parts-card--hovered');
    await expect(pins(catalog)).toHaveCount(0);
    // From the list of another story, back to it
    await catalog.panelContent().getByRole('button', { name: 'Card / Plain' }).click();
    await expect(pins(catalog)).toHaveText('1');
  });

  test('should pick with the keyboard, and give up on Escape', async ({ catalog }) => {
    const { page } = catalog;
    await page.keyboard.press('n');
    await expect(catalog.tool('Add a note')).toHaveAttribute('aria-pressed', 'true');
    await expect(catalog.previewBody()).toHaveCSS('cursor', 'crosshair');
    await page.keyboard.press('Escape');
    await expect(catalog.tool('Add a note')).toHaveAttribute('aria-pressed', 'false');
    await catalog.useTool('Add a note');
    await expect(catalog.previewBody()).toHaveCSS('cursor', 'crosshair');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await writeNote(page, 'From the keyboard');
    await expect(pins(catalog)).toHaveText('1');
  });

  test('should copy the notes as Markdown, and delete them when asked twice', async ({
    catalog,
  }) => {
    const { page } = catalog;
    // Not every engine lets a test read the clipboard: keep what is written to it
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: (text: string) => {
            document.documentElement.dataset['copied'] = text;
            return Promise.resolve();
          },
        },
      });
    });
    await catalog.useTool('Add a note');
    await button(catalog).click();
    await writeNote(page, 'More space');
    await catalog.panelContent().getByRole('button', { name: 'Copy as Markdown' }).click();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset['copied']))
      .toMatch(/^### Card \/ Plain\n\n`src\/Card\.stories\.tsx`\n\n1\. More space\n/u);
    await catalog.panelContent().getByRole('button', { name: 'Delete all' }).click();
    await expect(pins(catalog)).toHaveCount(1);
    await catalog.panelContent().getByRole('button', { name: 'Really delete all?' }).click();
    await expect(pins(catalog)).toHaveCount(0);
  });
});
