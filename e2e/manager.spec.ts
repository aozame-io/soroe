/** manager の画面（サイドバー・検索・ナビゲーション・レイアウトの切り替え・キーボード操作）。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('manager', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test.describe('sidebar', () => {
    test('opens the first entry, a docs page included, when no path is given', async ({
      catalog,
    }) => {
      await catalog.open('react');
      await expect(catalog.page).toHaveURL(/path=\/docs\/introduction--welcome/u);
      await expect(catalog.sidebarItem('introduction--welcome')).toHaveClass(/is-selected/u);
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
      const top = catalog.page.locator(
        `[role="treeitem"][aria-level="1"] > ${part('row')} > ${part('node')} > span:last-child`,
      );
      // `*` keeps the file order (method "configure"): Patterns (src/) before Guides (docs/)
      await expect(top).toHaveText(['Introduction', 'Components', 'Patterns', 'Guides']);
      const components = catalog.page.locator(
        `[role="treeitem"][aria-level="2"] > ${part('row')} > ${part('node')} > span:last-child`,
      );
      await expect(components.first()).toHaveText('Button');
    });

    test('collapses and expands a component', async ({ catalog }) => {
      const badge = catalog.page.getByRole('treeitem').filter({
        has: catalog.page.locator(`:scope > ${part('row')} > ${part('node')}`, {
          hasText: /^Badge$/u,
        }),
      });
      const toggle = badge.locator(`:scope > ${part('row')} > ${part('node')}`);
      await expect(badge).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      await expect(badge).toHaveAttribute('aria-expanded', 'true');
      await expect(catalog.sidebarItem('components-badge--info')).toBeVisible();
      await toggle.click();
      await expect(catalog.sidebarItem('components-badge--info')).toBeHidden();
    });

    test('collapses the component that holds the selected story', async ({ catalog }) => {
      const button = catalog.page.getByRole('treeitem').filter({
        has: catalog.page.locator(`:scope > ${part('row')} > ${part('node')}`, {
          hasText: /^Button$/u,
        }),
      });
      await button.locator(`:scope > ${part('row')} > ${part('node')}`).click();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
      await expect(catalog.previewRoot().getByRole('button', { name: 'Button' })).toBeVisible();
    });

    test('filters the sidebar by the names of components only', async ({ catalog }) => {
      await catalog.filter().fill('forms/textfield');
      await expect(catalog.sidebarItem('components-forms-textfield--typing')).toBeVisible();
      await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
      // ストーリーの名前では絞り込まない。検索の窓へ、打った語を渡せる
      await catalog.filter().fill('typing');
      await expect(catalog.page.locator(`${part('sidebar')} a[data-id]`)).toHaveCount(0);
      await catalog.page.getByRole('button', { name: 'Search everything' }).click();
      await expect(catalog.search()).toHaveValue('typing');
      await expect(catalog.found(/^Typing/u).first()).toBeVisible();
      await catalog.search().press('Escape');
      await expect(catalog.search()).toBeHidden();
      await catalog.filter().press('Escape');
      await expect(catalog.filter()).toHaveValue('');
      await expect(catalog.sidebarItem('components-button--primary')).toBeVisible();
    });

    test('opens the first story left with Enter, and clears the filter with its button', async ({
      catalog,
    }) => {
      const clear = catalog.page.getByRole('button', { name: 'Clear filter' });
      await expect(clear).toBeHidden();
      await catalog.filter().fill('loginform');
      await expect(catalog.sidebarItem('components-button--primary')).toBeHidden();
      await catalog.filter().press('Enter');
      await expect(catalog.page).toHaveURL(/path=\/story\/patterns-loginform--/u);
      await clear.click();
      await expect(catalog.filter()).toHaveValue('');
      await expect(catalog.filter()).toBeFocused();
      await expect(catalog.sidebarItem('components-button--primary')).toBeVisible();
      await expect(clear).toBeHidden();
    });

    test('lists what was opened recently before anything is typed', async ({ catalog }) => {
      // 開いた順は、Button（beforeEach）、LoginForm、Button
      await catalog.open('react', 'path=/story/patterns-loginform--empty');
      await catalog.sidebarItem('components-button--primary').click();
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--primary/u);
      await catalog.page.getByRole('button', { name: 'Search', exact: true }).click();
      const recent = catalog.page.getByRole('group', { name: 'Recently opened' });
      // 新しい順。ストーリーはコンポーネントの 1 行になる
      await expect(recent.getByRole('option').first()).toContainText('Button');
      // 選ばれているのは、いま見ているものの 1 つ前
      await expect(recent.getByRole('option', { selected: true })).toContainText('LoginForm');
      await catalog.search().press('Enter');
      await expect(catalog.page).toHaveURL(/path=\/story\/patterns-loginform--empty/u);
      // ごみ箱のボタンで、いま開いているものだけが残る
      await catalog.openSearch();
      await catalog.page.getByRole('button', { name: 'Clear recently opened items' }).click();
      await expect(recent.getByRole('option')).toHaveCount(1);
    });

    test('opens again with a key pressed right after it closed', async ({ catalog }) => {
      await catalog.openSearch();
      // 閉じた窓は、close イベントが届くまでページに残る。その間に押す
      await catalog.page.evaluate(() => {
        document.querySelector<HTMLDialogElement>('#soroe-search')?.close();
        const key = { key: 'k', code: 'KeyK', ctrlKey: true, bubbles: true };
        document.body.dispatchEvent(new KeyboardEvent('keydown', key));
      });
      await expect(catalog.search()).toBeFocused();
    });

    test('finds names and text of docs pages in one window, by the keyboard alone', async ({
      catalog,
    }) => {
      const { page } = catalog;
      await catalog.openSearch();
      await catalog.search().fill('危ない');
      const result = catalog.found('使い分け');
      await expect(result).toContainText('危ないことをするボタンは');
      // 横に、そのページが実物で出て、語に印が付く
      const beside = page.frameLocator('#soroe-search iframe');
      await expect(beside.getByText('危ないことをするボタンは')).toBeInViewport();
      const at = await result.getAttribute('id');
      await expect(async () => {
        await catalog.search().press('ArrowDown');
        await expect(catalog.search()).toHaveAttribute('aria-activedescendant', at ?? '', {
          timeout: 100,
        });
      }).toPass();
      await catalog.search().press('Enter');
      await expect(catalog.search()).toBeHidden();
      await expect(page).toHaveURL(/path=\/docs\/components-button--docs/u);
      const text = catalog.preview().getByText('危ないことをするボタンは');
      await expect(text).toBeInViewport();
      const marked = (): Promise<number | undefined> =>
        text.evaluate(() => CSS.highlights.get('soroe-search')?.size);
      await expect.poll(marked).toBe(1);
      // 続きから見られる
      await catalog.openSearch();
      await expect(catalog.search()).toHaveValue('危ない');
      await catalog.search().fill('login invalid');
      await expect(catalog.found().first()).toContainText('Invalid Submit');
      await catalog.search().press('Enter');
      await expect(page).toHaveURL(/path=\/story\/patterns-loginform--invalid-submit/u);
    });

    test('says when nothing is found', async ({ catalog }) => {
      await catalog.openSearch();
      await catalog.search().fill('no-such-story-xyz');
      await expect(catalog.page.locator('#soroe-search [role="status"]')).toHaveText(
        'Nothing found.',
      );
      await expect(catalog.found()).toHaveCount(0);
    });

    test('moves between stories and components with Alt+arrows', async ({ catalog }) => {
      const body = catalog.page.locator('body');
      await body.press('Alt+ArrowRight');
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--secondary/u);
      await expect(catalog.previewRoot().getByRole('button')).toHaveClass(/acme-btn--secondary/u);
      await body.press('Alt+ArrowLeft');
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--primary/u);
      await body.press('Alt+ArrowDown');
      await expect(catalog.page).toHaveURL(/path=\/(story|docs)\/components-badge--/u);
    });

    test('goes back to the previous story with the browser history', async ({ catalog }) => {
      await catalog.navigateToStory('components-badge--success');
      await catalog.page.goBack();
      await expect(catalog.page).toHaveURL(/path=\/story\/components-button--primary/u);
      await expect(catalog.sidebarItem('components-button--primary')).toHaveClass(/is-selected/u);
      await expect(catalog.previewRoot().getByRole('button', { name: 'Button' })).toBeVisible();
    });

    // The press is an event of the canvas's document, which the manager does not see
    test('closes the settings menu when the canvas is pressed', async ({ catalog }) => {
      const menu = catalog.page.getByRole('menu', { name: 'Settings' });
      await catalog.settingsButton().click();
      await expect(menu).toBeVisible();
      await catalog.iframe().click();
      await expect(menu).toBeHidden();
    });

    test('closes the tag filter when the canvas is pressed', async ({ catalog }) => {
      const button = catalog.page.getByRole('button', { name: 'Tag filters' });
      await button.click();
      await expect(button).toHaveAttribute('aria-expanded', 'true');
      await catalog.iframe().click();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
    });
  });

  test.describe('layout', () => {
    test('toggles the sidebar from the toolbar and with Alt+S', async ({ catalog }) => {
      const sidebar = catalog.page.locator(part('sidebar'));
      await catalog.useTool('Toggle sidebar');
      await expect(sidebar).toBeHidden();
      await catalog.page.locator('body').press('Alt+s');
      await expect(sidebar).toBeVisible();
    });

    test('toggles the addons panel from the toolbar and with Alt+A', async ({ catalog }) => {
      const panel = catalog.page.getByRole('region', { name: 'Addons' });
      await catalog.useTool('Toggle addons panel');
      await expect(panel).toBeHidden();
      await catalog.page.locator('body').press('Alt+a');
      await expect(panel).toBeVisible();
    });

    test('moves the addon panel to the right and back with its button', async ({ catalog }) => {
      const { page } = catalog;
      const panel = page.locator(part('panel'));
      const canvas = page.locator(part('canvas-area'));
      await page.getByRole('button', { name: /^Move addon panel to right/u }).click();
      const back = page.getByRole('button', { name: /^Move addon panel to bottom/u });
      await expect(back).toBeFocused();
      const [side, area] = [await panel.boundingBox(), await canvas.boundingBox()];
      expect(side?.x).toBeGreaterThanOrEqual((area?.x ?? 0) + (area?.width ?? 0));
      expect(side?.y).toBe(area?.y);

      // Controls work there, and the place is kept
      await catalog.controlRow('label').getByRole('textbox').fill('Side');
      await expect(catalog.previewRoot().getByRole('button')).toHaveText('Side');
      await page.reload();
      await catalog.waitUntilLoaded();
      await expect(page.locator('#app')).toHaveClass(/panel-right/u);

      // a narrow window has no room beside the canvas: the panel goes below it
      await page.setViewportSize({ width: 600, height: 800 });
      await expect(panel).toBeVisible();
      await expect(back).toBeHidden();
      const [below, above] = [await panel.boundingBox(), await canvas.boundingBox()];
      expect(below?.y).toBeGreaterThanOrEqual((above?.y ?? 0) + (above?.height ?? 0));
      await page.setViewportSize({ width: 1280, height: 720 });

      await back.click();
      await expect(page.locator('#app')).not.toHaveClass(/panel-right/u);
      await page.getByRole('button', { name: /^Hide addon panel/u }).click();
      await expect(panel).toBeHidden();
      await expect(catalog.tool('Toggle addons panel')).toBeFocused();
    });

    test('toggles fullscreen with Alt+F', async ({ catalog }) => {
      await catalog.page.locator('body').press('Alt+f');
      await expect(catalog.page.locator(part('sidebar'))).toBeHidden();
      await expect(catalog.page.getByRole('region', { name: 'Addons' })).toBeHidden();
      await catalog.page.locator('body').press('Alt+f');
      await expect(catalog.page.locator(part('sidebar'))).toBeVisible();
    });

    test('follows the system color scheme', async ({ catalog }) => {
      const html = catalog.page.locator('html');
      await catalog.page.emulateMedia({ colorScheme: 'dark' });
      await expect(html).toHaveAttribute('data-soroe-theme', 'dark');
      await catalog.page.emulateMedia({ colorScheme: 'light' });
      await expect(html).toHaveAttribute('data-soroe-theme', 'light');
    });

    test('keeps the layout after a reload', async ({ catalog }) => {
      await catalog.useTool('Toggle addons panel');
      await catalog.page.reload();
      await catalog.waitUntilLoaded();
      await expect(catalog.page.getByRole('region', { name: 'Addons' })).toBeHidden();
    });

    test('opens the canvas in a new tab', async ({ catalog }) => {
      const popup = catalog.page.waitForEvent('popup');
      await catalog.useTool('Open canvas in new tab');
      const tab = await popup;
      await expect(tab).toHaveURL(/iframe\.html\?id=components-button--primary&viewMode=story/u);
      await expect(tab.locator('#storybook-root').getByRole('button')).toBeVisible();
    });
  });
});
