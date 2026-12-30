# 主配置

位于项目根目录的 `soroe.config.ts`（或 `.js`）。用 `defineConfig` 包裹对象可以获得类型。所有选项都是可选的。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  title: 'Sample UI',
  stories: ['src/**/*.stories.{ts,tsx}'],
  docs: ['src/**/*.mdx', 'docs/**/*.md'],
  renderer: 'react',
  storySort: { order: ['Introduction', 'Components', '*'] },
  addons: ['@soroe/soroe/addons/themes'],
  features: { measure: false },
  tags: { experimental: { defaultFilterSelection: 'exclude' } },
  port: 6006,
  outDir: 'catalog-static',
  visual: { threshold: 0.1 },
});
```

| 选项                    | 类型和默认值                                                                                                                                                                                                                                                                  | 参见                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `title`                 | `string`。显示在侧边栏顶部                                                                                                                                                                                                                                                    | 徽标见[界面主题](../configure/theming.md)                                  |
| `stories`               | glob 或 `{ directory, files, titlePrefix }`。默认 `['src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}', 'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}']`                                                                                                                        | [编写故事](../writing-stories/index.md)                                    |
| `docs`                  | glob。默认 `['src/**/*.docs.md', 'src/**/*.mdx', 'docs/**/*.{md,mdx}']`。也可以是 Storybook 的 `{ defaultName, docsMode }`（使用默认 glob）                                                                                                                                   | [编写文档](../writing-docs/index.md)                                       |
| `renderer`              | `'react' \| 'preact' \| 'vue' \| 'svelte' \| 'lit' \| 'angular' \| 'hono' \| 'vanilla'` 或模块路径。默认根据 `package.json` 检测                                                                                                                                              | [框架](../get-started/frameworks/index.md)                                 |
| `framework`             | `{ name: 'react', options: { strictMode: true } }`：带选项的渲染器，或 `@storybook/react-vite` 等 Storybook 框架包。由框架预设设置                                                                                                                                            | [React](../get-started/frameworks/react.md#strict-mode)                    |
| `viteConfigPath`        | Vite 配置文件的路径，`false` 表示不读取。默认为配置文件旁边的 `vite.config.*`                                                                                                                                                                                                 | [使用 Vite 的项目](../configure/vite.md)                                   |
| `viteFinal`             | `(config, { configType }) => config`：修改目录使用的 Vite 配置                                                                                                                                                                                                                | [使用 Vite 的项目](../configure/vite.md#for-the-catalog-only)              |
| `preview`               | 预览文件的路径。默认 `.soroe/preview.ts(x)` 或 `catalog.preview.ts(x)`                                                                                                                                                                                                        | [预览](./preview.md)                                                       |
| `manager`               | 管理器文件的路径。默认 `.soroe/manager.ts(x)`                                                                                                                                                                                                                                 | [功能与行为](../configure/features-and-behavior.md)                        |
| `storySort`             | `{ order, method, locales, includeNames }`、顺序数组或比较函数                                                                                                                                                                                                                | [侧边栏与 URL](../configure/sidebar-and-urls.md)                           |
| `storySorts`            | `storySort` 可接受的值的列表，或 `(existing) => 列表`：后面的排序方式只排列前面视为相等的条目                                                                                                                                                                                 | [侧边栏与 URL](../configure/sidebar-and-urls.md)                           |
| `addons`                | 包名、路径或 `{ name, options }`                                                                                                                                                                                                                                              | [插件](../addons/index.md)                                                 |
| `experimental_indexers` | `(existing) => Indexer[]`：如何把其他格式的文件变为故事                                                                                                                                                                                                                       | [故事索引器](#story-indexers)                                              |
| `typescript`            | `{ reactDocgen: false }` 关闭 docgen                                                                                                                                                                                                                                          | [Docgen](../writing-docs/autodocs.md#docgen)                               |
| `features`              | `{ actions, backgrounds, colorPicker, componentsManifest, controls, highlight, interactions, measure, outline, toolbars, viewport }`，默认均为 `true`                                                                                                                         | [基本功能](../essentials/index.md)、[清单](../ai/manifests.md)             |
| `tags`                  | `{ [tag]: { defaultFilterSelection, hideFromSidebar, hideFromAutodocs, hideFromFilterPanel } }`                                                                                                                                                                               | [标签](../writing-stories/tags.md)                                         |
| `managerMode`           | `'light'`（默认）或 `'react'`                                                                                                                                                                                                                                                 | [Storybook 插件](../addons/storybook-addons.md)                            |
| `refs`                  | `{ [id]: { title, url, expanded?, disable? } \| false }`。带有 `storybook.url` 的依赖包会自动添加                                                                                                                                                                             | [组合](../sharing/composition.md)                                          |
| `compare`               | 更改前的同一个目录：url 或 `{ url, title?, ref? }`，也可以是供选择的列表。`--compare` 优先                                                                                                                                                                                    | [比较更改前后](../sharing/compare.md)                                      |
| `share`                 | `{ url, image?, pictures? }`：为粘贴到其他地方的链接加上标题和图片                                                                                                                                                                                                            | [链接](../sharing/links.md)                                                |
| `mocks`                 | 模块路径或包名，或 `{ path, spy }`                                                                                                                                                                                                                                            | [模拟模块](../writing-stories/mocking-data-and-modules/mocking-modules.md) |
| `staticDirs`            | 提供服务并复制到构建结果中的文件夹：`'public'` 或 `{ from, to }`。如果存在，默认为 `['public']`                                                                                                                                                                               | [资源](../configure/images-and-assets.md)                                  |
| `favicon`               | 浏览器标签页的图标：`staticDirs` 中文件的地址，或者 `data:`、`https:` 地址。默认为静态文件夹中的 `favicon.svg` 或 `favicon.ico`                                                                                                                                               | [资源](../configure/images-and-assets.md#the-browser-tabs-icon)            |
| `previewHead`           | 添加到画布页面 `<head>` 的 HTML，或函数 `(head) => html`                                                                                                                                                                                                                      | [资源](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)   |
| `previewBody`           | 添加到画布页面 `<body>` 开头的 HTML，或函数                                                                                                                                                                                                                                   | [资源](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)   |
| `managerHead`           | 添加到目录界面 `<head>` 的 HTML，或函数                                                                                                                                                                                                                                       | [资源](../configure/images-and-assets.md#adding-tags-to-the-canvas-head)   |
| `env`                   | `{ NAME: value }` 或 `(env) => env`：在故事中以 `process.env.NAME` 读取。`STORYBOOK_*` 变量会自动传入                                                                                                                                                                         | [环境变量](../configure/environment-variables.md)                          |
| `define`                | `{ [expression]: code }`，在构建时替换                                                                                                                                                                                                                                        | [环境变量](../configure/environment-variables.md)                          |
| `port`                  | 开发服务器和预览服务器的端口。默认 `6006`                                                                                                                                                                                                                                     | [CLI](./cli.md)                                                            |
| `outDir`                | 构建输出文件夹。默认 `catalog-static`                                                                                                                                                                                                                                         | [发布](../sharing/publish.md)                                              |
| `logLevel`              | `'trace' \| 'debug' \| 'info' \| 'warn' \| 'error' \| 'silent'`。默认 `'info'`；`--loglevel` / `--quiet` 优先                                                                                                                                                                 | [CLI](./cli.md)                                                            |
| `security`              | `{ insecureRemoteIframeEmbed: true }` 允许任何网站嵌入开发服务器（[见下文](#security)）                                                                                                                                                                                       | [嵌入](../sharing/embed.md)                                                |
| `core`                  | `{ allowedHosts: ['catalog.example.com'] }`：开发服务器额外响应的主机名（[见下文](#security)）。`{ crossOriginIsolated: true }`：开发服务器发送 `Cross-Origin-Opener-Policy: same-origin` 和 `Cross-Origin-Embedder-Policy: require-corp`，让故事可以使用 `SharedArrayBuffer` | [CLI](./cli.md)                                                            |
| `build`                 | `{ test: { disableMDXEntries, disableAutoDocs, disableDocgen, disabledAddons } }`：`build --test` 省略的内容（前三项默认为 `true`）                                                                                                                                           | [CLI](./cli.md)                                                            |
| `visual`                | `parameters.visual` 的默认值，以及 `dir` 和 `reportDir`                                                                                                                                                                                                                       | [视觉测试](../writing-tests/visual-testing.md)                             |

框架预设（`nextjs()`、`nuxt()`、`sveltekit()`、`astro()`）返回部分配置，可以展开到你的配置中。

不符合要求的值会被忽略，其余配置照常生效。对每个被忽略的值，`soroe dev` 和 `soroe build` 都会发出警告，说明文件、选项和原因，例如
`soroe.config.ts: port was ignored: 70000 is more than 65535`。标题最多 500 个字符，超出时会被截断，并同样发出警告，例如
`soroe.config.ts: title has 612 characters and was cut to 500`。

Soroe 没有的选项也会发出警告，并提示最接近的名称，例如 ``soroe.config.ts: titel is not an option: did you mean `title`?``。
下表中 Storybook 独有的选项不会触发警告。

## 安全 {#security}

与 Storybook 一样，只有开发服务器自己的页面和 `localhost` 上的页面才能在 frame 中显示它，这样你访问的网站就无法在隐藏的 frame 中打开你的本地目录。如果需要让其他
地方的页面嵌入它，请设置 `security: { insecureRemoteIframeEmbed: true }`。构建后的目录没有任何限制。

开发服务器会读取源码并运行测试，因此它只响应自己的页面：

- 请求必须用 `localhost`、`127.0.0.1` 这样的地址，或传给 `--host` 的名称来指向服务器。其他名称会得到 `403`。这样网站就无法把自己的域名指向你的
  机器（DNS 重绑定）。如果要用其他名称访问服务器，例如放在反向代理之后，请把它列出来：`core: { allowedHosts: ['catalog.example.com'] }`。
  `.example.com` 也包含所有子域名。`allowedHosts: true` 会关闭这项检查，这并不安全。
- 会改动内容的请求（在编辑器中打开、评审）和开发用的 socket，如果来自其他网站的页面，就会被拒绝。
- `index.json`、清单和搜索文本可以被本机的页面读取，这样本机的另一个目录就能[组合](../sharing/composition.md)它；允许的主机上的页面也可以读取。
  其他网站无法读取。

`soroe preview` 也遵循其中的第一条和最后一条规则，因为它提供的目录可能尚未公开。

这些措施并不能挡住其他机器。使用 `--host 0.0.0.0`（或你所在网络的地址）时，任何能访问服务器的人都能做目录页面能做的事。请只在你信任的网络中使用。

**与 Storybook 的区别**：`insecureIframeMessaging` 会被接受，但不起作用。目录界面和画布始终位于同一个源，并忽略来自其他源的消息；显示
[组合的目录](../sharing/composition.md)时也不交换消息。

## 故事索引器 {#story-indexers}

索引器读取路径与 `test` 匹配的文件，并返回侧边栏的条目。要把不是 CSF 的文件变为故事，请添加一个索引器。这些文件还必须与 `stories` 匹配。
`experimental_indexers` 接收目前为止的索引器（先是内置的，然后是插件预设的），在它返回的列表中，由第一个 `test` 匹配的索引器读取该文件：

```ts file=soroe.config.ts project=indexers
import { defineConfig, type Indexer } from '@soroe/soroe';

