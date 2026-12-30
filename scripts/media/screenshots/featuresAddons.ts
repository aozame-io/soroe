/** 同梱のアドオンの画面（features.ts が並べる）。 */
import { story, TOOL_STARTS, WIDE, type Feature } from './feature';

/** メモの例。画面の言葉と同じ言語で書く */
const NOTE = {
  en: 'Line the figure up with the label',
  ja: '数字の左端をラベルにそろえる',
  zh: '让数字与标签左对齐',
} as const;

export const ADDONS: Feature[] = [
  {
    name: 'pseudo-states',
    query: story('components-button--every-state'),
    region: 'main',
    async act({ tool }) {
      await tool('Pseudo states').click();
    },
  },
  {
    name: 'inspect',
    viewport: WIDE,
    query: story('components-projectcard--default', '&panel=right'),
    region: 'main',
    async act({ page, preview, tool, pointIn }) {
      await tool('Inspect on hover').click();
      await page.waitForTimeout(TOOL_STARTS);
      const { x, y } = await pointIn(preview.locator('.project > p + span').first());
      await page.mouse.move(x, y);
    },
  },
  {
    name: 'elements',
    viewport: WIDE,
    query: story('components-projectcard--default', '&panel=right'),
    region: 'main',
    async act({ page, preview, tool }) {
      await tool('Inspect on hover').click();
      await page.waitForTimeout(TOOL_STARTS);
      // 端を押す（真ん中には中の要素がある）
      await preview
        .locator('.project')
        .first()
        .click({ position: { x: 30, y: 5 } });
      const panel = page.getByRole('tabpanel');
      await panel.locator('input[aria-label="border-radius"]').first().fill('28px');
      const padding = panel.locator('input[aria-label="padding"]').first();
      await padding.fill('32px');
      // 書き換えた印の行が上に出て、欄が下に押し出される
      await page.waitForTimeout(TOOL_STARTS);
      await padding.scrollIntoViewIfNeeded();
    },
  },
  {
    name: 'rendering',
    query: story('components-focustimer--running'),
    region: 'main',
    async act({ tool }) {
      await tool('Rendering').click();
    },
  },
  {
    name: 'console',
    query: story('components-focustimer--ready'),
    region: 'main',
    async act({ preview, openPanel }) {
      await openPanel('soroe/devtools/panel');
      await preview.getByRole('button').first().click();
    },
  },
  {
    name: 'draw',
    viewport: WIDE,
    query: story('components-statcard--down'),
    region: 'main',
    async act({ page, preview, tool, pointIn }) {
      await tool('Draw').click();
      await page.waitForTimeout(TOOL_STARTS);
      const { x, y } = await pointIn(preview.locator('.stat__value').first());
      // 数字を丸で囲む
      await page.mouse.move(x + 90, y);
      await page.mouse.down();
      // oxlint-disable-next-line no-restricted-syntax -- 1 本の線を順に引く
      for (let step = 1; step <= 40; step += 1) {
        const angle = (step / 40) * Math.PI * 2.1;
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await page.mouse.move(x + Math.cos(angle) * 90, y + Math.sin(angle) * 34);
      }
      await page.mouse.up();
    },
  },
  {
    name: 'pin-notes',
    viewport: WIDE,
    query: story('components-statcard--up'),
    region: 'main',
    async act({ page, preview, tool, button, pointIn, openPanel, panelBody, locale }) {
      await openPanel('soroe/pin-notes/panel');
      await tool('Add a note').click();
      await page.waitForTimeout(TOOL_STARTS);
      const { x, y } = await pointIn(preview.locator('.stat__value').first());
      await page.mouse.click(x, y);
      await panelBody.locator('textarea').fill(NOTE[locale]);
      await button('Add note').click();
    },
  },
  {
    name: 'export',
    viewport: WIDE,
    query: story('components-statcard--up', '&panel=false'),
    region: 'main',
    async act({ tool }) {
      await tool('Save as a file').click();
    },
  },
  {
    name: 'design',
    query: story('components-button--primary'),
    region: 'main',
    async act({ openPanel }) {
      await openPanel('storybook/design/panel');
    },
  },
  {
    name: 'react-router',
    query: story('pages-task--details'),
    region: 'main',
    async act({ openPanel }) {
      await openPanel('storybook/react-router-v6/panel');
    },
  },
  {
    name: 'locales',
    query: story('pages-projects--default'),
    region: 'main',
    async act({ tool }) {
      await tool('Locale').click();
    },
  },
  {
    name: 'dark-mode',
    query: story('pages-projects--default', '&panel=false'),
    region: 'main',
    async act({ tool }) {
      await tool('Change components to dark mode').click();
    },
  },
  { name: 'rtl', query: story('pages-projects--arabic-right-to-left'), region: 'main' },
];
