/** devtools アドオンの Elements パネル。要素を選び、CSS と HTML をその場で変え、差分を見て、元に戻すところまで。 */
import type { Locator } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

const button = (catalog: CatalogPage): Locator => catalog.previewRoot().getByRole('button').first();
const field = (catalog: CatalogPage, prop: string): Locator =>
  catalog.panelContent().getByLabel(prop, { exact: true }).first();
/**
 * Clicks the field first, as a person does. WebKit loses what is typed right after a field with a list to
 * choose from (`<datalist>`) comes up, and `fill` alone is that fast: "24px" became "" or "4px".
 */
const write = async (catalog: CatalogPage, prop: string, value: string): Promise<void> => {
  await field(catalog, prop).click();
  await field(catalog, prop).fill(value);
};
const press = (catalog: CatalogPage, name: string): Promise<void> =>
  catalog.panelContent().getByRole('button', { name, exact: true }).first().click();

test.describe('addon-devtools elements', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--secondary&panel=right');
    await catalog.useTool('Inspect on hover');
  });

  test('should open where the panel was, follow the pointer, and stay at the clicked element', async ({
    catalog,
  }) => {
    const panel = catalog.panelContent();
    await expect(panel).toContainText('Point at an element in the story');
    await button(catalog).hover();
    await expect(panel).toContainText('Click to keep this element');
    await expect(field(catalog, 'padding')).toHaveValue('8px 16px');
    const canvas = await catalog.iframe().boundingBox();
    const box = await panel.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual((canvas?.x ?? 0) + (canvas?.width ?? 0));

    await button(catalog).click();
    await expect(panel).toContainText('Point at another element');
    // The box at the pointer is gone, and the panel does not follow any more
    await expect(catalog.preview().locator('[data-soroe-inspect]')).toHaveCount(0);
    await catalog.previewBody().hover({ position: { x: 5, y: 5 } });
    await expect(field(catalog, 'padding')).toHaveValue('8px 16px');
    // A line of the HTML chooses too
    await panel
      .getByRole('treeitem', { name: /acme-root/u })
      .first()
      .click();
    await expect(panel.locator('code')).toHaveText('div.acme-root');

    await catalog.useTool('Inspect on hover');
    await expect(catalog.page.getByRole('tab', { name: /^Controls/u })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  test('should show changed styles at once, keep them, and take them back', async ({ catalog }) => {
    await button(catalog).click();
    await write(catalog, 'border-radius', '24px');
    await expect(button(catalog)).toHaveCSS('border-radius', '24px');
    // Not a value yet: the last one stays
    await write(catalog, 'border-radius', '24p');
    await expect(field(catalog, 'border-radius')).toHaveAttribute('aria-invalid', 'true');
    await expect(button(catalog)).toHaveCSS('border-radius', '24px');
    await field(catalog, 'border-radius').press('Enter');

    await press(catalog, 'Add a property to element.style');
    await catalog.page.keyboard.type('letter-spacing');
    await catalog.page.keyboard.press('Enter');
    await catalog.page.keyboard.type('3px');
    await catalog.page.keyboard.press('Enter');
    await expect(button(catalog)).toHaveCSS('letter-spacing', '3px');
    await catalog.page.keyboard.press('Escape');
    await expect(catalog.tool('Editing: 2 changes')).toBeVisible();

    // Another story has the rule, but not the element; back again both are there
    await catalog.navigateToStory('components-button--danger');
    await expect(button(catalog)).toHaveCSS('border-radius', '24px');
    await expect(button(catalog)).toHaveCSS('letter-spacing', 'normal');
    await catalog.navigateToStory('components-button--secondary');
    await expect(button(catalog)).toHaveCSS('letter-spacing', '3px');

    await catalog.useTool('Editing: 2 changes');
    await expect(catalog.panelContent()).toContainText('border-radius: 8px;');
    await expect(catalog.panelContent()).toContainText('border-radius: 24px;');
    await press(catalog, 'Undo the change of border-radius');
    await expect(button(catalog)).toHaveCSS('border-radius', '8px');
    await press(catalog, 'Clear');
    await expect(button(catalog)).toHaveCSS('letter-spacing', 'normal');
    await expect(catalog.tool('Editing')).toHaveCount(0);
  });

  test('should change the HTML, and go on with a component that is drawn again', async ({
    catalog,
  }) => {
    await button(catalog).click();
    await catalog
      .panelContent()
      .getByRole('button', { name: /^Edit the HTML/u })
      .click();
    const text = catalog.panelContent().getByRole('textbox', { name: 'HTML' });
    const html = await text.inputValue();
    await text.fill(html.replace('>Button<', '>Save <b>all</b><'));
    await text.press('ControlOrMeta+Enter');
    await expect(button(catalog)).toHaveText('Save all');

    // React draws the same element again with another class
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('size').getByLabel('large').check();
    await expect(button(catalog)).toHaveClass(/acme-btn--large/u);
    await catalog.useTool('Remount component');
    await catalog.waitUntilLoaded();
    await expect(catalog.previewRoot().getByRole('button')).toHaveCount(1);
    await expect(catalog.preview().locator('#error-display')).toBeHidden();

    await catalog.useTool('Editing: 1 changes');
    await press(catalog, 'Clear');
    await expect(button(catalog)).toHaveText('Button');
  });
});
