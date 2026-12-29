# ビューポート（Viewport）

ビューポートツールは、端末の大きさや、ドラッグか数値で決めた好きな大きさでストーリーを表示します。レスポンシブな
レイアウトを確かめるのに使います。設定の形は Storybook と同じです。

![幅 390 ピクセルで表示したプロジェクトのページ。上に大きさと、回転と端末の枠のボタンがある](../../images/ja/viewport.webp)

<video src="../../images/ja/viewport.mp4" controls muted loop playsinline preload="metadata" aria-label="ビューポートのメニューで Phone を選び、端末の枠を付けて回転させる動画"></video>

ツールバーのスマートフォンのアイコンを押すと、メニューが開きます。サイズを選んでいるあいだはアイコンに色が付き、マウスを重ねると
名前とサイズが出ます。

既定のメニューに並ぶのは、小さいモバイル（320×568）、大きいモバイル（414×896）、タブレット（834×1112）、デスクトップ（1280×1024）
と、その下に並ぶ[実在の端末](#device-lists)です。`parameters.viewport.options` で置き換えられます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        kindle: { name: 'Kindle', styles: { width: '600px', height: '963px' }, type: 'tablet' },
      },
    },
  },
};

export default preview;
```

選択肢に `group` を付けると、メニューでその見出しの下に並びます。`device` を付けると、[ブラウザーの名乗り](#what-the-browser-says-it-is)も変わります。

選択した大きさは、globals の `viewport` に `{ value: '<id>', isRotated: boolean }` の形で入ります。好きな大きさは、`value` に `'390-700'` のように
`'<幅>-<高さ>'` と書きます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnPhone: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
export const Landscape: Story = { globals: { viewport: { value: 'mobile2', isRotated: true } } };
```

`parameters.viewport.disable` で、一部のストーリーからツールを消せます。

## キャンバスに収める {#fit-into-the-canvas}

_0.1.0-beta.2 より後に追加（[新着情報](../whats-new.md)）。_

キャンバスより大きいサイズは、スクロールせずに全体が見えるように縮めて表示します。収まるサイズは 100% のままで、拡大は
しません。ストーリーから見た大きさは選んだサイズのままなので、ブレークポイントもメディアクエリも結果は変わりません。

ツールバーの拡大と縮小のボタンでは、その倍率から変えられます。横に出る % が今の倍率です。100% より大きいときは拡大の
ボタンに、小さいときは縮小のボタンに色が付きます。自分で変えた倍率は、ウィンドウやパネルの大きさを変えても残ります。% の
ボタンを押すか別のサイズを選ぶと、またキャンバスに収まる倍率になります。

文字が小さくて読みにくいときは、拡大するか、パネルを閉じるか右に移してキャンバスを広げてください。

## ブラウザーの名乗り {#what-the-browser-says-it-is}

_0.1.0-beta.2 より後に追加（[新着情報](../whats-new.md)）。_

