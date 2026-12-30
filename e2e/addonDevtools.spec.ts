/** devtools アドオン（要素の検査・表示環境の切り替え・Console）。ブラウザの CSS と matchMedia が本当に変わるかを見る。 */
import { expect, test } from './fixtures';

test.describe('addon-devtools', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--secondary');
  });

  test('should show the styles of the hovered element', async ({ catalog }) => {
    await catalog.useTool('Inspect on hover');
    await catalog.previewRoot().getByRole('button').hover();
    const label = catalog.preview().locator('[data-soroe-inspect]');
    await expect(label).toContainText('button.acme-btn');
    await expect(label).toContainText('✓ AAA');
    await expect(label).toContainText('--acme-surface');
  });

  test('should emulate media features, and keep them in the URL', async ({ catalog }) => {
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveCSS('border-top-color', 'rgb(227, 230, 234)');
    const menu = catalog.toolbar().locator('details', { hasText: 'Reduced motion' });
    await menu.locator('summary').click();
    await menu.getByLabel('More contrast').check();
    await expect(button).toHaveCSS('border-top-color', 'rgb(29, 35, 48)');
    // The menu is still open for the next choice
    await menu.getByLabel('Color scheme').selectOption('Dark');
    await expect(catalog.page).toHaveURL(/rendering\.colorScheme:dark;rendering\.contrast:more/u);
    const isDark = (): Promise<boolean> =>
      catalog.previewBody().evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches);
    expect(await isDark()).toBe(true);

    await catalog.page.reload();
    await catalog.waitUntilLoaded();
    await expect(button).toHaveCSS('border-top-color', 'rgb(29, 35, 48)');
    expect(await isDark()).toBe(true);
  });

  test('should open the menu, also when the toolbar is drawn anew during the press', async ({
    catalog,
  }) => {
    const menu = catalog.toolbar().locator('details', { hasText: 'Reduced motion' });
    await menu.locator('summary').hover();
    await catalog.page.mouse.down();
    // Another tool is switched on meanwhile, as a story that was saved or a late size would draw it
    await catalog.tool('Inspect on hover').dispatchEvent('click');
    await expect(catalog.tool('Inspect on hover')).toHaveAttribute('aria-pressed', 'true');
    await catalog.page.mouse.up();
    // The new node comes right after the click: what counts is the menu that stays
    await catalog.page.waitForTimeout(100);
    await expect(menu.getByLabel('Text size')).toBeVisible();
    await menu.getByLabel('More contrast').check();
    await expect(catalog.page).toHaveURL(/rendering\.contrast:more/u);
  });

  test('should show larger text as the browser itself does', async ({ catalog, browserName }) => {
    test.skip(browserName !== 'chromium', 'only Chromium lets a test set its font size (CDP)');
    // 書き方ごとに 1 つずつ。本物の設定（CDP）と、アドオンの再現とで、同じ大きさになるかを比べる
    const sizes = (): Promise<string[]> =>
      catalog.previewBody().evaluate((body) => {
        const doc = body.ownerDocument;
        if (doc.querySelector('#sizes') === null) {
          const style = doc.createElement('style');
          style.textContent = `:root { --half: 50%; font-size: 62.5% }
            #sizes .rem { font-size: 1.6rem } #sizes .px { font-size: 14px }
            #sizes .word { font-size: x-large } #sizes .mix { font-size: clamp(12px, 2rem, 40px) }
            #sizes .wide { font-size: 1px } @media (min-width: 45em) { #sizes .wide { font-size: 2px } }`;
          doc.head.append(style);
          body.insertAdjacentHTML(
            'beforeend',
            '<div id="sizes"><i class="rem"></i><i class="px"></i><i class="word"></i><i class="mix"></i><i class="wide"></i><button></button></div>',
          );
        }
        return [doc.documentElement, ...doc.querySelectorAll('#sizes *')].map(
          (el) =>
            `${el.className || el.tagName} ${Number.parseFloat(getComputedStyle(el).fontSize).toFixed(1)}`,
        );
      });
    const usual = await sizes();
    const cdp = await catalog.page.context().newCDPSession(catalog.page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 24 } });
    await expect.poll(sizes).not.toEqual(usual);
    const real = await sizes();
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 16 } });
    await expect.poll(sizes).toEqual(usual);

    const menu = catalog.toolbar().locator('details', { hasText: 'Reduced motion' });
    await menu.locator('summary').click();
    await menu.getByLabel('Text size').selectOption({ label: '150% (24px)' });
    await expect(catalog.page).toHaveURL(/rendering\.textScale:1\.5/u);
    await expect.poll(sizes).toEqual(real);
    await menu.getByLabel('Text size').selectOption({ label: '100%' });
    await expect.poll(sizes).toEqual(usual);
  });

  test('should enlarge all text, and zoom a device without widening its page', async ({
    catalog,
  }) => {
    const button = catalog.previewRoot().getByRole('button');
    await expect(button).toHaveCSS('font-size', '14px');
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    const menu = catalog.toolbar().locator('details', { hasText: 'Reduced motion' });
    await menu.locator('summary').click();
    await menu.getByLabel('Text size').selectOption({ label: '200%' });
    await expect(button).toHaveCSS('font-size', '28px');
    const width = (): Promise<number> => catalog.previewBody().evaluate(() => innerWidth);
    expect(await width()).toBe(402);
    const before = await catalog.iframe().boundingBox();
    await menu.getByLabel('Browser zoom').selectOption({ label: '200%' });
    await expect.poll(width).toBe(201);
    // On screen the device is as large as before
    const box = await catalog.iframe().boundingBox();
    expect(box?.width).toBeCloseTo(before?.width ?? 0, 0);
    // Two browsers offer 200%; the row shows it all the same
    await expect(menu.getByLabel('Browser zoom')).toHaveValue('2');
    await expect(menu.getByLabel('Text size')).toHaveValue('{"textZoom":2}');
  });

  test('should list console messages of the story', async ({ catalog }) => {
    await catalog.viewAddonPanel('Console');
    await expect(catalog.panelContent()).toContainText('What the story writes to the console');
    await catalog.previewBody().evaluate(() => {
      console.warn('careful %s', 'now');
    });
    await expect(catalog.panelContent()).toContainText('careful now');
    await catalog.navigateToStory('components-button--danger');
    await expect(catalog.panelContent()).not.toContainText('careful now');
  });
});
