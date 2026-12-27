/**
 * 画面を組み立てるアドオン: *.screen.json がストーリーになり、Compose パネルで部品を足す・動かす・変える。
 * dev では保存がファイルを書く（e2e/fixtures/compose の写し e2e/.compose/）。ビルドではコピーだけできる。
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import type { Locator } from '@playwright/test';

import { arrowGap, type CatalogPage, expect, test } from './fixtures';

const HOME = 'path=/story/screens-home--screen';
const dir = resolve(import.meta.dirname, '.compose/src/screens');
const file = resolve(dir, 'home.screen.json');

const section = (catalog: CatalogPage, name: string): Locator =>
  catalog.panelContent().getByRole('region', { name });
const layers = (catalog: CatalogPage): Locator =>
  section(catalog, 'On the screen').getByRole('list').first().getByRole('button');
const tags = (catalog: CatalogPage): Locator => catalog.previewRoot().locator('.tag');

async function open(catalog: CatalogPage): Promise<void> {
  await catalog.open('compose', HOME);
  await catalog.viewAddonPanel('Compose');
  await expect(layers(catalog)).toHaveText([
    'Column',
    'Heading “Home”',
    'Panel: Empty',
    'Tag: New',
    'Tag: Hot',
  ]);
}

// dev では同じファイルを保存するので、この spec の中は順番に回す
test.describe.configure({ mode: 'serial' });

test.describe('addon-compose', () => {
  let original = '';

  test.beforeAll(async ({ mode }) => {
    if (mode === 'dev') original = await readFile(file, 'utf8');
  });

  test.afterEach(async ({ mode }) => {
    if (mode !== 'dev') return;
    await writeFile(file, original);
    await rm(resolve(dir, 'weekly.screen.json'), { force: true });
  });

  test('should draw a screen file as a story, with a panel that other stories do not have', async ({
    catalog,
  }) => {
    await catalog.open('compose', HOME);
    await expect(catalog.previewRoot().getByRole('heading', { name: 'Home' })).toBeVisible();
    await expect(tags(catalog)).toHaveText(['New', 'Hot']);
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New']);
    await expect(catalog.page.getByRole('tab', { name: 'Compose' })).toBeVisible();
    await catalog.navigateToStory('parts-tag--new');
    await expect(catalog.page.getByRole('tab', { name: 'Compose' })).toHaveCount(0);
  });

  test('should add a part where the selection is, change its props, and step back', async ({
    catalog,
  }) => {
    await open(catalog);
    await layers(catalog).filter({ hasText: 'Panel: Empty' }).click();
    await section(catalog, 'Parts').getByRole('button', { name: 'Add Hot' }).click();
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New', 'Hot']);
    await expect(layers(catalog).nth(4)).toHaveAttribute('aria-current', 'true');

    await section(catalog, 'Props').getByLabel('text', { exact: true }).fill('セール');
    await section(catalog, 'Props').getByLabel('tone').selectOption('plain');
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New', 'セール']);
    await expect(section(catalog, 'Code')).toContainText('<Tag text="セール" tone="plain" />');

    await section(catalog, 'Props').getByRole('button', { name: 'Reset text' }).click();
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New', 'Hot']);
    const undo = catalog.panelContent().getByRole('button', { name: 'Undo' });
    await undo.click();
    await undo.click();
    await undo.click();
    await undo.click();
    await expect(tags(catalog)).toHaveText(['New', 'Hot']);
    await expect(undo).toHaveAttribute('aria-disabled', 'true');
  });

  test('should keep the arrow of a list of choices off its border', async ({ catalog }) => {
    await open(catalog);
    await layers(catalog).filter({ hasText: 'Tag: Hot' }).click();
    const select = section(catalog, 'Props').getByLabel('tone');
    expect(await arrowGap(select)).toBeGreaterThanOrEqual(6);
  });

  test('should work with the keyboard alone', async ({ catalog }) => {
    await open(catalog);
    const { keyboard } = catalog.page;
    await layers(catalog).filter({ hasText: 'Tag: Hot' }).focus();
    await keyboard.press('Enter');
    await section(catalog, 'On the screen').getByRole('button', { name: 'Move up' }).focus();
    await keyboard.press('Enter');
    await keyboard.press('Enter');
    // The focus stays on the button, though it has nothing left to do
    await expect(catalog.page.locator(':focus')).toHaveText('Move up');
    await expect(catalog.page.locator(':focus')).toHaveAttribute('aria-disabled', 'true');
    await expect(tags(catalog)).toHaveText(['Hot', 'New']);
    await layers(catalog).filter({ hasText: 'Tag: Hot' }).focus();
    await keyboard.press('Delete');
    await expect(tags(catalog)).toHaveText(['New']);
    await keyboard.press('Control+z');
    await expect(tags(catalog)).toHaveText(['Hot', 'New']);
  });

  test('should pick a part by a click on the canvas, and drag parts into what holds them', async ({
    catalog,
  }) => {
    await open(catalog);
    const { mouse } = catalog.page;
    const panelTitle = catalog.previewRoot().getByRole('button', { name: /^Panel/u });
    // Clicks pick while the screen is edited: the panel's own button is not pressed
    await tags(catalog).first().click();
    await expect(layers(catalog).filter({ hasText: 'Tag: New' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await panelTitle.click();
    await expect(panelTitle).toHaveText('Panel 0');

    // From the list of the panel, to the right of the tag inside the panel
    const inside = await tags(catalog).first().boundingBox();
    if (inside === null) throw new Error('no tag');
    await section(catalog, 'Parts').getByRole('button', { name: 'Add Hot' }).hover();
    await mouse.down();
    await mouse.move(inside.x + inside.width + 30, inside.y + 5, { steps: 6 });
    await mouse.move(inside.x + inside.width + 32, inside.y + 6, { steps: 2 });
    await mouse.up();
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New', 'Hot']);

    // On the canvas: the heading to the end of the screen
    const heading = await catalog.previewRoot().getByRole('heading').boundingBox();
    const last = await tags(catalog).last().boundingBox();
    if (heading === null || last === null) throw new Error('no heading');
    await mouse.move(heading.x + 10, heading.y + 10);
    await mouse.down();
    await mouse.move(last.x + 10, last.y + last.height + 30, { steps: 6 });
    await mouse.move(last.x + 12, last.y + last.height + 32, { steps: 2 });
    await mouse.up();
    await expect(layers(catalog)).toHaveText([
      'Column',
      'Panel: Empty',
      'Tag: New',
      'Tag: Hot',
      'Tag: Hot',
      'Heading “Home”',
    ]);
  });

  test('should drag a part of the list between the others, and onto one that holds parts', async ({
    catalog,
  }) => {
    await open(catalog);
    const { mouse } = catalog.page;
    const drag = async (from: string, to: string, down: number): Promise<void> => {
      const taken = layers(catalog).filter({ hasText: from });
      await taken.scrollIntoViewIfNeeded();
      const [a, b] = [
        await taken.boundingBox(),
        await layers(catalog).filter({ hasText: to }).boundingBox(),
      ];
      if (a === null || b === null) throw new Error('no part');
      await mouse.move(a.x + 20, a.y + a.height / 2);
      await mouse.down();
      await mouse.move(b.x + 24, b.y + b.height * down, { steps: 8 });
      await mouse.up();
    };
    await drag('Tag: Hot', 'Heading', 0.05);
    await expect(layers(catalog)).toHaveText([
      'Column',
      'Tag: Hot',
      'Heading “Home”',
      'Panel: Empty',
      'Tag: New',
    ]);
    // The others make way before the drop is taken: chosen, it is there for good
    await expect(layers(catalog).nth(1)).toHaveAttribute('aria-current', 'true');
    await drag('Tag: Hot', 'Panel: Empty', 0.5);
    await expect(catalog.previewRoot().locator('.panel .tag')).toHaveText(['New', 'Hot']);
    await expect(layers(catalog).last()).toHaveAttribute('aria-current', 'true');
  });

  test('should keep what a component remembers while the screen changes around it', async ({
    catalog,
  }) => {
    await catalog.open('compose', HOME);
    const panelTitle = catalog.previewRoot().getByRole('button', { name: /^Panel/u });
    await panelTitle.click();
    await panelTitle.click();
    await expect(panelTitle).toHaveText('Panel 2');
    await catalog.viewAddonPanel('Compose');
    await section(catalog, 'Parts').getByRole('button', { name: 'Add Row' }).click();
    await layers(catalog).filter({ hasText: 'Heading' }).click();
    await section(catalog, 'On the screen').getByRole('button', { name: 'Delete' }).click();
    await expect(catalog.previewRoot().getByRole('heading')).toHaveCount(0);
    await expect(panelTitle).toHaveText('Panel 2');
    // With another panel open, the screen is a story like any other again
    await catalog.viewAddonPanel('Actions');
    await panelTitle.click();
    await expect(panelTitle).toHaveText('Panel 3');
  });

  test('should save the screen to its file, and as a new screen', async ({ catalog }) => {
    test.skip(catalog.mode !== 'dev', 'only the dev server writes files');
    await open(catalog);
    const save = catalog.panelContent().getByRole('button', { name: 'Save', exact: true });
    const status = catalog.panelContent().getByRole('status');
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await section(catalog, 'Parts').getByRole('button', { name: 'Add Text' }).click();
    await section(catalog, 'Props').getByLabel('text', { exact: true }).fill('Bye');
    await expect(status).toHaveText('Not saved yet');
    await save.click();
    await expect(status).toHaveText('Saved');
    const saved: unknown = JSON.parse(await readFile(file, 'utf8'));
    expect(saved).toMatchObject({
      title: 'Screens/Home',
      root: { children: [{}, {}, {}, { layout: 'text', props: { text: 'Bye' } }] },
    });
    // The file is the story now: the same screen after loading the page again
    await catalog.page.reload();
    await catalog.waitUntilLoaded();
    await expect(catalog.previewRoot().getByText('Bye')).toBeVisible();
    await expect(save).toHaveAttribute('aria-disabled', 'true');

    await catalog.panelContent().getByLabel('Name of the new screen').fill('Screens/Weekly');
    await catalog.page.keyboard.press('Enter');
    await expect(status).toHaveText('Saved as Screens/Weekly');
    // The new file is a component of its own in the sidebar, closed at first
    await expect(catalog.page.getByRole('tree').getByText('Weekly')).toBeVisible({
      timeout: 10_000,
    });
    await catalog.navigateToStory('screens-weekly--screen');
    await expect(catalog.previewRoot().getByText('Bye')).toBeVisible();
  });

  test('should offer the file to copy where nothing can be saved', async ({ catalog }) => {
    test.skip(catalog.mode !== 'build', 'a built catalog has no server that writes');
    await open(catalog);
    await expect(catalog.panelContent().getByRole('status')).toHaveText(
      'Start the dev server to save screens.',
    );
    await expect(
      catalog.panelContent().getByRole('button', { name: 'Copy the screen file' }),
    ).toBeVisible();
    await expect(
      catalog.panelContent().getByRole('button', { name: 'Save', exact: true }),
    ).toHaveCount(0);
  });
});
