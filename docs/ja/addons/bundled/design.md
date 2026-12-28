# デザイン

design アドオンはストーリーの隣にデザインを表示する**デザイン**パネルを追加します。Figma のフレーム、画像、
iframe で開く任意のページ、ただのリンクを表示できます。

![ボタンのストーリーの下のデザインパネル。寸法の入ったボタンの仕様図がある](../../../images/ja/design.webp)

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

| `type`    | 表示するもの                                                     |
| --------- | ---------------------------------------------------------------- |
| `figma`   | Figma によるファイルやフレームの埋め込み（トークン不要）         |
| `figspec` | フレームの画像。`accessToken` を使って Figma の API から描画する |
| `iframe`  | 任意の URL を iframe で表示（既定）                              |
| `image`   | 画像                                                             |
| `link`    | 新しいタブで開くリンク                                           |

配列を渡すと、上から順に並べて表示します。URL は絶対 URL（`https:`）か、`/` または `.` で始まるものに限ります。

## トークン {#tokens}

**`figspec` のトークン（`accessToken`）はビルドしたカタログの JavaScript に含まれます。** ほかの人が開けるカタログでは、
`figma` タイプを使うか、フレームを画像に書き出して `image` で表示してください。

<!-- translated from: e07707d88b55 -->
