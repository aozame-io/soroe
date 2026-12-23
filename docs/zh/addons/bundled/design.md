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

| `type`    | 显示内容                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------ |
| `figma`   | Figma 提供的文件或画框嵌入（无需令牌）                                                                       |
| `figspec` | 画框的图片：[保存在目录中的画框](#frames-saved-in-the-catalog)，或用 `accessToken` 通过 Figma API 渲染的画框 |
| `iframe`  | iframe 中的任意 URL（默认）                                                                                  |
| `image`   | 图片                                                                                                         |
| `link`    | 在新标签页中打开的链接                                                                                       |

传入数组时，各设计稿从上到下依次显示。URL 必须是绝对地址（`https:`），或以 `/` 或 `.` 开头。

## 将设计稿叠加到故事上 {#laying-the-design-over-the-story}

_0.1.0-alpha.5 之后新增（[更新内容](../../whats-new.md)）。_

打开 `image` 或 `figspec` 画框上方的**叠加到故事上**，即可将设计稿放在组件上面（保存的 Figma 画框的倍率是 `1x`）：

- **不透明度**调整设计稿的深浅。
- **差异**会把相同的部分变成黑色，剩下的就是与设计稿不一致的部分。
- **导出倍率**是图片的倍率：如果图片以两倍大小导出，请选择 `2x`。浏览器会记住你的选择。
- **X** 和 **Y** 以像素为单位移动设计稿。初始位置是组件（故事的第一个元素）的左上角。如果装饰器在组件周围添加了间距，请按该间距移动。

设计稿不会被拉伸。请用[视口](../../essentials/viewport.md)或装饰器让故事与画框同宽。浏览器和设计工具绘制文字的方式略有不同，因此差异中始终会留下文字的边缘。

Figma 嵌入和其他页面有各自的缩放和滚动位置，因此不能叠加。请使用 `figspec`，将画框导出为图片，或[把画框保存到目录中](#frames-saved-in-the-catalog)：保存后，`figma` 设计稿也会有**叠加到故事上**的开关。

## 保存在目录中的画框 {#frames-saved-in-the-catalog}

_0.0.5 之后新增（[更新内容](../../whats-new.md)）。_

`soroe figma pull` 把故事中写到的 Figma 画框保存为 SVG 文件。保存后，目录无需令牌即可显示这些画框：

```sh
FIGMA_ACCESS_TOKEN=figd_... bunx soroe figma pull
```

- 该命令在故事文件和预览文件中查找带 `node-id` 的 figma.com 地址（即 Figma 中**复制所选内容的链接**得到的地址）。它对每个 Figma 文件只请求一次 Figma，并把 `soroe-figma/` 文件夹写入在目录根路径提供的静态文件夹：未设置 [`staticDirs`](../../configure/images-and-assets.md) 时为 `public/`，也可以用 `-o <dir>` 指定其他文件夹。
- 没有 `accessToken` 的 `figspec` 设计稿会显示保存的画框和保存日期。`figma` 设计稿保留 Figma 的嵌入，并为保存的画框提供**叠加到故事上**的开关。
- 开发服务器、构建和已发布的目录会原样提供这些文件。请提交该文件夹，或在构建之前运行该命令。
- 保存的画框是副本：设计稿变更后请再次运行该命令。不再被任何故事写到的画框会被删除。本次未能从 Figma 取得的画框会保留上次的副本，命令以 1 退出。

令牌是具有 `file_content:read` 范围的 Figma 个人访问令牌。只有这个命令读取它，它只发送到 `api.figma.com`，并且不会出现在任何保存的文件中。Figma 限制每个令牌的请求频率，因此请在设计稿变更时运行，而不要在每次 CI 中运行。

**限制**：地址必须原样写在故事文件中。在故事运行时拼出的地址不会被找到。SVG 中的文字按 Figma 导出的方式保存为轮廓。

## 令牌 {#tokens}

**`figspec` 的令牌（`accessToken`）会包含在构建后的目录的 JavaScript 中**。如果目录可以被他人打开，请改为[保存画框](#frames-saved-in-the-catalog)，或使用 `figma` 类型。

<!-- translated from: 58cb32c2ca0c -->
