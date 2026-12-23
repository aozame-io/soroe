# 设计稿

design 插件会添加**设计**面板，在故事旁边显示设计稿：Figma 画框、图片、iframe 中的任意页面，或普通链接。

![按钮故事下方的设计面板：带尺寸的按钮规格图，以及将其叠加到故事上的复选框](../../../images/zh/design.webp)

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

传入数组时，各设计稿从上到下依次显示。URL 必须是绝对地址（`https:`），或以 `/` 或 `.` 开头。

## 将设计稿叠加到故事上 {#laying-the-design-over-the-story}

_0.1.0-alpha.5 之后新增（[更新内容](../../whats-new.md)）。_

打开 `image` 或 `figspec` 画框上方的**叠加到故事上**，即可将设计稿放在组件上面：

- **不透明度**调整设计稿的深浅。
- **差异**会把相同的部分变成黑色，剩下的就是与设计稿不一致的部分。
- **导出倍率**是图片的倍率：如果图片以两倍大小导出，请选择 `2x`。浏览器会记住你的选择。
- **X** 和 **Y** 以像素为单位移动设计稿。初始位置是组件（故事的第一个元素）的左上角。如果装饰器在组件周围添加了间距，请按该间距移动。

设计稿不会被拉伸。请用[视口](../../essentials/viewport.md)或装饰器让故事与画框同宽。浏览器和设计工具绘制文字的方式略有不同，因此差异中始终会留下文字的边缘。

Figma 嵌入和其他页面有各自的缩放和滚动位置，因此不能叠加。请使用 `figspec`，或将画框导出为图片。

## 令牌 {#tokens}

**`figspec` 的令牌会包含在构建后的目录的 JavaScript 中**。如果目录可以被他人打开，请使用会过期的只读令牌，或使用 `figma` 类型。

<!-- translated from: 592335078fff -->
