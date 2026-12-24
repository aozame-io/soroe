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
  test.beforeEach(({ screenReader }, testInfo) => {
    // Orca (with Firefox) does not read the toast of the menu item, which shows for one second while
    // the menu closes. It does read the toast after a dialog, and NVDA reads both. Listening for
    // three seconds more did not help (PR 390). Whether that is Orca or Soroe UI is not known yet. When Orca reads it, this fails: take it out then
    testInfo.fail(
      testInfo.title === 'should say a toast that a menu item shows' &&
        screenReader.name === 'Orca',
      'Orca does not read the toast of a menu item',
    );
  });

  test('should say the title and the description of a dialog that opens', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('examples-manage-a-team--default'));
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
    await screenReader.navigateToWebContent();

    const menu = page.getByLabel('Actions for Aoi Tanaka').first();
    await heard.after(() => heard.keyTo(menu), /Actions for Aoi Tanaka/u);
    await screenReader.press('Enter');
    await heard.keyTo(page.getByRole('menuitem', { name: 'Remove…' }), 'ArrowDown');
    await heard.after(
      () => screenReader.press('Enter'),
      /Remove the member\?/u,
      /Aoi Tanaka/u,
      /Cancel/u,
    );
  });

  test('should say a toast that a confirmed dialog shows', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('examples-manage-a-team--default'));
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.keyTo(page.getByLabel('Actions for Aoi Tanaka').first());
    await screenReader.press('Enter');
    await heard.keyTo(page.getByRole('menuitem', { name: 'Remove…' }), 'ArrowDown');
    await screenReader.press('Enter');
    await heard.keyTo(page.getByRole('button', { name: 'Remove', exact: true }));
    // The toast is not focused: only a live region makes it heard
    // and the focus goes to the next row, not to the top of the page. The name of the button that
    // closes the toast is not said twice (NVDA read its tooltip after its name)
    await heard.after(
      () => screenReader.press('Enter'),
      /The member is removed(?!\W+Undo\W+Close\W+Close)/u,
      /Actions for Ben Okafor/u,
    );
  });

  test('should say a toast that a menu item shows', async ({ page, screenReader, heard }) => {
    await page.goto(story('examples-manage-a-team--default'));
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible();
    await screenReader.navigateToWebContent();

    await heard.keyTo(page.getByLabel('Actions for Aoi Tanaka').first());
    await screenReader.press('Enter');
    await heard.keyTo(page.getByRole('menuitem', { name: 'Copy the name' }), 'ArrowDown');
    await heard.after(() => screenReader.press('Enter'), /Copied/u);
  });

  test('should say that a switch is on, and that it is off after a press', async ({
    page,
    screenReader,
    heard,
  }) => {
    await page.goto(story('components-switch--on'));
    const field = page.getByRole('switch', { name: 'Dark mode' });
    await expect(field).toBeVisible();

    // The switch is all there is on the page, so going to the content may already read it
    await heard.after(
      async () => {
        await screenReader.navigateToWebContent();
        await heard.keyTo(field);
      },
      /Dark mode/u,
      /\bon\b/iu,
    );
    await heard.after(() => screenReader.press('Space'), /\boff\b/iu);
    await expect(field).not.toBeChecked();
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
