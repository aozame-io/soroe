/**
 * Soroe UI の部品を、本物の読み上げソフトで確かめる（`mise run test:sr`）。
 *
 * 名前・役割・状態が付いていることは axe と部品の試験が見ている。ここで見るのは、それが**声になるか**:
 * フォーカスが移ったとき、状態が変わったとき、画面に知らせが出たときに、読み上げソフトが何を読むか。
 */
import { expect, test } from './heard';
import { srUrl } from './targets';

const story = (id: string): string => `${srUrl('ui')}/iframe.html?id=${id}`;

test.describe('Soroe UI with a screen reader', () => {
  test('should say the title of a dialog that opens, and a toast that comes later', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('examples-manage-a-team--default'));
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
    await screenReader.navigateToWebContent();

    const menu = page.getByLabel('Actions for Chloé Martin').first();
    await heard.after(() => menu.focus(), /Actions for Chlo. Martin/u);
    await menu.press('Enter');
    await heard.after(
      () => page.getByRole('menuitem', { name: 'Remove…' }).press('Enter'),
      /Remove the member\?/u,
      /Cancel/u,
    );
    // The toast is not focused: only a live region makes it heard
    await heard.after(
      () => page.getByRole('button', { name: 'Remove', exact: true }).press('Enter'),
      /The member is removed/u,
    );
  });

  test('should say that a switch is on, and that it is off after a press', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('components-switch--on'));
    const field = page.getByRole('switch', { name: 'Dark mode' });
    await expect(field).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.after(() => field.focus(), /Dark mode/u, /\bon\b/iu);
    await heard.after(() => field.press('Space'), /\boff\b/iu);
  });

  test('should reach the heading of a page with the key for the next heading', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('examples-manage-a-team--default'));
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.after(() => screenReader.nextHeading(), /heading/iu);
  });
});
