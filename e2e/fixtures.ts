/**
 * E2E の共通部品。spec は `test` と `expect` をここから読む。
 *
 * `catalog` は 1 つの例のカタログを開いて操作する薄い窓口（Storybook 本体の E2E の `SbPage` に当たる）。
 * **判定は spec に書き、ここにはロケーターと「待つ」だけを置く。** ここにロジックを溜めると、
 * E2E の部品そのものを別に試験しないといけなくなるため。
 */
import { test as base, expect, type FrameLocator, type Locator, type Page } from '@playwright/test';

import { isRecord } from '../src/shared/guards';
import { part } from './part';
import { urlOf, type Catalog, type Mode } from './servers';

export { expect } from '@playwright/test';

export type CatalogOptions = { mode: Mode };

export class CatalogPage {
  readonly page: Page;
  readonly mode: Mode;

  constructor(page: Page, mode: Mode) {
    this.page = page;
    this.mode = mode;
  }

  /** 例のカタログを開く。`query` は `?` より後ろ（`path=/story/...&args=...` など）。 */
  async open(catalog: Catalog, query = ''): Promise<void> {
    await this.page.goto(`${this.url(catalog)}/${query === '' ? '' : `?${query}`}`);
    await this.waitUntilLoaded();
  }

  url(catalog: Catalog): string {
    return urlOf(catalog, this.mode);
  }

  /** サイドバーが出て、選んだストーリー（か docs）が描画し終わるまで待つ。 */
  async waitUntilLoaded(): Promise<void> {
    await expect(this.page.getByRole('tree').first()).toBeVisible();
    await expect(this.rendered()).toBeVisible();
  }

  /** 描画が済んだ preview の中身（ストーリーなら #storybook-root、docs なら #docs-root）。 */
  rendered(): Locator {
    return this.preview().locator('#storybook-root:not(:empty), #docs-root:not([hidden])').first();
  }

  /** サイドバーのストーリー・docs の行。 */
  sidebarItem(id: string): Locator {
    return this.page.locator(`${part('sidebar')} [data-id="${id}"]`);
  }

  /** サイドバーからストーリーを開き、描画を待つ。閉じているグループ・コンポーネントは開いてからたどる。 */
  async navigateToStory(id: string): Promise<void> {
    const item = this.sidebarItem(id);
    if (!(await item.isVisible())) await this.expandTo(id);
    await item.click();
    await expect(item).toHaveClass(/is-selected/u);
    await this.waitUntilLoaded();
  }

  /** index.json の title をたどって、サイドバーの枝を上から順に開く（人がクリックするのと同じ）。 */
  private async expandTo(id: string): Promise<void> {
    const res = await this.page.request.get(new URL('index.json', this.page.url()).href);
    const index: unknown = await res.json();
    const entry = isRecord(index) && isRecord(index['entries']) ? index['entries'][id] : undefined;
    const title = isRecord(entry) ? entry['title'] : undefined;
    if (typeof title !== 'string') throw new Error(`no index entry "${id}"`);
    await this.expandPath(this.page.getByRole('tree'), title.split('/'));
  }

  /** 枝を 1 段ずつ開く。上の段が開くまで下の段は DOM に無いので、順番に待つ。 */
  private async expandPath(level: Locator, [name, ...rest]: string[]): Promise<void> {
    if (name === undefined) return;
    const branch = level.locator(':scope > li[role="treeitem"]').filter({
      has: this.page.locator(`:scope > ${part('row')} > ${part('node')}`, {
        hasText: new RegExp(`^${name}$`, 'u'),
      }),
    });
    if ((await branch.getAttribute('aria-expanded')) === 'false') {
      await branch.locator(`:scope > ${part('row')} > ${part('node')}`).click();
    }
    await this.expandPath(branch.locator(':scope + li[role="none"] > ul'), rest);
  }

  /** サイドバーを、コンポーネントの名前で絞り込む欄。 */
  filter(): Locator {
    return this.page.getByRole('searchbox', { name: 'Filter components' });
  }

  /** 検索の窓の欄。窓は `openSearch` で開く。 */
  search(): Locator {
    return this.page.getByRole('combobox', { name: 'Search' });
  }

  /** 検索の窓の行。ツールバーの選択肢も option なので、窓の中だけを見る。 */
  found(name?: RegExp | string): Locator {
    const list = this.page.getByRole('listbox', { name: 'Search' });
    return list.getByRole('option', name === undefined ? {} : { name });
  }

