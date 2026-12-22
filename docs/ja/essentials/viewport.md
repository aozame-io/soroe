# ビューポート（Viewport）

ビューポートツールは、ストーリーを端末の大きさや、ドラッグか数値で決めた好きな大きさで表示します。レスポンシブな
レイアウトを確かめるのに使います。設定の形は Storybook と同じです。

既定のメニューは、小さいモバイル（320×568）、大きいモバイル（414×896）、タブレット（834×1112）、デスクトップ（1280×1024）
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

選択肢に `group` を付けると、メニューでその見出しの下に並びます。

選択は、globals の `viewport`（`{ value: '<id>', isRotated: boolean }`）です。好きな大きさは `'390-700'` のように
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

## 好きなサイズにする {#any-size}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

端末を選ぶか、**自由なサイズ**を選んで今のキャンバスの大きさから始めます。サイズは次の方法で変えられます。

- **ドラッグ**: プレビューの右端・下端・角を引っぱります。
- **数値の入力**: キャンバスの上の欄に幅と高さを入れます。↑ と ↓ で 1 ずつ、Shift を押しながらだと 10 ずつ変わります。
- **キーボード**: 端にフォーカスして矢印キーを押すと 10 ずつ、Shift を押しながらだと 50 ずつ変わります。

キャンバスの上のバーには、次のものもあります。

- 幅と高さを入れ替える回転ボタン
- 縦横比。**今の比率を保つ**か、16:9 などの比率を選ぶと、片方を変えたときにもう片方も合わせて変わります
- 最初に選んだ端末に戻すボタン

1 辺は 40 から 9999 ピクセルまでです。サイズは URL に入るので、再読み込みしても、リンクを共有しても残ります。固定した
比率は残りません。ビューポートを自分で決めているストーリーでは、欄と端は動かせません。

## 端末の一覧 {#device-lists}

_0.1.0-alpha.1 より後に追加（[新着情報](../whats-new.md)）。_

`@soroe/soroe/viewport` は、次の一覧をエクスポートします。

- `DEVICE_VIEWPORTS`: 既定のメニューに並ぶ実在の端末です。iPhone 18 Pro や Pixel 11 から、iPad、折りたたみ、MacBook、
  モニターまであります。_0.0.3 より後に追加。_
- `MINIMAL_VIEWPORTS`: 既定のメニューの先頭にある 4 つの大きさで、Storybook と同じです。
- `INITIAL_VIEWPORTS`: Storybook の `storybook/viewport` にあるスマートフォンとタブレットです（`iphone14` や `ipad11p`
  など）。

大きさは、標準の表示倍率での画面全体の CSS ピクセルです。実機では、ブラウザ自身のバーがその一部を使います。

```tsx file=.soroe/preview.tsx project=devices
import type { Preview } from '@soroe/soroe';
import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';

const preview: Preview = {
  parameters: { viewport: { options: INITIAL_VIEWPORTS } },
  initialGlobals: { viewport: { value: 'ipad11p', isRotated: false } },
};

export default preview;
```

<!-- translated from: f81e85acd01d -->
