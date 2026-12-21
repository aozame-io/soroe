/** React 以外のレンダラー（hono/jsx・フレームワークなし/Web Components）でも同じ画面が動く。 */
import { expect, test } from './fixtures';

test.describe('framework-hono', () => {
  test('should render, take controls and log actions', async ({ catalog }) => {
    await catalog.open('hono', 'path=/story/hono-toggle--off');
    const toggle = catalog.previewRoot().getByRole('switch');
    await expect(toggle).toHaveAttribute('aria-checked', 'false');

    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('label').getByRole('textbox').fill('Dark mode');
    await expect(catalog.previewRoot()).toContainText('Dark mode');

    await catalog.viewAddonPanel('Actions');
    await catalog.previewRoot().getByRole('switch').click();
    await expect(catalog.panelContent().locator('.soroe-action-name').first()).toHaveText(
      'onToggle',
    );
  });

  test('should run the play function', async ({ catalog }) => {
    await catalog.open('hono', 'path=/story/hono-toggle--click-toggles');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent().locator('.soroe-play-status')).toHaveText('Pass');
    await expect(catalog.previewRoot().getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  test('should render an autodocs page', async ({ catalog }) => {
    await catalog.open('hono', 'path=/docs/hono-toggle--docs');
    await expect(catalog.docsRoot().getByRole('heading', { level: 1 })).toHaveText('Toggle');
    await expect(catalog.docsRoot().getByRole('switch').first()).toBeVisible();
  });
});

test.describe('framework-vanilla', () => {
  test('should render an HTML string story and update it from controls', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/story/html-alert--success');
    await expect(catalog.previewRoot().getByRole('alert')).toContainText('Saved successfully.');
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('dismissible').locator('.soroe-switch').click();
    await expect(catalog.previewRoot().getByRole('button', { name: 'Dismiss' })).toHaveCount(0);
  });

  test('should render a DOM node story', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/story/html-alert--as-dom-node');
    await expect(catalog.previewRoot()).toContainText('DOM node: Saved successfully.');
  });

  test('should show CSF Factory tests under their story and run them', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/story/web-components-counterbutton--big-steps');
    // `.extend()` が StartsAtTen の args を引き継ぐ
    await expect(catalog.previewRoot().locator('counter-button')).toContainText('10');
    const testId = 'web-components-counterbutton--big-steps:adds-ten-per-click';
    await expect(catalog.sidebarItem(testId)).toHaveCount(0);
    const row = catalog.sidebarItem('web-components-counterbutton--big-steps').locator('xpath=..');
    await row.getByRole('button', { name: 'Expand tests' }).click();
    await catalog.sidebarItem(testId).click();
    await expect(catalog.sidebarItem(testId)).toHaveClass(/is-selected/u);
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent().locator('.soroe-play-status')).toHaveText('Pass');
    await expect(catalog.previewRoot().locator('counter-button')).toContainText('20');
  });

  test('should render a web component and log its events', async ({ catalog }) => {
    await catalog.open('vanilla', 'path=/story/web-components-counterbutton--starts-at-ten');
    await catalog.viewAddonPanel('Actions');
    const counter = catalog.previewRoot().locator('counter-button');
    await expect(counter).toContainText('10');
    await counter.getByRole('button').click();
    await expect(counter).toContainText('15');
    await expect(catalog.panelContent().locator('.soroe-action-name').first()).toHaveText(
      'onChange',
    );
  });
});