  async openSearch(): Promise<void> {
    await this.page.locator('body').press('Control+k');
    await expect(this.search()).toBeFocused();
  }

  preview(): FrameLocator {
    return this.page.frameLocator('#storybook-preview-iframe');
  }

  /** preview の中のストーリーの根。 */
  previewRoot(): Locator {
    return this.preview().locator('#storybook-root');
  }

  docsRoot(): Locator {
    return this.preview().locator('#docs-root');
  }

  previewBody(): Locator {
    return this.preview().locator('body');
  }

  iframe(): Locator {
    return this.page.locator('#storybook-preview-iframe');
  }

  toolbar(): Locator {
    return this.page.getByRole('toolbar');
  }

  /**
   * ツールバーのボタン（aria-label の頭で探す。後ろに付くショートカットの表記は OS で変わる）。
   * 入りきらずに「…」の中にあるものも返す。押すときは `useTool` を使う。
   */
  tool(name: string): Locator {
    return this.toolbar().getByRole('button', {
      name: new RegExp(`^${RegExp.escape(name)}`, 'u'),
      includeHidden: true,
    });
  }

  /** サイドバーの設定のメニューを開くボタン。`<summary>` なので、役割では探せない。 */
  settingsButton(): Locator {
    return this.page.locator(`${part('sidebar-menu')} summary`); // 名前は画面の言語で変わる
  }

  /** 入りきらない道具が入っている「…」のボタン。 */
  moreTools(): Locator {
    return this.toolbar().locator('[data-more-tools]'); // 名前は画面の言語で変わる
  }

  /** ツールバーのボタンを押す。「…」の中にあれば、先に開く。 */
  async useTool(name: string): Promise<void> {
    await this.press(this.tool(name));
  }

  private async press(tool: Locator): Promise<void> {
    await tool.waitFor({ state: 'attached' });
    if (!(await tool.isVisible())) await this.moreTools().click();
    await tool.click();
  }

  /** ツールバーの選択肢（背景・ビューポート・globals）。 */
  toolSelect(name: string): Locator {
    const label = new RegExp(`^${RegExp.escape(name)}(?:: |$)`, 'u');
    return this.toolbar().getByRole('button', { name: label, includeHidden: true });
  }

  /** ツールバーの選択肢を開いて、1 つ選ぶ。 */
  async pickTool(name: string, option: string | RegExp): Promise<void> {
    await this.press(this.toolSelect(name));
    const list = this.page.getByRole('listbox');
    await list.getByRole('option', { name: option }).click();
    await expect(list).toHaveCount(0);
  }

  /** アドオンパネルのタブを開く。 */
  async viewAddonPanel(name: string): Promise<void> {
    const tab = this.page.getByRole('tab', { name: new RegExp(`^${name}`, 'u') });
    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
  }

  panelContent(): Locator {
    return this.page.locator(part('panel-body'));
  }

  /** Controls の 1 行（引数の名前で探す）。 */
  controlRow(arg: string): Locator {
    return this.panelContent()
      .locator('tbody tr')
      .filter({
        has: this.page.locator('td:first-child > span', { hasText: new RegExp(`^${arg}$`, 'u') }),
      });
  }
}

export const test = base.extend<{ catalog: CatalogPage }, CatalogOptions>({
  mode: ['dev', { option: true, scope: 'worker' }],
  // 第 2 引数は Playwright の慣習では `use` だが、React のフックと誤認されるので名前を変える
  catalog: async ({ page, mode }, provide) => {
    await provide(new CatalogPage(page, mode));
  },
});

/** セレクトの矢印と、右の枠とのあいだ（px）。矢印は、右端からの距離で置いた背景の絵。 */
export async function arrowGap(select: Locator): Promise<number> {
  const position = await select.evaluate((el) => {
    const { backgroundImage, backgroundPositionX } = getComputedStyle(el);
    return backgroundImage === 'none' ? 'none' : backgroundPositionX;
  });
  // ブラウザーによって「right 9px」か「calc(100% - 9px)」
  const gap = /(?:right |100% - )([\d.]+)px/u.exec(position)?.[1];
  if (gap === undefined) throw new Error(`矢印が右端から置かれていない: ${position}`);
  return Number(gap);
}
