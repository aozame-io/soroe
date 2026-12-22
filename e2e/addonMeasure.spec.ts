/** Measure のルーラー（目盛り・ドラッグでの計測・すき間・ガイド線）と、カラーピッカー。本物のレイアウトでの数字を見る。 */
import { expect, test, type CatalogPage } from './fixtures';

const ruler = (catalog: CatalogPage) => catalog.preview().locator('[data-soroe-ruler]');

async function boxOf(locator: ReturnType<CatalogPage['previewRoot']>) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error('not on the screen');
  return box;
}

test.describe('rulers', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/patterns-loginform--empty');
    await catalog.tool('Rulers and measure').click();
    await expect(ruler(catalog).getByRole('button', { name: 'Horizontal ruler' })).toBeVisible();
  });

  test('should measure a drag from edge to edge, and keep the click from the story', async ({
    catalog,
  }) => {
    const { mouse } = catalog.page;
    const button = catalog.previewRoot().getByRole('button');
    await button.hover();
    await expect(catalog.preview().locator('[data-soroe-measure]')).toContainText('button');
    const { x, y, width, height } = await boxOf(button);
    // 3px off each edge: it snaps
    await mouse.move(x + 3, y + height / 2);
    await mouse.down();
    await mouse.move(x + 60, y + height / 2, { steps: 3 });
    await catalog.page.keyboard.down('Shift');
    await mouse.move(x + width - 3, y + height / 2, { steps: 3 });
    await mouse.up();
    await catalog.page.keyboard.up('Shift');
    await expect(ruler(catalog).locator('.label')).toHaveText(String(width));
    // The form was not submitted
    await expect(catalog.previewRoot().getByRole('alert')).toHaveCount(0);
    await catalog.page.keyboard.press('Escape');
    await expect(ruler(catalog).locator('.label')).toHaveCount(0);
  });

  test('should show the gap between two elements while Alt is held, at any zoom', async ({
    catalog,
  }) => {
    const email = catalog.previewRoot().getByLabel('Email');
    const password = catalog.previewRoot().getByLabel('Password');
    const [from, to] = [await boxOf(email), await boxOf(password)];
    const gap = String(to.y - from.y - from.height);
    const showGap = async (): Promise<void> => {
      await email.hover();
      await catalog.page.keyboard.down('Alt');
      await password.hover();
      await expect(ruler(catalog).locator('.label')).toHaveText(gap);
      await catalog.page.keyboard.up('Alt');
      await password.hover({ position: { x: 5, y: 5 } });
      await expect(ruler(catalog).locator('.label')).toHaveCount(0);
    };
    await showGap();
    await catalog.tool('Zoom out').click();
    await showGap();
  });

  test('should keep the size of the rulers when a framed device is turned', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    await page.getByRole('button', { name: 'Device frame' }).click();
    const button = catalog.previewRoot().getByRole('button');
    const thickness = async (): Promise<number> => {
      await catalog.previewRoot().getByLabel('Email').hover();
      await button.hover(); // the rulers look at the scale when the pointer moves
      const top = ruler(catalog).getByRole('button', { name: 'Horizontal ruler' });
      return top.evaluate((el) => (el instanceof HTMLElement ? el.offsetHeight : 0));
    };
    const upright = await thickness();
    expect(upright).toBeGreaterThanOrEqual(20);
    await page.getByRole('button', { name: 'Angle' }).click();
    await page.getByRole('option', { name: 'From the left' }).click();
    expect(await thickness()).toBe(upright);
  });

  test('should add, move and remove guides by pointer and by keyboard', async ({ catalog }) => {
    const { keyboard, mouse } = catalog.page;
    const top = ruler(catalog).getByRole('button', { name: 'Horizontal ruler' });
    const guides = ruler(catalog).getByRole('slider');
    const area = await boxOf(catalog.iframe());
    // A click marks that place, a drag pulls out the other line
    await mouse.click(area.x + 100, area.y + 5);
    await expect(guides).toHaveAttribute('aria-valuenow', '100');
    await mouse.move(area.x + 200, area.y + 5);
    await mouse.down();
    await mouse.move(area.x + 200, area.y + 40, { steps: 4 });
    await mouse.up();
    await expect(guides).toHaveCount(2);
    await expect(guides.nth(1)).toHaveAttribute('aria-valuenow', '40');
    // Back on the ruler
    await mouse.move(area.x + 100, area.y + 150);
    await mouse.down();
    await mouse.move(area.x + 5, area.y + 150, { steps: 4 });
    await mouse.up();
    await expect(guides).toHaveCount(1);
    await ruler(catalog).getByRole('button', { name: 'Remove all guides' }).click();
    await expect(guides).toHaveCount(0);

    await top.focus();
    await keyboard.press('Enter');
    await expect(guides).toBeFocused();
    const at = Number(await guides.getAttribute('aria-valuenow'));
    await keyboard.press('Shift+ArrowRight');
    await keyboard.press('ArrowLeft');
    await expect(guides).toHaveAttribute('aria-valuenow', String(at + 9));
    await keyboard.press('Delete');
    await expect(guides).toHaveCount(0);
    await expect(top).toBeFocused();
  });
});

test.describe('color picker', () => {
  test('should show an eyedropper color with its variables and contrast', async ({ catalog }) => {
    // The real one waits for a click on the screen, which a test cannot make
    await catalog.page.addInitScript(() => {
      const colors = ['#ffffff', '#5b5bd6'];
      class EyeDropper {
        open = () => Promise.resolve({ sRGBHex: colors.shift() ?? '#000000' });
      }
      Object.assign(globalThis, { EyeDropper });
    });
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.tool('Pick a color').click();
    const result = catalog.page.getByRole('dialog', { name: 'Picked color' });
    await expect(result).toContainText('--acme-surface');
    await result.getByRole('button', { name: 'Pick another color' }).click();
    await expect(result).toContainText('rgb(91 91 214)');
    await expect(result.getByRole('listitem').filter({ hasText: 'On the color' })).toContainText(
      '5.36:1AA',
    );
    await catalog.page.keyboard.press('Escape');
    await expect(result).toHaveCount(0);
    await expect(catalog.tool('Pick a color')).toBeFocused();
  });

  test('should pick from an element where the browser has no eyedropper', async ({ catalog }) => {
    await catalog.page.addInitScript(() => Reflect.deleteProperty(globalThis, 'EyeDropper'));
    await catalog.open('react', 'path=/story/components-button--secondary');
    const button = catalog.previewRoot().getByRole('button');
    await catalog.tool('Pick a color').click();
    await expect(catalog.preview().locator('[data-soroe-color-picker]')).toBeVisible();
    await button.click();
    const result = catalog.page.getByRole('dialog', { name: 'Picked color' });
    await expect(result).toContainText('Text color');
    await expect(result).toContainText('--acme-');
    // The story did not see the click
    await catalog.viewAddonPanel('Actions');
    await expect(catalog.panelContent()).toContainText('No actions yet');
  });
});
