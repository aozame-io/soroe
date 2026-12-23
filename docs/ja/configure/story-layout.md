# ストーリーのレイアウトと描画

## レイアウト {#layout}

`parameters.layout` で、キャンバスの中でのストーリーの位置を決めます。

| 値                 | 効果                                             |
| ------------------ | ------------------------------------------------ |
| `'padded'`（既定） | ストーリーの周りに小さな余白を置く               |
| `'centered'`       | ストーリーを縦横の中央に置く                     |
| `'fullscreen'`     | 余白なし。ページ、ヘッダー、全幅のレイアウト向け |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Button>;

export default meta;
export const Centered: StoryObj<typeof meta> = {};
```

## キャンバスのページ {#the-canvas-page}

どのストーリーも `iframe.html` の中の `<div id="storybook-root">` に描画されます（id は、既存のスタイルやテストとの互換の
ために残しています）。Storybook と同じく、レイアウトは `<body>` のクラス（`sb-main-padded`、`sb-main-centered`、
`sb-main-fullscreen`）なので、`#storybook-root` に対するプロジェクト独自のスタイル（padding、flex）は、このレイアウトの上に重ねて適用されます。
ページはフォントを指定しません。グローバルスタイルで指定するまで、ストーリーはブラウザーの既定のフォントになります。
グローバルスタイルは、プレビューファイルのインポートと `previewHead` から読み込みます
（[画像・フォント・アセット](./images-and-assets.md#adding-tags-to-the-canvas-head)）。

どのストーリーよりも先に 1 回だけ実行するコード（ポリフィル、グローバルなモック、カスタム要素の登録）は、プレビューファイルの
トップレベルに書けます。後始末が必要なら `beforeAll` に書いてください。

<!-- translated from: 899858eafdb4 -->
