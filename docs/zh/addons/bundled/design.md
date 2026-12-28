# 设计稿

design 插件会添加**设计**面板，在故事旁边显示设计稿：Figma 画框、图片、iframe 中的任意页面，或普通链接。

![按钮故事下方的设计面板：带尺寸的按钮规格图](../../../images/zh/design.webp)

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

| `type`    | 显示内容                                         |
| --------- | ------------------------------------------------ |
| `figma`   | Figma 提供的文件或画框嵌入（无需令牌）           |
| `figspec` | 画框的图片：用 `accessToken` 通过 Figma API 渲染 |
| `iframe`  | iframe 中的任意 URL（默认）                      |
| `image`   | 图片                                             |
| `link`    | 在新标签页中打开的链接                           |

传入数组时，各设计稿从上到下依次显示。URL 必须是绝对地址（`https:`），或以 `/` 或 `.` 开头。

## 令牌 {#tokens}

**`figspec` 的令牌（`accessToken`）会包含在构建后的目录的 JavaScript 中**。如果目录可以被他人打开，请使用 `figma` 类型，或把画框导出为图片，用 `image` 显示。

<!-- translated from: e07707d88b55 -->
