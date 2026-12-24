# 颜色（Colors）

`ColorPicker` 是现成的形式：三条滑块、颜色代码，以及几种可以直接选用的颜色。需要其他形状时，把想用的部件放进
`ColorGroup`。组内的所有部件显示同一种颜色，并一起变化，应用里只会包含导入的那些部件。

- 可以点选的形状：`ColorPlane`、`ColorDisc`、`ColorTriangle`，以及围在它们外面的 `ColorWheel`
- 用一条线表示一个值：`ColorSlider`
- 几种固定的颜色：`ColorSwatches`
- 精确的颜色，可以输入和复制：`ColorInput`
- 颜色本身：`ColorSample`
- 从屏幕上任意位置取色：`ColorEyeDropper`
- 把这些都收在一个小按钮后面：`ColorPopover`
- 由一种颜色得到的颜色，用于主题：`ColorScale`、`ColorHarmony`、`ColorContrast`

## 现成的选择器 {#the-ready-made-picker}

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

## 用部件组成的选择器 {#a-picker-out-of-parts}

颜色由组来保存，部件不需要任何参数。书写的顺序就是页面上的顺序，中间可以放任何东西：`Stack`、标题、自己的预览。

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

除非用 `className` 或 `style` 另行指定，组的宽度是 240 像素；各种形状会占满这个宽度。

<!-- props: ColorGroup -->

## 形状 {#shapes}

- `ColorPlane`：横向是饱和度、纵向是亮度的方形。它需要另外的色相：旁边放一条 `ColorSlider`，或者用 `ColorWheel` 围住它
- `ColorWheel`：环形的色相。写在它里面的内容会放在圆环中间
- `ColorTriangle`：顶部是色相的颜色，下面是白和黑。用来放在色相环中间
- `ColorDisc`：四周是色相、中间是白色的圆盘，在一处同时选色相和饱和度。它需要旁边有一条
  `ColorSlider channel="brightness"`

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

每种形状都可以用鼠标、手写笔和手指操作，也可以用键盘：Tab 键只在形状上停一次，左右方向键改变第一个值，上下方向键
改变第二个值，按住 Shift 时一次走十步。对屏幕阅读器来说，一个形状是两条带有名称和数值的滑块
（`Saturation`、`80%, Brightness 100%`）。只靠形状很难对准，所以在需要精确颜色的地方，请在组里再放一个 `ColorInput`。

<!-- props: ColorPlane -->

<!-- props: ColorWheel -->

## 滑块与半透明的颜色 {#sliders-and-see-through-colors}

`ColorSlider` 改变一个值：`hue`、`saturation`、`brightness`、`alpha`、`red`、`green` 或 `blue`。给组加上 `alpha` 后，
值的末尾可以多出两位，表示颜色的不透明程度（`#5b5bd680` 是一半）。不加 `alpha` 时，颜色总是完全不透明的。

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

## 只有几种颜色 {#only-a-few-colors}

`ColorSwatches` 不放在组里也能用：直接把 `value` 和 `onChange` 传给它。每种颜色都需要名称。选中的颜色有一个对勾，
而不只是边框不同，方向键可以在各颜色之间移动。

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

其他部件也可以同样单独使用，例如只用一条滑块或一个输入框。

<!-- props: ColorSwatches -->

## 用文字表示的颜色 {#the-color-as-text}

`ColorInput` 用 `hex`、`rgb`、`hsl` 或 `oklch` 显示颜色，并且无论显示哪一种，都能读取全部写法，所以从样式表复制的颜色
可以原样粘贴。传入 `formats` 后会出现切换写法的列表；改变的只是写法，颜色不变。在输入框之外，`formatColor` 和
`parseColor` 做同样的事。

Soroe UI 以 sRGB 保存颜色，也就是 `#rrggbb` 能表示的范围。超出这个范围的 `oklch()` 颜色会通过降低色度（chroma）
收进来，亮度和色相保持不变。

`ColorEyeDropper` 是从屏幕上任意位置取色的按钮。在做不到这一点的浏览器里它什么也不绘制
（截至 2026 年，只有电脑上的 Chrome 和 Edge 支持），所以不要让它成为选颜色的唯一途径。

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

## 收在按钮后面 {#behind-a-button}

`ColorPopover` 代替了组：一个显示颜色及其代码的小按钮，点击后在旁边打开各个部件。用在表单或一行设置里。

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

## 深浅色阶 {#lighter-and-darker-steps}

