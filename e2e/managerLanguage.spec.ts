/** カタログの画面の言語。ブラウザの言語に合わせ、設定ページで選んだものを優先する。 */
import { expect, test } from './fixtures';

const DOCS = 'path=/docs/html-alert--docs';

test.describe('language of the UI', () => {
  test.describe('Japanese browser', () => {
    test.use({ locale: 'ja-JP' });

    test('should translate the manager and the docs page', async ({ catalog }) => {
      await catalog.open('vanilla', DOCS);
      const { page } = catalog;
      await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
      await expect(page.getByPlaceholder('コンポーネントを絞り込む')).toBeVisible();
      await expect(catalog.docsRoot().getByRole('columnheader', { name: '説明' })).not.toHaveCount(
        0,
      );
    });

    test('should keep the language chosen on the settings page', async ({ catalog }) => {
      await catalog.open('vanilla');
      const { page } = catalog;
      await page.getByRole('button', { name: '設定' }).click();
      await page.getByRole('menuitem', { name: '言語' }).click();
      await expect(page.getByRole('radio', { name: '自動（日本語）' })).toBeChecked();
      await page.getByRole('radio', { name: '简体中文' }).click();
      await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
      await expect(page.getByRole('heading', { name: '语言', exact: true })).toBeVisible();

      await catalog.open('vanilla', DOCS);
      await expect(catalog.docsRoot().getByRole('columnheader', { name: '说明' })).not.toHaveCount(
        0,
      );
    });
  });

  test('should not download a dictionary for English', async ({ catalog }) => {
    const { page } = catalog;
    const scripts: string[] = [];
    page.on('request', (req) => scripts.push(new URL(req.url()).pathname));
    await catalog.open('vanilla', DOCS);
    await expect(page.getByPlaceholder('Filter components')).toBeVisible();
    expect(scripts.filter((path) => /\/(?:ja|zhCn)-/u.test(path))).toEqual([]);
  });
});
