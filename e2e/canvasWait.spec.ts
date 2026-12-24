/** 待っている間と、届かなかったときに、キャンバスの上に出るもの。 */
import { expect, test } from './fixtures';
import { part } from './part';

// 'vanilla' has no service worker: MSW's (in 'react') fetches the files itself, past the routes below
const TIP = 'html-tip--default';

test.describe('waiting for the canvas', () => {
  test.skip(({ mode }) => mode === 'dev', 'the names of the files are those of a build');

  test('says that the canvas could not start, and loads it when asked again', async ({
    catalog,
    page,
  }) => {
    const script = /\/assets\/iframe-\w+\.js$/u;
    await page.route(script, (route) => route.abort());
    await page.goto(`${catalog.url('vanilla')}/?path=/story/${TIP}`);
    await expect(page.getByText('The page that shows the stories could not start.')).toBeVisible();
    await page.unroute(script);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(catalog.previewRoot().getByText('Click to change this text.')).toBeVisible();
    await expect(page.locator(part('canvas-sign'))).toBeEmpty();
  });

  test('names a story that takes a while, over the one before', async ({ catalog, page }) => {
    await catalog.open('vanilla', 'path=/story/html-alert--error');
    const release = Promise.withResolvers<undefined>();
    await page.route(/\/assets\/Tip\.stories-\w+\.js$/u, async (route) => {
      await release.promise;
      await route.continue();
    });
    await page.getByRole('searchbox').fill('tip');
    await catalog.sidebarItem(TIP).click();
    const sign = page.locator(part('canvas-sign'));
    await expect(sign).toHaveText('Loading “Tip / Default”…');
    await expect(catalog.previewRoot().getByRole('alert')).toBeVisible();
    release.resolve(undefined);
    await expect(catalog.previewRoot().getByText('Click to change this text.')).toBeVisible();
    await expect(sign).toBeEmpty();
  });
});
