/** 画面遷移図のアドオン: *.flow.json がページになり、箱の中に本物のストーリーが出て、押すと開く。 */
import { expect, test } from './fixtures';

const FLOW = 'path=/docs/html-order-flow--docs';

test.describe('addon-flow', () => {
  test('should draw the stories, and open one', async ({ catalog }) => {
    await catalog.open('vanilla', FLOW);
    const page = catalog.preview();
    await expect(page.getByRole('heading', { name: 'Order flow' })).toBeVisible();
    await expect(page.frameLocator('iframe[title="Order sent"]').getByRole('alert')).toBeVisible();
    await expect(page.getByText('Not designed yet')).toBeVisible();
    await page.getByRole('link', { name: 'Order sent' }).click();
    await expect(catalog.page).toHaveURL(/path=\/story\/html-alert--success/u);
  });

  test('should show another story of a screen, and dim what a scenario leaves out', async ({
    catalog,
  }) => {
    await catalog.open('vanilla', FLOW);
    const page = catalog.preview();
    await page.getByRole('combobox', { name: 'Story of How many' }).selectOption('From ten');
    await expect(page.frameLocator('iframe[title="How many"]').getByText('10')).toBeVisible();
    await page.getByRole('button', { name: 'Goes well' }).click();
    const opacity = (text: string) =>
      page.getByText(text, { exact: true }).evaluate((el) => {
        let seen = 1;
        for (let e: Element | null = el; e !== null; e = e.parentElement)
          seen *= Number(getComputedStyle(e).opacity);
        return seen;
      });
    expect(await opacity('Waiting list')).toBeLessThan(0.5);
    expect(await opacity('In stock?')).toBe(1);
  });
});
