/** デモの台本: はじめに。何のための道具で、どれだけ軽くて速いか。書き方は index.ts。 */
import { story } from '../../screenshots/feature';
import type { Card } from '../card';
import type { Chapter } from './chapter';

/** README の「Speed」の表の、25 ストーリーの行と同じ数字にする */
const SPEED: Card = {
  other: 'Storybook',
  rows: [
    { label: { en: 'Static build', ja: 'ビルド', zh: '静态构建' }, soroe: 70, other: 590 },
    {
      label: {
        en: 'Start to first story',
        ja: '起動してから最初の画面が出るまで',
        zh: '从启动到显示第一个故事',
      },
      soroe: 260,
      other: 2400,
    },
    {
      label: {
        en: 'Saved change on screen',
        ja: '保存した変更が画面に出るまで',
        zh: '保存后更新到画面',
      },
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

/** package.json の dependencies と、tests/budget.json の packedKB */
const WEIGHT: Card = {
  rows: [
    {
      label: { en: 'Packages it depends on', ja: '依存するパッケージ', zh: '依赖的包' },
      figure: '0',
    },
    { label: { en: 'Download', ja: 'ダウンロードの大きさ', zh: '下载大小' }, figure: '1.6 MB' },
  ],
  note: {
    en: '@soroe/soroe, compressed. It runs on Bun.',
    ja: '@soroe/soroe の圧縮した大きさ。動かすには Bun を使います',
    zh: '@soroe/soroe 压缩后的大小。运行需要 Bun',
  },
};

export const INTRO: Chapter[] = [
  {
    name: 'speed',
    who: 'intro',
    title: { en: 'Light and fast', ja: '軽くて、速い', zh: '轻量、快速' },
    query: story('pages-dashboard--default', '&panel=false'),
    async act({ say, card, reveal, putAway, pause }) {
      await say({
        en: 'Soroe is a catalog of the components and pages your team builds.',
        ja: 'Soroe は、作った部品やページを、一覧で見て確かめるカタログです。',
        zh: 'Soroe 是一个目录，用来查看和确认团队制作的组件与页面。',
      });
      await say({
        en: 'What sets it apart is how light and fast it is.',
        ja: 'いちばんの特長は、軽くて速いことです。',
        zh: '最大的特点是轻量、快速。',
      });
      await card(SPEED);
      await say({
        en: 'A build takes 0.07 seconds.',
        ja: 'ビルドは、|0.07 秒で終わります。',
        zh: '构建只需 0.07 秒。',
      });
      await reveal();
      await say({
        en: 'From start to the first screen: 0.26 seconds.',
        ja: '起動してから最初の画面が出るまでは、|0.26 秒です。',
        zh: '从启动到显示第一个画面，只需 0.26 秒。',
      });
      await reveal();
      await say({
        en: 'And a change you save is on screen in 0.004 seconds.',
        ja: '保存した変更は、|0.004 秒で画面に出ます。',
        zh: '保存的修改 0.004 秒就会出现在画面上。',
      });
      await reveal();
      await say({
        en: 'Storybook took more than 8 times as long for each of them.',
        ja: '同じことを Storybook で測ると、どれも 8 倍以上の時間がかかりました。',
        zh: '同样的操作，Storybook 每一项都要花 8 倍以上的时间。',
      });
      await card(WEIGHT);
      await say({
        en: 'It is light too: it depends on no other package.',
        ja: '軽さも特長です。依存するパッケージは、|1 つもありません。',
        zh: '它也很轻：不依赖任何其他包。',
      });
      await reveal();
      await say({
        en: 'The download is about 1.6 megabytes.',
        ja: 'ダウンロードは、|約 1.6 メガバイトです。',
        zh: '下载大小约 1.6 MB。',
      });
      await reveal();
      await pause(1200);
      await putAway();
    },
  },
  {
    name: 'edit',
    who: 'intro',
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
        en: 'See it for real: a star in front of the label.',
        ja: '実際にコードを直してみます。見出しの前に星を付けて保存すると|…',
        zh: '实际修改代码试试：在标题前加一颗星。',
      });
      await edit(file, label, '<p className="stat__label">★ {label}</p>');
      await preview.getByText('★').first().waitFor();
      await say({
        en: 'Saved. The screen follows without a reload.',
        ja: '読み込み直さなくても、画面が変わりました。',
        zh: '无需刷新，画面已经更新。',
      });
      await say({
        en: 'Undo it and save, and the screen goes back.',
        ja: '元に戻して保存すると|、画面も戻ります。',
        zh: '改回去并保存，画面也会恢复。',
      });
      await edit(file, '★ {label}', '{label}');
      await preview.getByText('★').first().waitFor({ state: 'detached' });
      await pause(1200);
    },
  },
];
