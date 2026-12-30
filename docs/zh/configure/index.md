# 配置

一个项目最多用三个文件进行配置，它们都是可选的。

| 文件                   | 运行位置                    | 内容                                                 | Storybook 中的对应文件  |
| ---------------------- | --------------------------- | ---------------------------------------------------- | ----------------------- |
| `soroe.config.ts`      | 在 Bun 中，目录启动或构建时 | 故事位置、渲染器、插件、功能、refs、构建选项         | `.storybook/main.ts`    |
| `.soroe/preview.ts(x)` | 在画布中，作用于每个故事    | parameters、装饰器、globals、加载器、全局 CSS 的导入 | `.storybook/preview.ts` |
| `.soroe/manager.ts`    | 在目录界面中                | UI 选项和主题（`addons.setConfig`）                  | `.storybook/manager.ts` |

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  addons: ['@soroe/soroe/addons/themes'],
  outDir: 'dist/catalog',
});
```

`.soroe/preview.tsx` 也可以是项目根目录中的 `catalog.preview.ts(x)`，或在配置中用 `preview` 设置的任意路径。所有选项见[主配置参考](../api/main-config.md)，预览文件的
所有导出见[预览参考](../api/preview.md)。

## 打包器插件：`bunfig.toml` {#bundler-plugins-bunfigtoml}

Bun 的开发服务器只从 `bunfig.toml` 读取打包器插件，因此处理 `.vue` 和 `.svelte` 文件、Tailwind CSS 或元框架的插件都写在这里。`soroe build` 读取同一个列表，所以
只需配置一次：

```toml file=bunfig.toml
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

任何默认导出为 Bun 插件的模块都可以使用。路径从项目文件夹解析。`soroe dev` 会生成一个 `bunfig.toml`，在你的插件之外加上自己的插件（实时更新、模块模拟），并用它
重新启动自己，因此可以从任何位置启动；你的文件不会被更改。

有 `vite.config.*` 的项目可以把 Vite 插件留在那里：参见[使用 Vite 的项目](./vite.md)。

## 主题列表 {#topics}

- [样式与 CSS](./styling-and-css.md)
- [图片、字体和资源](./images-and-assets.md)
- [环境变量](./environment-variables.md)
- [使用 Vite 的项目](./vite.md)
- [故事布局与渲染](./story-layout.md)
- [侧边栏与 URL](./sidebar-and-urls.md)
- [功能与行为](./features-and-behavior.md)
- [界面主题](./theming.md)
- [ESLint 插件](./integration/eslint-plugin.md)

<!-- translated from: 6e1b6ef77279 -->
