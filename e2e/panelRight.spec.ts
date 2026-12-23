/** 右に置いた狭いパネル: Controls は横にはみ出さず、入らないタブは » の一覧から選べる。 */
import { expect, test } from './fixtures';

const WIDTHS = [270, 400];

test.describe('addon panel on the right', () => {
  for (const width of WIDTHS) {
    test(`should show the controls without scrolling sideways, ${width}px wide`, async ({
      catalog,
    }) => {
      const { page } = catalog;
      await page.addInitScript((w) => localStorage.setItem('soroe:panelW', `"${w}px"`), width);
      await catalog.open('react', 'path=/story/components-button--primary&panel=right');
      const body = catalog.panelContent();
      await expect(catalog.controlRow('label')).toBeVisible();
      expect(await body.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);

      // 名前は列の幅を使う。400px なら 1 行に収まる（列の 30% に押し込まれて、数文字ごとに折れていた）
      if (width === 400) {
        const name = await catalog.controlRow('disabled').locator('td').first().boundingBox();
        expect(name?.height).toBeLessThan(30);
      }

      const input = catalog.controlRow('label').getByRole('textbox');
      const box = await input.boundingBox();
      expect(box?.width).toBeGreaterThan(width / 2);
      await input.fill('Changed');
      await expect(catalog.previewRoot().getByRole('button')).toHaveText('Changed');
      await catalog.controlRow('label').getByTitle('Reset label').click();
      await expect(catalog.previewRoot().getByRole('button')).not.toHaveText('Changed');
    });
  }

  test('should list the tabs that do not fit behind a button', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-button--primary&panel=right');
    const more = page.getByRole('button', { name: 'More panels' });
    const code = page.getByRole('tab', { name: 'Code' });
    await expect(more).toBeVisible();
    await expect(code).toBeHidden();

    // キーボードだけで選ぶ。選んだタブは列に入り、フォーカスも移る
    await more.press('Enter');
    await expect(page.getByRole('listbox', { name: 'More panels' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await more.press('Enter');
    await page.keyboard.press('c');
    await page.keyboard.press('Enter');
    await expect(code).toBeFocused();
    await expect(code).toHaveAttribute('aria-selected', 'true');

    // 下に戻すと全部入るので、ボタンは消える。表示を切り替えるボタンの絵も、置き場所に合わせて変わる
    const toggle = page.getByRole('button', { name: /^Toggle addons panel/u }).locator('svg');
    const right = await toggle.innerHTML();
    await page.getByRole('button', { name: /^Move addon panel to bottom/u }).click();
    await expect(more).toBeHidden();
    expect(await toggle.innerHTML()).not.toBe(right);
    await expect(page.getByRole('tab', { name: 'Interactions' })).toBeVisible();
  });
});
