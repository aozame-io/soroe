/** 指で使う画面（スマホの縦・横とタブレット）。大きさと、指で押せるかを見る。 */
import { devices } from '@playwright/test';

import { expect, test } from './fixtures';
import { part } from './part';
import { urlOf } from './servers';

const STORY = '?path=/story/components-button--primary';
/** 指で狙える大きさ（px）。WCAG 2.2 AA の 24px より広く取る */
const FINGER = 32;

const { viewport, userAgent, hasTouch, isMobile } = devices['iPhone 13'];
test.use({ viewport, userAgent, hasTouch, isMobile });

test('should show the story first, and open the panel and the sidebar from the bottom', async ({
  catalog,
}) => {
  const { page } = catalog;
  await page.goto(`${urlOf('react', catalog.mode)}/${STORY}`);
  await expect(catalog.previewRoot()).toBeVisible();
  const panel = page.getByRole('region', { name: 'Addons' });
  const bar = page.getByRole('region', { name: 'Navigation' });
  await expect(panel).toBeHidden();
  await bar.getByRole('button', { name: /^Toggle addons panel/u }).tap();
  await expect(panel).toBeInViewport({ ratio: 1 });
  await expect(bar).toBeInViewport({ ratio: 1 });

  await bar.getByRole('button', { name: 'Button / Primary: Show sidebar' }).tap();
  const danger = catalog.sidebarItem('components-button--danger');
  const row = await danger.boundingBox();
  expect(row?.height).toBeGreaterThanOrEqual(FINGER);
  await danger.tap();
  await expect(page.locator(part('sidebar'))).toBeHidden();
  await expect(bar.getByRole('button', { name: /^Button \/ Danger/u })).toBeVisible();
});

test('should put the note of the difference view below the views, not in a thin column', async ({
  catalog,
}) => {
  const { page } = catalog;
  await page.goto(`${urlOf('react', catalog.mode)}/${STORY}&compare=diff`);
  const views = page.getByRole('radiogroup', { name: 'Compare before and after' });
  const note = page.getByText('Black: no change.');
  await expect(note).toBeVisible();
  const [above, below] = [await views.boundingBox(), await note.boundingBox()];
  if (above === null || below === null) throw new Error('the comparison is not shown');
  expect(below.y).toBeGreaterThanOrEqual(above.y + above.height);
});

test('should show the whole name of a story opened from a review', async ({ catalog }) => {
  test.skip(catalog.mode !== 'dev', 'only the dev server has reviews');
  const { page } = catalog;
  const collections = [
    { title: 'Buttons', rationale: 'Changed.', storyIds: ['components-button--primary'] },
  ];
  const current = {
    title: 'Buttons',
    description: 'New color.',
    changedFiles: [],
    collections,
    createdAt: Date.now(),
  };
  await page.route('**/__soroe/review', (route) =>
    route.fulfill({ json: { current, pending: null } }),
  );
  await page.goto(`${urlOf('react', catalog.mode)}/?path=/review/`);
  await page.getByRole('button', { name: 'Review story Button / Primary' }).tap();
  const bar = page.getByRole('toolbar').filter({ hasText: 'Exit review' });
  const name = bar.getByText('Button / Primary');
  await expect(name).toBeVisible();
  expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const back = await bar.getByRole('button', { name: 'Back to review' }).boundingBox();
  const above = await name.boundingBox();
  if (back === null || above === null) throw new Error('the bar is not shown');
  expect(above.y + above.height).toBeLessThanOrEqual(back.y + 1);
});

test('should drag the panel by a finger next to its thin edge', async ({
  catalog,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be sent a finger that moves (CDP)');
  const { page } = catalog;
  await page.goto(`${urlOf('react', catalog.mode)}/${STORY}`);
  await page.getByRole('button', { name: /^Toggle addons panel/u }).tap();
  const panel = page.getByRole('region', { name: 'Addons' });
  const before = await panel.boundingBox();
  if (before === null) throw new Error('no panel');
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number): Promise<unknown> =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y === undefined ? [] : [{ x: 200, y }],
    });
  await touch('touchStart', before.y - 14);
  await touch('touchMove', before.y - 60);
  await touch('touchMove', before.y - 100);
  await touch('touchEnd');
  const after = await panel.boundingBox();
  expect(after?.height).toBeGreaterThan(before.height + 60);
});

test('should not make Safari zoom into the fields, and give fingers room', async ({ catalog }) => {
  const { page } = catalog;
  await page.goto(`${urlOf('react', catalog.mode)}/${STORY}`);
  await page.getByRole('button', { name: /^Toggle addons panel/u }).tap();
  const field = page.getByRole('region', { name: 'Addons' }).getByRole('textbox').first();
  await expect(field).toHaveCSS('font-size', '16px');
  // ツールバーは、入りきらない道具を「…」の箱へ移すために並べ直す。その途中の、まだ描かれていない形を
  // 1 回だけ見ると小さいボタンが見つかることがある（WebKit の CI で 39 回に 2 回）。落ち着いた形を見る
  await expect
    .poll(() =>
      page
        .locator('button:visible')
        .evaluateAll(
          (all, min) =>
            all
              .filter((el) => el.getBoundingClientRect().height < min)
              .map((el) => el.ariaLabel ?? el.textContent),
          FINGER,
        ),
    )
    .toEqual([]);
});

test.describe('on its side', () => {
  test.use({ viewport: { width: 844, height: 342 } });

  test('should put the panel beside the canvas', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${urlOf('react', catalog.mode)}/${STORY}`);
    await page.getByRole('button', { name: /^Toggle addons panel/u }).tap();
    const panel = await page.getByRole('region', { name: 'Addons' }).boundingBox();
    const canvas = await catalog.iframe().boundingBox();
    expect(panel?.x).toBeGreaterThan((canvas?.x ?? 0) + (canvas?.width ?? 0));
    expect(canvas?.height).toBeGreaterThan(200);
  });
});

test.describe('in Japanese', () => {
  test.use({ locale: 'ja' });

  test('should say how many were found in one line', async ({ catalog }) => {
    const { page } = catalog;
    await page.goto(`${urlOf('react', catalog.mode)}/${STORY}`);
    await expect(catalog.previewRoot()).toBeVisible();
    await page.locator('body').press('Control+k');
    await page.getByRole('combobox', { name: '検索' }).fill('button');
    const count = page.getByRole('dialog', { name: '検索' }).getByRole('status');
    await expect(count).toHaveText(/件見つかりました$/u);
    // 文字の行の数。折り返すと 2 つになる
    const lines = await count.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size;
    });
    expect(lines).toBe(1);
  });
});
