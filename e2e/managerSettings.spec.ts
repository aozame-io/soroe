/** 設定ページ（About・キーボードショートカット）、サイドバーのメニュー、F6 の移動、エディタで開く。 */
import { expect, test } from './fixtures';
import { part } from './part';

/** Alt の表示。この OS のもの（macOS は ⌥）だけを通す。 */
const ALT = process.platform === 'darwin' ? '⌥' : 'Alt';

test.describe('settings', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should open the shortcuts page from the menu and rebind a shortcut', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menuitem', { name: /Keyboard shortcuts/u }).click();
    await expect(page).toHaveURL(/path=\/settings\/shortcuts/u);
    await expect(page.getByRole('heading', { name: 'Keyboard shortcuts' })).toBeVisible();

    const field = page.getByRole('textbox', { name: 'Toggle sidebar' });
    await field.click();
    await field.press('Alt+b');
    await expect(field).toHaveValue(`${ALT} B`);
    await page.locator('body').click({ position: { x: 5, y: 5 } });

    await page.getByRole('button', { name: 'Close settings page' }).click();
    await expect(page).toHaveURL(/path=\/story\/components-button--primary/u);
    await catalog.waitUntilLoaded();
    await page.locator('body').press('Alt+b');
    await expect(page.locator(part('sidebar'))).toBeHidden();
    await page.locator('body').press('Alt+b');

    // the binding survives a reload, and Restore defaults puts it back
    await page.reload();
    await catalog.waitUntilLoaded();
    await page.locator('body').press('Control+Shift+Comma');
    await expect(page.getByRole('textbox', { name: 'Toggle sidebar' })).toHaveValue(`${ALT} B`);
    await page.getByRole('button', { name: 'Restore defaults' }).click();
    await expect(page.getByRole('textbox', { name: 'Toggle sidebar' })).toHaveValue(`${ALT} S`);
  });

  test('should show the about page with Ctrl+Comma and close it with Escape', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await page.locator('body').press('Control+Comma');
    await expect(page).toHaveURL(/path=\/settings\/about/u);
    await expect(page.getByText(/You are on soroe \d/u)).toBeVisible();
    await page.getByRole('tab', { name: 'Keyboard shortcuts' }).click();
    await expect(page).toHaveURL(/path=\/settings\/shortcuts/u);
    await page.goBack();
    await expect(page).toHaveURL(/path=\/settings\/about/u);
    await page.locator('body').press('Escape');
    await expect(page).toHaveURL(/path=\/story\/components-button--primary/u);
    await catalog.waitUntilLoaded();
  });

  test('should toggle the layout from the sidebar menu', async ({ catalog }) => {
    const { page } = catalog;
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menuitemcheckbox', { name: /Show toolbar/u }).click();
    await expect(page.getByRole('toolbar')).toBeHidden();
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(page.getByRole('menuitemcheckbox', { name: /Show toolbar/u })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    await page.getByRole('menuitemcheckbox', { name: /Show toolbar/u }).click();
    await expect(page.getByRole('toolbar')).toBeVisible();
  });

  test('should move between landmarks with F6', async ({ catalog }) => {
    const { page } = catalog;
    await page.locator('body').press('F6');
    await expect(page.getByRole('treeitem', { selected: true })).toBeFocused();
    await page.keyboard.press('F6');
    await expect(page.locator('#storybook-preview-iframe')).toBeFocused();
    await page.keyboard.press('F6');
    await expect(page.getByRole('region', { name: 'Addons' })).toBeFocused();
    await page.keyboard.press('Shift+F6');
    await expect(page.locator('#storybook-preview-iframe')).toBeFocused();
  });

  test('should open the story file in the editor on the dev server only', async ({ catalog }) => {
    const tool = catalog.page.getByRole('button', { name: /^Open in editor/u });
    if (catalog.mode !== 'dev') {
      await expect(tool).toHaveCount(0);
      return;
    }
    const response = catalog.page.waitForResponse('**/__soroe/open-in-editor');
    await tool.click();
    const res = await response;
    expect(res.request().postDataJSON()).toEqual({
      file: './src/components/Button.stories.tsx',
    });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({ error: null });
  });
});
