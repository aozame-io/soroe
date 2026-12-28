/** デモの台本: 実装する人の場面。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import { LABEL, type Chapter } from './chapter';

export const DEVELOPER: Chapter[] = [
  {
    name: 'edit',
    who: 'developer',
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
  {
    name: 'save',
    who: 'developer',
    title: { en: 'Keep what you tried', ja: '試した値をコードに残す', zh: '把试过的值保存到代码' },
    query: story('components-button--primary'),
    async act({ page, panelBody, locale, watchFile, button, say, click, type, pause }) {
      const showSaved = await watchFile('src/components/Button.stories.tsx');
      await say({
        en: 'Change the label on screen first.',
        ja: 'まず、画面の上で文字を変えてみます。',
        zh: '先在画面上修改文字。',
      });
      await click(panelBody.getByRole('textbox').first());
      await page.keyboard.press('ControlOrMeta+A');
      await type(LABEL[locale]);
      await pause(800);
      await say({
        en: 'Happy with it? One click writes it to the code.',
        ja: '気に入ったら、ボタン 1 つでコードに書き込みます。',
        zh: '满意的话，一键即可写入代码。',
      });
      await click(button('Update story'));
      await pause(1000);
      await showSaved(LABEL[locale]);
      await say({
        en: 'The story file has the new label.',
        ja: 'ストーリーのファイルが、新しい文字に変わりました。',
        zh: '故事文件中的文字已经更新。',
      });
      await pause(1200);
    },
  },
  {
    name: 'failing',
    who: 'developer',
    title: {
      en: 'Find why a test failed',
      ja: 'テストが落ちた理由を探す',
      zh: '查找测试失败的原因',
    },
    query: story('quality-failing-test--forgets-the-number'),
    async act({ openPanel, button, say, click, pause }) {
      await openPanel('interactions');
      await say({
        en: 'This test failed: it expected 3, but the screen shows 2.',
        ja: 'このテストは落ちました。3 になるはずが、画面は 2 のままです。',
        zh: '这个测试失败了：期望是 3，画面却仍是 2。',
      });
      await pause(1500);
      await say({
        en: 'Step back and forth to see the screen at each step.',
        ja: '1 手ずつ戻したり進めたりして、そのときの画面を見ます。',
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
