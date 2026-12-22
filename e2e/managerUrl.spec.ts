/** URL の full / nav / panel / addonPanel / shortcuts と、そのまま preview に渡る独自のパラメーター。 */
import { expect, test } from './fixtures';
import { part } from './part';
import { urlOf } from './servers';

test.describe('layout from the URL', () => {
  test('should start with the layout of the URL and drop it from the address', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await page.goto(
      `${urlOf('react', catalog.mode)}/?path=/story/components-button--primary&nav=0&panel=right&addonPanel=storybook/actions/panel&shortcuts=false&custom=1`,
    );
    await expect(catalog.rendered()).toBeVisible();
    await expect(page.locator(part('sidebar'))).toBeHidden();
    await expect(page.locator('#app')).toHaveClass(/panel-right/u);
    await expect(page.getByRole('tab', { name: 'Actions', exact: true })).toHaveClass(/is-active/u);
    await expect(page).toHaveURL(/\?path=\/story\/components-button--primary&custom=1$/u);
    await expect(page.locator('#storybook-preview-iframe')).toHaveAttribute(
      'src',
      'iframe.html?custom=1',
    );
    // shortcuts=false: Alt+S does nothing
    await page.locator('body').press('Alt+s');
    await expect(page.locator(part('sidebar'))).toBeHidden();
    // nothing was stored: the next visit has the usual layout
    await catalog.open('react');
    await expect(page.locator(part('sidebar'))).toBeVisible();
    await expect(page.locator('#app')).not.toHaveClass(/panel-right/u);
  });

  test('should open full screen with full=1', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(
      `${urlOf('react', catalog.mode)}/?path=/story/components-button--primary&full=1`,
    );
    await expect(catalog.rendered()).toBeVisible();
    await expect(page.locator(part('sidebar'))).toBeHidden();
    await expect(page.getByRole('region', { name: 'Addons' })).toBeHidden();
    await page.locator('body').press('Escape');
    await expect(page.locator(part('sidebar'))).toBeVisible();
  });
});
