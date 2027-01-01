/**
 * Soroe 自身の画面が WCAG 2.2 AA を外れていないかを、axe で画面ごとに、明暗の両方で見る。
 * ストーリーの中身（利用者の部品）は対象外。キーボードの動きは keyboard.spec.ts で見る。
 */
import { readFile } from 'node:fs/promises';

import { devices, type Page } from '@playwright/test';

import { type CatalogPage, expect, test } from './fixtures';

const AXE = new URL('../node_modules/axe-core/axe.min.js', import.meta.url);
const TREE_ROW = /^li\[(?:aria-labelledby|data-item)/u;
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

declare global {
  /** axe をページに入れると、ここに出る。 */
  var axe: {
    run: (
      root: Document,
      options: object,
    ) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }>;
  };
}

type Violation = { id: string; targets: string[] };

/** `rgb(…)` の相対輝度（WCAG の式）。 */
function luminance(color: string): number {
  const [r = 0, g = 0, b = 0] = (color.match(/[\d.]+/gu) ?? []).map((n) => {
    const c = Number(n) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 2 色のコントラスト比。axe は入力欄の案内の文字（placeholder）の色を見ない。 */
function contrast(a: string, b: string): number {
  const [dark = 0, light = 0] = [luminance(a), luminance(b)].toSorted((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

/** 開いている画面の違反。`frame` を渡すと、その中（preview が描く docs ページなど）を見る。 */
async function violations(page: Page, frame?: string): Promise<Violation[]> {
  const target =
    frame === undefined ? page.mainFrame() : page.frame({ url: new RegExp(frame, 'u') });
  if (target === null) throw new Error(`no frame ${frame ?? ''}`);
  // 開く・閉じるの動きが終わってから、色を読む。スクロールに合わせて動くもの（表の見出し）には終わりが無い
  await target.evaluate(async () => {
    const timed = document.getAnimations().filter((a) => a.timeline instanceof DocumentTimeline);
    await Promise.all(timed.map((a) => a.finished.catch(() => undefined)));
  });
  await target.evaluate(await readFile(AXE, 'utf8'));
  const found = await target.evaluate(async (runOnly) => {
    const { violations: all } = await globalThis.axe.run(document, { iframes: false, runOnly });
    return all.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target.join(' ')) }));
  }, RULES);
  return found
    .map(({ id, targets }) => ({
      id,
      // ツリーの行の高さは 28px ある。開いたメニューの下になると、残りの面積で小さいと言われる
      targets: targets.filter(
        (at) =>
          !(id === 'target-size' && TREE_ROW.test(at)) &&
          // ルーラーの数字は目盛りの飾り（aria-hidden）で、ボタンの名前ではない
          !(id === 'label-content-name-mismatch' && at.startsWith('div[data-soroe-ruler')),
      ),
    }))
    .filter(({ targets }) => targets.length > 0);
}

const STORY = 'path=/story/components-button--primary';
type Screen = { query?: string; open?: (catalog: CatalogPage) => Promise<void> };

const panel =
  (name: RegExp) =>
  async ({ page }: CatalogPage): Promise<void> => {
    await page.getByRole('tab', { name }).click();
  };

const SCREENS: Record<string, Screen> = {
  Controls: {},
  Actions: { open: panel(/^Actions/u) },
  Interactions: { open: panel(/^Interactions/u) },
  Accessibility: { open: panel(/^Accessibility/u) },
  Code: { open: panel(/^Code/u) },
  Console: { open: panel(/^Console/u) },
  'the settings menu': {
    open: (catalog) => catalog.settingsButton().click(),
  },
  'the tag filter': {
    open: ({ page }) => page.getByRole('button', { name: /tag filter/iu }).click(),
  },
  'a search without results': {
    open: async (catalog) => {
      await catalog.openSearch();
      await catalog.search().fill('zzzz');
      await expect(catalog.page.getByText('Nothing found.').first()).toBeVisible();
    },
  },
  'a filter that leaves no component': {
    open: async (catalog) => {
      await catalog.filter().fill('zzzz');
      await expect(catalog.page.getByRole('button', { name: 'Search everything' })).toBeVisible();
    },
  },
  'a search with results in docs and descriptions': {
    open: async (catalog) => {
      await catalog.openSearch();
      await catalog.search().fill('icon');
      await expect(catalog.page.getByRole('group', { name: /In docs/u })).toBeVisible();
    },
  },
  'the list of what was opened recently': {
    open: async (catalog) => {
      await catalog.openSearch();
      await expect(catalog.page.getByRole('group', { name: 'Recently opened' })).toBeVisible();
    },
  },
  'a list of the toolbar': {
    open: (catalog) => catalog.toolbar().locator('[aria-haspopup="listbox"]').first().click(),
  },
  'the box of more tools': { open: (catalog) => catalog.moreTools().click() },
  'two versions side by side': { query: `${STORY}&compare=slider` },
  'a device turned by hand': {
    open: async (catalog) => {
      await catalog.pickTool('Viewport', /^iPhone 17 402/u);
      await catalog.page.getByRole('button', { name: 'Device frame' }).click();
      await catalog.page.getByRole('button', { name: 'Turn the device by dragging' }).click();
      await expect(catalog.page.getByRole('slider', { name: 'Turn the device' })).toBeVisible();
    },
  },
  'the grid of components': { query: 'path=/grid/' },
  'the about page': { query: 'path=/settings/about' },
  'the shortcuts page': { query: 'path=/settings/shortcuts' },
  'the language page': { query: 'path=/settings/language' },
  'the theme page': { query: 'path=/settings/theme' },
};

(['light', 'dark'] as const).forEach((colorScheme) => {
  test.describe(`accessibility (${colorScheme})`, () => {
    test.use({ colorScheme });

    Object.entries(SCREENS).forEach(([name, { query = STORY, open }]) => {
      test(`${name} should have no WCAG 2.2 AA violation`, async ({ catalog }) => {
        if (query.startsWith(STORY)) await catalog.open('react', query);
        else {
          await catalog.page.goto(`${catalog.url('react')}/?${query}`);
          await expect(catalog.page.getByRole('heading', { level: 1 })).toBeVisible();
        }
        await open?.(catalog);
        expect(await violations(catalog.page)).toEqual([]);
      });
    });

    test('a story that is not there should have no WCAG 2.2 AA violation', async ({ catalog }) => {
      await catalog.page.goto(`${catalog.url('react')}/iframe.html?id=nope--gone&viewMode=story`);
      await expect(catalog.page.getByRole('heading', { name: 'Story not found' })).toBeVisible();
      expect(await violations(catalog.page)).toEqual([]);
    });

    test('the page of a wrong address should have no WCAG 2.2 AA violation', async ({
      catalog,
    }) => {
      const answer = await catalog.page.goto(`${catalog.url('react')}/old/page`);
      expect(answer?.status()).toBe(404);
      await expect(catalog.page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
      await expect(catalog.page.getByRole('link', { name: 'Open the catalog' })).toBeVisible();
      expect(await violations(catalog.page)).toEqual([]);
    });

    // 色を書かないとブラウザの既定の灰色になり、Safari では薄すぎる
    test('the hint in the filter box should be readable', async ({ catalog }) => {
      await catalog.open('react', STORY);
      const { hint, box } = await catalog.filter().evaluate((el) => ({
        hint: getComputedStyle(el, '::placeholder').color,
        box: getComputedStyle(el).backgroundColor,
      }));
      expect(contrast(hint, box)).toBeGreaterThanOrEqual(4.5);
    });

    test('a row menu should have no WCAG 2.2 AA violation', async ({ catalog, mode }) => {
      test.skip(mode === 'build', 'the row menu is only on the dev server');
      await catalog.open('react', STORY);
      await catalog.page.keyboard.press('Control+Shift+U');
      await expect(catalog.page.getByRole('menuitem').first()).toBeFocused();
      expect(await violations(catalog.page)).toEqual([]);
    });
  });
});

test.describe('on a phone', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent });

  test('the sidebar over a narrow window should have no WCAG 2.2 AA violation', async ({
    catalog,
  }) => {
    await catalog.open('react', STORY);
    await catalog.page.setViewportSize({ width: 320, height: 640 });
    // first the story with the bar at the bottom, and the panel open
    const bar = catalog.page.getByRole('region', { name: 'Navigation' });
    await bar.getByRole('button', { name: /^Toggle addons panel/u }).click();
    expect(await violations(catalog.page)).toEqual([]);
    await bar.getByRole('button', { name: /: Show sidebar$/u }).click();
    await expect(catalog.filter()).toBeVisible();
    expect(await violations(catalog.page)).toEqual([]);
  });
});

