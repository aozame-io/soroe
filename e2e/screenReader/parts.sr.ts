/**
 * Soroe UI の部品を 1 つずつ、本物の読み上げソフトで確かめる（`mise run test:sr`）。
 *
 * 見るのは、フォーカスが来たときに名前と役割と状態が読まれるか、キーで状態を変えたときに変わった先が読まれるか、
 * 画面に出た知らせ（件数、返事）が読まれるか。読み上げソフトごとに言葉が違うので、名前と、状態を表す語だけを待つ。
 */
import type { Page } from '@playwright/test';

import { expect, test } from './heard';
import { srUrl } from './targets';

/** `embed=true`: the story's own interactions do not run, so the part is as it first shows. */
const open = (page: Page, id: string): Promise<unknown> =>
  page.goto(`${srUrl('ui')}/iframe.html?id=${id}&embed=true`);

test.describe('the parts of Soroe UI with a screen reader', () => {
  test('should say the tab that has the focus, and the next one after an arrow key', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-tabs--default');
    const tab = page.getByRole('tab', { name: 'Controls' });
    await expect(tab).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(tab);
      },
      /Controls/u,
      /tab/iu,
    );
    await heard.after(() => screenReader.press('ArrowRight'), /Actions/u);
  });

  test('should say that a disclosure is closed, and that it is open after a press', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-accordion--default');
    const first = page.locator('summary').first();
    await expect(first).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(first);
      },
      /Can I change it later\?/u,
      /collapsed/iu,
    );
    await heard.after(() => screenReader.press('Enter'), /expanded/iu);
  });

  test('should say that the text of a field is not valid', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-textfield--invalid');
    const field = page.getByRole('textbox', { name: 'Name' });
    await expect(field).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(field);
      },
      /Name/u,
      /invalid/iu,
    );
  });

  test('should say the choice that has the focus, and the next one after an arrow key', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-choice--one');
    const small = page.getByRole('radio', { name: 'S', exact: true });
    await expect(small).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(small);
      },
      /Size/u,
      /radio/iu,
    );
    await heard.after(() => screenReader.press('ArrowDown'), /\bM\b/u, /radio/iu);
    await expect(page.getByRole('radio', { name: 'M', exact: true })).toBeChecked();
  });

  test('should say the value of a slider, and the new one after an arrow key', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-slider--default');
    const slider = page.getByRole('slider', { name: 'Volume' });
    await expect(slider).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(slider);
      },
      /Volume/u,
      /40/u,
    );
    await heard.after(() => screenReader.press('ArrowRight'), /41/u);
  });

  test('should say how many options a combo box has found', async ({
    page,
    screenReader,
    heard,
  }) => {
    await open(page, 'components-combobox--default');
    const field = page.getByRole('combobox', { name: 'Country' });
    await expect(field).toBeVisible();

    await heard.after(async () => {
      await screenReader.navigateToWebContent();
      await heard.keyTo(field);
    }, /Country/u);
    // The count is not focused: only a live region makes it heard
    await heard.after(() => screenReader.type('jap'), /1 result/u);
    await heard.after(() => screenReader.press('ArrowDown'), /Japan/u);
  });

  test('should say the reply that comes into a chat', async ({ page, screenReader, heard }) => {
    await open(page, 'components-chat--default');
    const field = page.getByRole('textbox', { name: 'Message' });
    await expect(field).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.after(() => heard.keyTo(field), /Message/u);
    await screenReader.type('Hello');
    // The reply comes in piece by piece. It is said once, when it is whole
    await heard.after(async () => {
      await screenReader.press('Enter');
      await expect(page.getByRole('status')).toContainText('Here is a short answer');
      // Orca's record only fills while a key is pressed through it: a key that does nothing
      await screenReader.press('Shift');
    }, /Here is a short answer/u);
  });
});
