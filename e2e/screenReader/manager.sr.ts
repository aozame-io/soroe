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
    screenReader,
    heard,
  }) => {
    await heard.after(
      () => heard.keyTo(page.getByRole('treeitem', { selected: true })),
      /Primary/u,
      /selected/iu,
    );
    // Left on a story goes to its component, which is open
    await heard.after(() => screenReader.press('ArrowLeft'), /Button/u, /expanded/iu);
    await heard.after(() => screenReader.press('ArrowLeft'), /collapsed/iu);
    await heard.after(() => screenReader.press('ArrowRight'), /expanded/iu);
  });

  test('should say the name of a button that is only an icon, and the menu it opens', async ({
    page,
    screenReader,
    heard,
  }) => {
    await heard.after(
      () => heard.keyTo(page.getByRole('button', { name: 'Settings' })),
      /Settings/u,
      /button/iu,
    );
    await heard.after(() => screenReader.press('Enter'), /About soroe/u);
  });
});
