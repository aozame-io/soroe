# デザイン

design アドオンは、ストーリーの隣にデザインを表示する**デザイン**パネルを追加します。Figma のフレーム、画像、
iframe で開く任意のページ、ただのリンクを表示できます。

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

配列を渡すと、1 件ごとに 1 つのタブになります。URL は絶対 URL（`https:`）か、`/` または `.` で始まるものに限ります。

**`figspec` のトークンはビルドしたカタログの JavaScript に含まれます。** ほかの人が開けるカタログでは、
期限のある読み取り専用のトークンか、`figma` タイプを使ってください。

<!-- translated from: 1640765855ec -->
