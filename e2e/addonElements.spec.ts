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
    await expect(panel.locator('code').first()).toContainText('button.acme-btn');
    await expect(field(catalog, 'padding')).toHaveValue('8px 16px');
    const canvas = await catalog.iframe().boundingBox();
    const box = await panel.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual((canvas?.x ?? 0) + (canvas?.width ?? 0));

    await button(catalog).click();
    // The button in the panel says that it does not follow any more
    const inspect = panel.getByRole('button', { name: 'Inspect', exact: true });
    await expect(inspect).toHaveAttribute('aria-pressed', 'false');
    // The box at the pointer is gone, too
    await expect(catalog.preview().locator('[data-soroe-inspect]')).toHaveCount(0);
    await catalog.previewBody().hover({ position: { x: 5, y: 5 } });
    await expect(field(catalog, 'padding')).toHaveValue('8px 16px');
    // A line of the HTML chooses too
    await panel
      .getByRole('treeitem', { name: /acme-root/u })
      .first()
      .click();
    await expect(panel.locator('code').first()).toHaveText('div.acme-root');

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

    await press(catalog, 'Add a property to button.acme-btn.acme-btn--secondary.acme-btn--medium');
    await catalog.page.keyboard.type('letter-spacing');
    await catalog.page.keyboard.press('Enter');
    await catalog.page.keyboard.type('3px');
    await catalog.page.keyboard.press('Enter');
    await expect(button(catalog)).toHaveCSS('letter-spacing', '3px');
    // On to the next one, which is dropped
    await catalog.page.keyboard.type('opacity');
    await catalog.page.keyboard.press('Enter');
    await catalog.page.keyboard.type('0.5');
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

  test('should choose what the panel shows, and keep that', async ({ catalog }) => {
    await button(catalog).click();
    const view = (name: string): Locator =>
      catalog.panelContent().getByRole('region', { name, exact: true });
    await expect(view('HTML')).toBeVisible();
    await expect(view('Active CSS')).toBeVisible();
    await press(catalog, 'All CSS');
    await press(catalog, 'HTML');
    await expect(view('HTML')).toBeHidden();
    await expect(view('All CSS')).toContainText('Inherited from div.acme-root');
    await catalog.page.reload();
    await catalog.viewAddonPanel('Elements');
    await expect(view('All CSS')).toBeVisible();
    await expect(view('HTML')).toBeHidden();
  });

  test('should show the description after a while, or never', async ({ catalog }) => {
    const overlay = catalog.preview().locator('[data-soroe-inspect]');
    const description = overlay.getByText('font', { exact: true });
    const choose = async (name: string): Promise<void> => {
      await catalog
        .panelContent()
        .getByRole('button', { name: /^Description at the pointer/u })
        .click();
      await catalog.page.getByText(name, { exact: true }).last().click();
    };
    // Long enough to look before it comes, also in a slow browser
    await choose('After 2 s');
    await button(catalog).hover();
    // The boxes come at once
    await expect(overlay.locator('> *').first()).toBeVisible();
    await expect(description).toBeHidden();
    await expect(description).toBeVisible();
    await choose('Hidden');
    await catalog.previewBody().hover({ position: { x: 5, y: 5 } });
    await button(catalog).hover();
    await expect(catalog.panelContent().locator('code').first()).toContainText('button');
    // Longer than it took before
    await catalog.page.waitForTimeout(2200);
    await expect(overlay.locator('> *').first()).toBeVisible();
    await expect(description).toBeHidden();
  });

  test('should write in the lines of the HTML', async ({ catalog }) => {
    await button(catalog).click();
    const line = catalog.panelContent().getByRole('treeitem', { selected: true });
    await line.getByText('Button', { exact: true }).click();
    await field(catalog, 'Text').pressSequentially('Save');
    await expect(button(catalog)).toHaveText('Save');
    await field(catalog, 'Text').press('Escape');
    await expect(button(catalog)).toHaveText('Button');
    await line.getByText('+', { exact: true }).click();
    await field(catalog, 'Attribute').pressSequentially('title="Hello"');
    await field(catalog, 'Attribute').press('Enter');
    await expect(button(catalog)).toHaveAttribute('title', 'Hello');
    // The keys go on from the line
    await catalog.page.keyboard.press('Enter');
    await expect(field(catalog, 'Attribute')).toHaveValue('type');
    await field(catalog, 'Attribute').press('Escape');
    await press(catalog, 'Clear');
    await expect(button(catalog)).not.toHaveAttribute('title');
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
    await expect(button(catalog)).toHaveText('Save all');
    await text.press('ControlOrMeta+Enter');
    await expect(text).toBeHidden();

    // React draws the same element again with another class
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('size').getByLabel('large').check();
    await expect(button(catalog)).toHaveClass(/acme-btn--large/u);
    await catalog.useTool('Remount component');
    await catalog.waitUntilLoaded();
    await expect(catalog.previewRoot().getByRole('button')).toHaveCount(1);
    await expect(catalog.preview().locator('#error-display')).toBeHidden();

    // The HTML, and the size from Controls
    await catalog.useTool('Editing: 2 changes');
    await press(catalog, 'Clear');
    await expect(button(catalog)).toHaveText('Button');
    await expect(button(catalog)).toHaveClass(/acme-btn--medium/u);
  });

  test('should put HTML and CSS beside or above each other, with an edge to drag', async ({
    catalog,
  }) => {
    await button(catalog).click();
    const panel = catalog.panelContent();
    /** Where the views are, and how large. */
    const boxes = async () => {
      const [html, css] = await Promise.all(
        ['HTML', 'Active CSS'].map((name) =>
          panel.getByRole('region', { name, exact: true }).boundingBox(),
        ),
      );
      if (!html || !css) throw new Error('a view is not there');
      return { html, isBeside: html.y === css.y && css.x > html.x, isAbove: css.y > html.y };
    };
    const layout = async (name: string): Promise<void> => {
      await panel.getByRole('button', { name: /^Layout of the panel/u }).click();
      await catalog.page.getByText(name, { exact: true }).click();
    };
    const drag = async (x: number, y: number): Promise<void> => {
      const edge = await panel.getByRole('separator').boundingBox();
      if (edge === null) throw new Error('no edge');
      const from = { x: edge.x + edge.width / 2, y: edge.y + edge.height / 2 };
      await catalog.page.mouse.move(from.x, from.y);
      await catalog.page.mouse.down();
      await catalog.page.mouse.move(from.x + x, from.y + y, { steps: 4 });
      await catalog.page.mouse.up();
    };

    await layout('In columns');
    await expect.poll(boxes).toMatchObject({ isBeside: true, isAbove: false });
    const beside = await boxes();
    await drag(-40, 0);
    const narrower = await boxes();
    expect(narrower.html.width).toBeCloseTo(beside.html.width - 40, -1);

    await layout('Above each other');
    await expect.poll(boxes).toMatchObject({ isBeside: false, isAbove: true });
    const above = await boxes();
    await drag(0, 60);
    const taller = await boxes();
    expect(taller.html.height).toBeCloseTo(above.html.height + 60, -1);
  });

  test('should show in the HTML what is changed in Controls, as a change like the others', async ({
    catalog,
  }) => {
    await button(catalog).click();
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('label').getByRole('textbox').fill('Buy now');
    await expect(button(catalog)).toHaveText('Buy now');
    await catalog.useTool('Editing: 1 changes');
    await expect(catalog.panelContent()).toContainText('+ label: "Buy now"');
    await press(catalog, 'Back to the element');
    await expect(catalog.panelContent().getByRole('treeitem', { selected: true })).toContainText(
      'Buy now',
    );
    await catalog.useTool('Editing: 1 changes');
    await press(catalog, 'Undo the change of label');
    await expect(button(catalog)).toHaveText('Button');
    await expect(catalog.tool('Editing')).toHaveCount(0);
  });
});
