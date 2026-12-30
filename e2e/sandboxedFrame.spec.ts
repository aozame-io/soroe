/** `allow-same-origin` の無い sandbox の iframe（保存領域・Cookie・Service Worker が使えない）に埋め込んだストーリー。 */
import type { FrameLocator, Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { urlOf } from './servers';

test.beforeEach(async ({ catalog, page }) => {
  test.skip(catalog.mode === 'dev', 'only a built catalog can be embedded this way');
  await serveToAll(page);
});

/** GitHub Pages などと同じく、どのオリジンにも渡す（`soroe preview` は知っているオリジンにだけ渡す）。 */
async function serveToAll(page: Page): Promise<void> {
  await page.route(`${urlOf('react', 'build')}/**`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'access-control-allow-origin': '*' },
    });
  });
}

async function open(page: Page, id: string): Promise<FrameLocator> {
  const src = `${urlOf('react', 'build')}/iframe.html?viewMode=story&id=${id}&embed=true`;
  await page.setContent(`<iframe sandbox="allow-scripts allow-forms" src="${src}"></iframe>`);
  return page.frameLocator('iframe');
}

test('should show a story, and keep what it saves until the frame is loaded again', async ({
  page,
}) => {
  const said: string[] = [];
  page.on('console', (message) => said.push(message.text()));
  const frame = await open(page, 'components-button--primary');
  await expect(frame.locator('#storybook-root').getByRole('button')).toBeVisible();
  const root = frame.locator('body');
  expect(
    await root.evaluate(() => {
      localStorage.setItem('theme', 'dark');
      // oxlint-disable-next-line unicorn/no-document-cookie -- 書いても例外にならないことを見る
      document.cookie = 'a=1';
      return [localStorage.getItem('theme'), sessionStorage.length, document.cookie];
    }),
  ).toEqual(['dark', 0, '']);
  expect(said.filter((text) => text.includes('gives this page no storage'))).toHaveLength(1);
});

test('should answer requests from the handlers, and send none of them out', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/')) sent.push(request.url());
  });
  const loaded = await open(page, 'patterns-profilecard--default');
  await expect(loaded.getByRole('heading', { name: 'Aoki Sato' })).toBeVisible();
  const failed = await open(page, 'patterns-profilecard--server-error');
  await expect(failed.getByText('Request failed: 500')).toBeVisible();
  expect(sent).toEqual([]);
});
