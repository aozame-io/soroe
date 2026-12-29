/** Controls パネル: 引数を変えるとストーリーが変わり、URL・リセット・if・mapping が効く。 */
import { expect, test } from './fixtures';

test.describe('addon-controls', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Controls');
  });

  test('should change component when changing controls', async ({ catalog }) => {
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveText('Button');

    await catalog.controlRow('label').getByRole('textbox').fill('Changed');
    await expect(button).toHaveText('Changed');
    await expect(catalog.controlRow('label')).toHaveClass(/is-changed/u);

    await catalog.controlRow('variant').getByRole('combobox').selectOption('danger');
    await expect(button).toHaveClass(/acme-btn--danger/u);

    // Without a value there is a button first, as in Storybook: `undefined` is not `false`
    await catalog
      .controlRow('disabled')
      .getByRole('button', { name: /Set boolean/u })
      .click();
    await expect(button).toBeEnabled();
    await catalog.controlRow('disabled').locator('label').click();
    await expect(button).toBeDisabled();
  });

  test('should keep changed args in the URL and restore them on reload', async ({ catalog }) => {
    await catalog.controlRow('label').getByRole('textbox').fill('From URL');
    await expect(catalog.page).toHaveURL(/args=/u);
    await catalog.page.reload();
    await catalog.waitUntilLoaded();
    await expect(catalog.previewRoot().getByRole('button')).toHaveText('From URL');
  });

  test('should apply controls automatically when passed via url', async ({ catalog }) => {
    // Storybook と同じ `key:value;key:value` の形
    await catalog.open(
      'react',
      'path=/story/components-button--primary&args=label:Linked;variant:secondary',
    );
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveText('Linked');
    await expect(button).toHaveClass(/acme-btn--secondary/u);
    await catalog.viewAddonPanel('Controls');
    await expect(catalog.controlRow('label').getByRole('textbox')).toHaveValue('Linked');
  });

  test('should reset one arg and all args', async ({ catalog }) => {
    const button = catalog.previewRoot().getByRole('button');
    await catalog.controlRow('label').getByRole('textbox').fill('One');
    await catalog.controlRow('variant').getByRole('combobox').selectOption('danger');

    await catalog.panelContent().getByTitle('Reset label').click();
    await expect(button).toHaveText('Button');
    await expect(button).toHaveClass(/acme-btn--danger/u);

    await catalog.panelContent().getByTitle('Reset all controls').click();
    await expect(button).toHaveClass(/acme-btn--primary/u);
    await expect(catalog.page).not.toHaveURL(/args=/u);
  });

  test('should hide a control whose "if" condition is not met', async ({ catalog }) => {
    await expect(catalog.controlRow('size')).toBeVisible();
    await catalog.controlRow('variant').getByRole('combobox').selectOption('ghost');
    await expect(catalog.controlRow('size')).toHaveCount(0);
    await catalog.controlRow('variant').getByRole('combobox').selectOption('primary');
    await expect(catalog.controlRow('size')).toBeVisible();
  });

  test('should map option keys to values', async ({ catalog }) => {
    await catalog.controlRow('icon').getByRole('combobox').selectOption('heart');
    await expect(catalog.previewRoot().getByRole('button')).toContainText('♥');
  });

  test('should run the JavaScript written for a function, and go back', async ({ catalog }) => {
    const row = catalog.controlRow('onClick');
    const button = catalog.previewRoot().getByRole('button');
    const { keyboard } = catalog.page;
    await row.getByRole('button', { name: /Write JavaScript/u }).click();
    const field = row.getByRole('textbox', { name: 'onClick' });
    await expect(field).toBeFocused();
    // The caret is in the empty line of the body, one step in
    await keyboard.type('if (event) {');
    await keyboard.press('Enter');
    await keyboard.type("event.currentTarget.title = 'pressed';");
    await keyboard.press('Enter');
    await keyboard.type('}');
    await expect(field).toHaveValue(
      "(event) => {\n  if (event) {\n    event.currentTarget.title = 'pressed';\n  }\n}",
    );
    // The code is used once typing pauses, and nothing on the page says so: a person is slower than this
    await expect(async () => {
      await button.click();
      await expect(button).toHaveAttribute('title', 'pressed', { timeout: 200 });
    }).toPass();
    await expect(catalog.page).not.toHaveURL(/args=/u);

    // Its calls are still listed, and the field is there again on the way back
    await catalog.viewAddonPanel('Actions');
    await expect(catalog.panelContent()).toContainText('onClick');
    await catalog.viewAddonPanel('Controls');
    await expect(field).toHaveValue(/pressed/u);

    await field.fill('(event) => nothing.here');
    await expect(async () => {
      await button.click();
      // Each engine has its own words for it (Chromium, then WebKit)
      await expect(row.getByRole('alert')).toContainText(
        /nothing is not defined|Can't find variable: nothing/u,
        { timeout: 200 },
      );
    }).toPass();
    await expect(button).toBeVisible();
    await field.fill('(event) => {');
    await field.blur();
    await expect(row.getByRole('alert')).toContainText('SyntaxError');

    await row.getByRole('button', { name: 'Back to the original' }).click();
    await expect(field).toHaveCount(0);
    await expect(row.getByRole('button', { name: /Write JavaScript/u })).toBeVisible();
  });

  test('should write code with the keyboard, undo it, and leave the field', async ({ catalog }) => {
    const row = catalog.controlRow('onClick');
    const { keyboard } = catalog.page;
    await row.getByRole('button', { name: /Write JavaScript/u }).click();
    const field = row.getByRole('textbox', { name: 'onClick' });
    await keyboard.press('Tab');
    await keyboard.type('a');
    await expect(field).toHaveValue('(event) => {\n    a\n}');
    await keyboard.press('Shift+Tab');
    await expect(field).toHaveValue('(event) => {\n  a\n}');
    await keyboard.press('ControlOrMeta+z');
    await expect(field).toHaveValue('(event) => {\n    a\n}');
    await keyboard.press('Escape');
    await keyboard.press('Tab');
    await expect(field).not.toBeFocused();
  });

  test('should show the args of the selected story', async ({ catalog }) => {
    await catalog.navigateToStory('components-button--danger');
    await expect(catalog.controlRow('label').getByRole('textbox')).toHaveValue('Delete');
    await expect(catalog.page.getByRole('tab', { name: /^Controls/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('should render range, radio and color controls', async ({ catalog }) => {
    await catalog.navigateToStory('components-forms-textfield--with-counter');
    await catalog.controlRow('type').getByRole('radio', { name: 'password' }).check();
    await expect(catalog.previewRoot().locator('input')).toHaveAttribute('type', 'password');
    await catalog.controlRow('maxLength').getByRole('slider').fill('30');
    await expect(catalog.previewRoot().locator('small')).toContainText('/30');

    await catalog.navigateToStory('components-badge--info');
    await catalog.controlRow('color').locator('input[type="color"]').fill('#ff0000');
    await expect(catalog.previewRoot().locator('span').first()).toHaveCSS(
      'background-color',
      'rgb(255, 0, 0)',
    );
  });

  test('should take a color however it is written', async ({ catalog }) => {
    await catalog.navigateToStory('components-badge--info');
    const field = catalog.controlRow('color').getByRole('textbox', { name: 'color', exact: true });
    const badge = catalog.previewRoot().locator('span').first();
    // oxlint-disable-next-line no-restricted-syntax -- 1 つの欄に順番に打つ
    for (const [typed, shown] of [
      ['tomato', 'rgb(255, 99, 71)'],
      ['#0f0', 'rgb(0, 255, 0)'],
      ['transparent', 'rgba(0, 0, 0, 0)'],
      ['var(--none, rgb(1 2 3))', 'rgb(1, 2, 3)'],
      ['color-mix(in srgb, red, red)', 'color(srgb 1 0 0)'],
      ['hsl(240 100% 50%)', 'rgb(0, 0, 255)'],
      // 色ではない語も、部品の引数（`color="primary"` など）になるので、そのまま渡る
      ['inherit', 'rgba(0, 0, 0, 0)'],
      ['primary', 'rgba(0, 0, 0, 0)'],
      ['', 'rgba(0, 0, 0, 0)'],
    ] as const) {
      /* oxlint-disable no-await-in-loop -- 1 つの欄に順番に打つ */
      await field.fill(typed);
      await field.blur();
      await expect(field).toHaveValue(typed);
      await expect(field).not.toHaveAttribute('aria-invalid', 'true');
      await expect(badge).toHaveCSS('background-color', shown);
      /* oxlint-enable no-await-in-loop */
    }
  });
});
