# 色（Colors）

`ColorPicker` は出来合いの形で、3 本のつまみと色のコード、すぐ選べる数色でできています。ほかの形にしたいときは、
使いたいパーツを `ColorGroup` の中に置きます。グループの中のパーツはどれも同じ 1 つの色を表し、どれかを動かすとほかも
一緒に動きます。アプリに入るのは、import したパーツの分だけです。

- 指して選ぶ形: `ColorPlane`、`ColorDisc`、`ColorTriangle`。どれかを囲む `ColorWheel`
- 1 つの値を線で選ぶ: `ColorSlider`
- 決まった数色から選ぶ: `ColorSwatches`
- 正確な色を打つ・コピーする: `ColorInput`
- 色そのものを見せる: `ColorSample`
- 画面のどこかから色を取る: `ColorEyeDropper`
- 全部を小さいボタンの中にしまう: `ColorPopover`

## 出来合いのピッカー {#the-ready-made-picker}

```tsx file=src/BrandColor.tsx live
import { ColorPicker } from '@soroe/ui/react';
import { useState } from 'react';

const SWATCHES = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
];

export default function BrandColor() {
  const [color, setColor] = useState('#5b5bd6');
  return <ColorPicker label="Brand color" value={color} onChange={setColor} swatches={SWATCHES} />;
}
```

<!-- props: ColorPicker -->

## パーツで作るピッカー {#a-picker-out-of-parts}

色を持つのはグループで、パーツには何も渡しません。書いた順がページでの順になり、間には `Stack` でも見出しでも
自分のプレビューでも、何を置いてもかまいません。

```tsx file=src/WheelColor.tsx live=420
import { ColorGroup, ColorInput, ColorPlane, ColorWheel } from '@soroe/ui/react';
import { useState } from 'react';

export default function WheelColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorGroup label="Accent color" value={color} onChange={setColor}>
      <ColorWheel>
        <ColorPlane />
      </ColorWheel>
      <ColorInput />
    </ColorGroup>
  );
}
```

グループの幅は `className` か `style` で変えなければ 240 ピクセルです。形はその幅いっぱいに広がります。

<!-- props: ColorGroup -->

## 形 {#shapes}

- `ColorPlane`: 横が彩度、縦が明るさの四角。色相を選ぶものが別に要るので、`ColorSlider` を並べるか `ColorWheel` で囲む
- `ColorWheel`: 輪になった色相。中に書いたものは輪の真ん中に入る
- `ColorTriangle`: 上が色相の色、下が白と黒の三角。輪の真ん中に入れるためのもの
- `ColorDisc`: まわりが色相、真ん中が白の円盤。色相と彩度を 1 か所で選べる。明るさのために
  `ColorSlider channel="brightness"` を並べる

```tsx file=src/DiscColor.tsx live=420
import { ColorDisc, ColorGroup, ColorInput, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function DiscColor() {
  const [color, setColor] = useState('#0f7b4d');
  return (
    <ColorGroup label="Label color" value={color} onChange={setColor}>
      <ColorDisc />
      <ColorSlider channel="brightness" />
      <ColorInput />
    </ColorGroup>
  );
}
```

どの形もマウス、ペン、指で使えて、キーでも動かせます。Tab キーは形に 1 回だけ止まり、左右の矢印が 1 つ目の値、
上下の矢印が 2 つ目の値を変えます。Shift を押しながらだと 10 ずつ動きます。読み上げソフトには名前と値を持つ
2 本のスライダーとして伝わります（`Saturation`、`80%, Brightness 100%`）。形だけでは細かく合わせにくいので、
正確な色が要る所ではグループに `ColorInput` も入れてください。

<!-- props: ColorPlane -->

<!-- props: ColorWheel -->

## つまみと、透ける色 {#sliders-and-see-through-colors}

`ColorSlider` は、`hue`、`saturation`、`brightness`、`alpha`、`red`、`green`、`blue` のどれか 1 つの値を変えます。
グループに `alpha` を付けると、値の最後に 2 桁を足して、色がどれだけ透けないかを表せます（`#5b5bd680` は半分）。
`alpha` を付けなければ、色はいつも透けません。

