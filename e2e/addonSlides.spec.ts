/**
 * スライドのアドオン: *.slides.mdx のページが 1 枚ずつ出て、キーとボタンで進み、
 * 載せたストーリーは本物のまま。ページとしても読める。
 */
import { expect, test } from './fixtures';

const TALK = 'path=/docs/guide-talk--docs';

test.describe('addon-slides', () => {
  test('should show one slide at a time, and move with the keys', async ({ catalog }) => {
    await catalog.open('addons', TALK);
    const page = catalog.preview();
    await expect(page.getByRole('heading', { name: 'A talk' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The end' })).toBeHidden();
    await expect(page.getByRole('status')).toHaveText('Slide 1 of 3');

    // 何もない所を押してから（フォーカスはスライドの中に入る）、キーで進む
    await page.getByRole('heading', { name: 'A talk' }).click();
    await catalog.page.keyboard.press('ArrowRight');
    await expect(page.getByRole('heading', { name: 'A card that is alive' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A talk' })).toBeHidden();
    await catalog.page.keyboard.press('End');
    await expect(page.getByRole('status')).toHaveText('Slide 3 of 3');
    await expect(page.getByRole('button', { name: 'Next slide' })).toBeDisabled();
    // F はカタログの全画面のショートカットでもある。スライドが先に受ける
    await catalog.page.keyboard.press('Home');
    await expect(page.getByRole('status')).toHaveText('Slide 1 of 3');
  });

  test('should fit the slide into the room, whatever the window is', async ({ catalog }) => {
    await catalog.open('addons', TALK);
    const page = catalog.preview();
    const slide = page.locator('article');
    const inside = async (): Promise<boolean> => {
      const box = await slide.boundingBox();
      const room = await page.locator('body').boundingBox();
      if (box === null || room === null) return false;
      return (
        box.x >= room.x &&
        box.y >= room.y &&
        box.x + box.width <= room.x + room.width &&
        box.y + box.height <= room.y + room.height &&
        Math.abs(box.width / box.height - 16 / 9) < 0.01
      );
    };
    await expect.poll(inside).toBe(true);
    await catalog.page.setViewportSize({ width: 700, height: 900 });
    await expect.poll(inside).toBe(true);
  });

  test('should keep the story on a slide alive, and read as a page too', async ({ catalog }) => {
    await catalog.open('addons', TALK);
    const page = catalog.preview();
    await page.getByRole('button', { name: 'Next slide' }).click();
    await expect(page.getByRole('button', { name: 'Press' })).toBeVisible();

    await page.getByRole('button', { name: 'Read as a page' }).click();
    for (const name of ['A talk', 'A card that is alive', 'The end'])
      // oxlint-disable-next-line no-await-in-loop -- one heading after the other
      await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next slide' })).toBeHidden();
    await page.getByRole('button', { name: 'Show as slides' }).click();
    await expect(page.getByRole('status')).toHaveText('Slide 2 of 3');
  });

  test('should turn back into a plain page when another page is opened', async ({ catalog }) => {
    await catalog.open('addons', TALK);
    await expect(catalog.preview().getByRole('status')).toHaveText('Slide 1 of 3');
    await catalog.navigateToStory('guide-badges--docs');
    const page = catalog.preview();
    await expect(page.getByRole('heading', { name: 'Badges' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next slide' })).toHaveCount(0);
  });
});
