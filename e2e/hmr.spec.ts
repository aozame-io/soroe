/**
 * HMR（dev だけ）: ストーリーのファイルや、ストーリーが読む部品のファイルを書き換えると、再読み込みなしで画面が追いつく。
 * 書き換えるのは e2e/fixtures/hmr の写し（e2e/.hmr/）なので、リポジトリのファイルは汚れない。
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const file = resolve(import.meta.dirname, '.hmr/src/Greeting.stories.ts');
const component = resolve(import.meta.dirname, '.hmr/src/Greeting.ts');

/** 再読み込みされていないことを、ページに置いた印が残っているかで見る */
const mark = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.dataset['e2eMarker'] = 'kept';
  });

// 同じファイルを書き換えるので、この spec の中は順番に回す
test.describe.configure({ mode: 'serial' });

test.describe('hmr', () => {
  let original = '';
  let originalComponent = '';

  test.beforeAll(async () => {
    original = await readFile(file, 'utf8');
    originalComponent = await readFile(component, 'utf8');
  });

  test.afterEach(async () => {
    await writeFile(file, original);
    await writeFile(component, originalComponent);
  });

  test('should update the story when its file changes', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await expect(catalog.previewRoot()).toHaveText('Hello, world!');
    await mark(catalog.page);

    await writeFile(file, original.replace("name: 'world'", "name: 'there'"));
    await expect(catalog.previewRoot()).toHaveText('Hello, there!', { timeout: 10_000 });
    await expect(catalog.page.locator('html')).toHaveAttribute('data-e2e-marker', 'kept');
  });

  test('should update the story when a component it imports changes', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await expect(catalog.previewRoot()).toHaveText('Hello, world!');
    await mark(catalog.page);

    await writeFile(component, originalComponent.replace('Hello,', 'Hi,'));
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

  test('should save changed controls to the story file', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await catalog.viewAddonPanel('Controls');
    const bar = catalog.page.getByRole('group', { name: 'Save changes' });
    await expect(bar).toHaveCount(0);

    const field = catalog.controlRow('name').getByRole('textbox');
    await field.fill('there');
    await expect(catalog.previewRoot()).toHaveText('Hello, there!');
    await bar.getByRole('button', { name: 'Update story' }).click();
    await expect(
      catalog.page.getByRole('status').filter({ hasText: 'Updated story Default.' }),
    ).toHaveCount(1);
    await expect(bar).toHaveCount(0);
    await expect(field).toHaveValue('there');
    await expect(catalog.previewRoot()).toHaveText('Hello, there!');
    await expect(catalog.page).not.toHaveURL(/args=/u);
    expect(await readFile(file, 'utf8')).toBe(
      original.replace(
        'StoryObj<Args> = {}',
        "StoryObj<Args> = {\n  args: {\n    name: 'there',\n  },\n}",
      ),
    );
  });

  test('should give the focus back to the button when the dialog closes', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('name').getByRole('textbox').fill('friend');
    const open = catalog.page.getByRole('button', { name: 'Create new story' });
    const dialog = catalog.page.getByRole('dialog', { name: 'Create new story' });

    await open.press('Enter');
    await dialog.getByRole('textbox', { name: 'Story export name' }).press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();

    await open.press('Enter');
    await dialog.getByRole('button', { name: 'Cancel' }).press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(open).toBeFocused();
  });

  ['Update story', 'Reset'].forEach((name) => {
    test(`should keep the focus in the panel after ${name}`, async ({ catalog }) => {
      await catalog.open('hmr', 'path=/story/hmr-greeting--default');
      await catalog.viewAddonPanel('Controls');
      await catalog.controlRow('name').getByRole('textbox').fill('there');
      const button = catalog.page.getByRole('button', { name, exact: true });
      await button.press('Enter');
      await expect(button).toHaveCount(0);
      await expect(catalog.page.getByRole('tab', { name: /^Controls/u })).toBeFocused();
    });
  });

  test('should create a new story from changed controls', async ({ catalog }) => {
    await catalog.open('hmr', 'path=/story/hmr-greeting--default');
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('name').getByRole('textbox').fill('friend');
    await catalog.page.getByRole('button', { name: 'Create new story' }).click();

    const dialog = catalog.page.getByRole('dialog', { name: 'Create new story' });
    const name = dialog.getByRole('textbox', { name: 'Story export name' });
    await name.fill('default');
    const create = dialog.getByRole('button', { name: 'Create' });
    await create.press('Enter');
    await expect(dialog.getByRole('alert')).toHaveText('Story already exists.');
    await expect(create).toBeFocused();

    await name.fill('my friend');
    await expect(name).toHaveValue('MyFriend');
    await name.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(catalog.sidebarItem('hmr-greeting--my-friend')).toHaveClass(/is-selected/u);
    await expect(catalog.page.getByRole('tab', { name: /^Controls/u })).toBeFocused();
    await expect(catalog.previewRoot()).toHaveText('Hello, friend!');
    await expect(catalog.page).not.toHaveURL(/args=/u);
    // 元のストーリーは変わらない
    await catalog.navigateToStory('hmr-greeting--default');
    await expect(catalog.previewRoot()).toHaveText('Hello, world!');
  });
});
