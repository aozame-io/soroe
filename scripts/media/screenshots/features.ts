/**
 * ガイドの機能のページに載せる画面。1 つの機能につき 1 枚で、その機能を使っている最中の状態を撮る。
 *
 * 撮るのはショーケース（examples/showcase）。機能を足したら、そこのストーリーに `tryThis` を書くのと一緒に
 * ここに 1 枚足し、その機能のページ（docs/ と 2 つの訳）に貼る。
 */
import { part } from '../../../e2e/part';
import { docs, story, type Feature } from './feature';
import { ADDONS } from './featuresAddons';
import { OLDER } from './featuresOlder';
import { TOOLS } from './featuresTools';

export type { Feature } from './feature';

export const FEATURES: Feature[] = [
  // --- 歩き回る ---
  {
    name: 'search',
    query: story('pages-dashboard--default'),
    async act({ page, t }) {
      await page
        .locator('aside button', { hasText: t('Search') })
        .first()
        .click();
      await page.locator('#soroe-search input').fill('milestone');
      await page.locator('#soroe-search [data-kind="page"]').first().waitFor();
    },
  },
  {
    name: 'tag-filter',
    query: story('components-promobanner--playground'),
    async act({ page }) {
      await page.locator('aside button[aria-haspopup="dialog"]').last().click();
    },
  },
  {
    name: 'settings-menu',
    query: story('pages-dashboard--default'),
    async act({ page }) {
      await page.locator('aside summary[aria-haspopup="menu"]').click();
    },
  },
  { name: 'grid', query: 'path=/grid/', preview: false },
  {
    name: 'grid-list',
    query: 'path=/grid/',
    preview: false,
    async act({ page, t }) {
      await page.getByRole('radio', { name: t('List') }).check({ force: true });
    },
  },
  {
    name: 'composition',
    query: story('vue_components-button--primary'),
    async act({ page }) {
      await page.locator('aside [aria-selected="true"]').scrollIntoViewIfNeeded();
    },
  },
  { name: 'shortcuts', query: 'path=/settings/shortcuts', preview: false },
  {
    name: 'mobile',
    query: story('pages-projects--default'),
    viewport: { width: 390, height: 780 },
    phone: true,
  },
  {
    name: 'tag-badges',
    query: story('components-button--legacy'),
    region: 'sidebar',
    viewport: { width: 1280, height: 560 },
  },
  ...TOOLS,
  ...ADDONS,
  // --- 試験 ---
  {
    name: 'vision-filter',
    query: story('pages-dashboard--default'),
    region: 'main',
    async act({ page, tool, t }) {
      await tool('Vision filter').click();
      await page.getByRole('option', { name: t('Deuteranopia') }).click();
      await tool('Vision filter').click();
    },
  },
  {
    name: 'failing-test',
    query: story('quality-failing-test--forgets-the-number'),
    region: 'main',
    async act({ openPanel }) {
      await openPanel('interactions');
    },
  },
  // --- ドキュメント ---
  {
    name: 'code-panel',
    query: story('components-button--primary'),
    region: 'main',
    async act({ openPanel }) {
      await openPanel('code');
    },
  },
  { name: 'mdx', query: docs('components-button--docs') },
  { name: 'doc-blocks', query: docs('guide-foundations--docs') },
  { name: 'markdown', query: docs('guide-changelog--changelog') },
  // --- 変更を見てもらう ---
  { name: 'review', query: 'path=/review/', preview: false },
  {
    name: 'compare',
    query: story('components-promobanner--playground', '&compare=slider'),
    region: 'main',
  },
  {
    name: 'compare-side-by-side',
    query: story('components-promobanner--playground', '&compare=side'),
    region: 'main',
  },
  {
    name: 'compare-docs',
    query: docs('guide-welcome--docs&compare=slider'),
    region: 'main',
    preview: false,
  },
  // --- dev サーバーだけの画面 ---
  // 試験の結果の印が付く前に撮る
  {
    name: 'changed-stories',
    query: story('components-statcard--up'),
    dev: true,
    async act({ page }) {
      await page
        .locator(`aside ${part('changes')} label`)
        .last()
        .click();
    },
  },
  {
    name: 'test-widget',
    query: story('components-quantitypicker--default'),
    dev: true,
    async act({ page, button, t }) {
      await button('Expand testing module').click();
      await page.getByRole('checkbox', { name: t('Coverage') }).check();
      await page.getByRole('checkbox', { name: t('Accessibility') }).check();
      await button('Run tests').click();
      // 走っている間、このボタンの名前は「実行中」になる
      await page.waitForTimeout(1000);
      await button('Run tests').and(page.locator(':enabled')).waitFor({ timeout: 120_000 });
    },
  },
  ...OLDER,
];
