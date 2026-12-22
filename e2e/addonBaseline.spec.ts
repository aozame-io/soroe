/** Baseline パネル: 開いたときだけ調べ、基準に届かない機能・対策済みの機能・JavaScript を分けて出し、場所を示す。 */
import { expect, test } from './fixtures';

const TIP = 'path=/story/html-tip--default';

test.describe('addon-baseline', () => {
  test('should sort the features into below the target, covered and JavaScript', async ({
    catalog,
  }) => {
    await catalog.open('vanilla', TIP);
    await catalog.viewAddonPanel('Baseline');
    const panel = catalog.panelContent();
    const list = (title: string) =>
      panel.locator('section').filter({ has: catalog.page.getByRole('heading', { name: title }) });
    await expect(list('HTML and CSS below the target')).toContainText('text-wrap: pretty');
    await expect(list('covered')).toContainText('corner-shape: squircle');
    await expect(list('covered')).toContainText('height: stretch');
    await expect(list('JavaScript')).toContainText('src/swap.ts');
    // この要素には当たらないルール（.is-wide）の機能は出さない
    await expect(panel).not.toContainText('field-sizing');
  });

  test('should outline the elements of a feature', async ({ catalog }) => {
    await catalog.open('vanilla', TIP);
    await catalog.viewAddonPanel('Baseline');
    const button = catalog
      .panelContent()
      .getByRole('button', { name: 'Show on the canvas: text-wrap: pretty' });
    const boxes = catalog.preview().locator('#storybook-highlights-root > div[data-highlight-id]');
    await button.click();
    await expect(boxes).toHaveCount(1);
    await button.click();
    await expect(boxes).toHaveCount(0);
  });

  test('should check the next story, and load nothing while the panel is closed', async ({
    catalog,
  }) => {
    const loaded: string[] = [];
    catalog.page.on('request', (r) => {
      if (r.url().endsWith('/manifests/baseline.json')) loaded.push(r.url());
    });
    await catalog.open('vanilla', TIP);
    await catalog.viewAddonPanel('Controls');
    await catalog.page.waitForLoadState('networkidle');
    expect(loaded).toEqual([]);
    await catalog.viewAddonPanel('Baseline');
    await expect(catalog.panelContent()).toContainText('text-wrap: pretty');
    await catalog.navigateToStory('html-tip--plain');
    await expect(catalog.panelContent()).toContainText('meets the target');
  });
});
