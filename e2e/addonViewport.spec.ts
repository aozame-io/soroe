/** ビューポート: 選ぶと iframe の大きさが変わり、回転・ドラッグ・数値・矢印キーで変えられる。 */
import { expect, test } from './fixtures';

test.describe('addon-viewport', () => {
  test.beforeEach(async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
  });

  test('should have viewport button in the toolbar', async ({ catalog }) => {
    // アイコンだけのボタン。名前は読み上げとツールチップにある
    await expect(catalog.toolSelect('Viewport')).toHaveText('');
    await expect(catalog.toolSelect('Viewport')).toHaveAccessibleName('Viewport');
  });

  test('iframe width should be changed when a mobile viewport is selected', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Small mobile/u);
    await expect(catalog.iframe()).toHaveCSS('width', '320px');
    await expect(catalog.iframe()).toHaveCSS('height', '568px');
  });

  test('should fit a large viewport into the canvas, and zoom on from there', async ({
    catalog,
  }) => {
    const { page } = catalog;
    const reset = page.getByRole('button', { name: /^(?:Fit into the canvas|Reset zoom): /u });
    const zoom = async (): Promise<number> =>
      Number.parseInt((await reset.textContent()) ?? '', 10);
    await expect(reset).toHaveText('100%');
    await catalog.pickTool('Viewport', /^MacBook Air 13-inch/u);
    // 0.99: 縮めた端は画素の途中に来るので、ぴったり 1 にはならない
    await expect.poll(zoom).toBeLessThan(100);
    const fit = await zoom();
    await expect(catalog.iframe()).toBeInViewport({ ratio: 0.99 });
    // 縮めても、ストーリーから見た大きさは端末のまま
    const html = catalog.preview().locator('html');
    expect(await html.evaluate(() => innerWidth)).toBe(1470);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect.poll(zoom).toBeGreaterThan(fit);
    await expect(catalog.iframe()).not.toBeInViewport({ ratio: 0.99 });
    await reset.click();
    await expect.poll(zoom).toBe(fit);
    // 窓が低くなっても収まり直す
    await page.setViewportSize({ width: 1280, height: 600 });
    await expect.poll(zoom).toBeLessThan(fit);
    await expect(catalog.iframe()).toBeInViewport({ ratio: 0.99 });
  });

  test('should rotate the viewport', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Small mobile/u);
    await catalog.page.getByRole('button', { name: 'Rotate viewport' }).click();
    await expect(catalog.iframe()).toHaveCSS('width', '568px');
    await expect(catalog.iframe()).toHaveCSS('height', '320px');
  });

  test('should reset the viewport', async ({ catalog }) => {
    await catalog.pickTool('Viewport', /^Tablet/u);
    await expect(catalog.iframe()).toHaveCSS('width', '834px');
    await catalog.pickTool('Viewport', 'Reset viewport');
    await expect(catalog.page.getByRole('group', { name: 'Viewport size' })).toHaveCount(0);
    await expect(catalog.iframe()).not.toHaveCSS('width', '834px');
  });

  test('should offer real devices under headings', async ({ catalog }) => {
    await catalog.toolSelect('Viewport').click();
    const list = catalog.page.getByRole('listbox');
    await expect(list.getByRole('group', { name: 'iPad' }).getByRole('option')).not.toHaveCount(0);
    await list.getByRole('option', { name: 'iPhone 17 402×874' }).click();
    await expect(catalog.iframe()).toHaveCSS('width', '402px');
    const tool = catalog.toolSelect('Viewport');
    await expect(tool).toHaveText('');
    await expect(tool).toHaveAccessibleName('Viewport: iPhone 17 (402×874)');
    await expect(tool).toHaveAttribute('title', 'Viewport: iPhone 17 (402×874)');
  });

  test('should follow the drag of an edge and of the corner', async ({ catalog }) => {
    const { page } = catalog;
    // 縮めずに出せる広さにして、引いた長さと大きさの変わりを同じ px で比べる
    await page.setViewportSize({ width: 1280, height: 1200 });
    await catalog.pickTool('Viewport', /^Small mobile/u);
    // 端末のサイズは変えられない。「Custom size」にすると、そのサイズから変えられる
    await expect(page.getByRole('group', { name: 'Viewport size' })).toContainText('320 × 568');
    await expect(page.getByRole('separator', { name: /^Viewport/u })).toHaveCount(0);
    await catalog.pickTool('Viewport', 'Custom size');
    const box = async (): Promise<{ x: number; y: number; width: number; height: number }> =>
      (await catalog.iframe().boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const start = await box();
    // 端はプレビューのすぐ外。中央に置かれているので、右端を 50px 引くと幅は 100px 増え、端は指に付いてくる
    await page.mouse.move(start.x + start.width + 8, start.y + 100);
    await page.mouse.down();
    await page.mouse.move(start.x + start.width + 58, start.y + 150, { steps: 5 });
    expect(await box()).toMatchObject({ width: 420, height: 568, x: start.x - 50 });
    await page.mouse.up();
    await expect(page.getByRole('textbox', { name: 'Viewport width' })).toHaveValue('420');
    await expect(page).toHaveURL(/viewport\.value:420-568/u);
    await page.reload();
    await catalog.waitUntilLoaded();
    await expect(catalog.iframe()).toHaveCSS('width', '420px');
    await page
      .getByRole('button', { name: 'Back to', exact: false })
      .waitFor({ state: 'detached' });
  });

  test('should take typed sizes and keep a ratio', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', 'Custom size');
    const width = page.getByRole('textbox', { name: 'Viewport width' });
    await width.fill('800');
    await width.press('Enter');
    await expect(catalog.iframe()).toHaveCSS('width', '800px');
    await page.getByRole('button', { name: 'Aspect ratio' }).click();
    await page.getByRole('option', { name: '16:9', exact: true }).click();
    await expect(catalog.iframe()).toHaveCSS('height', '450px');
    const edge = page.getByRole('separator', { name: 'Viewport height handle' });
    await edge.press('ArrowDown');
    await expect(catalog.iframe()).toHaveCSS('height', '460px');
    await expect(catalog.iframe()).toHaveCSS('width', '818px');
  });

  (
    [
      [/^iPhone 17 402/u, 'island', '402x874'],
      [/^iPad Pro 11-inch \(M4/u, 'tablet', '834x1210'],
      [/^MacBook Air 13-inch/u, 'laptop', '1470x956'],
      [/^Full HD/u, 'monitor', '1920x1080'],
    ] as const
  ).forEach(([name, kind, size]) => {
    test(`should show the whole ${kind} around a story of the same size`, async ({ catalog }) => {
      await catalog.pickTool('Viewport', name);
      await catalog.page.getByRole('button', { name: 'Device frame' }).click();
      const art = catalog.page.locator('[data-device]');
      await expect(art).toHaveAttribute('data-device', kind);
      await expect(art).toBeInViewport({ ratio: 1 });
      const html = catalog.preview().locator('html');
      expect(await html.evaluate(() => `${innerWidth}x${innerHeight}`)).toBe(size);
    });
  });

  test('should remember the device frame', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    const button = page.getByRole('button', { name: 'Device frame' });
    await button.click();
    await page.reload();
    await catalog.waitUntilLoaded();
    await expect(page.locator('[data-device]')).toBeVisible();
    await button.click();
    await expect(page.locator('[data-device]')).toHaveCount(0);
  });

  test('should keep the edge under the pointer while a framed preview is resized', async ({
    catalog,
  }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    await catalog.pickTool('Viewport', 'Custom size');
    await page.getByRole('button', { name: 'Device frame' }).click();
    const handle = page.getByRole('separator', { name: 'Viewport width handle' });
    const at = async (): Promise<{ x: number; y: number }> => {
      const box = await handle.boundingBox();
      if (box === null) throw new Error('no handle');
      return { x: box.x + box.width / 2, y: box.y + 50 };
    };
    const start = await at();
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // 20px なら、まだスマートフォンの幅。タブレットの幅になると枠が太くなり、その分だけ端がずれる
    await page.mouse.move(start.x + 20, start.y, { steps: 4 });
    const moved = await at();
    expect(Math.abs(moved.x - start.x - 20)).toBeLessThan(2);
    await page.mouse.up();
    await expect(page.locator('[data-device]')).toBeInViewport({ ratio: 1 });
  });

  test('should turn the device by a drag, and keep it on the canvas', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    await page.getByRole('button', { name: 'Device frame' }).click();
    const turn = page.getByRole('button', { name: 'Turn the device by dragging' });
    await turn.click();
    const pad = page.getByRole('slider', { name: 'Turn the device' });
    const box = await pad.boundingBox();
    if (box === null) throw new Error('nothing to drag');
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 150, y - 60, { steps: 5 });
    await page.mouse.up();
    await expect(pad).toHaveAttribute('aria-valuetext', 'Turned 60°, tipped 24°');
    await expect(page.locator('[data-device]')).toBeInViewport({ ratio: 1 });
    await pad.press('Home');
    await expect(pad).toHaveAttribute('aria-valuetext', 'Turned 0°, tipped 0°');
  });

  test('should let the story be used at an angle', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    await page.getByRole('button', { name: 'Device frame' }).click();
    await page.getByRole('button', { name: 'Angle' }).click();
    await page.getByRole('option', { name: 'From the left' }).click();
    await catalog.preview().getByRole('button').first().click();
    await expect(catalog.preview().getByRole('button').first()).toBeFocused();
  });
});

