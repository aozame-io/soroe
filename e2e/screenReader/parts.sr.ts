/**
 * Soroe UI の部品を 1 つずつ、本物の読み上げソフトで確かめる（`mise run test:sr`）。
 *
 * 見るのは、フォーカスが来たときに名前と役割と状態が読まれるか、キーで状態を変えたときに変わった先が読まれるか、
 * 画面に出た知らせ（件数、返事）が読まれるか。読み上げソフトごとに言葉が違うので、名前と、状態を表す語だけを待つ。
 */
import type { Page } from '@playwright/test';

import { expect, test } from './heard';
import { srUrl } from './targets';

/**
 * `embed=true`: the story's own interactions do not run, so the part is as it first shows.
 *
 * An empty space and two buttons are put before the part. `navigateToWebContent` clicks the middle of
 * the page, presses Tab, and presses Control+Home: without them that is done to the part itself. A
 * slider went from 40 to 0, and a field had the focus before the test listened. The space takes the
 * click. The Tab lands on the first button, or on the second in NVDA, which counts from its own place on
 * the page (the first thing to read). The way to the part starts before it either way.
 */
const open = async (page: Page, id: string): Promise<void> => {
  await page.goto(`${srUrl('ui')}/iframe.html?id=${id}&embed=true`);
  await page.evaluate(() => {
    const space = document.createElement('div');
    space.style.height = '200vh';
    const buttons = ['Start of the test', 'Next is the part'].map((name) => {
      const button = document.createElement('button');
      button.textContent = name;
      return button;
    });
    document.body.prepend(space, ...buttons);
  });
};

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
    const second = page.locator('summary').nth(1);
    await expect(second).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(second);
      },
      /How do I cancel\?/u,
      /collapsed/iu,
    );
    await heard.after(async () => {
      await screenReader.press('Enter');
      await expect(page.locator('details').nth(1)).toHaveAttribute('open');
    }, /expanded/iu);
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
    // The cards, whose names are words. With names of one letter ("S", "M"), Orca said only
    // "selected radio button": whether that is the letter or the part is not known yet
    await open(page, 'components-choice--cards');
    const team = page.getByRole('radio', { name: /Team/u });
    await expect(team).toBeVisible();

    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(team);
      },
      /Team/u,
      /radio/iu,
    );
    await heard.after(() => screenReader.press('ArrowUp'), /Free/u, /radio/iu);
    await expect(page.getByRole('radio', { name: /Free/u })).toBeChecked();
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
      /slider/iu,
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
    // The reply of the story is whole after about a second, as the reader's record of the key before it
    // ends (`heard.wait`). Slowed down four times, it comes when the test listens again
    await page.addInitScript(() => {
      globalThis.setInterval = new Proxy(globalThis.setInterval, {
        apply: (real, self, [run, ms]: [() => void, number]): unknown =>
          Reflect.apply(real, self, [run, ms * 4]),
      });
    });
    await open(page, 'components-chat--default');
    const field = page.getByRole('textbox', { name: 'Message' });
    await expect(field).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.after(() => heard.keyTo(field), /Message/u);
    await screenReader.type('Hello');
    await heard.after(() => screenReader.press('Enter'), /is writing/u);
    // The reply comes in piece by piece. It is said once, when it is whole
    await heard.after(() => heard.wait(8000), /Here is a short answer/u);
  });
});