const labels: Indexer = {
  test: /\.labels\.json$/,
  createIndex: async (fileName, { makeTitle }) => {
    const found: Record<string, string> = await Bun.file(fileName).json();
    return Object.keys(found).map((exportName) => ({
      type: 'story',
      exportName,
      // A title of your own goes through makeTitle() too, which adds the `titlePrefix`
      title: makeTitle(),
      tags: ['labels'],
    }));
  },
};

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'src/**/*.labels.json'],
  experimental_indexers: (existing) => [...existing, labels],
});
```

索引只是一个列表。显示故事时，画布会导入该文件并渲染 `exportName` 所指的导出，因此该文件必须成为 CSF 模块：请编写一个把它作为 CSF 加载的
[Bun 插件](https://bun.com/docs/bundler/plugins)，并在 `bunfig.toml` 中列出。条目还可以用 `importPath` 指向其他位置：另一个文件，或由你的插件解析的 `virtual:` 模块。

```ts file=src/components/labelsPlugin.ts project=indexers
import type { BunPlugin } from 'bun';

const labelsPlugin: BunPlugin = {
  name: 'labels',
  setup(build) {
    build.onLoad({ filter: /\.labels\.json$/ }, async ({ path }) => {
      const found: Record<string, string> = await Bun.file(path).json();
      const stories = Object.entries(found).map(
        ([name, text]) => `export const ${name} = { args: { label: ${JSON.stringify(text)} } };`,
      );
      return {
        loader: 'js',
        contents: `import { Button } from './Button';
export default { component: Button };
${stories.join('\n')}`,
      };
    });
  },
};