test('a picked color should have no WCAG 2.2 AA violation', async ({ catalog }) => {
  await catalog.page.addInitScript(() => {
    class EyeDropper {
      open = () => Promise.resolve({ sRGBHex: '#5b5bd6' });
    }
    Object.assign(globalThis, { EyeDropper });
  });
  await catalog.open('react', STORY);
  await catalog.useTool('Pick a color');
  await expect(catalog.page.getByRole('dialog', { name: 'Picked color' })).toBeVisible();
  expect(await violations(catalog.page)).toEqual([]);
});

test('the drawing tools and a text should have no WCAG 2.2 AA violation', async ({ catalog }) => {
  await catalog.open('addons', 'path=/story/parts-card--plain');
  await catalog.useTool('Draw');
  const bar = catalog.page.getByRole('group', { name: 'Drawing tools' });
  await bar.getByRole('button', { name: 'Text' }).click();
  // このカタログのツリーの行には、タグのバッジの字も入る。見るのはバー
  const found = await violations(catalog.page);
  expect(found.filter(({ id }) => id !== 'label-content-name-mismatch')).toEqual([]);
  await expect(catalog.preview().locator('.glass')).toHaveAttribute('data-tool', 'text');
  await catalog.previewRoot().click({ force: true });
  await expect(catalog.preview().getByRole('textbox', { name: 'Text' })).toBeFocused();
  expect(await violations(catalog.page, String.raw`iframe\.html`)).toEqual([]);
});

