/**
 * 同梱アドオンが、ツールバーやパネルからストーリーの中まで通して動くか。1 つにつき、使う人がする操作を 1 回ずつ。
 * 細かい分岐は tests/ の単体テストが見る。measure・devtools・a11y には別の spec がある。
 */
import type { Locator } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

const PLAIN = 'path=/story/parts-card--plain';
const card = (catalog: CatalogPage): Locator => catalog.previewRoot().locator('.card');
const pseudoMenu = (catalog: CatalogPage): Locator =>
  catalog.toolbar().locator('details', { hasText: ':hover' });
const SEA = 'rgb(0, 60, 120)';
const FOREST = 'rgb(0, 90, 40)';

test.describe('addon-themes', () => {
  test('should switch the theme, except where a story sets its own', async ({ catalog }) => {
    await catalog.open('addons', PLAIN);
    await expect(card(catalog)).toHaveCSS('color', SEA);
    await catalog.pickTool('Theme', 'forest');
    await expect(card(catalog)).toHaveCSS('color', FOREST);
    await catalog.pickTool('Theme', 'sea');
    await catalog.navigateToStory('parts-card--fixed-theme');
    await expect(card(catalog)).toHaveCSS('color', FOREST);
    await expect(catalog.tool('Theme (fixed by the story: forest)')).toBeDisabled();
  });

  test('should switch every story of a docs page', async ({ catalog }) => {
    await catalog.open('addons', 'path=/docs/parts-card--docs');
    const cards = catalog.docsRoot().locator('.card');
    await expect(cards.first()).toHaveCSS('color', SEA);
    await catalog.pickTool('Theme', 'forest');
    await expect(cards.first()).toHaveCSS('color', FOREST);
    await expect(cards.last()).toHaveCSS('color', FOREST);
  });
});

test('dark mode: should switch the catalog and the story together', async ({ catalog }) => {
  await catalog.open('addons', PLAIN);
  await catalog.tool('Change theme to dark mode').click();
  await expect(card(catalog)).toHaveCSS('background-color', 'rgb(20, 20, 30)');
  await expect(catalog.page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await catalog.tool('Change theme to light mode').click();
  await expect(card(catalog)).not.toHaveCSS('background-color', 'rgb(20, 20, 30)');
  await expect(catalog.page.locator('html')).toHaveCSS('color-scheme', 'light');
});

test('rtl: should turn the story around, and back after a story that sets it', async ({
  catalog,
}) => {
  await catalog.open('addons', PLAIN);
  await catalog.tool('Switch direction to right-to-left').click();
  await expect(card(catalog)).toHaveCSS('direction', 'rtl');
  await catalog.tool('Switch direction to left-to-right').click();
  await expect(card(catalog)).toHaveCSS('direction', 'ltr');
  await catalog.navigateToStory('parts-card--right-to-left');
  await expect(card(catalog)).toHaveCSS('direction', 'rtl');
  await catalog.navigateToStory('parts-card--plain');
  await expect(card(catalog)).toHaveCSS('direction', 'ltr');
});

test('react-i18next: should translate the story, with the direction of the language', async ({
  catalog,
}) => {
  await catalog.open('addons', PLAIN);
  const text = card(catalog).locator('p');
  await expect(text).toHaveText('Hello');
  await catalog.pickTool('Locale', 'العربية');
  await expect(text).toHaveText('مرحبا');
  const page = catalog.preview().locator('html');
  await expect(page).toHaveAttribute('dir', 'rtl');
  await expect(page).toHaveAttribute('lang', 'ar');
  await catalog.pickTool('Locale', 'English');
  await expect(page).toHaveAttribute('dir', 'ltr');
  await catalog.navigateToStory('parts-card--japanese');
  await expect(text).toHaveText('こんにちは');
  await catalog.navigateToStory('parts-card--plain');
  await expect(text).toHaveText('Hello');
});

test.describe('pseudo-states', () => {
  test('should force several states without closing the menu in between', async ({ catalog }) => {
    await catalog.open('addons', PLAIN);
    const menu = pseudoMenu(catalog);
    await menu.locator('summary').click();
    await menu.getByLabel('Hover (:hover)').check();
    await expect(card(catalog)).toHaveCSS('outline-width', '3px');
    await menu.getByLabel('Focus visible (:focus-visible)').check();
    const button = card(catalog).getByRole('button');
    await expect(button).toHaveCSS('background-color', 'rgb(255, 220, 0)');
    // The canvas is another page: a click there closes the menu
    await card(catalog).locator('p').click();
    await expect(menu).not.toHaveAttribute('open');
    await expect(card(catalog)).toHaveCSS('outline-width', '3px');
  });

  test('should follow the parameters of a story, and end with it', async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--hovered');
    await expect(card(catalog)).toHaveCSS('outline-width', '3px');
    await catalog.navigateToStory('parts-card--plain');
    await expect(card(catalog)).not.toHaveCSS('outline-style', 'solid');
  });
});