実在の端末を選んでいる間は、ブラウザーもその端末だと名乗ります。ウィンドウの幅に関係なく、スマートフォンとパソコンで表示を
変えるコンポーネントも、これで確かめられます。パソコンの狭いウィンドウを試すときは、[自由なサイズ](#any-size)を選びます。
自由なサイズでは手元のブラウザーの名乗りのままです。

| ストーリーが読むもの                                             | iPhone・iPad・Android の端末                                        | Mac と Windows のパソコン              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------- |
| `navigator.userAgent`・`appVersion`・`platform`・`vendor`        | iPhone と iPad は Safari、Android は Chrome                         | Chrome                                 |
| `navigator.userAgentData`                                        | Android では Chrome と同じ。iPhone と iPad では Safari と同じく無い | Chrome と同じ                          |
| `navigator.maxTouchPoints`                                       | 5                                                                   | 0                                      |
| `matchMedia()` の `pointer`・`hover`・`any-pointer`・`any-hover` | 指。`(pointer: coarse)` と `(hover: none)` に当てはまる             | マウス。`(pointer: fine)` に当てはまる |

iPad は実物と同じく Mac だと名乗るので、見分けられるのは `maxTouchPoints` だけです。Surface はタッチ画面のある Windows の
パソコンだと名乗ります。

カタログで別の種類の端末を選ぶと、プレビューを読み込み直します。インポートされたときに一度だけ `navigator` を読むコードにも、
正しい値が渡ります。変えた args は残りますが、ストーリーの中で操作した結果は残りません。`soroe test` と、ストーリーだけを
開いたページでは読み込み直さず、ストーリーを描き直します。一度だけ読むコードの値は最初のままです。

小さいモバイル、大きいモバイル、タブレット、デスクトップ、自由なサイズ、ドキュメントのページでは、名乗りは変わりません。
自分で書いた選択肢も、`device` を付けなければ大きさだけが変わります。`device` に書けるのは `'iphone'`・`'ipad'`・`'android'`・
`'android-tablet'`・`'mac'`・`'windows'`・`'windows-tablet'` です。

```tsx file=.soroe/preview.tsx project=device-names
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        till: {
          name: 'Till',
          styles: { width: '1024px', height: '768px' },
          type: 'tablet',
          device: 'android-tablet',
        },
      },
    },
  },
};

export default preview;
```

ページの中からは変えられないものもあります。次のものは手元のブラウザーのままです。

- スタイルシートの `@media (pointer: coarse)` と `@media (hover: none)`。`matchMedia()` の答えが変わっていても、スタイルは
  手元のマウスや指に合わせて決まります。
- リクエストの `User-Agent` ヘッダー。サーバーがこのヘッダーで決めることも変わりません。
- タッチのイベント。クリックはマウスのクリックのままで、`ontouchstart` も増えません。
- `devicePixelRatio` と `screen`、ワーカーの中の `navigator.userAgent`。
- エンジン。Chrome で iPhone を選んでも、描画と動作は Chrome のものです。

これらを確かめるときは、ブラウザーの DevTools のデバイスモードか実機を使ってください。

## 好きなサイズにする {#any-size}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

メニューから端末を選んでいる間は、サイズは変えられません。できるのは回転だけです。ほかのサイズを試すときは、
**自由なサイズ**を選びます。サイズは、直前に選んでいた端末か今のキャンバスの大きさから始まり、次の方法で変えられます。

- **ドラッグ**: プレビューの右端・下端・角を引っぱります。
- **数値の入力**: キャンバスの上の欄に幅と高さを入れます。↑ と ↓ で 1 ずつ、Shift を押しながらだと 10 ずつ変わります。
- **キーボード**: 端にフォーカスして矢印キーを押すと 10 ずつ、Shift を押しながらだと 50 ずつ変わります。

キャンバスの上のバーには次のものもあります。

- 幅と高さを入れ替える回転ボタン（端末を選んでいるときも使えます）
- 縦横比。**今の比率を保つ**か、16:9 などの比率を選ぶと、片方を変えたときにもう片方も合わせて変わります
- 最初に選んだ端末に戻すボタン

1 辺は 40 から 9999 ピクセルまでです。サイズは URL に入るので、再読み込みしても、リンクを共有しても残ります。固定した
比率は残りません。ビューポートを自分で決めているストーリーでは、サイズは変えられません。

## 端末の枠 {#device-frame}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

![同じページをスマートフォンの枠の中に表示したところ。枠のボタンの横に角度のメニューがある](../../images/ja/device-frame.webp)

キャンバスの上にある**端末の枠**ボタンを押すと、ストーリーのまわりに端末の絵が付きます。付くのは、スマートフォン、タブレット、
ノートパソコン、モニターのうち、ビューポートの大きさに合うものです。ビューポートを回転すると、スマートフォンとタブレットは
枠も一緒に回ります。

- ストーリーから見たビューポートの大きさは変わりません。ブレークポイントもメディアクエリも、枠が無いときと同じ結果に
  なります。[キャンバスに収める](#fit-into-the-canvas)ときは、枠も含めた全体が収まります。
- 端末のカメラは画面の上に設けた帯に描くので、ストーリーには重なりません。帯はストーリーの背景と同じ色になります。
- 枠は簡略化した絵で、実際の製品を正確に描いたものではありません。

枠を付けたかどうかはブラウザーに保存され、URL には入りません。[左右に並べる比較](../sharing/compare.md)と、
ビジュアルテストのスクリーンショットには、枠は付きません。

## 角度 {#angle}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

枠を付けている間は、端末を別の角度から見られます。

- **ドラッグで端末の角度を変える**: ボタンを押してから、端末をドラッグします。矢印キーでは 5 度ずつ、Shift を押しながら
  だと 15 度ずつ変わります。ダブルクリックか Home キーで正面に戻ります。ボタンを押している間、ドラッグやクリックは
  ストーリーに届きません。
- **角度**: 左から、上からなど、見る向きを選びます。その角度のまま、ストーリーを操作できます。

どの向きにも 75 度まで傾けられます。角度はページを再読み込みすると正面に戻り、URL には入りません。自由なサイズの
端をドラッグしたいときは、正面に戻してください。

再現するのは、遠近を付けた画面の形だけです。実機の画面を斜めから見たときの色や明るさの変化は再現しません。

## 端末の一覧 {#device-lists}

![ビューポートのメニュー。Phone、Tablet、Desktop の下に、iPhone の一覧が大きさ付きで並んでいる](../../images/ja/viewport-menu.webp)

`@soroe/soroe/viewport` は次の一覧をエクスポートします。

- `DEVICE_VIEWPORTS`: 既定のメニューに並ぶ実在の端末です。iPhone 18 Pro や Pixel 11 から、iPad、折りたたみ、MacBook、
  モニターまであります。_0.0.3 より後に追加。_
- `MINIMAL_VIEWPORTS`: 既定のメニューの先頭にある 4 つの大きさで、Storybook と同じです。
- `INITIAL_VIEWPORTS`: Storybook の `storybook/viewport` にあるスマートフォンとタブレットです（`iphone14` や `ipad11p`
  など）。

大きさは、標準の表示倍率での画面全体の CSS ピクセルです。実機では、ブラウザー自身のバーがその一部を使います。

```tsx file=.soroe/preview.tsx project=devices
import type { Preview } from '@soroe/soroe';
import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';

const preview: Preview = {
  parameters: { viewport: { options: INITIAL_VIEWPORTS } },
  initialGlobals: { viewport: { value: 'ipad11p', isRotated: false } },
};

export default preview;
```

<!-- translated from: 0c1310f31878 -->
