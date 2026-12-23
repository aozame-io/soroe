# Astro

`.astro` 组件无法在浏览器中运行，因此 Soroe 用 Astro 的 Container API 在服务器上渲染它们，并把 HTML 放到画布上。用作 island 的框架组件（React、Preact 或 Vue）则使用对应的渲染器编写
普通的故事。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { astro } from '@soroe/soroe/astro';

export default defineConfig({ ...astro({ islands: 'react', root: import.meta.dir }) });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/astro/plugin"]
```

请在项目中安装 `astro` 和 `@astrojs/compiler`（Astro 7 不再自带这个编译器；缺少时 `soroe init` 会把它加到 `devDependencies`）。为 TypeScript 声明 `.astro` 的导入：

```ts file=src/env.d.ts
declare module '*.astro' {
  const component: { readonly name: string };
  export default component;
}
```

```astro file=src/components/Callout.astro
---
type Props = { title: string; tone?: 'info' | 'warning' };
const { title, tone = 'info' } = Astro.props;
---
<aside class={`callout ${tone}`} role="note">
  <p><strong>{title}</strong></p>
  <slot>Nothing to say.</slot>
</aside>
```

args 会成为 props。`slots` arg 将插槽名称映射到 HTML：

```ts file=src/components/Callout.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Callout from './Callout.astro';

const meta = {
  component: Callout,
  args: { title: 'Heads up', tone: 'info', slots: { default: '<p>Maintenance on Friday.</p>' } },
  argTypes: { tone: { control: 'inline-radio', options: ['info', 'warning'] } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement).toHaveTextContent('Maintenance on Friday.'));
  },
};

export const Warning: Story = { args: { tone: 'warning', title: 'Careful' } };
```

更改控件时会在服务器上重新渲染，保存 `.astro` 文件时会更新故事。静态构建会用每个故事最初的 args 预先渲染，并写入 `astro/`。`import.meta.env.PUBLIC_*` 的值从 `.env` 读取。

## 限制 {#limitations}

- `.astro` 文件中的脚本和 island 的水合（`client:*`）不会运行：island 只显示服务器生成的 HTML。要测试其行为，请为 island 组件本身编写故事。
- `astro:content` 等虚拟模块不可用。`astro:assets` 可用，其中 `<Image>` 渲染为普通的 `<img>`。
- 不支持在 frontmatter 中导入图片；请使用 `public/` 中的文件。
- 在静态构建中，控件无法重新渲染 `.astro` 故事（因为没有服务器）。

<!-- translated from: a1ff074dc402 -->
