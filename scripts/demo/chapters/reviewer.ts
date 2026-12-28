/** デモの台本: 変更をレビューする人の場面。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Chapter } from './chapter';

/** メモに書く文 */
const NOTE = {
  en: 'Make this number bigger',
  ja: 'この数字をもっと大きく',
  zh: '把这个数字放大',
} as const;

export const REVIEWER: Chapter[] = [
  {
    name: 'changes',
    who: 'reviewer',
    reviewed: true,
    title: { en: 'See only what changed', ja: '変わった所だけを見る', zh: '只看有变化的地方' },
    query: 'path=/review/&nav=false&panel=false',
    preview: false,
    async act({ page, button, say, click, pause }) {
      await page.locator('button:has(iframe)').first().waitFor();
      await say({
        en: 'The parts and screens that this change may affect are listed for you.',
        ja: 'この変更で見た目が変わりそうな部品と画面が、一覧になります。',
        zh: '这里列出了可能受此次变更影响的组件和页面。',
      });
      await pause(1000);
      await say({
        en: 'Open one, and go through them in order.',
        ja: '1 つ開いて、順に見ていきます。',
        zh: '打开一个，然后依次查看。',
      });
      await click(page.locator('button[aria-label*="PromoBanner / Playground"]'));
      await pause(1500);
      await click(button('Next story'));
      await pause(1500);
      await click(button('Next story'));
      await pause(1500);
      await say({
        en: 'Back in the list, the ones you opened are marked as seen.',
        ja: '一覧に戻ると、見たものに「確認済み」の印が付いています。',
        zh: '回到列表，看过的项目会带有“已查看”标记。',
      });
      await click(button('Back to review'));
      await pause(2500);
    },
  },
  {
    name: 'compare',
    who: 'reviewer',
    reviewed: true,
    title: { en: 'Before and after', ja: '変更前と変更後を比べる', zh: '对比变更前后' },
    query: story('components-promobanner--playground', '&compare=slider&panel=false&nav=false'),
    async act({ page, t, say, click, drag, pause }) {
      const handle = page.getByRole('slider').first();
      const box = await handle.boundingBox();
      if (box === null) throw new Error('スライダーが無い');
      const y = box.y + box.height / 2;
      const x = box.x + box.width / 2;
      await say({
        en: 'Left is before, right is after. Drag the line to compare.',
        ja: '左が変更前、右が変更後です。線を動かして見比べます。',
        zh: '左边是变更前，右边是变更后。拖动分隔线进行对比。',
      });
      await drag([
        { x, y },
        { x: x - 230, y },
        { x: x + 230, y },
        { x, y },
      ]);
      await say({
        en: 'Or side by side.',
        ja: '並べて見ることもできます。',
        zh: '也可以并排查看。',
      });
      await click(page.getByText(t('Side by side'), { exact: true }));
      await pause(1500);
      await say({
        en: '“Difference” lights up from where the change starts.',
        ja: '「差分」では、変わり始めた所から明るくなります。',
        zh: '“差异”视图会从变化开始的地方亮起。',
      });
      await click(page.getByText(t('Difference'), { exact: true }));
      await pause(2500);
    },
  },
  {
    name: 'notes',
    who: 'reviewer',
    title: { en: 'Pass on what to fix', ja: '直してほしい所を伝える', zh: '说明需要修改的地方' },
    query: story('components-statcard--down'),
    async act({ page, preview, panelBody, tool, t, locale, say, click, type, pause }) {
      await say({
        en: 'Pick the element you want changed, and write a note.',
        ja: '直してほしい所を押して、メモを書きます。',
        zh: '点击想修改的地方，写下备注。',
      });
      await click(tool('Add a note'));
      await click(preview.locator('.stat__value').first());
      await page.getByRole('textbox', { name: t('Note') }).waitFor();
      await type(NOTE[locale]);
      await click(panelBody.getByRole('button', { name: t('Add note'), exact: true }));
      await preview.locator('[data-soroe-pin]').waitFor();
      await say({
        en: 'A numbered pin marks the place. Copy the notes, and paste them into a pull request.',
        ja: '番号のピンが付きました。コピーして、プルリクエストに貼れます。',
        zh: '编号图钉标出了位置。复制备注后，可以粘贴到拉取请求中。',
      });
      await click(panelBody.getByRole('button', { name: t('Copy as Markdown') }));
      await pause(2200);
    },
  },
];
