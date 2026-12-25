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
    // oxlint-disable-next-line no-restricted-syntax -- one heading after the other
    for (const name of ['A talk', 'A card that is alive', 'The end'])
      // oxlint-disable-next-line no-await-in-loop -- as above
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

  test('should show a stepped list item by item, on a slide with its own theme', async ({
    catalog,
  }) => {
    await catalog.open('addons', TALK);
    const page = catalog.preview();
    const next = page.getByRole('button', { name: 'Next slide' });
    await expect(page.locator('article')).not.toHaveAttribute('data-slide-theme');
    await next.click();
    await next.click();
    await expect(page.getByRole('heading', { name: 'The end' })).toBeVisible();
    await expect(page.locator('article')).toHaveAttribute('data-slide-theme', 'dark');
    await expect(page.getByText('First point')).toBeHidden();
    await next.click();
    await expect(page.getByText('First point')).toBeVisible();
    await expect(page.getByText('Second point')).toBeHidden();
    await next.click();
    await expect(page.getByText('Second point')).toBeVisible();
    await expect(next).toBeDisabled();
    // ページとして読むときは、全部出ていて、テーマも付かない
    await page.getByRole('button', { name: 'Previous slide' }).click();
    await page.getByRole('button', { name: 'Read as a page' }).click();
    await expect(page.getByText('Second point')).toBeVisible();
    await expect(page.locator('article')).not.toHaveAttribute('data-slide-theme');
  });

  test('should show the speaker notes in a window of their own, which follows the deck', async ({
    catalog,
  }) => {
    await catalog.open('addons', TALK);
    const page = catalog.preview();
    // メモはスライドにもページにも出ない
    await expect(page.getByText('Greet the room.')).toBeHidden();
    const opening = catalog.page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Speaker notes' }).click();
    const notes = await opening;
    await expect(notes.getByText('Greet the room.')).toBeVisible();
    await expect(notes.getByRole('status')).toHaveText('Slide 1 of 3');
    await expect(notes.getByText('Next: A card that is alive')).toBeVisible();
    // 発表者の窓から進めると、スライドも進む
    await notes.getByRole('button', { name: 'Next slide' }).click();
    await expect(page.getByRole('status')).toHaveText('Slide 2 of 3');
    await expect(notes.getByText('No notes for this slide.')).toBeVisible();
    await notes.keyboard.press('ArrowRight');
    await expect(page.getByRole('status')).toHaveText('Slide 3 of 3');
    await page.getByRole('button', { name: 'Read as a page' }).click();
    await expect(page.getByText('Greet the room.')).toBeHidden();
  });

  test('should dress a slide in a theme of the addon, and lay it out as its layout says', async ({
    catalog,
  }) => {
    await catalog.open('addons', 'path=/docs/guide-slide-designs--docs');
    const page = catalog.preview();
    const slide = page.locator('#docs-root article').first();
    const next = page.getByRole('button', { name: 'Next slide' });
    const colors = (): Promise<string[]> =>
      slide.evaluate((el) => {
        const style = getComputedStyle(el);
        return [style.backgroundColor, style.color];
      });
    const plain = await colors();
    // 2 枚目は ink。生成りの紙に墨の色
    await next.click();
    await expect(page.getByRole('heading', { name: 'Theme: ink' })).toBeVisible();
    await expect.poll(colors).toEqual(['rgb(247, 243, 234)', 'rgb(33, 30, 26)']);
    // 表紙に戻ると、テーマは残らない
    await page.getByRole('button', { name: 'Previous slide' }).click();
    await expect.poll(colors).toEqual(plain);

    // 「大きな数字」の型: 数字の段落が、見出しよりずっと大きい
    await catalog.page.keyboard.press('End');
    await expect(slide).toHaveAttribute('data-slide-layout', 'agenda');
    // oxlint-disable-next-line no-restricted-syntax -- one slide after the other
    for (let i = 0; i < 7; i += 1)
      // oxlint-disable-next-line no-await-in-loop -- as above
      await page.getByRole('button', { name: 'Previous slide' }).click();
    await expect(slide).toHaveAttribute('data-slide-layout', 'number');
    const size = (name: string): Promise<number> =>
      page
        .getByText(name, { exact: true })
        .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
    expect(await size('87%')).toBeGreaterThan(3 * (await size('Components shared by both apps')));
  });
});
