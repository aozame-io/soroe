/** URL の直リンクと、iframe.html（キャンバス単体）・index.json。 */
import { expect, test } from './fixtures';
import { urlOf } from './servers';

test.describe('preview-api', () => {
  test('should open a story from a direct link', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/patterns-loginform--empty');
    await expect(catalog.sidebarItem('patterns-loginform--empty')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(catalog.previewRoot().locator('form')).toBeVisible();
  });

  test('should open a docs page from a direct link', async ({ catalog }) => {
    await catalog.open('react', 'path=/docs/components-button--docs');
    await expect(catalog.sidebarItem('components-button--docs')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(catalog.docsRoot()).toBeVisible();
  });

  test('should render the canvas on its own with args and globals', async ({ catalog, page }) => {
    await page.goto(
      `${urlOf('react', catalog.mode)}/iframe.html?id=components-button--primary&viewMode=story&args=label:Standalone&globals=theme:dark`,
    );
    await expect(page.locator('#storybook-root').getByRole('button')).toHaveText('Standalone');
    await expect(page.locator('.acme-root')).toHaveAttribute('data-theme', 'dark');
  });

  test('should show an error for an unknown story', async ({ catalog, page }) => {
    await page.goto(`${urlOf('react', catalog.mode)}/iframe.html?id=no-such--story&viewMode=story`);
    await expect(page.locator('#error-display')).toBeVisible();
  });

  test('should download index.json once for the page and its preview', async ({
    catalog,
    page,
  }) => {
    test.skip(catalog.mode === 'dev', 'the index of a dev server changes, so each asks for it');
    let requests = 0;
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.endsWith('/index.json')) requests += 1;
    });
    await catalog.open('react', 'path=/story/patterns-loginform--empty');
    await expect(catalog.previewRoot().locator('form')).toBeVisible();
    expect(requests).toBe(1);
  });

  test('should serve index.json', async ({ catalog, request }) => {
    const res = await request.get(`${urlOf('react', catalog.mode)}/index.json`);
    expect(res.ok()).toBe(true);
    const index: unknown = await res.json();
    expect(index).toMatchObject({
      v: 5,
      entries: {
        'components-button--primary': {
          type: 'story',
          title: 'Components/Button',
          name: 'Primary',
        },
      },
    });
  });
});
