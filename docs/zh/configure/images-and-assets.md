# 图片、字体和资源

## 导入文件 {#importing-files}

从 JavaScript 导入的图片和其他文件由 Bun 打包，导入得到的是它们的 URL：

```tsx file=src/components/Logo.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import logo from '../logo.svg';

function Logo() {
  return <img src={logo} alt="Acme" width={120} />;
}

const meta = { component: Logo } satisfies Meta<typeof Logo>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

```svg file=src/logo.svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 32"><rect width="120" height="32" rx="6" fill="#3d4fd6"/></svg>
```

```ts file=src/assets.d.ts
declare module '*.svg' {
  const url: string;
  export default url;
}
```

## 提供文件夹 {#serving-a-folder}

需要保持路径不变的文件，例如 CSS 中引用的字体或 HTML 字符串中使用的图片，请放在静态文件夹中。`public/` 文件夹会自动使用；其他文件夹用 `staticDirs` 列出，该选项与
Storybook 的相同：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: ['static', { from: './brand', to: '/brand' }],
});
```

普通条目在开发服务器上从根路径提供，并会复制到构建结果中，因此 `static/fonts/inter.woff2` 对应 `/fonts/inter.woff2`，下面这个样式表对应 `/fonts.css`：

```css file=static/fonts.css
@font-face {
  font-family: Inter;
  src: url('/fonts/inter.woff2') format('woff2');
}
```

`{ from, to }` 条目挂载在 `to` 之下，因此 `brand/logo.svg` 对应 `/brand/logo.svg`：

```svg file=brand/logo.svg project=main,favicon
<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" /></svg>
```

两个文件夹中有相同的文件时，先列出的优先。列出的文件夹不存在时，构建会报错并停止。

## 浏览器标签页的图标 {#the-browser-tabs-icon}

如果在根路径提供的文件夹（例如 `public/`）中有 `favicon.svg` 或 `favicon.ico`，它就是目录在浏览器标签页上的图标，与 Storybook
相同。要使用其他图片，请用 `favicon` 指定：`staticDirs` 中文件的地址，或者 `data:`、`https:` 地址。

```ts file=soroe.config.ts project=favicon
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  staticDirs: [{ from: './brand', to: '/brand' }],
  favicon: './brand/logo.svg',
});
```

`managerHead` 中的图标会取代以上两者。如果都没有，标签页显示 Soroe 的图标；若[主题](./theming.md)的 `brandImage`
宽高大致相等，则显示该图片。

请用以上方式设置图标，而不要在 `.soroe/manager.ts` 中用脚本设置：这样图标从一开始就包含在页面中。Safari 只在加载页面时查找一次图标。

## 向画布的 `<head>` 添加标签 {#adding-tags-to-the-canvas-head}

`previewHead` 会原样插入画布页面 `<head>` 的末尾，在开发服务器和构建中都有效。它适用于字体样式表、meta 标签，或必须在组件之前加载的脚本：

```ts file=soroe.config.ts project=head
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewHead: '<link rel="stylesheet" href="/fonts.css" />',
});
```

与 Storybook 一样，`previewHead`、`previewBody`（画布页面 `<body>` 的开头）和 `managerHead`（目录界面的 `<head>`）都可以是接收目前为止的 HTML 的函数：

```ts file=soroe.config.ts project=body
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  previewBody: (body) => `${body}<div id="portal-root"></div>`,
  managerHead: (head) => `${head}<link rel="stylesheet" href="/fonts.css" />`,
});
```

<!-- translated from: 09971cd77daa -->
