/** Accessibility パネル: タブを開いたときだけ axe が走り、結果が出て、やり直せる。違反の強調表示と色覚シミュレーター。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('addon-a11y', () => {
  test('should run axe and report no violations', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Accessibility');
    await expect(catalog.panelContent()).toContainText('No violations found.');
  });

  test('should list the checks that passed', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Accessibility');
    await catalog
      .panelContent()
      .getByRole('tab', { name: /^Passes/u })
      .click();
    await expect(catalog.panelContent().getByRole('link', { name: 'button-name' })).toBeVisible();
  });

  test('should report violations after the story changes', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Accessibility');
    await expect(catalog.panelContent()).toContainText('No violations found.');
    // 空のラベルのボタンは axe の button-name に引っかかる
    await catalog.viewAddonPanel('Controls');
    await catalog.controlRow('label').getByRole('textbox').fill('');
    await catalog.viewAddonPanel('Accessibility');
    await catalog.panelContent().getByRole('button', { name: 'Rerun' }).click();
    await expect(catalog.panelContent()).toContainText(/\d+ violations?/u);
    await expect(catalog.panelContent().getByRole('link', { name: 'button-name' })).toBeVisible();
  });

  test('should not load axe while the tab is closed', async ({ catalog }) => {
    const axe: string[] = [];
    // ファイル名が axe で始まるものだけを見る（axe-core/…、axe.min-<hash>.js）。「axe」を含むだけだと、
    // manager-0xaxedj9.js のように、ハッシュにたまたま axe が入ったファイルまで拾う
    catalog.page.on('request', (r) => {
      if (/\/axe[.-]/u.test(new URL(r.url()).pathname)) axe.push(r.url());
    });
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Controls');
    await expect(catalog.previewRoot().getByRole('button')).toBeVisible();
    // let late requests land, so a lazy load right after the render is not missed
    await catalog.page.waitForLoadState('networkidle');
    expect(axe).toEqual([]);
  });

  test('should highlight violating elements and jump to them', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary&args=label:');
    await catalog.viewAddonPanel('Accessibility');
    await expect(catalog.panelContent()).toContainText(/\d+ violations?/u);
    const boxes = catalog.preview().locator('#storybook-highlights-root > div[data-highlight-id]');
    await expect(boxes).toHaveCount(0);
    await catalog
      .panelContent()
      .getByRole('button', { name: 'Highlight elements with accessibility test results' })
      .click();
    await expect(boxes.first()).toBeVisible();
    // 強調した要素をクリックするとメニューが開き、直し方を選ぶとパネルでその違反が選ばれる
    await boxes.first().click();
    const menu = catalog.preview().locator('#storybook-highlights-menu');
    await expect(menu).toBeVisible();
    expect(await menu.evaluate((m) => m.matches(':popover-open'))).toBe(true);
    await menu.getByRole('button', { name: 'Learn how to resolve this violation' }).first().click();
    await expect(catalog.panelContent().locator(`li${part('is-selected')}`)).toHaveCount(1);
    await catalog.panelContent().getByRole('button', { name: 'Jump to element' }).first().click();
    // the element blinks (SCROLL_INTO_VIEW's highlight, drawn on the same box)
    await expect(boxes.first()).toHaveCSS('animation-name', /^kf-/u);
    await catalog
      .panelContent()
      .getByRole('button', { name: 'Hide accessibility test result highlights' })
      .click();
    // the blink keeps its box for 3.5 s after the jump, longer than half the default expect timeout
    await expect(boxes).toHaveCount(0, { timeout: 10_000 });
  });

  test('should open the menu of a highlighted element with the keyboard', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary&args=label:');
    await catalog.viewAddonPanel('Accessibility');
    await catalog
      .panelContent()
      .getByRole('button', { name: 'Highlight elements with accessibility test results' })
      .click();
    const box = catalog.preview().locator('#storybook-highlights-root > div[role=button]').first();
    await box.focus();
    await catalog.page.keyboard.press('Enter');
    const menu = catalog.preview().getByRole('dialog');
    await expect(menu).toBeVisible();
    await expect(menu.locator('button:focus')).toHaveCount(1);
    await catalog.page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(box).toBeFocused();
  });

  test('should simulate vision deficiencies on the story only', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.pickTool('Vision filter', 'Deuteranopia');
    await expect(catalog.previewBody()).toHaveCSS('filter', /storybook-a11y-vision-deuteranopia/u);
    expect(new URL(catalog.page.url()).searchParams.get('globals')).toBe('vision:deuteranopia');
    await catalog.pickTool('Vision filter', 'Reset color filter');
    await expect(catalog.previewBody()).toHaveCSS('filter', 'none');
  });
});
