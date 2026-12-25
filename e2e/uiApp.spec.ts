/**
 * Soroe UI で組んだ小さいアプリ（packages/ui-catalog の「見本/チームの管理」）を、使う人と同じように動かす。
 * 部品 1 つずつの動きは bun test で見ている。ここで見るのは、本物のブラウザーでないと分からないことだけ:
 * 切れずに見えて押せるか、フォーカスがどこへ行くか、指とポインターで動くか、ページを読み込み直さないか。
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { urlOf } from './servers';

const open = async (page: Page, catalog: 'ui' | 'uiReact'): Promise<void> => {
  await page.goto(`${urlOf(catalog, 'build')}/iframe.html?id=examples-manage-a-team--default`);
  await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
};

const boxOf = async (el: Locator): Promise<{ x: number; y: number; w: number; h: number }> => {
  const box = await el.boundingBox();
  if (box === null) throw new Error('not on the page');
  return { x: box.x, y: box.y, w: box.width, h: box.height };
};

/** The button of a menu is a `<summary>`, which Playwright does not find by the role. */
const menuOf = (page: Page, name: string): Locator =>
  page.getByLabel(`Actions for ${name}`).first();

const askToRemove = async (page: Page, name: string): Promise<void> => {
  await menuOf(page, name).click();
  // Fails when something lies over it or cuts it off
  await page.getByRole('menuitem', { name: 'Remove…' }).click();
};

