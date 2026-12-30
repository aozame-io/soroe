# 从 Storybook 迁移

Soroe 读取 Component Story Format 文件，使用与 Storybook 相同的故事 id，并以自己的模块名提供相同的 API。迁移 Storybook 项目，
主要就是移动两个配置文件并改写导入。

## 1. 安装，故事文件保持原位 {#1-install-and-keep-your-stories-where-they-are}

```sh
bun add -d @soroe/soroe
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  // The globs from .storybook/main.ts
  stories: ['src/**/*.mdx', 'src/**/*.stories.{ts,tsx}'],
  renderer: 'react',
});
```

照原样复制 `stories`，只去掉开头的 `../`（路径相对于项目根目录，而不是 `.storybook`）。`@(ts|tsx)`、`!(*.internal)` 和
`{ directory, files, titlePrefix }` 条目的行为与 Storybook 相同，MDX 文件可以留在 `stories` 中，也可以移到 `docs`。
如果使用元框架，请展开它的预设，而不是设置 `renderer`（[框架](./get-started/frameworks/index.md)）。

## 2. 移动配置文件 {#2-move-the-config-files}

| Storybook                      | Soroe                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.storybook/main.ts`           | `soroe.config.ts`（[选项](./api/main-config.md#compared-with-storybooks-maints)）                                                                                                                                                                                                                                                        |
| `.storybook/preview.ts(x)`     | `.soroe/preview.ts(x)`，除导入外无需改动。`preview.js` 或 `preview.jsx` 需要改名：只会查找 `.ts` 和 `.tsx`                                                                                                                                                                                                                               |
| `.storybook/manager.ts`        | `.soroe/manager.ts`。只调用 `addons.setConfig` 的文件（包括使用 `storybook/theming` 的 `themes`）无需改动                                                                                                                                                                                                                                |
| `.storybook/preview-head.html` | 配置中的 `previewHead`                                                                                                                                                                                                                                                                                                                   |
| `staticDirs: ['public']`       | `staticDirs: ['public']`（也可以不写：`public/` 会自动使用）                                                                                                                                                                                                                                                                             |
| `viteFinal` / `webpackFinal`   | `viteFinal`，并且也会读取 `vite.config.*`（[使用 Vite 的项目](./configure/vite.md)）。webpack 则使用 `bunfig.toml` 中的 Bun 插件（[配置](./configure/index.md#bundler-plugins-bunfigtoml)）。`resolve.alias` 请写成 tsconfig 的 `paths`：在 Bun 1.5 中，由插件解析的文件不会应用其所在文件夹的 tsconfig（例如 `experimentalDecorators`） |

由 Storybook 11 新建的项目用 [`definePreview`](./writing-stories/csf-factories.md) 编写预览，并在其中列出插件。请去掉
`addonA11y()` 和 `addonDocs()`：Soroe 自己的插件由 `soroe.config.ts` 的 `addons` 启用。故事文件会导入预览，所以也要把路径
从 `../../.storybook/preview` 改为 `../../.soroe/preview`。

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

export default definePreview({
  // was: addons: [addonA11y(), addonDocs()]
  parameters: { controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } } },
});
```

## 3. 改写导入 {#3-rewrite-imports}

| Storybook                                                                                      | Soroe                                                      |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `@storybook/react`（`Meta`、`StoryObj`、`Preview`、`definePreview`）、`@storybook/<framework>` | `@soroe/soroe`                                             |
| Svelte 和 SvelteKit 项目中的 `defineMeta`、`definePreview`                                     | `@soroe/soroe/svelte`                                      |
| `storybook/test`                                                                               | `@soroe/soroe/test`                                        |
| `storybook/actions`（`action`、`actions`）                                                     | `@soroe/soroe/actions`                                     |
| `storybook/preview-api`                                                                        | `@soroe/soroe/preview-api`                                 |
| `storybook/manager-api`                                                                        | `@soroe/soroe/manager`                                     |
| `storybook/theming`                                                                            | `@soroe/soroe/theming`                                     |
| `storybook/viewport`（`INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`）                               | `@soroe/soroe/viewport`                                    |
| `storybook/highlight`                                                                          | `@soroe/soroe/highlight`                                   |
| `storybook/internal/core-events`                                                               | `@soroe/soroe/core-events`                                 |
| `@storybook/addon-docs/blocks`                                                                 | `@soroe/soroe/blocks`（MDX 页面可以保留 Storybook 的导入） |
| `@storybook/addon-themes`                                                                      | `@soroe/soroe/addons/themes`                               |
| `@storybook/addon-links`                                                                       | `@soroe/soroe/addons/links`                                |
| `storybook-dark-mode`                                                                          | `@soroe/soroe/addons/dark-mode`                            |
| `storybook-addon-remix-react-router`                                                           | `@soroe/soroe/addons/react-router`                         |
| `@storybook/nextjs-vite/navigation.mock` 等模拟模块                                            | `@soroe/soroe/nextjs/navigation.mock`                      |
| `storybook-react-i18next`                                                                      | `@soroe/soroe/addons/react-i18next`                        |
| `storybook-addon-rtl`                                                                          | `@soroe/soroe/addons/rtl`                                  |
| `msw-storybook-addon`、`msw-storybook-addon/csf3`                                              | `@soroe/soroe/addons/msw`、`@soroe/soroe/addons/msw/csf3`  |

搜索并替换 `from '@storybook/react'` 和 `from 'storybook/test'`，就能处理大多数文件。

