/** 横スクロールが出ないこと。ツールバーに入りきらない道具は「…」に入る。 */
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const STORY = 'path=/story/components-button--primary';
const DOCS = 'path=/docs/components-button--docs';

/** 横に動かせる要素。コードと、利用者のコンポーネントを載せる枠は別。 */
const sideways = async (page: Page): Promise<string[]> => {
  const found = await Promise.all(
    page
      .frames()
      .map((frame) =>
        frame.evaluate(() =>
          [...document.querySelectorAll('*')]
            .filter(
              (el) =>
                el.checkVisibility() &&
                el.scrollWidth > el.clientWidth + 1 &&
                /auto|scroll/u.test(getComputedStyle(el).overflowX) &&
                el.closest('pre, .sbdocs-preview') === null,
            )
            .map((el) => `${el.tagName}.${el.className} +${el.scrollWidth - el.clientWidth}`),
        ),
      ),
  );
  return found.flat();
};

[320, 600, 800, 1000, 1280].forEach((width) => {
  test(`should not scroll sideways at ${width}px`, async ({ catalog }) => {
    const { page } = catalog;
    await page.setViewportSize({ width, height: 800 });
    // oxlint-disable-next-line no-restricted-syntax -- 1 つの画面を順番に見る
    for (const query of [STORY, DOCS, 'path=/settings/about']) {
      /* oxlint-disable no-await-in-loop -- 1 つの画面を順番に見る */
      await page.goto(`${catalog.url('react')}/?${query}`);
      await expect(
        query.includes('settings') ? page.getByRole('tabpanel') : catalog.rendered(),
      ).toBeVisible();
      await expect.poll(() => sideways(page)).toEqual([]);
      const toolbar = catalog.toolbar();
      if (await toolbar.isVisible())
        expect(await toolbar.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      /* oxlint-enable no-await-in-loop */
    }
  });
});

test('should have the tools that do not fit behind one button', async ({ catalog }) => {
  const { page } = catalog;
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${catalog.url('react')}/?${STORY}`);
  await expect(catalog.previewRoot()).toBeVisible();
  // サイドバーの横に残る細いキャンバスは「…」の箱に隠れて押せないので、閉じておく
  await page.locator('body').press('Alt+s');
  const outline = catalog.tool('Apply outlines to the preview');
  await expect(outline).toBeHidden();
  await catalog.moreTools().click();
  await expect(outline).toBeInViewport({ ratio: 1 });
  await outline.click();
  await expect(outline).toBeHidden();
  await expect(catalog.previewBody()).toHaveAttribute('data-soroe-outline');
  await expect(catalog.moreTools()).toHaveAccessibleName('More tools (some are on)');

  // キャンバスを押しても、Escape でも閉じる
  await catalog.moreTools().press('Enter');
  await page.keyboard.press('Tab');
  await expect(catalog.tool('Zoom in')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(catalog.moreTools()).toBeFocused();
  await catalog.moreTools().click();
  await catalog.previewBody().click({ position: { x: 20, y: 20 } });
  await expect(outline).toBeHidden();
});

test('should pick a color from the box of more tools', async ({ catalog }) => {
  const { page } = catalog;
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(`${catalog.url('react')}/?${STORY}`);
  await expect(catalog.previewRoot()).toBeVisible();
  // Chromium の EyeDropper は画面の外の窓なので、代わりを置く
  await page.evaluate(() => {
    Object.assign(globalThis, {
      EyeDropper: class {
        open = (): Promise<{ sRGBHex: string }> => Promise.resolve({ sRGBHex: '#123456' });
      },
    });
  });
  await catalog.useTool('Pick a color');
  await expect(page.getByText('#123456').first()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(catalog.moreTools()).toBeFocused();
});

[390, 1280].forEach((width) => {
  test(`should open the menus of tools inside the window at ${width}px`, async ({ catalog }) => {
    const { page } = catalog;
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${catalog.url('react')}/?${STORY}`);
    await expect(catalog.previewRoot()).toBeVisible();
    // サイドバーの横に残る細いキャンバスは「…」の箱に隠れて押せないので、閉じておく
    if (width < 760) await page.locator('body').press('Alt+s');
    // oxlint-disable-next-line no-restricted-syntax -- 同じ画面で、メニューを 1 つずつ開く
    for (const name of ['Rendering', 'Pseudo states']) {
      const menu = page.getByRole('group', { name });
      const summary = catalog.toolbar().locator(`summary[aria-label="${name}"]`);
      /* oxlint-disable no-await-in-loop -- 1 つずつ開く */
      await summary.waitFor({ state: 'attached' });
      if (!(await summary.isVisible())) await catalog.moreTools().click();
      await summary.click();
      await expect(menu).toBeInViewport({ ratio: 1 });
      if (name === 'Rendering') {
        // 選ぶたびにメニューごと描き直される
        await menu.getByRole('checkbox').first().click();
        await expect(menu.getByRole('checkbox').first()).toBeChecked();
        await expect(menu).toBeInViewport({ ratio: 1 });
      }
      await catalog.previewBody().click({ position: { x: 20, y: 20 } });
      await expect(menu).toBeHidden();
      /* oxlint-enable no-await-in-loop */
    }
  });
});
