/** マウスを使わずに、Soroe の画面を一通り動かせるか（WCAG 2.1.1・2.1.2・2.4.3・2.4.11）。 */
import { devices } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';

const STORY = 'path=/story/components-button--primary';

/* oxlint-disable eslint/no-await-in-loop -- キーは 1 つずつ順に押す */
test.describe('keyboard', () => {
  test('should go through the sidebar tree with the arrow keys as one tab stop', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    const tree = page.getByRole('tree');
    await expect(tree.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
    await catalog.search().focus();
    // 空の検索欄にいる間は「最近開いた項目」が木の代わりに出る。Tab で出ると木に戻る
    await page.keyboard.press('Tab');
    const selected = page.getByRole('treeitem', { selected: true });
    // oxlint-disable-next-line no-restricted-syntax -- 選んだ行にフォーカスが届くまで、キーを順に押す
    for (let i = 0; i < 6 && !(await selected.evaluate((el) => el.matches(':focus'))); i += 1)
      await page.keyboard.press('Tab');
    await expect(selected).toBeFocused();

    await page.keyboard.press('ArrowLeft');
    const button = page.getByRole('treeitem', { name: 'Button', exact: true });
    await expect(button).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    const next = page.locator('[role="treeitem"]:focus');
    const id = await next.locator('[data-id]').getAttribute('data-id');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${id ?? 'none'}$`, 'u'));
    await expect(next).toHaveAttribute('aria-selected', 'true');
  });

  test('should resize the addon panel with the arrow keys', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    const panel = page.locator(part('panel'));
    const height = async (): Promise<number> => {
      const box = await panel.boundingBox();
      return Math.round(box?.height ?? 0);
    };
    const before = await height();
    const handle = page.getByRole('separator', { name: 'Addon panel resize handle' });
    await handle.focus();
    await page.keyboard.press('Shift+ArrowUp');
    expect(await height()).toBe(before + 50);
    await expect(handle).toHaveAttribute('aria-valuenow', String(before + 50));
    await page.reload();
    await catalog.waitUntilLoaded();
    expect(await height()).toBe(before + 50);
  });

  test('should open a menu, close it with Escape and be back on its button', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    const button = page.getByRole('button', { name: 'Settings' });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'About soroe' })).toBeFocused();
    await page.keyboard.press('End');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'About soroe' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    await expect(page.getByRole('menuitem')).toHaveCount(0);
  });

  test('should leave the fields of the shortcuts page with Tab', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${catalog.url('react')}/?path=/settings/shortcuts`);
    const field = page.getByRole('textbox', { name: 'Go full screen' });
    await field.focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Toggle addons', exact: true })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(field).toBeFocused();
  });

  test('should show the focus on every stop, in the window', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', STORY);
    /** フォーカスのある要素に輪が見えず、または窓の外にあれば、その要素（の先頭）。 */
    const lost = (): Promise<string | undefined> =>
      page.evaluate(() => {
        const el = document.activeElement;
        if (el === null || el === document.body || el instanceof HTMLIFrameElement)
          return undefined;
        const { x, y, width, height } = el.getBoundingClientRect();
        // 行の中身をまとめて持つツリーの行と、つまみは、輪を中の要素か疑似要素に出す
        const shown = [el, ...el.querySelectorAll(':scope > * > *')].flatMap((e) => [
          getComputedStyle(e),
          getComputedStyle(e, '::after'),
        ]);
        const ring =
          shown.some((c) => c.outlineStyle !== 'none' && c.outlineWidth !== '0px') ||
          el.getAttribute('role') === 'separator';
        const inside = x + width > 0 && y + height > 0 && x < innerWidth && y < innerHeight;
        return ring && inside ? undefined : el.outerHTML.slice(0, 160);
      });
    const hidden: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- キーを 1 回押すごとに、フォーカスした所を見る
    for (let i = 0; i < 40; i += 1) {
      await page.keyboard.press('Tab');
      // WebKit は、フォーカスした要素を見える所まで送るのを少し後に回す。キーの直後に 1 回だけ見ると、
      // 送る前の位置を見ることがある（CI で 39 回に 7 回）。送り終わるまで待ち、それでも外なら数える
      const stop = await expect.poll(lost, { timeout: 2000 }).toBeUndefined().then(lost, lost);
      if (stop !== undefined) hidden.push(stop);
    }
    expect(hidden).toEqual([]);
  });

  test('should leave room for the story and the panel at 400% zoom', async ({ catalog }) => {
    const { page } = catalog;
    // 1280 x 1024 の窓を 400% に拡大したのと同じ
    await page.setViewportSize({ width: 320, height: 256 });
    await catalog.page.goto(`${catalog.url('react')}/?${STORY}`);
    await expect(catalog.toolbar()).toBeVisible();
    const canvas = await page.locator(part('canvas')).boundingBox();
    const panel = await page.locator(part('panel')).boundingBox();
    expect(canvas?.height).toBeGreaterThan(60);
    expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeLessThanOrEqual(256);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test.describe('on a phone', () => {
    test.use({ userAgent: devices['iPhone 13'].userAgent });

    test('should keep the focus out of what the sidebar covers in a narrow window', async ({
      catalog,
    }) => {
      const { page } = catalog;
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto(`${catalog.url('react')}/?${STORY}`);
      const opener = page.getByRole('button', { name: /: Show sidebar$/u });
      await opener.press('Enter');
      await expect(page.getByRole('tree')).toBeVisible();
      // oxlint-disable-next-line no-restricted-syntax -- キーを 1 回押すごとに、フォーカスの場所を見る
      for (let i = 0; i < 12; i += 1) {
        await page.keyboard.press('Tab');
        expect(await page.evaluate(() => document.activeElement?.closest('main') === null)).toBe(
          true,
        );
      }
      await page.getByRole('tree').locator('[tabindex="0"]').first().focus();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('tree')).toBeHidden();
      await expect(opener).toBeFocused();
    });
  });
});
