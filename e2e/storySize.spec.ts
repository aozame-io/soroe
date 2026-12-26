/** 別のオリジンのページに埋め込んだストーリーが、自分の大きさを伝える。 */
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';

import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { urlOf } from './servers';

/** A page that takes the size that the story asks for. */
const html = (src: string): string => `<!doctype html><script>
  const sizes = [];
  addEventListener('message', ({ data, source }) => {
    const frame = document.querySelector('iframe');
    if (source !== frame.contentWindow || data.type !== 'soroe/story-size') return;
    sizes.push(data);
    document.title = JSON.stringify(sizes);
    frame.width = data.width;
    frame.height = data.height;
  });
</script><iframe src="${src}" width="600" height="60" style="border:0"></iframe>`;

/** Opens it from a server of its own, so that it has another origin than the catalog. */
async function embed(page: Page, src: string): Promise<Server> {
  const server = createServer((_req, res) => {
    res.setHeader('content-type', 'text/html');
    res.end(html(src));
  }).listen(0);
  await once(server, 'listening');
  const address = server.address();
  await page.goto(`http://localhost:${String(typeof address === 'object' ? address?.port : '')}/`);
  return server;
}

const STORY = 'iframe.html?viewMode=story&id=components-button--primary';

test.describe('story size', () => {
  let server: Server | undefined;
  test.afterEach(() => {
    server?.closeAllConnections();
    server?.close();
  });

  test('should fit the iframe of a page of another origin', async ({ catalog, page }) => {
    server = await embed(page, `${urlOf('react', catalog.mode)}/${STORY}&embed=true`);
    const button = page.frameLocator('iframe').getByRole('button');
    await expect(button).toBeVisible();
    await expect(page.locator('iframe')).not.toHaveAttribute('width', '600');
    // All of it is in view, with no more room than the space of the layout
    const [box, frame] = [await button.boundingBox(), await page.locator('iframe').boundingBox()];
    expect((frame?.width ?? 0) - (box?.width ?? 0)).toBeLessThan(80);
    expect((frame?.height ?? 0) - (box?.height ?? 0)).toBeLessThan(80);
    const root = page.frameLocator('iframe').locator('html');
    expect(await root.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await root.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    // The size does not chase the iframe that follows it
    const told = await page.title();
    expect(told).toContain('"id":"components-button--primary"');
    await page.waitForTimeout(500);
    expect(await page.title()).toBe(told);
  });

  test('should tell nothing without embed=true', async ({ catalog, page }) => {
    server = await embed(page, `${urlOf('react', catalog.mode)}/${STORY}`);
    await expect(page.frameLocator('iframe').getByRole('button')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.title()).toBe('');
  });
});
