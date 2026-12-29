/** 意味で探すアドオン: 言葉が違っても見つかる、探すまで何も取りにいかない、取れなくても言葉の検索は残る。 */
import { expect, test } from './fixtures';

const CARD = 'path=/story/parts-card--plain';
/** モデルを取って読むので、最初の答えだけ時間がかかる。 */
const FIRST_ANSWER = { timeout: 20_000 };

test.describe('addon-semantic-search', () => {
  test('should find by meaning, and download nothing before the first search', async ({
    catalog,
  }) => {
    const loaded: string[] = [];
    catalog.page.context().on('request', (r) => {
      if (r.url().includes('/soroe-search/')) loaded.push(r.url());
    });
    await catalog.open('addons', CARD);
    await catalog.openSearch();
    expect(loaded).toEqual([]);

    await catalog.search().fill('how it looks on a tablet');
    const near = catalog.page.getByRole('group', { name: 'Near in meaning' });
    await expect(near.getByRole('option').first()).toBeVisible(FIRST_ANSWER);
    // None of these words are in the catalog: today's search has nothing to show
    await expect(catalog.page.getByRole('group', { name: 'In names' })).toHaveCount(0);
    expect(loaded).not.toEqual([]);

    // The first of them is chosen, as in any other list
    const href = await near.getByRole('option').first().getAttribute('href');
    await catalog.search().press('Enter');
    await expect(catalog.search()).toBeHidden();
    await expect(catalog.page).toHaveURL(new RegExp(RegExp.escape(href ?? 'no href'), 'u'));
  });

  test('should keep the search by words when the files do not come', async ({ catalog }) => {
    await catalog.page.context().route('**/soroe-search/**', (route) => route.abort());
    await catalog.open('addons', CARD);
    await catalog.openSearch();
    await catalog.search().fill('card');
    await expect(catalog.found().first()).toContainText('Card');
    await expect(catalog.page.getByText('Near in meaning')).toHaveCount(0);
  });
});
