/** 設定ページで、画面とは別にコンポーネントの言語とテーマを選ぶ。 */
import { expect, test } from './fixtures';

const STORY = 'path=/story/components-button--primary';

test.describe('settings of the components', () => {
  test('should change the language of the components, not of the UI', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menuitem', { name: 'Language' }).click();
    const components = page.getByRole('radiogroup', { name: 'Language of the components' });
    await expect(components.getByRole('radio', { name: 'English' })).toBeChecked();
    await components.getByRole('radio', { name: '日本語' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', { name: 'Close settings page' }).click();
    await expect(catalog.preview().locator('html')).toHaveAttribute('lang', 'ja');
    await expect(catalog.toolSelect('Locale')).toHaveAccessibleName('Locale: 日本語');

    // 次に開いたときも残っていて、言語を書いたリンクはそれより優先される
    await catalog.open('react', STORY);
    await expect(catalog.preview().locator('html')).toHaveAttribute('lang', 'ja');
    await catalog.open('react', `${STORY}&globals=locale:ar`);
    await expect(catalog.preview().locator('html')).toHaveAttribute('dir', 'rtl');
  });

  test('should change the theme of the UI and of the components apart', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('menuitem', { name: 'Theme' }).click();
    const ui = page.getByRole('radiogroup', { name: 'Theme of the catalog UI' });
    const components = page.getByRole('radiogroup', { name: 'Theme of the components' });
    await expect(ui.getByRole('radio', { name: 'Automatic (Light)' })).toBeChecked();

    // キーボードでも選べて、描き直してもフォーカスが残る
    await ui.getByRole('radio', { name: 'Automatic (Light)' }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(ui.getByRole('radio', { name: 'Dark' })).toBeFocused();
    await expect(page.locator('html')).toHaveAttribute('data-soroe-theme', 'dark');
    await expect(components.getByRole('radio', { name: 'Light' })).toBeChecked();

    await ui.getByRole('radio', { name: 'Light', exact: true }).click();
    await components.getByRole('radio', { name: 'Dark' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-soroe-theme', 'light');

    // コンポーネントの後ろは画面とそろい、白を選ぶと両方が白くなる。開き直しても残っている
    const canvas = page.locator('main iframe').first();
    await expect(canvas).toHaveCSS('background-color', 'rgb(237, 240, 245)');
    await page.getByRole('radio', { name: 'White', exact: true }).click();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 247, 249)');

    // キャンバスは設定ページのあいだ隠れている。WebKit は隠れた要素の色を前に読んだまま返すので、閉じてから見る
    await page.getByRole('button', { name: 'Close settings page' }).click();
    await expect(canvas).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(catalog.previewRoot().locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
    await expect(catalog.tool('Change components to light mode')).toBeVisible();

    await page.reload();
    await expect(canvas).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });
});
