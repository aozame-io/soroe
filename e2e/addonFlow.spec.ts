/**
 * 画面遷移図のアドオン: *.flow.json がページになり、箱の中に本物のストーリーが出て、押すと開く。
 * play のある部品のドキュメントには、その操作の前後の画面が図になって付く。
 */
import { arrowGap, expect, test } from './fixtures';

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
        // oxlint-disable-next-line no-restricted-syntax -- climbs from the element to the root: there is no list of its ancestors
        for (let e: Element | null = el; e !== null; e = e.parentElement)
          seen *= Number(getComputedStyle(e).opacity);
        return seen;
      });
    expect(await opacity('Waiting list')).toBeLessThan(0.5);
    expect(await opacity('In stock?')).toBe(1);
  });

  test('should keep the arrow of the story list off its border', async ({ catalog }) => {
    await catalog.open('vanilla', FLOW);
    const select = catalog.preview().getByRole('combobox', { name: 'Story of How many' });
    expect(await arrowGap(select)).toBeGreaterThanOrEqual(6);
  });

  test('should end the docs of a component with what its play function does', async ({
    catalog,
  }) => {
    await catalog.open('vanilla', 'path=/docs/web-components-counterbutton--docs');
    const page = catalog.preview();
    await page.getByRole('heading', { name: 'Interaction flow' }).scrollIntoViewIfNeeded();
    const flow = page.locator('section', { has: page.locator('#interaction-flow') });
    await expect(flow.locator('li')).toHaveText([
      'Start to Screen 2: Clicks: 0',
      'Screen 2 to Counted To Two: Clicks: 1',
    ]);
    // Each box stops where its screen was seen
    // oxlint-disable-next-line no-restricted-syntax -- one box after the other
    for (const [name, count] of [
      ['Start', '0'],
      ['Screen 2', '1'],
      ['Counted To Two', '2'],
    ])
      // oxlint-disable-next-line no-await-in-loop -- as above
      await expect(
        flow.frameLocator(`iframe[title="${String(name)}"]`).getByRole('button'),
      ).toHaveText(`Clicks: ${String(count)}`);
    await flow.getByRole('link', { name: 'Counted To Two' }).click();
    await expect(catalog.page).toHaveURL(/path=\/story\/web-components-counterbutton--counted/u);
  });
});
