/** `componentLocale: 'browser'`: 初めて開いた人には、ブラウザに近い言語でコンポーネントを見せる（設定は e2e/fixtures/hmr）。 */
import { expect, test } from './fixtures';

const STORY = 'path=/story/hmr-greeting--default';

test.describe('language of the components on a first visit', () => {
  test.use({ locale: 'ja-JP' });

  test('should follow the browser until the user or a link says otherwise', async ({ catalog }) => {
    const { page } = catalog;
    const html = catalog.preview().locator('html');
    await catalog.open('hmr', STORY);
    await expect(html).toHaveAttribute('lang', 'ja');
    await expect(page).toHaveURL(/globals=locale:ja/u);

    // 既定の言語を書いたリンクも、ブラウザの言語より優先される
    await catalog.open('hmr', `${STORY}&globals=locale:en`);
    await expect(html).toHaveAttribute('lang', 'en');

    // ツールバーで既定の言語を選んだら、次に開いたときもそのまま
    await catalog.open('hmr', STORY);
    await expect(html).toHaveAttribute('lang', 'ja');
    await catalog.pickTool('ロケール', 'English');
    await expect(html).toHaveAttribute('lang', 'en');
    await catalog.open('hmr', STORY);
    await expect(html).toHaveAttribute('lang', 'en');

    // 設定ページの「自動」で、ブラウザの言語に戻る
    await page.getByRole('button', { name: '設定' }).click();
    await page.getByRole('menuitem', { name: '言語' }).click();
    const components = page.getByRole('radiogroup', { name: 'コンポーネントの言語' });
    await components.getByRole('radio', { name: '自動（日本語）' }).click();
    await expect(html).toHaveAttribute('lang', 'ja');
  });

  test('should not change a canvas opened by itself', async ({ catalog }) => {
    await catalog.page.goto(
      `${catalog.url('hmr')}/iframe.html?id=hmr-greeting--default&viewMode=story`,
    );
    await expect(catalog.page.locator('#storybook-root')).toContainText('Hello');
    await expect(catalog.page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
