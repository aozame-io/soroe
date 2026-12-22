# ビューポート（Viewport）

ビューポートツールはキャンバスを端末の大きさに変えます。レスポンシブなレイアウトを確かめるのに使います。設定の形は
Storybook 9 と同じです。

既定のメニューは、小さいモバイル（320×568）、大きいモバイル（414×896）、タブレット（834×1112）、デスクトップ（1280×1024）
です。`parameters.viewport.options` で置き換えられます。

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

選択は、globals の `viewport`（`{ value: '<id>', isRotated: boolean }`）です。回転ボタンは幅と高さを入れ替えます。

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

**未対応**: Storybook がエクスポートする端末の一覧（`INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`）。必要な選択肢を自分で書いて
ください。

<!-- translated from: ce0dd59e46e9 -->
