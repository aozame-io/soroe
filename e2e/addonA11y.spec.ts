/** Accessibility パネル: タブを開いたときだけ axe が走り、結果が出て、やり直せる。 */
import { expect, test } from './fixtures';

test.describe('addon-a11y', () => {
  test('should run axe and report no violations', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Accessibility');
    await expect(catalog.panelContent()).toContainText('No violations found.');
  });

  test('should report violations after the story changes', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Accessibility');
    await expect(catalog.panelContent()).toContainText('No violations found.');
    // 空のラベルのボタンは axe の button-name に引っかかる
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('label').getByRole('textbox').fill('');
    await catalog.viewAddonPanel('Accessibility');
    await catalog.panelContent().getByRole('button', { name: 'Rerun' }).click();
    await expect(catalog.panelContent()).toContainText(/\d+ violations?/u);
    await expect(catalog.panelContent().getByRole('link', { name: 'button-name' })).toBeVisible();
  });

  test('should not load axe while the tab is closed', async ({ catalog }) => {
    const axe: string[] = [];
    catalog.page.on('request', (r) => {
      if (/axe/u.test(r.url())) axe.push(r.url());
    });
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Controls');
    await expect(catalog.previewRoot().getByRole('button')).toBeVisible();
    expect(axe).toEqual([]);
  });
});
