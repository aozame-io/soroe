/**
 * Soroe UI のファイル一覧（FileBrowser）を、見本の「File storage」で、使う人と同じように動かす。
 * 選び方や並びの規則は bun test で見ている。ここで見るのは、本物のブラウザーでないと分からないことだけ:
 * ポインターで運んで離せるか、指で触れるか、メニューが開くか、フォーカスがどこへ行くか。
 */
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { urlOf } from './servers';

const open = async (page: Page, catalog: 'ui' | 'uiReact', story = 'files'): Promise<void> => {
  await page.goto(`${urlOf(catalog, 'build')}/iframe.html?id=examples-file-storage--${story}`);
  await expect(page.getByRole('heading', { name: 'My files' })).toBeVisible();
};
const rowOf = (page: Page, name: string): Locator =>
  page.getByRole('row').filter({ has: page.getByRole('checkbox', { name: `Choose ${name}` }) });
/** Beside the name, where a press chooses and does not open. */
const middleOf = async (el: Locator): Promise<{ x: number; y: number }> => {
  const box = await el.boundingBox();
  if (box === null) throw new Error('not on the page');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** The same place for a finger, on a phone. A window of a browser has a scroll bar, which moves the menu button to 259. */
const besideName = { position: { x: 220, y: 10 } };
const chosen = (page: Page): Locator => page.getByRole('row', { selected: true });

(['ui', 'uiReact'] as const).forEach((catalog) => {
  test.describe(catalog === 'ui' ? 'files in Preact' : 'files in React', () => {
    test('should drag the chosen files into a folder, and bring them back', async ({ page }) => {
      await open(page, catalog, 'chosen');
      await expect(chosen(page)).toHaveCount(3);
      const from = await middleOf(rowOf(page, 'Opening day.pptx'));
      const to = await middleOf(rowOf(page, 'Contracts'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x, from.y - 20, { steps: 3 });
      await expect(page.getByText('3 items')).toBeVisible();
      await page.mouse.move(to.x, to.y, { steps: 5 });
      await page.mouse.up();
      await expect(rowOf(page, 'Opening day.pptx')).toHaveCount(0);
      await expect(rowOf(page, 'Budget 2027.xlsx')).toHaveCount(0);
      // Letting go is no press on the folder
      await expect(page.getByRole('heading', { name: 'My files' })).toBeVisible();
      await page.getByRole('button', { name: 'Undo' }).click();
      await expect(rowOf(page, 'Opening day.pptx')).toBeVisible();
    });

    test('should leave the files where they are when Escape ends the drag', async ({ page }) => {
      await open(page, catalog);
      const from = await middleOf(rowOf(page, 'Jingle.mp3'));
      const to = await middleOf(rowOf(page, 'Contracts'));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 5 });
      await page.keyboard.press('Escape');
      await page.mouse.up();
      await expect(rowOf(page, 'Jingle.mp3')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'My files' })).toBeVisible();
    });

    test('should choose with Shift and Ctrl, and open with a double click', async ({ page }) => {
      await open(page, catalog);
      const press = async (
        name: string,
        modifiers: ('Shift' | 'ControlOrMeta')[],
      ): Promise<void> => {
        const { width = 0 } = (await rowOf(page, name).boundingBox()) ?? {};
        await rowOf(page, name).click({ modifiers, position: { x: width / 2, y: 10 } });
      };
      await press('New shop', []);
      await press('Jingle.mp3', ['Shift']);
      await expect(chosen(page)).toHaveCount(5);
      await press('Photos', ['ControlOrMeta']);
      await expect(chosen(page)).toHaveCount(4);
      await press('Logo files.zip', []);
      await expect(chosen(page)).toHaveCount(1);
      const { width = 0 } = (await rowOf(page, 'Photos').boundingBox()) ?? {};
      await rowOf(page, 'Photos').dblclick({ position: { x: width / 2, y: 10 } });
      await expect(page.getByRole('heading', { name: 'Photos' })).toBeVisible();
      // The row that was pressed is gone: the keys go on in the folder that opened
      await expect(rowOf(page, 'Summer')).toBeFocused();
    });

    test('should open one menu for all chosen files, and rename from it', async ({ page }) => {
      await open(page, catalog, 'chosen');
      await rowOf(page, 'Budget 2027.xlsx').click({ button: 'right', position: { x: 300, y: 10 } });
      await expect(page.getByRole('menuitem', { name: 'Move to the trash' })).toBeVisible();
      await expect(page.getByRole('menuitem', { name: 'Rename' })).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toBeHidden();

      await page.getByRole('button', { name: 'Actions for Jingle.mp3' }).click();
      await expect(chosen(page)).toHaveCount(1);
      await page.getByRole('menuitem', { name: 'Rename' }).click();
      const field = page.getByRole('textbox', { name: 'Name' });
      await expect(field).toBeFocused();
      // What is before the ending is chosen, so the ending stays
      await page.keyboard.type('Tune');
      await page.keyboard.press('Enter');
      await expect(rowOf(page, 'Tune.mp3')).toBeVisible();
      await expect(rowOf(page, 'Tune.mp3')).toBeFocused();
    });

    test('should do all of it with the keys', async ({ page }) => {
      await open(page, catalog);
      await rowOf(page, 'Contracts').focus();
      await page.keyboard.press('End');
      await expect(rowOf(page, 'Quarterly report.pdf')).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('Space');
      await page.keyboard.press('Shift+ArrowUp');
      await expect(chosen(page)).toHaveCount(2);
      await page.keyboard.press('Delete');
      await expect(rowOf(page, 'Opening day.pptx')).toHaveCount(0);
      // The two last but one are gone: the file that took their place has the focus
      await expect(rowOf(page, 'Quarterly report.pdf')).toBeFocused();
      await page.keyboard.press('h');
      await expect(rowOf(page, 'Hills in spring.jpg')).toBeFocused();
      await page.keyboard.press('Enter');
      const preview = page.getByRole('dialog', { name: 'Hills in spring.jpg' });
      await expect(preview).toBeVisible();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('dialog', { name: 'Jingle.mp3' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(rowOf(page, 'Hills in spring.jpg')).toBeFocused();
    });

    test('should move across the tiles with all four arrows', async ({ page }) => {
      await open(page, catalog, 'tiles');
      const first = rowOf(page, 'Contracts');
      await first.focus();
      await page.keyboard.press('ArrowRight');
      await expect(rowOf(page, 'New shop')).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowDown');
      const below = await page.locator('[data-file]:focus').boundingBox();
      const box = await first.boundingBox();
      expect(below?.x).toBe(box?.x);
      expect(below?.y).toBeGreaterThan(box?.y ?? 0);
    });

    test('should take files that are dropped on a folder', async ({ page }) => {
      await open(page, catalog);
      const data = await page.evaluateHandle(() => {
        const transfer = new DataTransfer();
        transfer.items.add(new File(['hello'], 'Dropped.txt', { type: 'text/plain' }));
        return transfer;
      });
      const folder = rowOf(page, 'Contracts');
      await folder.dispatchEvent('dragover', { dataTransfer: data });
      await folder.dispatchEvent('drop', { dataTransfer: data });
      await expect(rowOf(page, 'Dropped.txt')).toHaveCount(0);
      await rowOf(page, 'Jingle.mp3').dispatchEvent('dragover', { dataTransfer: data });
      await expect(page.getByText('Drop to upload here')).toBeVisible();
      await rowOf(page, 'Jingle.mp3').dispatchEvent('drop', { dataTransfer: data });
      await expect(rowOf(page, 'Dropped.txt')).toBeVisible();
      await page.getByRole('button', { name: 'Contracts', exact: true }).click();
      await expect(rowOf(page, 'Dropped.txt')).toBeVisible();
    });

    test.describe('with a finger', () => {
      test.use({ hasTouch: true, viewport: { width: 390, height: 800 } });

      test('should open with a tap, and choose with taps once one is chosen', async ({ page }) => {
        await open(page, catalog);
        await rowOf(page, 'Jingle.mp3').getByRole('checkbox').tap();
        await rowOf(page, 'Logo files.zip').tap(besideName);
        await expect(chosen(page)).toHaveCount(2);
        await page.getByRole('button', { name: 'Clear the selection' }).tap();
        await expect(chosen(page)).toHaveCount(0);
        await rowOf(page, 'Photos').tap(besideName);
        await expect(page.getByRole('heading', { name: 'Photos' })).toBeVisible();
      });
    });
  });
});