export default labelsPlugin;
```

与 Storybook 一样，条目包含 `exportName`，以及可选的 `name`、`title`、`metaId`、`tags`、`metaTags`（文档页的标签）和 `importPath`。

## 与 Storybook 的 `main.ts` 比较 {#compared-with-storybooks-maints}

| Storybook                                                     | Soroe                                                                                                                 |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `stories`（包括 `{ directory, files, titlePrefix }` 对象）    | `stories`                                                                                                             |
| `framework`                                                   | React、Preact、Vue、Svelte、Angular、web components 和 HTML 的包写法相同；Next.js、SvelteKit 和 TanStack 使用框架预设 |
| `security`                                                    | 相同（`insecureIframeMessaging` 不起作用：[安全](#security)）                                                         |
| `staticDirs`                                                  | `staticDirs`                                                                                                          |
| `previewHead`、`previewBody`、`managerHead`                   | 相同                                                                                                                  |
| `docs`（`defaultName`、`docsMode`）、`build.test`、`logLevel` | 相同                                                                                                                  |
| `env`                                                         | `env`（其他表达式使用 `define`）                                                                                      |
| `typescript.reactDocgen: false`                               | `typescript.reactDocgen: false`（忽略其他 `typescript` 选项）                                                         |
| `viteFinal`，以及构建器选项中的 `viteConfigPath`              | 相同（[使用 Vite 的项目](../configure/vite.md)）                                                                      |
| `webpackFinal`、`swc`、`babel`、`core.builder`                | 不需要：TypeScript 由 Bun 编译；打包器插件写在 `bunfig.toml` 中                                                       |
| `experimental_indexers`                                       | 相同                                                                                                                  |
| `core.disableTelemetry`                                       | 不需要：不收集任何数据                                                                                                |

**尚未支持**：插件预设不能向 `previewHead`、`previewBody` 或 `managerHead` 添加内容（这些函数会收到空字符串）。

<!-- translated from: 7fa4c3a7acf4 -->