如果使用 `eslint-plugin-storybook`，请换成 [`@soroe/eslint-plugin`](./configure/integration/eslint-plugin.md)：规则相同，前缀为
`@soroe/`。其中的 `no-renderer-packages` 规则会找出尚未改写的 `@storybook/<renderer>` 导入。

## 4. 插件 {#4-addons}

`addons` 列表可以保持不变：下面这些名称无需安装对应的包就能识别
（[Storybook 插件名称](./addons/index.md#storybook-addon-names)）。

| Storybook 插件                                                                                | Soroe                                                                                                                                    |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Essentials（actions、backgrounds、controls、highlight、measure、outline、toolbars、viewport） | 内置（[基本功能](./essentials/index.md)）                                                                                                |
| `@storybook/addon-a11y`                                                                       | 安装 `@soroe/addon-a11y`（[无障碍测试](./writing-tests/accessibility-testing.md)）                                                       |
| 交互                                                                                          | 内置                                                                                                                                     |
| `@storybook/addon-docs`                                                                       | 内置；MDX 页面需要 `@soroe/addon-mdx`（[MDX](./writing-docs/mdx.md)）                                                                    |
| `@storybook/addon-vitest`                                                                     | `@soroe/soroe/vitest` 或 `soroe test`                                                                                                    |
| `@storybook/addon-coverage`                                                                   | 内置：`soroe test --coverage`（[测试覆盖率](./writing-tests/test-coverage.md)）                                                          |
| 主题、链接、伪类状态、设计稿、i18n、标签徽章、深色模式、React Router、react-i18next、RTL      | [自带插件](./addons/index.md#bundled-addons)                                                                                             |
| `msw-storybook-addon`                                                                         | 自带，只需安装 `msw`；已安装的包也可以照常使用（[模拟网络请求](./writing-stories/mocking-data-and-modules/mocking-network-requests.md)） |
| 其他 React 插件                                                                               | 使用[兼容模式](./addons/storybook-addons.md)，或进行移植（[编写插件](./addons/writing-addons.md)）                                       |
| `@chromatic-com/storybook`                                                                    | 没有对应功能。请使用[视觉测试](./writing-tests/visual-testing.md)，它也会读取 `parameters.chromatic`                                     |

如果用 Vitest 运行故事，Vitest 配置里写着 Storybook 的插件。请换成
[Soroe 的插件](./writing-tests/integrations/vitest.md)。Soroe 也会读取 `vite.config.*`，因此只要该文件还在导入已删除的包，
目录就无法启动：

```diff
-import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
+import { soroeTest } from '@soroe/soroe/vitest';

-plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
+plugins: [soroeTest()],
```

## 5. 检查差异 {#5-check-the-differences}

- **props 的类型由 Soroe 自己的 [docgen](./writing-docs/autodocs.md#docgen) 读取**，不使用 TypeScript 类型检查器：泛型和条件类型以名称显示，
  组件从包中继承的 props 会被省略。需要时请在 `argTypes` 中描述它们。
- `title`、`tags`、`name`、`id` 以及 `includeStories` / `excludeStories` 必须是字面量，因为建立索引时不会运行故事文件。
- 目录界面跟随操作系统的浅色/深色设置，与 Storybook 的默认主题相同。
- 与 Storybook 9 及以后的版本一样，请在故事中使用 `@soroe/soroe/test` 的 `fn`，并在 play 函数中始终写 `await expect(...)`。

尚未提供的功能列在各页末尾，完整列表见[兼容性表](../STORYBOOK-PARITY.md)（日文）。

## 6. 两个工具并行使用 {#6-run-both-side-by-side}

为了保持与 Storybook 兼容，除导入路径外，故事无需任何改动。迁移期间，两个工具可以继续使用同一批文件：仅类型的导入
（`import type { Meta } from '@storybook/react-vite'`）不需要处理，兼容插件会把 `storybook/test`、`storybook/preview-api` 等
Storybook 模块映射到 Soroe 的模块，其中也包括预览文件从渲染器包调用的函数：`definePreview`、`@storybook/vue3` 的 `setup` 和
`@storybook/web-components` 的 `setCustomElementsManifest`（各自的 `-vite` 包也一样）。导入 `@storybook/angular` 装饰器（`moduleMetadata`、
`applicationConfig`、`componentWrapperDecorator`、`argsToTemplate`）的故事文件也以同样的方式运行
（[Angular](./get-started/frameworks/angular.md)）。

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/storybook-compat"]
```

在迁移预览文件之前，可以让 Soroe 的预览直接转出 Storybook 预览所导出的内容：

```ts nocheck
// .soroe/preview.ts
export { default } from '../.storybook/preview';
```

安装了 React 时，这个插件还能让文档页使用你自己的 React 文档块、`useOf` 以及 `parameters.docs.page` / `container` /
`components`（参见[文档块](./writing-docs/doc-blocks.md#your-own-blocks-in-react)）。

`webpackFinal` 中的别名（`resolve.alias`）可以改成同一列表中的一个小型 Bun 插件，或 tsconfig.json 中的 `paths`。`viteFinal` 中的别名保持不变。

## 7. 移除 Storybook {#7-remove-storybook}

当目录已经满足需要时，删除 `.storybook/`，从 `bunfig.toml` 中去掉兼容插件，并移除这些包：

```sh
bun remove storybook @storybook/react-vite @storybook/addon-docs @storybook/addon-a11y @storybook/addon-vitest
```

把 `addons` 中的 Storybook 名称改成你安装的包（`@soroe/addon-a11y`、`@soroe/addon-mdx`），并去掉内置的插件。旧名称仍然有效，
但对应的包移除后，lint 规则 `no-uninstalled-addons` 会报告它们。

<!-- translated from: aac1e25d5fde -->