test.describe('the browser in a viewport', () => {
  const START = 'path=/story/parts-device--own';

  test('should say that it is the chosen device, also to code that reads it at import', async ({
    catalog,
  }) => {
    await catalog.open('addons', START);
    const device = catalog.preview().getByTestId('device');
    const atImport = catalog.preview().getByTestId('at-import');
    const own = await device.textContent();
    expect(own).toMatch(/^desktop /u);
    const agent = (await atImport.textContent()) ?? '';

    const pick = async (name: RegExp, says: string, imported: RegExp): Promise<void> => {
      await catalog.pickTool('Viewport', name);
      await expect(device).toHaveText(says);
      await expect(atImport).toHaveText(imported);
    };
    await pick(/^iPhone 17 402/u, 'phone ios', /iPhone/u);
    await pick(/^iPad Pro 13-inch/u, 'tablet ipados', /Macintosh/u);
    await pick(/^Pixel 11 412/u, 'phone android', /Android/u);
    await pick(/^MacBook Air 13-inch/u, 'desktop macos', /Macintosh/u);
    await pick(/^Laptop, WXGA 1280/u, 'desktop windows', /Windows/u);

    // 大きさだけの選択肢と、選んでいないときは、手元のブラウザーのまま
    await catalog.pickTool('Viewport', /^Small mobile/u);
    await expect(device).toHaveText(own ?? '');
    await expect(atImport).toHaveText(agent);
  });

  test('should follow the address and the globals of a story', async ({ catalog }) => {
    await catalog.open('addons', `${START}&globals=viewport.value:iphone17`);
    const device = catalog.preview().getByTestId('device');
    await expect(device).toHaveText('phone ios');
    await catalog.page.getByRole('treeitem', { name: 'On An I Pad' }).click();
    await expect(device).toHaveText('tablet ipados');
    await expect(catalog.preview().getByTestId('at-import')).toHaveText(/Macintosh/u);
    await catalog.page.getByRole('treeitem', { name: 'Own', exact: true }).click();
    await expect(device).toHaveText('phone ios');
  });

  test('should keep changed args when another device is chosen', async ({ catalog }) => {
    await catalog.open('addons', 'path=/story/parts-card--plain&args=label:Changed');
    await catalog.pickTool('Viewport', /^iPhone 17 402/u);
    await expect
      .poll(() =>
        catalog
          .preview()
          .locator('html')
          .evaluate(() => navigator.platform),
      )
      .toBe('iPhone');
    await expect(catalog.preview().getByText('Changed')).toBeVisible();
  });
});
