/** ツールバーの基本のツールの画面（features.ts が並べる）。 */
import { story, TOOL_STARTS, WIDE, type Feature } from './feature';

export const TOOLS: Feature[] = [
  {
    name: 'controls-kinds',
    query: story('components-promobanner--playground', '&panel=right'),
    region: 'main',
    viewport: { width: 1440, height: 800 },
  },
  {
    name: 'actions',
    query: story('components-button--primary'),
    region: 'main',
    async act({ preview, openPanel }) {
      await openPanel('actions');
      const button = preview.getByRole('button').first();
      await button.click();
      await button.click();
    },
  },
  {
    name: 'backgrounds',
    query: story('components-statusbadge--done'),
    region: 'main',
    async act({ tool }) {
      // 背景とグリッドは、ツールバーの右の「…」に入っている
      await tool('More tools').click();
      await tool('Apply a grid to the preview').click();
      if (!(await tool('Background color').isVisible())) await tool('More tools').click();
      await tool('Background color').click();
    },
  },
  { name: 'viewport', query: story('pages-projects--phone', '&panel=false'), region: 'main' },
  {
    name: 'device-frame',
    query: story('pages-projects--phone', '&panel=false'),
    region: 'main',
    async act({ button }) {
      await button('Device frame').click();
    },
  },
  {
    name: 'viewport-menu',
    query: story('pages-projects--default'),
    region: 'main',
    async act({ tool }) {
      await tool('Viewport').click();
    },
  },
  {
    name: 'themes',
    query: story('pages-projects--default'),
    region: 'main',
    async act({ tool }) {
      await tool('Theme').click();
    },
  },
  {
    name: 'measure',
    viewport: WIDE,
    query: story('components-taskstable--default'),
    region: 'main',
    async act({ page, preview, tool, pointIn }) {
      await tool('Rulers and measure').click();
      await page.waitForTimeout(TOOL_STARTS);
      const { x, y } = await pointIn(preview.locator('.badge--done').first());
      await page.mouse.move(x, y);
    },
  },
  {
    name: 'outline',
    viewport: WIDE,
    query: story('components-taskstable--default'),
    region: 'main',
    async act({ tool }) {
      await tool('Apply outlines to the preview').click();
    },
  },
  {
    name: 'color-picker',
    viewport: WIDE,
    // 結果のカードはツールの下に開く。右の端にあるバッジなら、カードに隠れない
    query: story('components-taskstable--default'),
    region: 'main',
    // Chrome のスポイトは OS の画面なので、ヘッドレスでは開かない。要素を指す方（Firefox や Safari での動き）で撮る
    async prepare(page) {
      await page.addInitScript(() => {
        Reflect.deleteProperty(globalThis, 'EyeDropper');
      });
    },
    async act({ page, preview, tool, pointIn }) {
      await tool('Pick a color').click();
      await page.waitForTimeout(TOOL_STARTS);
      const { x, y } = await pointIn(preview.locator('.badge--done').first());
      await page.mouse.move(x, y);
      await page.mouse.click(x, y);
    },
  },
  {
    name: 'toolbar-globals',
    example: 'scripts/screenshots/globalsCatalog',
    query: story('data-orderstable--default'),
    region: 'main',
    async act({ page }) {
      await page
        .getByRole('toolbar')
        .getByText(/Density/u)
        .first()
        .click();
    },
  },
];
