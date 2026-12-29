/** サイドバーの行の終わりに並ぶもの（変更の印、⋯ のボタン、試験を開く矢印）が、重ならないか。 */
import { devices, type Locator } from '@playwright/test';

import { expect, test, type CatalogPage } from './fixtures';
import { part } from './part';
import { urlOf } from './servers';

const STORY = 'web-components-counterbutton--big-steps';

async function edges(place: Locator): Promise<{ left: number; right: number }> {
  const box = await place.boundingBox();
  if (box === null) throw new Error('not on the screen');
  return { left: box.x, right: box.x + box.width };
}

/** The row of a story that is new and has tests, on the dev server. */
async function newStoryWithTests(catalog: CatalogPage): Promise<Locator> {
  const { page } = catalog;
  await page.route('**/__soroe/changes', (route) =>
    route.fulfill({ json: { [STORY]: 'status-value:new' } }),
  );
  await page.goto(`${urlOf('vanilla', 'dev')}/?path=/story/${STORY}`);
  await expect(catalog.previewRoot()).toBeVisible();
  return catalog.sidebarItem(STORY).locator('xpath=..');
}

/** From left to right: the name, the ⋯ button, the mark and the arrow, none over another. */
async function expectSideBySide(row: Locator): Promise<void> {
  const name = await edges(row.locator(part('node-label')));
  const menu = await edges(row.getByRole('button', { name: 'Open context menu' }));
  const mark = await edges(row.locator('[data-status="new"]'));
  const arrow = await edges(row.getByRole('button', { name: 'Expand tests' }));
  expect(name.right).toBeLessThanOrEqual(mark.left);
  expect(menu.right).toBeLessThanOrEqual(mark.left);
  expect(mark.right).toBeLessThanOrEqual(arrow.left);
}

test.describe('marks of a sidebar row', () => {
  test.skip(({ mode }) => mode === 'build', 'the row menu is only on the dev server');

  test('should be side by side for a new story with tests', async ({ catalog }) => {
    const row = await newStoryWithTests(catalog);
    await row.hover();
    await expectSideBySide(row);
  });
});

test.describe('marks of a sidebar row on a phone', () => {
  const { viewport, userAgent, hasTouch, isMobile } = devices['iPhone 13'];
  test.use({ viewport, userAgent, hasTouch, isMobile });
  test.skip(({ mode }) => mode === 'build', 'the row menu is only on the dev server');

  test('should be side by side, and leave the ⋯ button free of the name', async ({ catalog }) => {
    const row = await newStoryWithTests(catalog);
    await catalog.page.getByRole('button', { name: /Show sidebar$/u }).tap();
    await expect(row).toBeVisible();
    await expectSideBySide(row);
    const name = await edges(row.locator(part('node-label')));
    const menu = await edges(row.getByRole('button', { name: 'Open context menu' }));
    expect(name.right).toBeLessThanOrEqual(menu.left);
  });
});
