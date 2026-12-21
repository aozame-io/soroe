/**
 * HMR（dev だけ）: ストーリーのファイルを書き換えると、再読み込みなしで画面が追いつく。
 * 書き換えるのは e2e/fixtures/hmr の写し（e2e/.hmr/）なので、リポジトリのファイルは汚れない。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { expect, test } from './fixtures';

const file = resolve(import.meta.dirname, '.hmr/src/Greeting.stories.ts');

// 同じファイルを書き換えるので、この spec の中は順番に回す
test.describe.configure({ mode: 'serial' });

test.describe('hmr', () => {
  let original = '';

  test.beforeAll(async () => {
    original = await readFile(file, 'utf8');
  });

  test.afterEach(async () => {
    await writeFile(file, original);
  });

  test('should update the story when its file changes', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await expect(catalog.previewRoot()).toHaveText('Hello, world!');
    // 再読み込みされていないことを、ページに置いた印が残っているかで見る
    await catalog.page.evaluate(() => {
      document.documentElement.dataset['e2eMarker'] = 'kept';
    });

    await writeFile(file, original.replace('Hello,', 'Hi,'));
    await expect(catalog.previewRoot()).toHaveText('Hi, world!', { timeout: 10_000 });
    await expect(catalog.page.locator('html')).toHaveAttribute('data-e2e-marker', 'kept');
  });

  test('should add a new story to the sidebar', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await writeFile(
      file,
      `${original}\nexport const Friend: StoryObj<Args> = { args: { name: 'friend' } };\n`,
    );
    await expect(catalog.sidebarItem('hmr-greeting--friend')).toBeVisible({ timeout: 10_000 });
    await catalog.navigateToStory('hmr-greeting--friend');
    await expect(catalog.previewRoot()).toHaveText('Hello, friend!');
  });
});
