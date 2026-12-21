/** manager の画面（サイドバー・検索・ナビゲーション・レイアウトの切り替え・キーボード操作）。 */
import { expect, test } from './fixtures';

test.describe('manager', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react');
  });

  test.describe('sidebar', () => {
    test('opens the first story when no path is given', async ({ catalog }) => {
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--primary/u);
      await expect(catalog.sidebarItem('components-button--primary')).toHaveClass(/is-selected/u);
      await expect(catalog.previewRoot().getByRole('button', { name: 'Button' })).toBeVisible();
    });

    test('navigates to a story and updates the URL', async ({ catalog }) => {
      await catalog.navigateToStory('components-button--danger');
      await expect(catalog.previewRoot().getByRole('button', { name: 'Delete' })).toBeVisible();
      await expect(catalog.sidebarItem('components-button--danger')).toHaveClass(/is-selected/u);
      await expect(catalog.sidebarItem('components-button--primary')).not.toHaveClass(
        /is-selected/u,
      );
    });

    test('orders entries by storySort', async ({ catalog }) => {
      const top = catalog.page.locator('.wc-tree > li > .wc-node > span:last-child');
      await expect(top).toHaveText(['Introduction', 'Components', 'Guides', 'Patterns']);
      const components = catalog.page.locator(
        '.wc-tree > li:nth-child(2) > ul > li > .wc-node > span:last-child',
      );
      await expect(components.first()).toHaveText('Button');
    });

    test('collapses and expands a component', async ({ catalog }) => {
      const badge = catalog.page.getByRole('treeitem').filter({
        has: catalog.page.locator(':scope > .wc-node', { hasText: /^Badge$/u }),
      });
      const toggle = badge.locator(':scope > .wc-node');
      await expect(badge).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      await expect(badge).toHaveAttribute('aria-expanded', 'true');
      await expect(catalog.sidebarItem('components-badge--info')).toBeVisible();
      await toggle.click();
      await expect(catalog.sidebarItem('components-badge--info')).toBeHidden();
    });

    test('filters stories by search', async ({ catalog }) => {
      await catalog.search().fill('textfield typing');
      await expect(catalog.sidebarItem('components-forms-textfield--typing')).toBeVisible();
      await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
      await catalog.search().fill('');
      await expect(catalog.sidebarItem('components-button--primary')).toBeVisible();
    });

    test('shows an empty state when nothing matches', async ({ catalog }) => {
      await catalog.search().fill('no-such-story-xyz');
      await expect(catalog.page.locator('.wc-sidebar a[data-id]')).toHaveCount(0);
    });

    test('opens the first match with Enter and clears with Escape', async ({ catalog }) => {
      await catalog.search().fill('login invalid');
      await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
      await catalog.search().press('Enter');
      await expect(catalog.page).toHaveURL(/path=\/story\/patterns-loginform--invalid-submit/u);
      await catalog.search().fill('login');
      await catalog.search().press('Escape');
      await expect(catalog.search()).toHaveValue('');
      // 絞り込みが外れて、検索に当たらなかった兄弟のストーリーも戻る
      await expect(catalog.sidebarItem('patterns-loginform--empty')).toBeVisible();
    });

    test('moves between stories with "J" / "K" and Alt+arrows', async ({ catalog }) => {
      const body = catalog.page.locator('body');
      await body.press('j');
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--secondary/u);
      await body.press('Alt+ArrowDown');
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--danger/u);
      await body.press('k');
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--secondary/u);
      await expect(catalog.previewRoot().getByRole('button')).toHaveClass(/acme-btn--secondary/u);
    });

    test('goes back to the previous story with the browser history', async ({ catalog }) => {
      await catalog.navigateToStory('components-badge--success');
      await catalog.page.goBack();
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--primary/u);
      await expect(catalog.sidebarItem('components-button--primary')).toHaveClass(/is-selected/u);
      await expect(catalog.previewRoot().getByRole('button', { name: 'Button' })).toBeVisible();
    });

    test('focuses the search with "/"', async ({ catalog }) => {
      await catalog.page.locator('body').press('/');
      await expect(catalog.search()).toBeFocused();
    });
  });

  test.describe('layout', () => {
    test('toggles the sidebar from the toolbar and with "S"', async ({ catalog }) => {
      const sidebar = catalog.page.locator('.wc-sidebar');
      await catalog.tool('Toggle sidebar [S]').click();
      await expect(sidebar).toBeHidden();
      await catalog.page.locator('body').press('s');
      await expect(sidebar).toBeVisible();
    });

    test('toggles the addons panel from the toolbar and with "A"', async ({ catalog }) => {
      const panel = catalog.page.getByRole('region', { name: 'Addons' });
      await catalog.tool('Toggle addons panel [A]').click();
      await expect(panel).toBeHidden();
      await catalog.page.locator('body').press('a');
      await expect(panel).toBeVisible();
    });

    test('toggles fullscreen with "F"', async ({ catalog }) => {
      await catalog.page.locator('body').press('f');
      await expect(catalog.page.locator('.wc-sidebar')).toBeHidden();
      await expect(catalog.page.getByRole('region', { name: 'Addons' })).toBeHidden();
      await catalog.page.locator('body').press('f');
      await expect(catalog.page.locator('.wc-sidebar')).toBeVisible();
    });

    test('switches the manager theme', async ({ catalog }) => {
      const html = catalog.page.locator('html');
      const before = await html.getAttribute('data-theme');
      await catalog.tool('Toggle theme').click();
      await expect(html).not.toHaveAttribute('data-theme', before ?? '');
    });

    test('keeps the layout after a reload', async ({ catalog }) => {
      await catalog.tool('Toggle addons panel [A]').click();
      await catalog.page.reload();
      await catalog.waitUntilLoaded();
      await expect(catalog.page.getByRole('region', { name: 'Addons' })).toBeHidden();
    });

    test('opens the canvas in a new tab', async ({ catalog }) => {
      const popup = catalog.page.waitForEvent('popup');
      await catalog.tool('Open canvas in new tab').click();
      const tab = await popup;
      await expect(tab).toHaveURL(/iframe\.html\?id=components-button--primary&viewMode=story/u);
      await expect(tab.locator('#storybook-root').getByRole('button')).toBeVisible();
    });
  });
});
