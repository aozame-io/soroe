/** Interactions パネル: play 関数の段（step）と成否、やり直し。 */
import { expect, test } from './fixtures';
import { part } from './part';

test.describe('addon-interactions', () => {
  test('should step through interactions and pass', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await catalog.viewAddonPanel('Interactions');
    const status = catalog.panelContent().locator(part('play-status'));
    await expect(status).toHaveText('Pass');
    // step() の中の操作も段として並ぶ（Storybook と同じ）
    const steps = catalog.panelContent().locator(`${part('play')} ol > li`);
    await expect(steps.filter({ hasText: 'type "hello"' })).toHaveCount(1);
    await expect(steps.filter({ hasText: 'counter shows 5/10' })).toHaveCount(1);
    await expect(steps.locator(`.soroe-badge-dot.soroe-badge-is-danger`)).toHaveCount(0);
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
  });

  test('should render with mount() inside play and run afterEach', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--prefilled');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent().locator(part('play-status'))).toHaveText('Pass');
    // play の中で mount の前に args を変えたので、最初から値が入っている
    await expect(catalog.previewRoot().locator('input')).toHaveValue('web');
    // afterEach の expect も段として並ぶ
    await expect(catalog.panelContent().locator(`${part('play')} ol > li`)).toHaveCount(2);
  });

  test('should step back and forward with the debugger', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await catalog.viewAddonPanel('Interactions');
    const panel = catalog.panelContent();
    const status = panel.locator(part('play-status'));
    await expect(status).toHaveText('Pass');

    await panel.getByRole('button', { name: 'Go to start' }).click();
    await expect(status).toHaveText('Paused');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('');
    await expect(panel.getByRole('button', { name: 'Go to start' })).toBeDisabled();

    const done = panel.locator(`${part('play')} ol > li:not(${part('is-pending')})`);
    await expect(done).toHaveCount(0);
    await panel.getByRole('button', { name: 'Go forward' }).click();
    await expect(done).not.toHaveCount(0);
    await expect(status).toHaveText('Paused');

    await panel.getByRole('button', { name: 'Go to end' }).click();
    await expect(status).toHaveText('Pass');
    await expect(catalog.previewRoot().locator('input')).toHaveValue('hello');
  });

  test('should rerun the play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/patterns-loginform--invalid-submit');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent().locator(part('play-status'))).toHaveText('Pass');
    await catalog.panelContent().getByRole('button', { name: 'Rerun' }).click();
    await expect(catalog.panelContent().locator(part('play-status'))).toHaveText('Pass');
    await expect(catalog.previewRoot()).toContainText('Enter a valid email');
  });

  test('should wait for the user when stories are not to run on opening', async ({ catalog }) => {
    const { page } = catalog;
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await catalog.viewAddonPanel('Interactions');
    const panel = catalog.panelContent();
    const status = panel.locator(part('play-status'));
    const input = catalog.previewRoot().locator('input');
    const run = page.getByRole('button', { name: 'Run interactions' });
    await expect(status).toHaveText('Pass');
    await expect(run).toHaveCount(0);
    await panel.getByText('Run when a story opens').click();

    // 開き直しても覚えている
    await page.reload();
    await expect(status).toHaveText('Paused');
    await expect(input).toHaveValue('');
    await run.click();
    await expect(status).toHaveText('Pass');
    await expect(input).toHaveValue('hello');
    await expect(run).toHaveCount(0);

    // 再マウントで最初の姿に戻り、パネルのボタンでも動く
    await page.getByRole('button', { name: /^Remount component/u }).click();
    await expect(status).toHaveText('Paused');
    await expect(input).toHaveValue('');
    await panel.getByRole('button', { name: 'Run', exact: true }).click();
    await expect(input).toHaveValue('hello');

    // mount() を play の中で呼ぶストーリーも、最初の操作の前まで描く
    await catalog.navigateToStory('components-forms-textfield--prefilled');
    await expect(input).toHaveValue('web');
    await expect(status).toHaveText('Paused');
  });

  test('should not play in an embedded story', async ({ catalog }) => {
    const story = `${catalog.url('react')}/iframe.html?id=components-forms-textfield--typing`;
    const input = catalog.page.locator('#storybook-root input');
    await catalog.page.goto(story);
    await expect(input).toHaveValue('hello');
    await catalog.page.goto(`${story}&embed=true`);
    await expect(input).toHaveValue('');
  });

  test('should mark the tab of a story with a play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-forms-textfield--typing');
    await expect(
      catalog.page.getByRole('tab', { name: /^Interactions/u }).locator('.soroe-badge-dot'),
    ).toHaveClass(/is-success/u);
  });

  test('should say when a story has no play function', async ({ catalog }) => {
    await catalog.open('react', 'path=/story/components-button--primary');
    await catalog.viewAddonPanel('Interactions');
    await expect(catalog.panelContent()).toContainText('This story has no play function.');
  });
});
