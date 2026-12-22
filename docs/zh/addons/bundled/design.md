# 设计稿

design 插件会添加**设计**面板，在故事旁边显示设计稿：Figma 画框、图片、iframe 中的任意页面，或普通链接。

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

| `type`    | 显示内容                                   |
| --------- | ------------------------------------------ |
| `figma`   | Figma 提供的文件或画框嵌入（无需令牌）     |
| `figspec` | 用 `accessToken` 通过 Figma API 渲染的画框 |
| `iframe`  | iframe 中的任意 URL（默认）                |
| `image`   | 图片                                       |
| `link`    | 在新标签页中打开的链接                     |

传入数组时，每一项显示为一个标签页。URL 必须是绝对地址（`https:`），或以 `/` 或 `.` 开头。

**`figspec` 的令牌会包含在构建后的目录的 JavaScript 中**。如果目录可以被他人打开，请使用会过期的只读令牌，或使用 `figma` 类型。

<!-- translated from: 1640765855ec -->
