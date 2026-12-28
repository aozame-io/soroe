/** デモの台本: デザインを確認する人の場面。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Chapter } from './chapter';

export const DESIGNER: Chapter[] = [
  {
    name: 'design',
    who: 'designer',
    title: { en: 'Compare with the design', ja: 'デザインと重ねて比べる', zh: '与设计稿叠加对比' },
    query: story('components-button--primary'),
    async act({ page, panelBody, openPanel, t, say, click, pause }) {
      // デザインのあるストーリーだと分かってから出るタブ
      await page
        .locator('[data-panel="storybook/design/panel"]')
        .first()
        .waitFor({ state: 'attached' });
      await openPanel('storybook/design/panel');
      await say({
        en: 'The design is right below the button that was built.',
        ja: '実装されたボタンのすぐ下に、デザインが出ます。',
        zh: '设计稿就显示在已实现的按钮下方。',
      });
      await say({
        en: 'Lay it over the button to compare the size and the position.',
        ja: 'ボタンの上に重ねて、大きさと位置を比べます。',
        zh: '把它叠加到按钮上，对比大小和位置。',
      });
      await click(panelBody.getByLabel(t('Lay over the story')));
      await pause(1800);
      await say({
        en: '“Difference” turns what matches black. What is left does not match.',
        ja: '「差分」にすると、同じ所は黒くなります。色が残る所が、違う所です。',
        zh: '切换到“差异”后，一致的部分变黑，留下颜色的就是不同之处。',
      });
      await click(panelBody.getByLabel(t('Difference')));
      await pause(2500);
    },
  },
  {
    name: 'measure',
    who: 'designer',
    title: { en: 'Measure the spacing', ja: '余白を測る', zh: '测量间距' },
    query: story('components-statcard--up', '&panel=false'),
    async act({ preview, tool, say, click, moveTo, pause }) {
      await say({
        en: 'Point at an element to see its size and spacing.',
        ja: '要素を指すと、大きさと余白が数字で出ます。',
        zh: '指向某个元素，即可看到它的尺寸和间距。',
      });
      await click(tool('Rulers and measure'));
      await moveTo(preview.locator('.stat__value').first());
      await pause(1500);
      await moveTo(preview.locator('.stat__label').first());
      await pause(1500);
      await say({
        en: 'Outlines show how the elements line up.',
        ja: '枠線を出すと、並びのずれも見つけやすくなります。',
        zh: '显示轮廓线后，更容易发现没有对齐的地方。',
      });
      await click(tool('Apply outlines to the preview'));
      await pause(2000);
    },
  },
  {
    name: 'screens',
    who: 'designer',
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
];
