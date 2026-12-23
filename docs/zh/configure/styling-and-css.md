# 样式与 CSS

故事在画布的 iframe 中渲染，因此需要加载与你的应用相同的全局样式。

## 导入 CSS {#importing-css}

请在预览文件中导入全局样式表。组件文件也可以导入自己的 CSS，由 Bun 打包；在静态构建中，每个故事文件的 CSS 会单独拆分，并随故事文件一起加载。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import '../src/global.css';

const preview: Preview = {};
export default preview;
```

```css file=src/global.css
:root {
  font-family: system-ui, sans-serif;
  color: #1d2330;
}
```

支持 CSS Modules（`*.module.css`，以及 `*.module.scss`、`.less` 或 `.styl`）：默认导入是类名的映射。

## Sass {#sass}

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

`.scss` 和 `.sass` 文件用项目自己的编译器编译，在开发服务器和构建中都是如此：

```sh
bun add -d sass          # or sass-embedded
```

`@use` 可以找到 partial、包中的文件（`@use 'pkg/theme'`，也可以写 `~pkg/theme`）以及 `tsconfig.json` 的 `paths` 别名。更改 partial 时，画布无需重新加载即可更新。

## Less 和 Stylus {#less-and-stylus}

_0.1.0-alpha.1 之后新增（[更新内容](../whats-new.md)）。_

`.less`、`.styl` 和 `.stylus` 文件同样用项目自己的编译器编译：

```sh
bun add -d less          # or stylus
```

Less 查找 `@import` 的方式与 Sass 相同，包括包和 `tsconfig.json` 的别名。Stylus 可以找到相对路径和 `node_modules` 中的文件，但不支持别名；与 Vite 一样，
如果某个文件被另一个文件导入，其中的 `url()` 相对于执行导入的文件。

## Vue 和 Svelte 组件中的样式 {#styles-in-vue-and-svelte-components}

_0.1.0-alpha.1 之后新增（[更新内容](../whats-new.md)）。_

`.vue` 和 `.svelte` 文件中的 `<style lang="scss">` 用同样的编译器编译。`lang` 可以是 `scss`、`sass`、`less`、`styl`、`stylus` 或 `postcss`。无论是否有 `lang`，
项目的 [PostCSS 配置](#postcss)也会作用于这些样式。

```svelte nocheck
<button class="save">Save</button>

<style lang="scss">
  @use './theme';

  .save {
    &:hover {
      color: theme.$accent;
    }
  }
</style>
```

`vite.config.*` 的 `css` 设置（例如带 `additionalData` 的 `css.preprocessorOptions`）同样有效（[使用 Vite 的项目](./vite.md)）。不会读取 `svelte.config.js` 的 `preprocess` 选项。

## PostCSS {#postcss}

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

与使用 Vite 的 Storybook 一样，项目中有 PostCSS 配置时就会使用它：`postcss.config.js`（或 `.mjs`、`.cjs`、`.ts` 等）、`.postcssrc`（JSON 或 YAML），或 `package.json` 中的
`postcss`，查找范围从项目文件夹向上直到工作区根目录。`postcss` 本身和插件使用项目中的版本。

```js nocheck
// postcss.config.mjs
export default {
  plugins: { '@tailwindcss/postcss': {} },
};
```

`plugins` 可以是对象、插件列表，或像 Next.js 那样由名称和 `[name, options]` 组成的列表。`@import` 会在插件运行之前内联。这样每个 CSS 文件都会经过 PostCSS，比只用 Bun
更慢，因此不需要时请不要写配置（Bun 本身已支持嵌套和 `@import`）。

## Tailwind CSS {#tailwind-css}

Tailwind CSS 可以用你已有的配置通过 PostCSS 使用（v4 为 `@tailwindcss/postcss`，v3 为 `tailwindcss`）。没有配置时，v4 的官方 Bun 插件更快：

```sh
bun add -d tailwindcss bun-plugin-tailwind
```

```toml file=bunfig.toml project=tailwind
[serve.static]
plugins = ["bun-plugin-tailwind"]
```

```css file=src/app.css project=tailwind
@import 'tailwindcss';
```

```tsx file=.soroe/preview.tsx project=tailwind
import type { Preview } from '@soroe/soroe';

import '../src/app.css';

const preview: Preview = {};
export default preview;
```

```tsx file=src/components/Pill.stories.tsx project=tailwind
import type { Meta, StoryObj } from '@soroe/soroe';

function Pill({ label }: { label: string }) {
  return <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-900">{label}</span>;
}

const meta = { component: Pill, args: { label: 'New' } } satisfies Meta<typeof Pill>;
export default meta;
export const Default: StoryObj<typeof meta> = {};
```

- 组件中使用的类会在你编写时生成，在开发服务器和构建中都是如此。
- 要用属性或类而不是操作系统设置来切换 `dark:` 变体，请声明 `@custom-variant`（例如
  `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`），并用 [themes 插件](../essentials/themes.md)切换。
- `bun-plugin-tailwind` 0.1.2 内含自己的 Tailwind 编译器（4.1），会使用它而不是你安装的 `tailwindcss` 版本。如果缺少较新的工具类，原因很可能就在于此。PostCSS 插件
  则使用你安装的版本。

## 其他预处理器 {#other-preprocessors}

可以把任何能处理其他语言的 Bun 插件添加到 `[serve.static] plugins`。

## 字体和 `<head>` 内容 {#fonts-and-head-content}

要加载网络字体或向画布的 `<head>` 添加标签，参见[图片、字体和资源](./images-and-assets.md)。

<!-- translated from: cf12a36c22fc -->
