/** `@soroe/soroe/playwright` の gotoStory。使う人の試験と同じ形で、本物のブラウザーで確かめる。 */
import { gotoStory } from '../bin/playwright';
import { expect, test } from './fixtures';

test.describe('gotoStory', () => {
  test('should open a story by its name, with args and globals', async ({ page, catalog }) => {
    const story = await gotoStory(page, 'Components/Button/With icon', {
      url: catalog.url('react'),
      args: { label: 'Saved', size: 'large' },
      globals: { theme: 'dark' },
    });
    // 待ち直さない判定。戻ったときには描画が済んでいる
    expect(await story.getByRole('button').textContent()).toContain('Saved');
    expect(await story.locator('[data-theme]').getAttribute('data-theme')).toBe('dark');
    await story.getByRole('button').press('Enter');
    await expect(story.getByRole('button')).toBeFocused();
  });

  test('should be ready only after the play function and its mocked request', async ({
    page,
    catalog,
  }) => {
    const story = await gotoStory(page, 'patterns-profilecard--server-error', {
      url: catalog.url('react'),
    });
    expect(await story.getByRole('alert').textContent()).toBe('Request failed: 500');
  });

  test('should fail with the error of the story', async ({ page, catalog }) => {
    await expect(
      gotoStory(page, 'components-button--nope', { url: catalog.url('react') }),
    ).rejects.toThrow('components-button--nope" failed');
  });
});
