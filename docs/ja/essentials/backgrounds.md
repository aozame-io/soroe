# Backgrounds

ツールバーの Backgrounds ツールはストーリーの背景色を変えます。位置の揃いを確かめるためのグリッドも出せます。設定の形は
Storybook 9 と同じです。ドキュメントページでは、それぞれのストーリーの背景に適用されます。

![グリッドを表示したストーリーと、開いた背景色のメニュー。Paper、Mint、Night が並んでいる](../../images/ja/backgrounds.webp)

変わるのは背景の色だけです。コンポーネントにダークモードがあるなら、[テーマ](./themes.md)か[ダークモードのアドオン](../addons/bundled/dark-mode.md)を使ってください。自分の
`options` が無いときは、明るい灰色と濃い灰色から選べます。

## 選択肢 {#options}

`parameters.backgrounds.options` に、id をキーにして色を並べます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
        brand: { name: 'Brand', value: '#eef0ff' },
      },
      grid: { cellSize: 20 },
    },
  },
  // Which option is selected when the catalog opens
  initialGlobals: { backgrounds: { value: 'light' } },
};

export default preview;
```

選択中の背景は、globals の `backgrounds` に `{ value: '<id>', grid: boolean }` の形で入り、URL にも残ります
（`globals=backgrounds.value:dark`）。

## ストーリーごとの設定 {#per-story}

`globals` で、ストーリーの背景を固定できます。ツールはロックされた状態で表示されます。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnDark: Story = {
  globals: { backgrounds: { value: 'dark', grid: true } },
};

export const NoBackgroundTool: Story = {
  parameters: { backgrounds: { disable: true } },
};
```

| parameter                             | 意味                                                                                                   |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `backgrounds.options`                 | `{ [id]: { name, value } }`                                                                            |
| `backgrounds.grid.cellSize`           | グリッドのマスの大きさ（ピクセル、既定 20）                                                            |
| `backgrounds.grid.cellAmount`         | 何本ごとに線を濃くするか（既定 5）                                                                     |
| `backgrounds.grid.opacity`            | 線の不透明度（既定 0.5）                                                                               |
| `backgrounds.grid.offsetX`、`offsetY` | グリッドを始める位置（ピクセル。既定は `padded` のレイアウトで 16、ドキュメントページで 20、ほかは 0） |
| `backgrounds.grid.disable`            | グリッドの切り替えを消す                                                                               |
| `backgrounds.disable`                 | そのストーリーでツールを消す                                                                           |

<!-- translated from: f1066569a8d5 -->
