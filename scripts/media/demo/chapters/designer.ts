/** デモの台本: デザインを確認する人の場面。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Chapter } from './chapter';

export const DESIGNER: Chapter[] = [
  {
    name: 'measure',
    who: 'designer',
    title: { en: 'Measure the spacing', ja: '余白を測る', zh: '测量间距' },
    // 窓の幅では、サイドバーを閉じないと、道具がツールバーに入りきらない
    query: story('components-statcard--up', '&panel=false&nav=false'),
    async act({ preview, tool, say, click, moveTo, pause }) {
      await say({
        en: 'Pick this tool and point at an element to see its size and spacing.',
        ja: 'この道具を選んで|、要素を指すと|、大きさと余白が|数字で出ます。',
        zh: '选择这个工具并指向元素，即可看到它的尺寸和间距。',
      });
      await click(tool('Rulers and measure'));
      await moveTo(preview.locator('.stat__value').first());
      await moveTo(preview.locator('.stat__label').first());
      await pause(1200);
      await say({
        en: 'Outlines show how the elements line up.',
        ja: '枠線も出すと|、並びのずれが見つけやすくなります。',
        zh: '显示轮廓线后，更容易发现没有对齐的地方。',
      });
      await click(tool('Apply outlines to the preview'));
      await pause(1500);
    },
  },
  {
    name: 'screens',
    who: 'designer',
    title: { en: 'Phones and dark mode', ja: 'スマホ幅とダークモード', zh: '手机尺寸与深色模式' },
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ page, tool, button, say, click, pause }) {
      await say({
        en: 'See the same page at the size of a phone.',
        ja: '同じ画面を、|スマートフォンの|大きさで見てみます。',
        zh: '以手机尺寸查看同一页面。',
      });
      await click(tool('Viewport'));
      await click(page.locator('[role="option"][data-value="phone"]'));
      await say({
        en: 'Add a device frame, or turn it on its side.',
        ja: '本体の枠を|付けたり、横向きに|したりもできます。',
        zh: '可以加上设备外框，也可以横过来。',
      });
      await click(button('Device frame'));
      await click(button('Rotate viewport'));
      await pause(800);
      await say({
        en: 'And in dark mode.',
        ja: 'ダークモードにも、|1 回で切り替わります。',
        zh: '一键切换到深色模式。',
      });
      await click(tool('Change components to dark mode'));
      await pause(1500);
    },
  },
];
