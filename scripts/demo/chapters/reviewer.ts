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
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ page, button, say, click, moveTo, pause }) {
      const mode = button('Compare mode');
      await say({
        en: 'To see what changed, there is a compare mode button at the top left.',
        ja: '変わった所を見る|「比較モード」のボタンが、|左上にあります。',
        zh: '要查看有变化的地方，左上角有“比较模式”按钮。',
      });
      await moveTo(mode);
      await say({
        en: 'Click it, and the first change opens, before and after.',
        ja: 'これを押すと、|最初に変わった部品が、|変更前と変更後を重ねて開きます。',
        zh: '点击后，会打开第一个有变化的组件，并对比变更前后。',
      });
      await click(mode);
      await pause(1500);
      await say({
        en: 'All that changed can also be seen side by side.',
        ja: '変わったものを、|並べて見ることもできます。',
        zh: '也可以并排查看所有变化。',
      });
      await click(button('See all changes'));
      await pause(2500);
      await click(page.getByRole('link', { name: 'StatCard' }));
      await pause(1200);
      await say({
        en: 'Then go through them in order.',
        ja: 'ボタンで次へ|進みながら、順に見て|いきます。',
        zh: '然后依次查看。',
      });
      await click(button('Next story'));
      await click(button('Next story'));
      await pause(2000);
    },
  },
  {
    name: 'compare',
    who: 'reviewer',
    reviewed: true,
    title: { en: 'Before and after', ja: '変更前と変更後を比べる', zh: '对比变更前后' },
    query: story('components-promobanner--playground', '&panel=false&nav=false'),
    async act({ page, tool, t, say, click, drag, pause }) {
      await say({
        en: 'Open the story you want to check, and press Compare in the toolbar.',
        ja: '見たいストーリーを開いて、上の比較ボタンを|押します。',
        zh: '打开想查看的故事，点击工具栏中的对比按钮。',
      });
      await click(tool('Compare before and after'));
      const handle = page.getByRole('slider').first();
      const box = await handle.boundingBox();
      if (box === null) throw new Error('スライダーが無い');
      const y = box.y + box.height / 2;
      const x = box.x + box.width / 2;
      await say({
        en: 'Left is before, right is after. Drag the line to compare.',
        ja: '左が変更前、右が変更後です。線を動かして|見比べます。',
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
        ja: '左右に並べて|見ることもできます。',
        zh: '也可以并排查看。',
      });
      await click(page.getByText(t('Side by side'), { exact: true }));
      await pause(1500);
      await say({
        en: '“Difference” lights up from where the change starts.',
        ja: '「差分」では、|変わり始めた所から明るくなります。',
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
        en: 'Take the pin tool, pick the element you want changed, and write a note.',
        ja: 'ピンの道具で、|直してほしい所を押して|、メモを書きます。',
        zh: '用图钉工具点击想修改的地方，写下备注。',
      });
      await click(tool('Add a note'));
      await click(preview.locator('.stat__value').first());
      await page.getByRole('textbox', { name: t('Note') }).waitFor();
      await type(NOTE[locale]);
      await say({
        en: 'Add it, and a numbered pin marks the place.',
        ja: 'メモを追加すると|、番号のピンが付きます。',
        zh: '添加后，编号图钉会标出位置。',
      });
      await click(panelBody.getByRole('button', { name: t('Add note'), exact: true }));
      await preview.locator('[data-soroe-pin]').waitFor();
      await say({
        en: 'Copy all the notes at once, and share them.',
        ja: '書いたメモは、まとめて|コピーして伝えられます。',
        zh: '可以一次复制全部备注，发给别人。',
      });
      await click(panelBody.getByRole('button', { name: t('Copy as Markdown') }));
      await pause(1500);
    },
  },
];
