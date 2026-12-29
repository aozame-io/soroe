/** Code パネル: コードを書き換えるとその場で変わり、元に戻せて、URL には載らない。 */
import type { Locator } from '@playwright/test';

import { expect, test, type CatalogPage } from './fixtures';

const field = (catalog: CatalogPage): Locator =>
  catalog.panelContent().getByRole('textbox', { name: 'Code of the story' });
const undo = (catalog: CatalogPage): Locator =>
  catalog.panelContent().getByRole('button', { name: 'Undo all edits' });

test.describe('addon-code', () => {
  test('should draw the edited tags, say what is wrong, and go back', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Code');
    const url = catalog.page.url();
    const button = catalog.previewRoot().getByRole('button');
    const own = await field(catalog).inputValue();
    expect(own).toContain('<Button');
    await expect(undo(catalog)).toHaveCount(0);

    await field(catalog).fill('<><Button label="One" /><Button label="Two" variant="danger" /></>');
    await expect(button).toHaveText(['One', 'Two']);
    await expect(button.nth(1)).toHaveClass(/acme-btn--danger/u);

    // The last one that worked stays while the code has an error
    await field(catalog).fill('<Button label="One" ');
    await expect(catalog.panelContent().getByRole('alert')).toContainText('Line ');
    await expect(button).toHaveText(['One', 'Two']);
    await field(catalog).fill('<Missing />');
    // Each engine has its own words for it (Chromium, then WebKit)
    await expect(catalog.panelContent().getByRole('alert')).toContainText(
      /Missing is not defined|Can't find variable: Missing/u,
    );

    await undo(catalog).click();
    await expect(field(catalog)).toHaveValue(own);
    await expect(button).toHaveText('Button');
    await expect(undo(catalog)).toHaveCount(0);
    expect(catalog.page.url()).toBe(url);
  });

  test('should keep logging the click of a handler that was not edited', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Code');
    await field(catalog).press('ControlOrMeta+End');
    const own = await field(catalog).inputValue();
    await field(catalog).fill(own.replace('label="Button"', 'label="Mine"'));
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveText('Mine');
    await button.click();
    await catalog.viewAddonPanel('Actions');
    await expect(catalog.panelContent()).toContainText('onClick');
  });

  test('should keep the edit of each story until the page is loaded again', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Code');
    await field(catalog).fill('<Button label="Kept" />');
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveText('Kept');
    await catalog.navigateToStory('components-badge--info');
    await expect(undo(catalog)).toHaveCount(0);
    await catalog.navigateToStory('components-button--primary');
    await expect(button).toHaveText('Kept');
    await expect(field(catalog)).toHaveValue('<Button label="Kept" />');
    await catalog.page.reload();
    await catalog.waitUntilLoaded();
    await expect(button).toHaveText('Button');
  });

  test('should edit the own code of a story', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--all-variants');
    await catalog.viewAddonPanel('Code');
    await expect(field(catalog)).toHaveValue(/^export const AllVariants: Story = /u);
    const code = `export const AllVariants: Story = {
  args: { label: 'Mine' } satisfies Story['args'],
  render: (args) => <Button {...args} variant="ghost" />,
};`;
    await field(catalog).fill(code);
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveText(['Mine']);
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('label').getByRole('textbox').fill('From Controls');
    await expect(button).toHaveText('From Controls');
  });

  test('should edit with other renderers', async ({ catalog }) => {
    await catalog.open('hono', 'path=/story/hono-toggle--off');
    await catalog.viewAddonPanel('Code');
    await field(catalog).fill('<><Toggle label="A" /><Toggle label="B" /></>');
    await expect(catalog.previewRoot().getByRole('switch')).toHaveCount(2);

    await catalog.open('vanilla', 'path=/story/html-alert--as-dom-node');
    await catalog.viewAddonPanel('Code');
    const own = await field(catalog).inputValue();
    await field(catalog).fill(own.replace('DOM node:', 'Changed:'));
    await expect(catalog.previewRoot()).toContainText('Changed: Saved');
  });
});
