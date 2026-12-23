# Parameters

parameters は、ストーリーに付ける名前付きの静的な設定です。args と違ってコントロールには出ず、実行中に変わることもありません。組み込みの
機能とアドオンが読み取って使います。たとえば、`layout` はストーリーの位置、`backgrounds` は背景色の一覧、`a11y` はアクセシビリティ検査の設定、
`msw` はリクエストのハンドラーです。

## ストーリー・meta・プロジェクトの parameters {#story-meta-and-project-parameters}

parameters は 3 つの段階で設定でき、**深く**マージされます。入れ子のオブジェクトはキーごとに合わさり、より具体的な段階が優先
されます。配列はつなげずに置き換えます。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      options: {
        light: { name: 'Light', value: '#ffffff' },
        dark: { name: 'Dark', value: '#1b1d24' },
      },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Adds a background option for this file; light and dark from the preview remain
  parameters: { backgrounds: { options: { brand: { name: 'Brand', value: '#eef0ff' } } } },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FullWidth: Story = {
  // Only this story fills the canvas
  parameters: { layout: 'fullscreen' },
};
```

## parameters を読む {#reading-parameters}

デコレーター、ローダー、render 関数、play 関数は、コンテキスト（`context.parameters`）でマージ後の parameters を受け取ります。
アドオンは `useParameter` で読みます（[アドオン API](../addons/addons-api.md)）。

## 組み込みの parameters {#built-in-parameters}

| parameter     | 使うもの                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `layout`      | `'padded'`（既定）、`'centered'`、`'fullscreen'`（[ストーリーのレイアウト](../configure/story-layout.md)）                                         |
| `actions`     | `argTypesRegex`（[アクション](../essentials/actions.md)）                                                                                          |
| `backgrounds` | `options`、`grid`、`disable`（[Backgrounds](../essentials/backgrounds.md)）                                                                        |
| `viewport`    | `options`、`disable`（[ビューポート](../essentials/viewport.md)）                                                                                  |
| `a11y`        | `test`、`rules`、`disable`（[アクセシビリティテスト](../writing-tests/accessibility-testing.md)）                                                  |
| `docs`        | `description`、`source`、`canvas`、`story`、`codePanel`、`theme`、`disable`（[ドキュメントを書く](../writing-docs/index.md)）                      |
| `test`        | `mockReset`、`clearMocks`、`restoreMocks`、`dangerouslyIgnoreUnhandledErrors`（[インタラクションテスト](../writing-tests/interaction-testing.md)） |
| `visual`      | `modes`、`viewports`、`mask`、`threshold` など（[ビジュアルテスト](../writing-tests/visual-testing.md)）                                           |
| `highlight`   | `disable`（[Highlight](../essentials/highlight.md)）                                                                                               |

アドオンの parameters（`msw`、`i18n`、`pseudo`、`themes`、`design`）や、フレームワークの parameters（`nextjs`、`nuxt`、`sveltekit`）も
あります。すべての一覧は [parameters のリファレンス](../api/parameters.md)にあります。

<!-- translated from: f2e92357b231 -->
