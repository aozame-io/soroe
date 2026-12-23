/**
 * 合成（`refs`）: ほかのカタログを同じサイドバーに並べる。e2e/fixtures/refs が、例の vanilla のビルドと、
 * 届かない場所の 2 つを指す。ストーリーは相手のカタログのページをそのまま枠に出す。
 */
import { expect, test } from './fixtures';
import { urlOf } from './servers';

test.describe('composition', () => {
  test('should list another catalog in the sidebar and show its stories from there', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('refs');
    await expect(catalog.previewRoot()).toContainText('the host’s own story');

    const tree = page.getByRole('tree');
    await expect(tree).toContainText('Vanilla catalog');
    // 相手の木は閉じて始まる。上から順に開いて、ストーリーを選ぶ
    await tree.getByText('HTML', { exact: true }).click();
    await tree.getByText('Alert', { exact: true }).click();
    await tree.getByText('Success', { exact: true }).click();
    await expect(page).toHaveURL(/path=\/story\/vanilla_html-alert--success/u);
    const theirs = page.frameLocator(`iframe[src^="${urlOf('vanilla', 'build')}/iframe.html"]`);
    await expect(theirs.locator('#storybook-root')).not.toBeEmpty();

    // 開き直しても、同じストーリーが相手のカタログから出る
    await page.reload();
    await expect(theirs.locator('#storybook-root')).not.toBeEmpty();
    await expect(tree.getByText('Success', { exact: true })).toBeVisible();
  });

  test('should name a catalog that did not load, and offer to try again', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('refs');
    const sidebar = page.getByRole('navigation').first();
    await expect(sidebar).toContainText('Gone catalog');
    await expect(sidebar).toContainText('http://localhost:6399');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    // 読めなかったカタログがあっても、自分のストーリーは出ている
    await expect(catalog.previewRoot()).toContainText('the host’s own story');
  });
});
