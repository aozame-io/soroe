# Measure と Outline

余白とレイアウトを確かめるための、ツールバーの 2 つのツールです。

- **Measure**（ショートカット `M`）: キャンバスの要素にポインターを重ねると、大きさが出て、margin・border・padding が色で
  示されます。キャンバスの端の[ルーラー](#rulers)も使えます。globals の名前は `measureEnabled` です。
- **Outline**: すべての要素を枠で囲み、入れ子と位置の揃いを見やすくします。globals の名前は `outline` です。

![表で寸法を測っているところ。上と左にルーラーが出て、ポインターの下のバッジの大きさ、margin、padding がラベルに出ている](../../images/ja/measure.webp)

![同じ表で枠線を表示したところ。すべての要素に細い枠が付いている](../../images/ja/outline.webp)

フォント、色、コントラスト、CSS 変数も見るには、[DevTools アドオン](../addons/bundled/devtools.md)を追加してください。

## ルーラー {#rulers}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

Measure が有効な間は、キャンバスの上と左にルーラーが出ます。目盛りの単位はストーリーのページのピクセルで、スクロールしても
拡大・縮小してもずれません。ポインターの位置と、ポインターを重ねた要素の範囲も示します。

- **好きな場所の長さ**: キャンバスの上をドラッグします。両端は下にある要素の端に自動で合い、Shift を押すと線がまっすぐに
  なります。Esc を押すと計測の線が消えます。
- **2 つの要素の間の距離**: 1 つ目の要素を指して Alt（Mac では Option）を押したまま、2 つ目に動かします。片方が
  もう片方の中にあるときは、四辺からの距離が出ます。
- **ガイド線**: ルーラーをクリックするとその位置に、ルーラーからドラッグすると引き出した位置に線を引けます。線は
  ドラッグで動かせ、ルーラーに戻すと消えます。角の × ですべて消えます。ほかのストーリーに移っても残り、ページを
  再読み込みすると消えます。

キーボードでは Tab でルーラーとガイド線に移れます。ルーラーで Enter を押すとガイド線が増え、矢印キーで 1 ピクセル
（Shift を押すと 10 ピクセル）ずつ動き、Delete で消えます。Tab で移った要素にも寸法が出ます。

ドラッグはストーリーにも届くので、ドラッグで動かすコンポーネントを試すときは Measure をオフにしてください。スライダー、入力欄、
`draggable` の要素の上からは計測が始まりません。

**Storybook との違い**: Storybook の Measure は寸法の表示だけで、ルーラーはありません。

## globals で使う {#with-globals}

どちらも globals を使って、ストーリーで固定したり、起動時から有効にしたりできます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

無効にするには `features: { measure: false, outline: false }` を使います。

<!-- translated from: 678817185673 -->
