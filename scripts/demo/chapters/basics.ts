/** デモの台本: 基本の使い方。書き方は index.ts。 */
import type { Locator, Page } from '@playwright/test';

import { story } from '../../screenshots/feature';
import { LABEL, type Chapter } from './chapter';

/** サイドバーの部品の行。閉じているので、押して中のストーリーを出す */
const branch = (page: Page, name: string): Locator =>
  page.locator('aside').getByRole('treeitem').getByRole('button', { name, exact: true });

export const BASICS: Chapter[] = [
  {
    name: 'browse',
    who: 'basics',
    title: { en: 'Find a component', ja: '部品を探す', zh: '查找组件' },
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ page, preview, t, say, click, type, pause }) {
      await say({
        en: 'Every component and page of the app is listed on the left.',
        ja: '左に、アプリの部品とページがすべて並びます。',
        zh: '左侧列出了应用的所有组件和页面。',
      });
      await say({
        en: 'Open the projects page, for example, and only that screen is drawn.',
        ja: 'たとえば、プロジェクトのページを|選んで開くと|、その画面だけが描かれます。',
        zh: '比如打开项目页面，就只会绘制这一个画面。',
      });
      await click(branch(page, 'Projects'));
      await click(page.locator('aside [data-id="pages-projects--default"]'));
      await preview.locator('#storybook-root:not(:empty)').waitFor();
      await say({
        en: 'Search looks inside the documentation too.',
        ja: '検索は、|名前だけでなく、ドキュメントの|本文からも探します。',
        zh: '搜索也会查找文档正文。',
      });
      await click(page.getByPlaceholder(t('Find components')));
      await type('milestone');
      await pause(300);
      await click(page.locator('aside section[aria-labelledby="soroe-text-results"] a').last());
      await preview.locator('#docs-root:not([hidden])').waitFor();
      await pause(2000);
    },
  },
  {
    name: 'controls',
    who: 'basics',
    title: {
      en: 'Change it without code',
      ja: 'コードを書かずに変えてみる',
      zh: '无需写代码即可修改',
    },
    query: story('components-button--primary'),
    async act({ page, preview, panelBody, locale, openPanel, say, click, moveTo, type, pause }) {
      await say({
        en: 'The panel below lists what this button accepts.',
        ja: '下のパネルに|、このボタンに渡せる値が並びます。',
        zh: '下方面板列出了这个按钮接受的属性。',
      });
      await moveTo(panelBody.getByRole('textbox').first());
      await say({
        en: 'Type something, and it is drawn at once.',
        ja: '文字を|打つと、すぐ画面に出ます。',
        zh: '输入文字后，会立即显示。',
      });
      await click(panelBody.getByRole('textbox').first());
      await page.keyboard.press('ControlOrMeta+A');
      await type(LABEL[locale]);
      await say({
        en: 'Pick a variant, and the look changes too.',
        ja: '見た目の種類も、|選ぶだけで|、すぐに|切り替わります。',
        zh: '选择一种样式，外观也会随之切换。',
      });
      await click(panelBody.getByRole('radio', { name: 'secondary' }));
      await click(panelBody.getByRole('radio', { name: 'ghost' }));
      await click(panelBody.getByRole('radio', { name: 'primary' }));
      await say({
        en: 'Actions shows what the button calls when it is clicked.',
        ja: '「アクション」のタブには|、ボタンを押すと|呼ばれた関数が残ります。',
        zh: '“操作”面板会记录点击时调用的函数。',
      });
      await openPanel('actions');
      await click(preview.getByRole('button').first());
      await click(preview.getByRole('button').first());
      await pause(1500);
    },
  },
  {
    name: 'interactions',
    who: 'basics',
    title: { en: 'Watch a test, step by step', ja: 'テストを 1 手ずつ見る', zh: '逐步查看测试' },
    query: story('pages-newproject--from-name-to-invite'),
    panel: 'interactions',
    async act({ button, say, click, pause }) {
      await say({
        en: 'This story fills in the form for a new project by itself. That is a test.',
        ja: 'このストーリーは、プロジェクトの作成を自動で|行います。これがテストです。',
        zh: '这个故事会自动填写新项目的表单，这就是一个测试。',
      });
      await click(button('Rerun'));
      await pause(1800);
      await say({
        en: 'Step back through it, and the screen goes back too.',
        ja: '1 手ずつ|戻すと、|画面もそのときの|状態に戻ります。',
        zh: '逐步后退，画面也会回到当时的状态。',
      });
      await click(button('Go back'));
      await click(button('Go back'));
      await click(button('Go back'));
      await pause(2000);
    },
  },
  {
    name: 'accessibility',
    who: 'basics',
    title: {
      en: 'Can everyone read it?',
      ja: 'だれにでも読めるか調べる',
      zh: '检查是否人人都能阅读',
    },
    query: story('quality-accessibility--too-faint'),
    panel: 'a11y',
    async act({ page, preview, say, click, pause }) {
      await say({
        en: 'This text is too faint. The check says which element, and why.',
        ja: 'この文字は薄すぎます。どこが、なぜ読みにくいのかを教えてくれます。',
        zh: '这段文字太淡。检查会指出是哪个元素以及原因。',
      });
      await say({
        en: 'With a darker color, the problem is gone.',
        ja: '色を濃くすると|、問題が消えます。',
        zh: '加深颜色后，问题消失了。',
      });
      await click(page.locator('aside [data-id="quality-accessibility--fixed"]'));
      await preview.locator('.hint:not(.hint--faint)').waitFor();
      await pause(1500);
    },
  },
  {
    name: 'draw',
    who: 'basics',
    title: { en: 'Point at what you mean', ja: '画面に描いて伝える', zh: '在画面上标注' },
    query: story('components-statcard--down', '&panel=false'),
    async act({ preview, tool, button, pointIn, say, click, drag, pause }) {
      await say({
        en: 'Draw on the screen to show someone what you mean.',
        ja: '気になる所を、|画面に直接|描いて伝えられます。',
        zh: '可以直接在画面上标出想说明的地方。',
      });
      await click(tool('Draw'));
      const { x, y } = await pointIn(preview.locator('.stat__value').first());
      await drag(
        Array.from({ length: 25 }, (_, step) => {
          const angle = (step / 24) * Math.PI * 2.1 - Math.PI;
          return { x: x + Math.cos(angle) * 92, y: y + Math.sin(angle) * 34 };
        }),
      );
      await say({
        en: 'Add arrows and text too.',
        ja: '矢印や文字も|足せます。',
        zh: '还可以添加箭头和文字。',
      });
      await click(button('Arrow'));
      await drag([
        { x: x + 260, y: y - 120 },
        { x: x + 110, y: y - 30 },
      ]);
      await pause(1800);
    },
  },
];