test('react-router: should log loads, navigations and actions', async ({ catalog }) => {
  await catalog.open('addons', 'path=/story/pages-user--default');
  await expect(catalog.previewRoot().getByRole('heading')).toHaveText('Ada 42');
  await catalog.viewAddonPanel('React Router');
  const events = catalog.panelContent().locator('[data-event]');
  await expect(events.first()).toBeVisible();
  await catalog.previewRoot().getByRole('link', { name: 'About' }).click();
  await expect(catalog.panelContent()).toContainText('/users/42?tab=about');
  await expect(catalog.panelContent()).not.toContainText('??');
  await catalog.previewRoot().getByRole('button', { name: 'Save' }).click();
  await expect(events.filter({ hasText: 'Action' }).first()).toBeVisible();
});

test('links: should open the story from code and from attributes', async ({ catalog }) => {
  await catalog.open('addons', 'path=/story/pages-user--default');
  await catalog.previewRoot().getByRole('button', { name: 'Open the card' }).click();
  await expect(catalog.page).toHaveURL(/parts-card--beta/u);
  await catalog.navigateToStory('pages-user--default');
  await catalog.previewRoot().getByRole('button', { name: 'Open the plain card' }).click();
  await expect(catalog.page).toHaveURL(/parts-card--plain/u);
});

test('design: should show images in their own proportions, pages and links', async ({
  catalog,
}) => {
  await catalog.open('addons', 'path=/story/parts-card--with-design');
  await catalog.viewAddonPanel('Design');
  const panel = catalog.panelContent();
  const image = panel.getByRole('img', { name: 'Drawing' });
  await expect
    .poll(() => image.evaluate((el) => [el.clientWidth, el.clientHeight]))
    .toEqual([120, 60]);
  await expect(panel.frameLocator('iframe[title="Page"]').getByText('Design page')).toBeAttached();
  await expect(panel.locator('a[href="https://example.com/ticket"]')).toBeVisible();
  await catalog.navigateToStory('parts-card--plain');
  await expect(catalog.page.getByRole('tab', { name: 'Design' })).toHaveCount(0);
});

test('design: should lay an image over the component, at the size it was exported at', async ({
  catalog,
}) => {
  await catalog.open('addons', 'path=/story/parts-card--with-design');
  await catalog.viewAddonPanel('Design');
  const panel = catalog.panelContent();
  const laid = catalog.preview().locator('[data-soroe-design]');
  await panel.getByLabel('Lay over the story').check();
  const at = await card(catalog).boundingBox();
  if (at === null) throw new Error('no card');
  await expect.poll(() => laid.boundingBox()).toEqual({ x: at.x, y: at.y, width: 120, height: 60 });
  await panel.getByLabel('Exported at').selectOption('2x');
  await panel.getByRole('spinbutton', { name: 'X' }).fill('10');
  await expect
    .poll(() => laid.boundingBox())
    .toEqual({ x: at.x + 10, y: at.y, width: 60, height: 30 });
  await panel.getByLabel('Difference').check();
  await expect(laid).toHaveCSS('mix-blend-mode', 'difference');
  // White minus the green of the drawing (#3a7), in the middle of it: not the green itself
  const shot = await catalog.page.screenshot({
    clip: { x: at.x + 40, y: at.y + 8, width: 1, height: 1 },
  });
  const color = await catalog.page.evaluate(
    async (bytes) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const context = new OffscreenCanvas(1, 1).getContext('2d');
      context?.drawImage(bitmap, 0, 0);
      return [...(context?.getImageData(0, 0, 1, 1).data ?? [])];
    },
    [...shot],
  );
  expect(color).toEqual([204, 85, 136, 255]);
  // It does not get in the way of the story, and goes with it
  await card(catalog).getByRole('button').click();
  await catalog.navigateToStory('parts-card--plain');
  await expect(laid).toHaveCount(0);
});