(['ui', 'uiReact'] as const).forEach((catalog) => {
  test.describe(catalog === 'ui' ? 'an app in Preact' : 'an app in React', () => {
    test.beforeEach(({ page }) => open(page, catalog));

    test('should show the whole menu of the last row, and ask before it removes', async ({
      page,
    }) => {
      await askToRemove(page, 'Chloé Martin');
      const dialog = page.getByRole('alertdialog', { name: 'Remove the member?' });
      await expect(dialog).toHaveAccessibleDescription('Chloé Martin');
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(menuOf(page, 'Chloé Martin')).toBeFocused();

      await askToRemove(page, 'Chloé Martin');
      await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
      await expect(page.getByRole('rowheader', { name: 'Chloé Martin' })).toHaveCount(0);
      // Its button went with the row: the focus goes to a row that is left, not to the top of the page
      await expect(menuOf(page, 'Ben Okafor')).toBeFocused();
      await page.getByRole('button', { name: 'Undo' }).click();
      await expect(page.getByRole('rowheader', { name: 'Chloé Martin' })).toBeVisible();
    });

    test('should show the toast of a confirmed dialog only once the dialog is closed', async ({
      page,
    }) => {
      // Behind a modal dialog all is inert: screen readers do not read a toast that appears there
      await page.locator('body').evaluate((body) => {
        new MutationObserver(() => {
          const shown = body.textContent.includes('The member is removed.');
          if (!shown || body.dataset['behind'] !== undefined) return;
          body.dataset['behind'] = String(document.querySelector('dialog:modal') !== null);
        }).observe(body, { childList: true, subtree: true });
      });
      await askToRemove(page, 'Chloé Martin');
      await page.getByRole('button', { name: 'Remove', exact: true }).click();
      await expect(page.getByText('The member is removed.')).toBeVisible();
      await expect(page.locator('body')).toHaveAttribute('data-behind', 'false');
    });

    test('should open a menu above its button at the bottom of a low window', async ({ page }) => {
      const button = menuOf(page, 'Chloé Martin');
      const before = await boxOf(button);
      await page.setViewportSize({ width: 1000, height: Math.ceil(before.y + before.h + 10) });
      await button.click();
      const last = page.getByRole('menuitem', { name: 'Remove…' });
      await expect(last).toBeInViewport({ ratio: 1 });
      const [item, now] = [await boxOf(last), await boxOf(button)];
      expect(item.y + item.h).toBeLessThanOrEqual(now.y);
    });

    test('should fill in a form in a dialog with the keyboard alone', async ({ page }) => {
      const opener = page.getByRole('button', { name: 'Invite…' });
      await opener.focus();
      await page.keyboard.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Invite a member' });
      const name = dialog.getByRole('textbox', { name: 'Name' });
      await name.press('Enter');
      await expect(name).toBeFocused();
      await expect(name).toHaveAccessibleDescription('Write a name.');
      await page.keyboard.type('Dana Lee');

      const team = dialog.getByRole('combobox', { name: 'Team' });
      await team.focus();
      await page.keyboard.type('dev');
      await expect(page.getByRole('option')).toHaveCount(1);
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await expect(team).toHaveValue('Development');
      await expect(dialog).toBeVisible();

      await dialog.getByRole('button', { name: 'Open the calendar' }).press('Enter');
      const day = page.locator('[data-day]:focus');
      await expect(day).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Home');
      await page.keyboard.press('Enter');
      await expect(page.getByRole('grid')).toBeHidden();
      await expect(dialog).toBeVisible();

      await dialog.getByRole('button', { name: 'Invite', exact: true }).press('Enter');
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      await expect(page.getByText('The invitation is sent.')).toBeVisible();
      const row = page.getByRole('row', { name: /^Dana Lee/u });
      await expect(row).toContainText('Development');
      await expect(row).toContainText(/\d{4}-\d\d-\d\d/u);
    });

    test('should keep a toast while the pointer is on it', async ({ page }) => {
      await menuOf(page, 'Aoi Tanaka').click();
      await page.getByRole('menuitem', { name: 'Copy the name' }).click();
      const toast = page.getByText('Copied.');
      await toast.hover();
      await page.waitForTimeout(1500); // longer than the second that it has
      await expect(toast).toBeVisible();
      await page.mouse.move(5, 5);
      await expect(toast).toBeHidden();
    });

    test('should change the page without loading it, and leave other clicks to the browser', async ({
      page,
      context,
    }) => {
      // A page that is loaded again forgets this
      const mark = (): Promise<boolean> => page.evaluate(() => Reflect.has(globalThis, 'marked'));
      await page.evaluate(() => Reflect.set(globalThis, 'marked', true));
      const link = page.getByRole('link', { name: 'Change the order of the teams' });
      const other = context.waitForEvent('page');
      await link.click({ modifiers: ['ControlOrMeta'] });
      await expect(await other).toHaveURL(/\/settings$/u);
      await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
      await link.click();
      await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
      expect(await mark()).toBe(true);
      const nav = page.getByRole('navigation', { name: 'Pages' });
      await expect(nav.getByRole('link', { name: 'Settings' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    test('should move a slider and the order of a list with the pointer', async ({ page }) => {
      await page.getByRole('link', { name: 'Settings' }).click();
      const slider = page.getByRole('slider', { name: 'Text size' });
      const line = await boxOf(slider);
      const y = line.y + line.h / 2;
      await page.mouse.move(line.x + line.w / 2, y);
      await page.mouse.down();
      await page.mouse.move(line.x + line.w - 1, y, { steps: 4 });
      await page.mouse.up();
      await expect(slider).toHaveValue('150');
      await expect(slider).toHaveAttribute('aria-valuetext', '150%');

      const rows = page.getByRole('list', { name: 'Teams' }).getByRole('listitem');
      await expect(rows).toContainText(['Design', 'Development', 'Sales']);
      const handle = await boxOf(page.getByRole('button', { name: 'Move Design' }));
      const last = await boxOf(rows.last());
      await page.mouse.move(handle.x + handle.w / 2, handle.y + handle.h / 2);
      await page.mouse.down();
      await page.mouse.move(handle.x + handle.w / 2, last.y + last.h - 2, { steps: 8 });
      await page.mouse.up();
      await expect(rows).toContainText(['Development', 'Sales', 'Design']);
    });

    test('should skip the pages with the first link', async ({ page, browserName }) => {
      const skip = page.getByRole('link', { name: 'Skip to the content' });
      // Safari's Tab key goes past links unless the user has turned that on
      await (browserName === 'webkit' ? skip.focus() : page.keyboard.press('Tab'));
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport({ ratio: 1 });
      await page.keyboard.press('Enter');
      await expect(page.getByRole('main')).toBeFocused();
    });

    test.describe('on a phone', () => {
      test.use({ viewport: { width: 390, height: 664 }, hasTouch: true });

      test('should have its pages behind a button, and nothing wider than the window', async ({
        page,
      }) => {
        const wide = (): Promise<number> =>
          page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(await wide()).toBeLessThanOrEqual(0);
        const settings = page.getByRole('link', { name: 'Settings' });
        await expect(settings).toBeHidden();
        await page.getByRole('button', { name: 'Menu', exact: true }).tap();
        await expect(settings).toBeInViewport({ ratio: 1 });
        await settings.tap();
        await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
        await expect(page.getByRole('dialog')).toBeHidden();
        expect(await wide()).toBeLessThanOrEqual(0);
      });
    });
  });
});

/** Starts what holds the whole page in a story of BusyArea. */
const pay = async (page: Page, catalog: 'ui' | 'uiReact', story: string): Promise<Locator> => {
  await page.goto(`${urlOf(catalog, 'build')}/iframe.html?id=components-busyarea--${story}`);
  const button = page.getByRole('button', { name: 'Pay' });
  // The play function of this story presses it too, and ends with the focus back on it
  if (story === 'whole-window') await expect(button).toBeFocused();
  await button.click();
  const dialog = page.getByRole('dialog', { name: 'Paying. Do not close this page.' });
  await expect(dialog).toBeVisible();
  return dialog;
};

(['ui', 'uiReact'] as const).forEach((catalog) => {
  test.describe(`the whole page held by a BusyArea, in ${catalog === 'ui' ? 'Preact' : 'React'}`, () => {
    test('should stay when Escape is pressed again and again', async ({ page }) => {
      const dialog = await pay(page, catalog, 'whole-window-locked');
      // The browser lets a page refuse only so many times: a dialog that refuses `cancel` closes on
      // the third press, and what is behind it works again
      const closed = await dialog.evaluateHandle((el) => {
        const seen: string[] = [];
        ['cancel', 'close'].forEach((type) => {
          el.addEventListener(type, (e) => void seen.push(e.type));
        });
        return seen;
      });
      // oxlint-disable-next-line no-restricted-syntax -- 続けて押すことを試している
      for (let i = 0; i < 5; i += 1) {
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await page.keyboard.press('Escape');
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await expect(dialog).toBeVisible();
      }
      // Neither came, so `onCancel` cannot be called twice for one press
      expect(await closed.jsonValue()).toEqual([]);
    });

    test('should open again when the browser closes it all the same', async ({ page }) => {
      const dialog = await pay(page, catalog, 'whole-window-locked');
      // What the back button of a phone ends in, once the browser no longer asks
      await dialog.evaluate((el: HTMLDialogElement) => el.close());
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((el) => el.matches(':modal'))).toBe(true);
    });

    test('should end with one Escape where it can be cancelled, and give the focus back', async ({
      page,
    }) => {
      const dialog = await pay(page, catalog, 'whole-window');
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('button', { name: 'Pay' })).toBeFocused();
    });
  });
});
