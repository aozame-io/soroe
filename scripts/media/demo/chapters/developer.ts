/** デモの台本: 実装する人の場面。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Chapter } from './chapter';

export const DEVELOPER: Chapter[] = [
  {
    name: 'failing',
    who: 'developer',
    title: {
      en: 'Find why a test failed',
      ja: 'テストが落ちた理由を探す',
      zh: '查找测试失败的原因',
    },
    query: story('quality-failing-test--forgets-the-number'),
    panel: 'interactions',
    async act({ button, say, click, pause }) {
      await say({
        en: 'This test failed: it expected 3, but the screen shows 2.',
        ja: 'このテストは落ちました。3 になるはずが、画面は 2 のままです。',
        zh: '这个测试失败了：期望是 3，画面却仍是 2。',
      });
      await say({
        en: 'Step back and forth to see the screen at each step.',
        ja: '1 手ずつ戻したり|進めたりして、そのときの画面を|見ます。',
        zh: '逐步后退、前进，查看每一步的画面。',
      });
      await click(button('Go back'));
      await pause(1200);
      await click(button('Go forward'));
      await pause(1200);
      await say({
        en: 'The button was pressed, but the number never changed. That is the mistake.',
        ja: 'ボタンを押しても、数が変わっていません。直すのはここです。',
        zh: '按钮已经按下，数字却没有变化。需要修复的就是这里。',
      });
      await pause(1200);
    },
  },
];