test('tag-badges: should mark stories in the sidebar, the toolbar and docs', async ({
  catalog,
}) => {
  await catalog.open('addons', 'path=/story/parts-card--beta');
  await expect(catalog.sidebarItem('parts-card--beta')).toContainText('Beta');
  await expect(catalog.toolbar()).toContainText('Deprecated');
  await expect(catalog.toolbar()).toContainText('1.2.0');
  await catalog.navigateToStory('guide-badges--docs');
  await expect(catalog.docsRoot()).toContainText('Draft');
  await expect(catalog.docsRoot()).toContainText('Beta');
});

test('measure and inspect: should take turns on the hovered element', async ({ catalog }) => {
  await catalog.open('addons', PLAIN);
  const boxes = catalog.preview().locator('[data-soroe-measure]');
  const styles = catalog.preview().locator('[data-soroe-inspect]');
  await catalog.tool('Inspect on hover').click();
  await card(catalog).locator('p').hover();
  await expect(styles).toContainText('font');
  await catalog.tool('Rulers and measure').click();
  await card(catalog).locator('p').hover();
  await expect(boxes).toContainText('padding');
  await expect(styles).toHaveCount(0);
  await catalog.tool('Inspect on hover').click();
  await expect(boxes).toHaveCount(0);
});

test('should work in Japanese, dark and with a story chosen by link', async ({ catalog }) => {
  await catalog.page.addInitScript(() => {
    localStorage.setItem('soroe:locale', 'ja');
  });
  await catalog.open(
    'addons',
    `${PLAIN}&globals=theme:forest;pseudo.hover:!true;addonRtl:rtl;locale:ja`,
  );
  await expect(card(catalog)).toHaveCSS('color', FOREST);
  await expect(card(catalog)).toHaveCSS('outline-width', '3px');
  await expect(card(catalog)).toHaveCSS('direction', 'rtl');
  await expect(card(catalog).locator('p')).toHaveText('こんにちは');
});

test('msw: should still answer after the catalog is reloaded again and again', async ({
  catalog,
}) => {
  await catalog.open('react', 'path=/story/patterns-profilecard--default');
  const name = catalog.previewRoot().getByRole('heading', { name: 'Aoki Sato' });
  await expect(name).toBeVisible();
  // The page before has its worker unregister itself while this one starts: a race, lost in about half
  // oxlint-disable-next-line no-restricted-syntax -- 同じページを続けて読み直す試験
  for (let i = 0; i < 6; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await catalog.page.reload();
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await expect(name).toBeVisible();
  }
});

test('msw: should answer in two canvases that start at once, also after a reload', async ({
  catalog,
}) => {
  const { page } = catalog;
  await catalog.open('react', 'path=/story/patterns-profilecard--default&compare=side');
  const both = [catalog.previewRoot(), page.frameLocator('iframe[title^="Before"]')].map((canvas) =>
    canvas.getByRole('heading', { name: 'Aoki Sato' }),
  );
  // They share one worker: starting it for one must not take it away from the other
  // oxlint-disable-next-line no-restricted-syntax -- 同じページを続けて読み直す試験
  for (let i = 0; i < 4; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    if (i > 0) await page.reload();
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- 1 回の読み直しごとに、両方が出るのを待つ
    for (const name of both) await expect(name).toBeVisible();
  }
});
