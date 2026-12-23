/**
 * Soroe 自身の画面（カタログ）を、本物の読み上げソフトで確かめる（`mise run test:sr`）。
 * docs/ACCESSIBILITY.md が「人がまだ確かめていない」としている読み上げのうち、機械で繰り返せる分。
 */
import { expect, test } from './heard';
import { srUrl } from './targets';

const STORY = 'path=/story/components-button--primary';

test.describe('the catalog with a screen reader', () => {
  test.beforeEach(async ({ page, screenReader }) => {
    await page.goto(`${srUrl('react')}/?${STORY}`);
    await expect(page.getByRole('treeitem', { selected: true })).toBeVisible();
    await screenReader.navigateToWebContent();
  });

  test('should say the name of a component in the sidebar and whether it is open', async ({
    page,
    heard,
  }) => {
    const button = page.getByRole('treeitem', { name: 'Button', exact: true });
    await heard.after(() => button.focus(), /Button/u, /expanded/iu);
    await heard.after(() => page.keyboard.press('ArrowLeft'), /collapsed/iu);
    await heard.after(() => page.keyboard.press('ArrowRight'), /expanded/iu);
  });

  test('should say the name of a button that is only an icon, and the menu it opens', async ({
    page,
    heard,
  }) => {
    const settings = page.getByRole('button', { name: 'Settings' });
    await heard.after(() => settings.focus(), /Settings/u, /button/iu);
    await heard.after(() => page.keyboard.press('Enter'), /About soroe/u);
  });
});
