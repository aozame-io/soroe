/** Interactions パネル: play 関数の段（step）と成否、やり直し。 */
import { expect, test } from './fixtures';

test.describe('addon-interactions', () => {
  test('should step through interactions and pass', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await catalog.viewAddonPanel('Interactions');
    const status = catalog.panelContent().locator('.wc-play-status');
    await expect(status).toHaveText('Pass');
    const steps = catalog.panelContent().locator('.wc-play ol > li');
    await expect(steps).toHaveCount(2);
    await expect(steps.nth(0)).toContainText('type "hello"');
    await expect(steps.nth(1)).toContainText('counter shows 5/10');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
  });

  test('should rerun the play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/patterns-loginform--invalid-submit');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent().locator('.wc-play-status')).toHaveText('Pass');
    await catalog.panelContent().getByRole('button', { name: 'Rerun' }).click();
    await expect(catalog.panelContent().locator('.wc-play-status')).toHaveText('Pass');
    await expect(catalog.previewRoot()).toContainText('Enter a valid email');
  });

  test('should mark the tab of a story with a play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await expect(
      catalog.page.getByRole('tab', { name: /^Interactions/u }).locator('.wc-dot'),
    ).toHaveClass(/is-passed/u);
  });

  test('should say when a story has no play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent()).toContainText('This story has no play function.');
  });
});
