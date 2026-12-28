/** Docs: 自動の Docs ページ・MDX・Markdown のページ、Code パネル。 */
import { expect, test } from './fixtures';

test.describe('addon-docs', () => {
  test('should render an autodocs page with every story', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/docs/html-alert--docs');
    const docs = catalog.docsRoot();
    await expect(docs.getByRole('heading', { level: 1 })).toHaveText('Alert');
    await expect(docs.getByRole('heading', { name: 'Error' })).toBeVisible();
    await expect(docs.getByRole('heading', { name: 'As Dom Node' })).toBeVisible();
    await expect(docs).toContainText('Something went wrong.');
  });

  test('should show the render time in the toolbar of a catalog that asks for it', async ({
    catalog,
  }) => {
    await catalog.open('hono', 'path=/docs/hono-toggle--docs');
    await expect(catalog.page.getByTitle('Render time of the whole page')).toHaveText(/^\d+ ms$/u);
    await catalog.navigateToStory('hono-toggle--off');
    await expect(catalog.page.getByTitle('Render time', { exact: true })).toHaveText(/^\d+ ms$/u);
    // Off unless the catalog turns it on
    await catalog.open('vanilla', 'path=/story/html-alert--error');
    await expect(catalog.tool('Remount component')).toBeVisible();
    await expect(catalog.page.getByTitle('Render time', { exact: true })).toHaveCount(0);
  });

  test('should edit the args of the primary story on the page', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/docs/html-alert--docs');
    const docs = catalog.docsRoot();
    const primary = docs.locator('section[id^="anchor--"]').first().getByRole('alert');
    const label = docs.locator('[data-arg="message"]');
    const before = await primary.textContent();
    await label.locator('input').fill('Edited here');
    await expect(primary).toContainText('Edited here');
    await expect(label.locator('input')).toBeFocused();
    await label.getByRole('button', { name: 'Reset message' }).click();
    await expect(primary).toHaveText(before ?? '');
  });

  test('should render a story with inline: false in an iframe', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/docs/html-alert--docs');
    const frame = catalog.docsRoot().locator('iframe[title="Toast"]');
    await expect(frame).toBeVisible();
    await expect(frame.contentFrame().getByRole('alert')).toContainText('Copied to the clipboard.');
    const box = await frame.boundingBox();
    expect(box?.height).toBe(120);
  });

  test('should add autodocs only to components tagged "autodocs"', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-badge--info');
    await expect(catalog.sidebarItem('components-badge--info')).toBeVisible();
    await expect(catalog.sidebarItem('components-badge--docs')).toHaveCount(0);
  });

  test('should render an MDX page attached to a component', async ({ catalog }) => {
    await catalog.open('react', 'path=/docs/components-button--docs');
    const docs = catalog.docsRoot();
    await expect(docs).toContainText('この MDX ページは自動の Docs ページの代わりに表示されます。');
    await expect(docs.getByRole('button', { name: 'Delete' }).first()).toBeVisible();
    await expect(docs.locator('table').first()).toContainText('variant');
  });

  test('should render an unattached MDX page', async ({ catalog }) => {
    await catalog.open('react', 'path=/docs/guides-status-badges--docs');
    await expect(catalog.docsRoot().getByRole('heading', { level: 1 })).toHaveText(
      'ステータスの見せ方',
    );
    await expect(catalog.docsRoot()).toContainText('Beta');
  });

  test('should render a Markdown page', async ({ catalog }) => {
    await catalog.open('react', 'path=/docs/introduction--welcome');
    await expect(catalog.docsRoot().getByRole('heading', { level: 1 })).toHaveText(
      'Welcome to Sample UI',
    );
  });

  test('should keep the tools of a story on docs pages, without the addons panel', async ({
    catalog,
  }) => {
    await catalog.open('react', 'path=/docs/components-button--docs');
    await catalog.useTool('Zoom in');
    await expect(catalog.iframe()).toHaveCSS('transform', 'matrix(1.25, 0, 0, 1.25, 0, 0)');
    await expect(catalog.toolSelect('Viewport')).toBeDisabled();
    await expect(catalog.tool('Toggle addons panel')).toBeDisabled();
    await catalog.pickTool('Vision filter', 'Deuteranopia');
    await expect(catalog.docsRoot().locator('.sbdocs-preview').first()).toHaveCSS(
      'filter',
      /deuteranopia/u,
    );
    await expect(catalog.page.getByRole('region', { name: 'Addons' })).toBeHidden();
  });

  test('should provide a source snippet in the Code panel', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--danger');
    await catalog.viewAddonPanel('Code');
    await expect(catalog.panelContent().locator('pre code')).toContainText('Delete');
  });

  test('should show the original source of a story with its own render', async ({ catalog }) => {
    // The source comes with the story file's module (as in Storybook), not with index.json.
    await catalog.open('react', 'path=/story/components-button--all-variants');
    await catalog.viewAddonPanel('Code');
    await expect(catalog.panelContent().locator('pre code')).toContainText('variant="ghost"');
    const index = await catalog.page.request.get(new URL('index.json', catalog.page.url()).href);
    expect(await index.text()).not.toContain('"source"');
  });
});
