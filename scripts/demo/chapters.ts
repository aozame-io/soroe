/**
 * デモの台本。1 章で 1 つの機能を、字幕と操作で見せる。題材はショーケース（examples/showcase）の dev サーバー。
 *
 * 章を足すときは、CHAPTERS に 1 つ書くだけでよい。字幕（`say`）は「これから何をするか」を先に言い、そのあとで手を動かす。
 * 画面の言葉は言語で変わるので、ボタンは英語の文言（`tool`・`button`）で指す（scripts/screenshots/ui.ts）。
 */
import type { Locator, Page } from '@playwright/test';

import { story } from '../screenshots/feature';
import type { Stage, Text } from './stage';

export type Chapter = {
  /** コマンドで選ぶ名前。動画のファイル名にもなる */
  name: string;
  title: Text;
  /** カタログの URL の `?` より後ろ */
  query: string;
  act: (stage: Stage) => Promise<void>;
};

const LABEL = { en: 'Buy two bags', ja: '2 袋まとめて買う', zh: '一次买两袋' } as const;

/** サイドバーの部品の行。閉じているので、押して中のストーリーを出す */
const branch = (page: Page, name: string): Locator =>
  page.locator('aside').getByRole('treeitem').getByRole('button', { name, exact: true });

export const CHAPTERS: Chapter[] = [
  {
    name: 'browse',
    title: { en: 'Find a component', ja: '部品を探す', zh: '查找组件' },
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ page, preview, t, say, click, type, pause }) {
      await say({
        en: 'Every component and page of the app is listed on the left.',
        ja: '左に、アプリの部品とページがすべて並びます。',
        zh: '左侧列出了应用的所有组件和页面。',
      });
      await click(branch(page, 'Storefront'));
      await click(page.locator('aside [data-id="pages-storefront--default"]'));
      await preview.locator('#storybook-root:not(:empty)').waitFor();
      await say({
        en: 'Click one, and only that part of the app is drawn.',
        ja: '選ぶと、その画面だけが描かれます。',
        zh: '点击后，只会绘制这一部分。',
      });
      await say({
        en: 'Search looks inside the documentation too.',
        ja: '検索は、ドキュメントの本文からも探します。',
        zh: '搜索也会查找文档正文。',
      });
      await click(page.getByPlaceholder(t('Find components')));
      await type('roast');
      await pause(900);
      await click(page.locator('aside section[aria-labelledby="soroe-text-results"] a').last());
      await preview.locator('#docs-root:not([hidden])').waitFor();
      await pause(2000);
    },
  },
  {
    name: 'controls',
    title: {
      en: 'Change it without code',
      ja: 'コードを書かずに変えてみる',
      zh: '无需写代码即可修改',
    },
    query: story('components-button--primary'),
    async act({ page, preview, panelBody, locale, openPanel, say, click, type, pause }) {
      await say({
        en: 'The panel below lists what this button accepts.',
        ja: '下のパネルに、このボタンに渡せる値が並びます。',
        zh: '下方面板列出了这个按钮接受的属性。',
      });
      await click(panelBody.getByRole('textbox').first());
      await page.keyboard.press('ControlOrMeta+A');
      await type(LABEL[locale]);
      await say({
        en: 'What you type is drawn at once.',
        ja: '打った文字は、すぐ画面に出ます。',
        zh: '输入的内容会立即显示。',
      });
      await click(panelBody.getByRole('radio', { name: 'danger' }));
      await pause(500);
      await click(panelBody.getByRole('radio', { name: 'ghost' }));
      await pause(500);
      await click(panelBody.getByRole('radio', { name: 'primary' }));
      await say({
        en: 'Actions shows what the button calls when it is clicked.',
        ja: '「アクション」には、押したときに呼ばれた関数が残ります。',
        zh: '“操作”面板会记录点击时调用的函数。',
      });
      await openPanel('actions');
      await click(preview.getByRole('button').first());
      await click(preview.getByRole('button').first());
      await pause(1500);
    },
  },
  {
    name: 'screens',
    title: { en: 'Phones and dark mode', ja: 'スマホ幅とダークモード', zh: '手机尺寸与深色模式' },
    query: story('pages-storefront--default', '&panel=false'),
    async act({ page, tool, button, say, click, pause }) {
      await say({
        en: 'See the same page at the size of a phone.',
        ja: '同じ画面を、スマートフォンの大きさで見てみます。',
        zh: '以手机尺寸查看同一页面。',
      });
      await click(tool('Viewport'));
      await click(page.locator('[role="option"][data-value="phone"]'));
      await pause(900);
      await click(button('Device frame'));
      await pause(900);
      await say({ en: 'Turn it on its side.', ja: '横向きにもできます。', zh: '也可以横过来。' });
      await click(button('Rotate viewport'));
      await pause(1200);
      await say({
        en: 'And in dark mode.',
        ja: 'ダークモードにも、1 回で切り替わります。',
        zh: '一键切换到深色模式。',
      });
      await click(tool('Change theme to dark mode'));
      await pause(2000);
    },
  },
  {
    name: 'interactions',
    title: { en: 'Watch a test, step by step', ja: 'テストを 1 手ずつ見る', zh: '逐步查看测试' },
    query: story('pages-checkout--from-cart-to-order'),
    async act({ openPanel, button, say, click, pause }) {
      await openPanel('interactions');
      await say({
        en: 'This story fills in the order form by itself. That is a test.',
        ja: 'このストーリーは、注文の入力を自動で行います。これがテストです。',
        zh: '这个故事会自动填写订单，这就是一个测试。',
      });
      await click(button('Rerun'));
      await pause(2500);
      await say({
        en: 'Step back through it, and the screen goes back too.',
        ja: '1 手ずつ戻すと、画面もそのときの状態に戻ります。',
        zh: '逐步后退，画面也会回到当时的状态。',
      });
      await click(button('Go back'));
      await pause(700);
      await click(button('Go back'));
      await pause(700);
      await click(button('Go back'));
      await pause(2000);
    },
  },
  {
    name: 'accessibility',
    title: {
      en: 'Can everyone read it?',
      ja: 'だれにでも読めるか調べる',
      zh: '检查是否人人都能阅读',
    },
    query: story('quality-accessibility--too-faint'),
    async act({ page, preview, openPanel, say, click, pause }) {
      await openPanel('a11y');
      await say({
        en: 'This text is too faint. The check says which element, and why.',
        ja: 'この文字は薄すぎます。どこが、なぜ読みにくいのかを教えてくれます。',
        zh: '这段文字太淡。检查会指出是哪个元素以及原因。',
      });
      await pause(1500);
      await click(page.locator('aside [data-id="quality-accessibility--fixed"]'));
      await preview.locator('.hint:not(.hint--faint)').waitFor();
      await say({
        en: 'With a darker color, the problem is gone.',
        ja: '色を濃くすると、問題が消えます。',
        zh: '加深颜色后，问题消失了。',
      });
      await pause(1500);
    },
  },
  {
    name: 'draw',
    title: { en: 'Point at what you mean', ja: '画面に描いて伝える', zh: '在画面上标注' },
    query: story('components-statcard--down', '&panel=false'),
    async act({ preview, tool, button, pointIn, say, click, drag, pause }) {
      await say({
        en: 'Draw on the screen to show someone what you mean.',
        ja: '気になる所を、画面に直接描いて伝えられます。',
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
      await click(button('Arrow'));
      await drag([
        { x: x + 260, y: y - 120 },
        { x: x + 110, y: y - 30 },
      ]);
      await pause(1800);
    },
  },
  {
    name: 'edit',
    title: {
      en: 'Save, and it is on screen',
      ja: '保存したら、すぐ画面に出る',
      zh: '保存后立即显示',
    },
    query: story('components-statcard--up', '&panel=false'),
    async act({ preview, edit, say, pause }) {
      const file = 'src/components/StatCard.tsx';
      const label = '<p className="stat__label">{label}</p>';
      await say({
        en: 'Now a change in the code: a star in front of the label.',
        ja: '今度はコードを直します。見出しの前に星を付けて保存すると…',
        zh: '现在修改代码：在标题前加一颗星。',
      });
      await edit(file, label, '<p className="stat__label">★ {label}</p>');
      await preview.getByText('★').first().waitFor();
      await say({
        en: 'Saved. The screen follows without a reload.',
        ja: '読み込み直さなくても、画面が変わりました。',
        zh: '无需刷新，画面已经更新。',
      });
      await pause(1200);
      await edit(file, '★ {label}', '{label}');
      await preview.getByText('★').first().waitFor({ state: 'detached' });
      await pause(1200);
    },
  },
];
