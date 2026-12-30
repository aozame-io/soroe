# DevTools

devtools アドオンは、ブラウザーの DevTools の機能をいくつかカタログに加えます。ポインターを重ねた要素のスタイルの表示、CSS と HTML のその場での変更、ダークモードや
動きを減らす設定などのメディア特性の切り替え、文字の拡大、ブラウザーのズーム、アニメーションの減速、コンソールの表示ができます。DevTools を開いたことがない人でも使え、設定は
リンクに含めて共有できます。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/devtools'] });
```

**Storybook との違い**: Storybook にこのようなアドオンはありません。

## 要素を検査する（Inspect） {#inspect}

![プロジェクトのカードを検査しているところ。ポインターの下の要素に印が付き、大きさ、フォント、色、CSS 変数が箱に出ている。右のパネルには HTML と、効いている CSS の表がある](../../../images/ja/inspect.webp)

ツールバーの**検査**ボタン（ショートカット `I`）を押して、要素にポインターを重ねます。大きさと margin・border・padding の
隣に、次のものが表示されます。

- フォント、文字色、背景色
- 文字と背景のコントラストと、それが満たす WCAG のレベル（満たさなければ `✕ AA`）。背景が画像やグラデーションなど、
  単色でない場合は表示しません
- 要素に一致するルールで使っている CSS 変数とその値。ほかのルールで上書きされたルールの変数も含みます

同時に**要素**パネルが開き、ストーリーの HTML と、その要素の CSS が表示されます。パネルが開く場所は、ストーリーの下か右の、
最後に選んだほうです。検査をオフにすると、前に開いていたタブに戻ります。

- 要素をクリックすると、パネルの表示がその要素に固定されます。それまではポインターの下の要素に合わせて変わります。
  パネルの**検査**ボタンでパネルを開いたままオンとオフを切り替えられます。選んでいる間のクリックは、ストーリーには届きません
- **ホバーの説明**でフォントや色の箱を出すタイミングを選べます。すぐ出す、0.5〜2 秒後に出す、出さない、の中から選びます。
  margin・border・padding はどれを選んでも表示されます
- HTML の行をクリックしても、その要素を選べます
- キーボードでは <kbd>Tab</kbd> で要素に移り、<kbd>Enter</kbd> で選びます

パネルに表示するものは、右側のボタンで選びます。いくつでも同時に表示できます。幅があれば横に、なければ縦に並び、スマートフォンでは
1 つずつ表示されます。**並べ方**のボタンでパネルが狭くても横に並べたり、縦に並べたりできます。境目をドラッグすると、
それぞれの大きさが変わります。選んだ内容はブラウザーに保存されます。

- **HTML**: ストーリーの要素
- **効いてる CSS**: 要素に適用されている宣言の表。プロパティと値が並びます
- **全部の CSS**: 要素に一致するすべてのルール。優先されるものから順に並び、上書きされた宣言には取り消し線が付きます

外側の要素から継承したスタイルは、最後に背景の色を変えて表示します。見出しで、どの要素から継承したかがわかります。

globals の名前は `inspect` です。検査と[計測（Measure）](../../essentials/measure-and-outline.md)は、同時には使えません。
片方をオンにすると、もう片方はオフになります。

### CSS と HTML をその場で変える {#change-styles-and-html}

![変更が 2 件ある要素パネル。カードの HTML と、値を 2 つ変えたスタイルの表と、編集中の表示が見えている](../../../images/ja/elements.webp)

0.1.0-beta.2 より後に追加しました。

**要素**パネルで値をクリックして書き換えると、ストーリーの表示がすぐに変わります。

- <kbd>↑</kbd> と <kbd>↓</kbd> で、カーソルの位置にある数値が 1 ずつ変わります。<kbd>Shift</kbd> を押しながらだと 10 ずつ、
  <kbd>Alt</kbd> を押しながらだと 0.1 ずつです
- 表やルールの最後にある **＋** で、プロパティを追加できます。表から追加したプロパティは、その要素だけに
  適用されます。プロパティの名前と値、プロジェクトの CSS 変数が候補に出ます。
  <kbd>Enter</kbd> を押すと、続けて次のプロパティを書けます。CSS を何行かまとめて貼り付けることもできます
- HTML の文字、属性、属性の値は、クリックするとその場で書き換えられます。<kbd>Tab</kbd> で次の部分に移り、<kbd>Esc</kbd> で
  元の内容に戻ります。選んだ行の **＋** で、`title="Hello"` のように属性を追加できます。属性の名前を空にすると、その属性は
  消えます。キーボードでは、行に移って <kbd>F2</kbd> を押すと書き始められます。選んだ行では <kbd>Enter</kbd> でも書き始められます
- 鉛筆のボタンを押すかタグをダブルクリックすると、要素の HTML 全体を 1 つのテキストとして書き換えられます。すべてのタグが
  閉じていれば、入力した内容がすぐに反映されます。<kbd>Ctrl</kbd> か <kbd>⌘</kbd> を押しながら <kbd>Enter</kbd> を押すと、
  閉じていないタグがあっても反映して終わります

[コントロール](../../essentials/controls.md)で変えた設定は HTML にも反映されます。ほかの変更と同じく、変更の件数に入ります。

変更がある間は、ツールバーに変更の一覧を開くボタンが表示されます。クリックすると変更の前後を見比べられます。1 件ずつ元に戻すことも、
すべての変更をテキストとしてコピーすることもできます。**クリア**ですべての変更を取り消し、コントロールも元の値に戻します。

ルールの変更は、一致するすべての要素に適用されます。ほかのストーリーの要素も同じです。`element.style` と HTML の変更は
そのストーリーだけのもので、ほかのストーリーから戻ると、また適用されます。**ファイルには何も書き込みません**。ページを
読み込み直すと、変更は消えます。

HTML を変えた場所にコンポーネントが別の内容を描いた場合、その変更は適用されません。疑似要素のルールと、別のオリジンの
スタイルシートのルールは表示されません。`@container` のルールは、条件に合っていなくても表示されます。

## 表示環境（Rendering） {#rendering}

![表示環境のメニュー。動きを減らす、コントラストを上げる、印刷用のスタイル、配色、アニメーションの速さ、ブラウザーのズーム、文字サイズが並んでいる](../../../images/ja/rendering.webp)

**表示環境**メニューで、別の条件でストーリーを表示します。

| 項目                 | `globals.rendering`                  | 変わるもの                                                    |
| -------------------- | ------------------------------------ | ------------------------------------------------------------- |
| 配色                 | `colorScheme: 'light'` か `'dark'`   | `prefers-color-scheme` と `light-dark()`                      |
| 動きを減らす         | `reducedMotion: 'reduce'`            | `prefers-reduced-motion`                                      |
| コントラストを上げる | `contrast: 'more'`                   | `prefers-contrast`                                            |
| 印刷用のスタイル     | `media: 'print'`                     | `@media print` と `@media screen`                             |
| アニメーションの速さ | `animationSpeed: 0.1`（`0` で停止）  | CSS アニメーション、トランジション、`el.animate()`            |
| ブラウザーのズーム   | `browserZoom: 1.25`                  | ページの幅と、ページにあるすべてのものの大きさ                |
| 文字サイズ           | `textScale: 1.25` か `textZoom: 1.3` | 文字の大きさ（[下の説明](#text-size-and-browser-zoom)を参照） |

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

### 文字サイズとブラウザーのズーム {#text-size-and-browser-zoom}

文字を大きくする設定は端末やブラウザーによって場所が違い、ページへの効き方も違います。メニューには、実際のブラウザーと端末にある
段階が並びます。

| 設定                                                                   | globals       | 大きくなるもの                                                                       |
| ---------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------ |
| Chrome・Edge・Firefox・Safari のズーム                                 | `browserZoom` | すべて。CSS ピクセルで数えたページの幅が狭くなるので、メディアクエリも切り替わります |
| Android の文字サイズ（Chrome）                                         | `browserZoom` | 同上。Chrome がこの設定をズームに換算します                                          |
| Chrome・Edge のフォントサイズ（9〜24px）                               | `textScale`   | `rem`・`em`・`%` と、`medium` などのキーワードで書いた大きさ。`px` は変わりません    |
| iPhone・iPad の文字サイズ                                              | `textScale`   | 同上。ただし、ルートに `font: -apple-system-body` を指定したページだけです           |
| Android の文字サイズ（Firefox と、アプリ内でページを表示する WebView） | `textZoom`    | `px` も含むすべての文字                                                              |

ツールバーの拡大・縮小ボタンは、プレビューを見やすい大きさにするためのものです。`browserZoom` では、
[ビューポート](../../essentials/viewport.md)で選んだ端末の大きさは変わりません。幅 402px のスマートフォンを 200% にすると、
ページの幅は 201px になります。

[すべてのコンポーネントを並べるページ](../../get-started/browse-stories.md)では、どちらの設定もすべてのセルに適用されます。

文字やボタンが途中で切れないかを確かめるには、これらの大きさを[モード](../../writing-tests/visual-testing.md)に加えます。WCAG 2.2 は、文字を
200% にしても使えることと、幅 1280px のウィンドウを 400% にズームしても横スクロールが要らないことを求めています。

```tsx file=src/components/Button.stories.tsx project=sizes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        default: {},
        'large text': { rendering: { textZoom: 2 } },
        'browser zoom': { viewport: '1280x1024', rendering: { browserZoom: 4 } },
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
```

ビジュアルテストの `browserZoom` では、ページのレイアウトはズームしたときと同じになりますが、画像は拡大されません。

アドオンはページの設定を調べません。そのため、`-apple-system-body` を使っていないページでも iPhone の文字サイズが効きますが、実際の
iPhone では何も変わりません。

### 仕組みと制限 {#how-it-works-and-its-limits}

DevTools と違い、ページの中で動くアドオンからは、ブラウザーが返す値を変えられません。そこで、アドオンはページのほうを変えます。スタイルシートの
メディアクエリと文字の大きさを書き換え、`matchMedia()` の結果を差し替え、実行中のアニメーションの速さを設定します。そのため、次のものには
効果がありません。

- 別のオリジンのスタイルシート。ブラウザーがページからの読み取りを許可しません
- ストーリーの描画後に、ライブラリが `insertRule()` で追加したルール。次に描画し直すと適用されます
- プレビューファイルのトップレベルで呼んだ `matchMedia()`。アドオンが始まる前に実行されます
- ルート以外の要素の `color-scheme: light dark`
- JavaScript のタイマーや `requestAnimationFrame` で動かすアニメーション
- ドキュメントページ。すべてのストーリーが 1 つのページを共有しているためです
- canvas に描いた文字と、属性で大きさを指定した SVG の文字
- `env(preferred-text-scale)`、`window.devicePixelRatio`、`resolution` のメディアクエリ

`textZoom` では、`em` や `rem` で書いた余白も文字と一緒に大きくなります。実際のブラウザーでは、余白が変わらないことがあります。

CPU やネットワークを遅くするには、DevTools そのものが必要です。遅い応答を試すには、
[MSW のハンドラー](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md)で `delay()` を使ってください。

## コンソール（Console） {#console}

![コンソールパネル。ストーリーが出した info のメッセージと警告が 1 件ずつ並んでいる](../../../images/ja/console.webp)

**コンソール**パネルには、表示中のストーリーが `console.log()`、`info()`、`warn()`、`error()`、`debug()` で書いた内容と、
どこでも処理されなかったエラーが並びます。残るのは最新の 200 件で、ストーリーを切り替えると空になります。メッセージは
ブラウザーのコンソールにも出ますが、出力元にはアドオンが表示されます。

## ストーリーで無効にする {#turning-it-off-for-a-story}

`parameters: { devtools: { disable: true } }` で、2 つのツールとパネルを隠します。

<!-- translated from: 8116667a79e0 -->