test('the rulers and a guide should have no WCAG 2.2 AA violation', async ({ catalog }) => {
  await catalog.open('react', STORY);
  await catalog.page.keyboard.press('m');
  await catalog.preview().getByRole('button', { name: /ruler/iu }).first().press('Enter');
  await expect(catalog.preview().getByRole('slider')).toHaveCount(1);
  expect(await violations(catalog.page, String.raw`iframe\.html`)).toEqual([]);
});

test('a docs page should have no WCAG 2.2 AA violation', async ({ catalog }) => {
  await catalog.open('react', 'path=/docs/components-button--docs');
  expect(await violations(catalog.page, String.raw`iframe\.html`)).toEqual([]);
});

test.describe('in Japanese', () => {
  test.use({ locale: 'ja-JP' });

  test('should say the language of its own words on an English docs page', async ({ catalog }) => {
    await catalog.open('react', 'path=/docs/components-button--docs');
    await expect(catalog.page.locator('html')).toHaveAttribute('lang', 'ja');
    const words = catalog.preview().locator('summary, #stories, th:not(:has(*))');
    await expect(words.first()).toBeVisible();
    expect([
      ...new Set(await words.evaluateAll((all) => all.map((e) => e.getAttribute('lang')))),
    ]).toEqual(['ja']);
  });
});

test('a story that does not exist should have no WCAG 2.2 AA violation', async ({ catalog }) => {
  await catalog.page.goto(`${catalog.url('react')}/?path=/story/components-button--none`);
  await expect(catalog.toolbar()).toBeVisible();
  expect(await violations(catalog.page)).toEqual([]);
  expect(await violations(catalog.page, String.raw`iframe\.html`)).toEqual([]);
});
