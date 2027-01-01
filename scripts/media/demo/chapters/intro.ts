/** デモの台本: はじめに。Soroe とは何かを話してから、軽さと速さを Storybook と比べる。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Card } from '../card';
import { branch, type Chapter } from './chapter';

/** README の「Speed」の表の、25 ストーリーの行と同じ数字にする */
const SPEED: Card = {
  other: 'Storybook',
  rows: [
    {
      label: { en: 'Static build', ja: 'ビルド', zh: '静态构建' },
      unit: 'ms',
      soroe: 70,
      other: 590,
    },
    {
      label: {
        en: 'Start to first story',
        ja: '起動してから最初の画面が出るまで',
        zh: '从启动到显示第一个故事',
      },
      unit: 'ms',
      soroe: 260,
      other: 2400,
    },
    {
      label: {
        en: 'Saved change on screen',
        ja: '保存した変更が画面に出るまで',
        zh: '保存后更新到画面',
      },
      unit: 'ms',
      soroe: 4,
      other: 155,
    },
  ],
  note: {
    en: '25 React stories, Apple M5 Mac, Storybook 11.1.0 (@storybook/react-vite) with a cold cache',
    ja: 'React の 25 ストーリー、Apple M5 の Mac で計測。Storybook 11.1.0（@storybook/react-vite）はキャッシュなし',
    zh: '25 个 React 故事，Apple M5 Mac 实测。Storybook 11.1.0（@storybook/react-vite）无缓存',
  },
};

/**
 * React だけを入れたフォルダに、npm に出ている版を入れて、node_modules の増えた分（ファイルの大きさの合計）を測ったもの。どちらも
 * `bun install --linker hoisted --ignore-scripts`。Storybook には、React で動かすのに要るものだけを入れた。
 */
const WEIGHT: Card = {
  other: 'Storybook',
  rows: [
    {
      label: { en: 'Disk space it adds', ja: '増えるファイルの大きさ', zh: '新增的文件大小' },
      unit: 'MB',
      soroe: 5.8,
      other: 107,
    },
  ],
  note: {
    en: 'What is added to a folder with only React in it, on an Apple silicon Mac. Soroe 0.1.0-beta.1; Storybook 11.1.0 with @storybook/react-vite, including Vite and TypeScript. Bun and Node.js not counted',
    ja: 'React だけを入れたフォルダに足して、増えた分（Apple シリコンの Mac）。Soroe 0.1.0-beta.1、Storybook 11.1.0（@storybook/react-vite。一緒に入る Vite と TypeScript を含む）。Bun と Node.js は含まない',
    zh: '在只装有 React 的文件夹中安装后增加的部分（Apple 芯片 Mac）。Soroe 0.1.0-beta.1；Storybook 11.1.0（@storybook/react-vite，含一同安装的 Vite 和 TypeScript）。不含 Bun 和 Node.js',
  },
};

export const INTRO: Chapter[] = [
  {
    name: 'about',
    who: 'intro',
    title: { en: 'Introducing Soroe', ja: 'Soroe のご紹介', zh: '介绍 Soroe' },
    opening: {
      over: {
        en: 'A component catalog tool for the web',
        ja: 'Web コンポーネントカタログツール',
        zh: 'Web 组件目录工具',
      },
      words: 'Web コンポーネントカタログツールの、Soroe をご紹介します。',
    },
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ page, preview, say, click, card, reveal, pause }) {
      await say({
        en: 'Soroe is a catalog of the components and pages your team builds.',
        ja: 'Soroe は、作った部品やページを、一覧で見て確かめるカタログです。',
        zh: 'Soroe 是一个目录，用来查看和确认团队制作的组件与页面。',
      });
      await say({
        en: 'Pick one on the left, and only that part is drawn, without starting the app.',
        ja: '左から|選ぶと|、アプリを動かさなくても、その部品だけを見られます。',
        zh: '在左侧选择一个，无需启动应用，就能单独查看它。',
      });
      await click(branch(page, 'Button'));
      await click(page.locator('aside [data-item="components-button--primary"]'));
      await preview.locator('#storybook-root:not(:empty)').waitFor();
      await say({
        en: 'You can try its inputs, test it and review changes here too.',
        ja: '値を変えて試すことも、テストも、変更のレビューも、ここでできます。',
        zh: '还可以在这里修改属性、运行测试、评审变更。',
      });
      await say({
        en: 'It reads the same story files as Storybook, a well-known tool of this kind.',
        ja: '同じ種類の道具では、Storybook が有名です。Soroe は、同じ書き方のファイルを読めます。',
        zh: '同类工具中 Storybook 很有名。Soroe 可以读取相同写法的文件。',
      });
      await say({
        en: 'What sets Soroe apart is how light and fast it is. Here they are side by side.',
        ja: 'Soroe の特長は、軽くて速いことです。Storybook と比べてみます。',
        zh: 'Soroe 的特点是轻量、快速。来和 Storybook 比一比。',
      });
      await card(WEIGHT);
      await reveal();
      await say({
        en: 'First, how light it is. Installed, Soroe takes 5.8 megabytes. Storybook takes 107.',
        ja: 'まず、軽さです。入れると増えるファイルは、Soroe が 5.8 メガバイト、Storybook は 107 メガバイトです。',
        zh: '先看轻量。安装后，Soroe 占 5.8 MB，Storybook 占 107 MB。',
      });
      await pause(1200);
      await card(SPEED);
      await reveal();
      await say({
        en: 'Next, speed. A build takes 0.07 seconds.',
        ja: '次に、速さです。ビルドは、0.07 秒で終わります。',
        zh: '再看速度。构建只需 0.07 秒。',
      });
      await reveal();
      await say({
        en: 'From start to the first screen: 0.26 seconds.',
        ja: '起動してから最初の画面が出るまでは、0.26 秒です。',
        zh: '从启动到显示第一个画面，只需 0.26 秒。',
      });
      await reveal();
      await say({
        en: 'And a change you save is on screen in 0.004 seconds.',
        ja: '保存した変更は、0.004 秒で画面に出ます。',
        zh: '保存的修改 0.004 秒就会出现在画面上。',
      });
      await say({
        en: 'Storybook took more than 8 times as long for each of them.',
        ja: '同じことを Storybook で測ると、どれも 8 倍以上の時間がかかりました。',
        zh: '同样的操作，Storybook 每一项都要花 8 倍以上的时间。',
      });
      await pause(1200);
    },
  },
];
