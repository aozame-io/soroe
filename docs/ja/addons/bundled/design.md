# デザイン

design アドオンはストーリーの隣にデザインを表示する**デザイン**パネルを追加します。Figma のフレーム、画像、
iframe で開く任意のページ、ただのリンクを表示できます。

![ボタンのストーリーの下のデザインパネル。寸法の入ったボタンの仕様図と、ストーリーに重ねるチェックボックスがある](../../../images/ja/design.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/design'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { primary: true },
  parameters: {
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/abc123/Buttons?node-id=1-2',
    },
  },
};

export const WithSpecs: Story = {
  parameters: {
    design: [
      { type: 'image', name: 'Spec', url: '/button-spec.png' },
      { type: 'link', name: 'Guidelines', url: 'https://example.com/buttons' },
    ],
  },
};
```

| `type`    | 表示するもの                                             |
| --------- | -------------------------------------------------------- |
| `figma`   | Figma によるファイルやフレームの埋め込み（トークン不要） |
| `figspec` | Figma の API から描画したフレーム。`accessToken` が必要  |
| `iframe`  | 任意の URL を iframe で表示（既定）                      |
| `image`   | 画像                                                     |
| `link`    | 新しいタブで開くリンク                                   |

配列を渡すと、上から順に並べて表示します。URL は絶対 URL（`https:`）か、`/` または `.` で始まるものに限ります。

## デザインをストーリーに重ねる {#laying-the-design-over-the-story}

_0.1.0-alpha.5 より後に追加（[新着情報](../../whats-new.md)）。_

`image` の画像か `figspec` のフレームの上にある**ストーリーに重ねる**をオンにすると、コンポーネントの上にデザインが重なります。

- **不透明度**: デザインの濃さを変えます。
- **差分**: コンポーネントとデザインで同じ所が黒くなります。色が残った所は一致していません。
- **書き出した倍率**: 画像の倍率です。2 倍の大きさで書き出した画像なら `2x` を選びます。選んだ倍率はブラウザーに保存されます。
- **X** と **Y**: デザインをピクセル単位で動かします。最初はコンポーネント（ストーリーの最初の要素）の左上に合わせて
  表示します。デコレーターがコンポーネントのまわりに余白を付けているときは、その分だけ動かしてください。

ストーリーの幅は、[ビューポート](../../essentials/viewport.md)かデコレーターでフレームと同じにしてください。デザインを
引き伸ばして幅を合わせることはしません。文字の描き方はブラウザーとデザインツールで少し違うので、差分には文字の縁が
いつも残ります。

Figma の埋め込みやほかのページには、それぞれの拡大率とスクロール位置があるので、ストーリーには重ねられません。`figspec` を
使うか、フレームを画像として書き出してください。

## トークン {#tokens}

**`figspec` のトークンはビルドしたカタログの JavaScript に含まれます。** ほかの人が開けるカタログでは、
期限のある読み取り専用のトークンか、`figma` タイプを使ってください。

<!-- translated from: 592335078fff -->
