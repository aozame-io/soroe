# DevTools

_0.1.0-alpha.1 より後に追加（[新着情報](../../whats-new.md)）。_

devtools アドオンは、ブラウザーの DevTools の機能をいくつかカタログに加えます。ポインターを重ねた要素のスタイルの表示、ダークモードや
動きを減らす設定などのメディア特性の切り替え、アニメーションの減速、コンソールの表示ができます。DevTools を開いたことがない人でも使え、設定は
リンクに含めて共有できます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/devtools'] });
```

**Storybook との違い**: Storybook にこのようなアドオンはありません。

## 要素を検査する（Inspect） {#inspect}

ツールバーの**検査**ボタン（ショートカット `I`）を押して、要素にポインターを重ねます。大きさと margin・border・padding の
隣に、次のものが表示されます。

- フォント、文字色、背景色
- 文字と背景のコントラストと、それが満たす WCAG のレベル（満たさなければ `✕ AA`）。背景が画像やグラデーションなど、
  単色でない場合は表示しません
- 要素に一致するルールで使っている CSS 変数とその値。ほかのルールで上書きされたルールの変数も含みます

globals の名前は `inspect` です。検査と[計測（Measure）](../../essentials/measure-and-outline.md)は、同時には使えません。
片方をオンにすると、もう片方はオフになります。

## 表示環境（Rendering） {#rendering}

**表示環境**メニューで、別の条件でストーリーを表示します。

| 項目                 | `globals.rendering`                 | 変わるもの                                         |
| -------------------- | ----------------------------------- | -------------------------------------------------- |
| 配色                 | `colorScheme: 'light'` か `'dark'`  | `prefers-color-scheme` と `light-dark()`           |
| 動きを減らす         | `reducedMotion: 'reduce'`           | `prefers-reduced-motion`                           |
| コントラストを上げる | `contrast: 'more'`                  | `prefers-contrast`                                 |
| 印刷用のスタイル     | `media: 'print'`                    | `@media print` と `@media screen`                  |
| アニメーションの速さ | `animationSpeed: 0.1`（`0` で停止） | CSS アニメーション、トランジション、`el.animate()` |

選んだ内容は URL に入るので、コピーしたリンクを開くと同じ状態でストーリーが表示されます。ストーリー側で固定することもできます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dark: Story = { globals: { rendering: { colorScheme: 'dark' } } };
export const Calm: Story = { globals: { rendering: { reducedMotion: 'reduce' } } };
```

固定した内容は `soroe test` でも使われます。[ビジュアルテストのモード](../../writing-tests/visual-testing.md)の globals としても使えます。

### 仕組みと制限 {#how-it-works-and-its-limits}

DevTools と違い、ページの中で動くアドオンからは、ブラウザーが返す値を変えられません。そこで、アドオンはページのほうを変えます。スタイルシートの
メディアクエリを書き換え、`matchMedia()` の結果を差し替え、実行中のアニメーションの速さを設定します。そのため、次のものには
効果がありません。

- 別のオリジンのスタイルシート。ブラウザーがページからの読み取りを許可しません
- ストーリーの描画後に、ライブラリが `insertRule()` で追加したルール。次に描画し直すと適用されます
- プレビューファイルのトップレベルで呼んだ `matchMedia()`。アドオンが始まる前に実行されます
- ルート以外の要素の `color-scheme: light dark`
- JavaScript のタイマーや `requestAnimationFrame` で動かすアニメーション
- ドキュメントページ。すべてのストーリーが 1 つのページを共有しているためです

CPU やネットワークを遅くするには、DevTools そのものが必要です。遅い応答を試すには、
[MSW のハンドラー](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md)で `delay()` を使ってください。

## コンソール（Console） {#console}

**コンソール**パネルには、表示中のストーリーが `console.log()`、`info()`、`warn()`、`error()`、`debug()` で書いた内容と、
どこでも処理されなかったエラーが並びます。残るのは最新の 200 件で、ストーリーを切り替えると空になります。メッセージは
ブラウザーのコンソールにも出ますが、出力元にはアドオンが表示されます。

## ストーリーで無効にする {#turning-it-off-for-a-story}

`parameters: { devtools: { disable: true } }` で、2 つのツールとパネルを隠します。

<!-- translated from: 76662a6e6a28 -->