```tsx file=src/OverlayColor.tsx live=420
import { ColorGroup, ColorInput, ColorPlane, ColorSample, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function OverlayColor() {
  const [color, setColor] = useState('#5b5bd6b3');
  return (
    <ColorGroup label="Overlay color" value={color} onChange={setColor} alpha>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorSlider channel="alpha" />
      <ColorSample />
      <ColorInput />
    </ColorGroup>
  );
}
```

<!-- props: ColorSlider -->

<!-- props: ColorSample -->

## 数色だけから選ぶ {#only-a-few-colors}

`ColorSwatches` はグループなしでも使えます。そのときは `value` と `onChange` を直接渡します。色にはどれも名前を
付けてください。選ばれている色には枠の違いだけでなくチェックの印が付き、矢印キーで色を順に移れます。

```tsx file=src/LabelColor.tsx live
import { ColorSwatches } from '@soroe/ui/react';
import { useState } from 'react';

const COLORS = [
  { value: '#5b5bd6', title: 'Indigo' },
  { value: '#0f7b4d', title: 'Green' },
  { value: '#c2410c', title: 'Orange' },
  { value: '#be185d', title: 'Pink' },
  { value: '#0369a1', title: 'Blue' },
];

export default function LabelColor() {
  const [color, setColor] = useState('#0f7b4d');
  return <ColorSwatches label="Label color" swatches={COLORS} value={color} onChange={setColor} />;
}
```

ほかのパーツも同じように単体で使えます。つまみ 1 本だけ、入力欄 1 つだけ、という使い方です。

<!-- props: ColorSwatches -->

## 文字で書いた色 {#the-color-as-text}

`ColorInput` は色を `hex`、`rgb`、`hsl`、`oklch` のどれかで見せます。読むほうはどの書き方を見せていても全部を
受け付けるので、スタイルシートからコピーした色をそのまま貼れます。`formats` を渡すと、書き方を切り替える一覧が
出ます。変わるのは書き方だけで、色は変わりません。欄の外で同じことをするのが `formatColor` と `parseColor` です。

Soroe UI は色を sRGB で持ちます。`#rrggbb` で書ける範囲です。その外にある `oklch()` の色はクロマ（chroma）を下げて
範囲に収めます。明るさと色相は変わりません。

`ColorEyeDropper` は、画面のどこからでも色を取れるボタンです。それができないブラウザーでは何も描きません
（2026 年の時点で使えるのは、パソコンの Chrome と Edge だけです）。色を選ぶ手段をこれだけにしないでください。

```tsx file=src/CodeColor.tsx live
import { ColorEyeDropper, ColorGroup, ColorInput, ColorSlider, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function CodeColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorGroup label="Text color" value={color} onChange={setColor}>
      <ColorSlider channel="red" />
      <ColorSlider channel="green" />
      <ColorSlider channel="blue" />
      <Stack row gap="s">
        <ColorEyeDropper />
        <ColorInput formats={['hex', 'rgb', 'hsl', 'oklch']} />
      </Stack>
    </ColorGroup>
  );
}
```

<!-- props: ColorInput -->

<!-- props: ColorEyeDropper -->

## ボタンの中にしまう {#behind-a-button}

`ColorPopover` はグループの代わりになります。色とそのコードを見せる小さいボタンで、押すと横にパーツが開きます。
フォームや、設定が並ぶ行で使います。

```tsx file=src/CompactColor.tsx live=120
import { ColorInput, ColorPlane, ColorPopover, ColorSlider } from '@soroe/ui/react';
import { useState } from 'react';

export default function CompactColor() {
  const [color, setColor] = useState('#c2410c');
  return (
    <ColorPopover label="Label color" value={color} onChange={setColor} labelled>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorInput />
    </ColorPopover>
  );
}
```

<!-- props: ColorPopover -->

## ピッカーがやってくれないこと {#what-a-color-picker-cannot-do-for-you}

- 色の見分けがつきにくい人には、色だけでは伝わりません。色見本には名前を付け、コードも見せてください
- 色の上に文字を置くなら、読めるかどうかを確かめてください。`ColorSwatches` は自分のチェックの印についてはそうしています
- 色の付いた、名前のある数個から選ぶだけなら、`Choices` か `ListBox` のほうがよく伝わります

<!-- translated from: bd851c17c1fb -->