`ColorScale` 把一种颜色从最浅到最深分成若干级，每一级都附有代码：这是主题里围绕一种颜色所需要的颜色。
原来的颜色也是其中一级，位于与它的明度相符的位置，并带有标记。色阶在视觉上是均匀的（用 Oklch 的明度生成），
并保持原来的色相；越靠近两端，颜色越不鲜艳。`steps` 决定有多少级。

```tsx file=src/AccentScale.tsx live=200
import { ColorScale } from '@soroe/ui/react';

export default function AccentScale() {
  return <ColorScale label="Shades of the accent color" value="#5b5bd6" />;
}
```

只传 `value` 单独使用时，色阶是一个供阅读的列表。传入 `onChange` 或放进 `ColorGroup` 后，每一级都是一个选取该颜色的按钮。
不需要界面时，`colorScale('#5b5bd6', 11)` 给出同样的代码。

<!-- props: ColorScale -->

## 搭配色 {#colors-that-go-together}

`ColorHarmony` 显示与一种颜色搭配的颜色：饱和度和亮度相同，位于色相环（`ColorWheel` 显示的那个环）上的其他位置。
排在最前面的是原来的颜色。灰色没有色相，所以只会得到它自己。

- `complementary`：色相环正对面的颜色
- `analogous`：两侧相邻的颜色，各偏 30 度
- `triadic`：把环三等分处的两种颜色
- `splitComplementary`：正对面颜色两侧的两种颜色
- `square`：把环四等分处的三种颜色

```tsx file=src/ChartColors.tsx live=200
import { ColorHarmony } from '@soroe/ui/react';

export default function ChartColors() {
  return (
    <ColorHarmony
      value="#5b5bd6"
      kind="triadic"
      kinds={['complementary', 'analogous', 'triadic', 'splitComplementary', 'square']}
    />
  );
}
```

传入 `kinds` 后会有一个切换种类的列表。不需要界面时，`colorHarmony('#5b5bd6', 'triadic')` 给出同样的代码。

<!-- props: ColorHarmony -->

## 文字能否看清 {#whether-text-can-be-read}

`ColorContrast` 说明用一种颜色写的文字在 `against` 的颜色上能否看清：给出按 WCAG 2.2 计算的对比度，
即 (L1 + 0.05) / (L2 + 0.05)，其中 L1 是两者中较亮的一个；同一种颜色是 `1:1`，白底黑字是 `21:1`。
下面用文字和记号写出这个对比度够用于什么：

- 文字：AA 需要 `4.5:1`，AAA 需要 `7:1`
- 大号文字（24 像素及以上，粗体为 18.66 像素及以上）：AA 需要 `3:1`，AAA 需要 `4.5:1`
- 图标以及输入框和按钮的线条需要 `3:1`

加上 `behind` 后，这个颜色是背景色，`against` 是文字的颜色。数字是截断而不是四舍五入的，所以不够时不会显示 `4.5`。
半透明的文字按它在背景上看起来的颜色计算。不需要界面时，`contrastOf(text, background)` 给出这个数字。

和选择器放在同一个组里时，三者都跟随所选的颜色：

```tsx file=src/ThemeColor.tsx live=760
import {
  ColorContrast,
  ColorGroup,
  ColorHarmony,
  ColorInput,
  ColorPlane,
  ColorScale,
  ColorSlider,
} from '@soroe/ui/react';
import { useState } from 'react';

export default function ThemeColor() {
  const [color, setColor] = useState('#5b5bd6');
  return (
    <ColorGroup label="Accent color" value={color} onChange={setColor} style={{ width: '20rem' }}>
      <ColorPlane />
      <ColorSlider channel="hue" />
      <ColorInput />
      <ColorScale label="Shades of the accent color" />
      <ColorHarmony kind="analogous" />
      <ColorContrast against="#ffffff" />
    </ColorGroup>
  );
}
```

<!-- props: ColorContrast -->

## 颜色选择器不能替你做的事 {#what-a-color-picker-cannot-do-for-you}

- 对分辨不出颜色的人来说，只有颜色什么也说明不了：给色板起名称，并显示代码
- 如果要在颜色上放文字，请确认文字清晰可读：`ColorContrast` 会告诉你。`ColorSwatches` 对自己的对勾是这样做的
- 如果只是在几个带颜色、有名称的选项中选择，`Choices` 或 `ListBox` 表达得更清楚

<!-- translated from: f11601071247 -->
