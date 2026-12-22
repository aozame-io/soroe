/** サイドバー下のテストのウィジェット（dev だけ）: 別プロセスの本物の Chrome で回し、結果がサイドバーに出る。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('testing widget', () => {
  // 実行中のもう 1 本は待たされるので、この spec の中は順番に回す
  test.describe.configure({ mode: 'serial' });

  test('should not be there in a static build', async ({ catalog, mode }) => {
    test.skip(mode === 'dev');
    await catalog.open('vanilla');
    await expect(catalog.page.locator(part('test-bar'))).toBeHidden();
  });

  test('should run all tests, then those of one row', async ({ catalog, mode }) => {
    test.skip(mode === 'build');
    await catalog.open('vanilla');
    const widget = catalog.page.getByRole('region', { name: 'Component tests' });
    await widget.getByRole('button', { name: 'Expand testing module' }).click();
    await expect(widget).toContainText('Not run');
    await widget.getByRole('button', { name: 'Run tests', exact: true }).click();
    await expect(widget).toContainText(/Ran \d+ tests just now/u, { timeout: 20_000 });
    await expect(widget.getByRole('button', { name: 'Component tests passed' })).toBeVisible();

    const row = catalog.page.locator(`${part('row')}:has(> ${part('node')})`).first();
    await row.hover();
    await row.getByRole('button', { name: 'Open context menu' }).click();
    const menu = catalog.page.getByRole('dialog', { name: 'Context menu' });
    await menu.getByRole('button', { name: 'Start test run' }).click();
    await expect(menu).toContainText(/Testing…|Starting…/u);
    await expect(menu).toContainText(/Ran \d+ tests? just now/u, { timeout: 20_000 });
  });
});
