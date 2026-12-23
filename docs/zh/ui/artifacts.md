# Claude 的 Artifact 与无需构建的页面

Soroe UI 也可以在单个 HTML 文件中运行，不需要打包工具，也不需要安装任何东西。页面从 CDN 加载组件和 Preact。
Claude 作为 Artifact 编写的正是这种页面：一份报告、一个仪表盘或一个小工具，外观与你应用的其他部分一致。

如果是你自己的应用，请[安装这个包](./install.md)。打包工具只会取用你用到的组件。

## 页面 {#the-page}

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Orders</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/styles.css" />
    <script type="importmap">
      {
        "imports": {
          "preact": "https://cdn.jsdelivr.net/npm/preact@11.3.0/dist/preact.mjs",
          "preact/hooks": "https://cdn.jsdelivr.net/npm/preact@11.3.0/hooks/dist/hooks.mjs",
          "preact/jsx-runtime": "https://cdn.jsdelivr.net/npm/preact@11.3.0/jsx-runtime/dist/jsxRuntime.mjs",
          "@soroe/ui": "https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.server.js",
          "@soroe/icons": "https://cdn.jsdelivr.net/npm/@soroe/icons@0.0.5/preact.js"
        }
      }
    </script>
    <style>
      body {
        margin: 0;
        font: var(--soroe-text-m) / 1.45 var(--soroe-font);
        color: var(--soroe-text);
        background: var(--soroe-bg);
      }
      main {
        max-width: 720px;
        margin: 0 auto;
        padding: var(--soroe-space-xl);
      }
    </style>
  </head>
  <body>
    <main id="app"></main>
    <script type="module">
      import { h, render } from 'preact';
      import { useState } from 'preact/hooks';
      import { Button, Heading, Notice, Stack, UiProvider } from '@soroe/ui';
      import { CheckIcon } from '@soroe/icons';

      function App() {
        const [saved, setSaved] = useState(false);
        return h(
          Stack,
          null,
          h(Heading, { level: 1 }, 'Orders'),
          h(
            Stack,
            { row: true },
            h(Button, { tone: 'primary', onClick: () => setSaved(true) }, h(CheckIcon), ' Save'),
          ),
          saved ? h(Notice, { tone: 'success' }, 'Everything is saved.') : null,
        );
      }

      render(
        h(UiProvider, { locale: 'en-US', theme: 'system' }, h(App)),
        document.querySelector('#app'),
      );
    </script>
  </body>
</html>
```

与使用打包工具的应用相比，有以下不同：

- **样式表需要你自己链接。** `styles.css` 包含所有组件的样式和 `--soroe-` 变量。不链接它，组件看起来就是普通的 HTML
- **写出完整的版本号。** 写 `@soroe/ui@0.0.5`，而不是 `@soroe/ui` 或 `@latest`：在 1.0 之前，props 可能随版本变化，而一个不再重新构建的页面
  应当一直能用。最新版本可以在 [npm](https://www.npmjs.com/package/@soroe/ui) 上查看。`@soroe/ui` 和 `@soroe/icons` 的版本号相同
- **用 `h()` 代替 JSX。** JSX 需要构建步骤。`<Button tone="primary">Save</Button>` 构建后就是
  `h(Button, { tone: 'primary' }, 'Save')`。以函数作为子元素的组件也用同样的方式传入函数：
  `h(FormField, { label: 'Name' }, (control) => h(TextField, { ...control, name: 'name' }))`
- **所有组件一次加载**，通过网络传输的脚本约 55 KB，样式约 13 KB，Preact 另有 5 KB。
  页面自己不绘制图标时，请从导入映射中去掉 `@soroe/icons`

### 字体 {#the-typeface}

_0.0.5 之后新增（[更新内容](../whats-new.md)）_

不做其他设置时，文字使用设备的字体。Soroe UI 的字体是包里的另一个样式表，字体文件来自同一个 CDN。
显示日文时，请从 Google Fonts 加入 Noto Sans JP：`--soroe-font` 中已经写有这个名称。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@soroe/ui@VERSION/fonts.css" />
<link
  rel="stylesheet"
  href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&display=swap"
/>
```

请把 `VERSION` 换成页面使用的版本号。0.0.5 中还没有 `fonts.css`。

其余部分与本指南的其他页面相同：同样的组件、props、[主题](./theming.md)和[语言](./languages.md)。
和在 Preact 中一样，用 `onInput` 监听输入。

## Claude 的 Artifact {#claude-artifacts}

Claude 可以把上面这样的页面发布为 Artifact。Artifact 可以从 `cdn.jsdelivr.net` 加载脚本、样式表和字体，也可以从 Google Fonts 加载字体，所以页面无需改动。
Artifact 有三点特别之处：

- **查看者的主题。** 查看器会在 `<html>` 上写入 `data-theme="light"` 或 `data-theme="dark"`，由设备决定时则什么都不写。
  把它传给 provider：`theme: document.documentElement.dataset.theme ?? 'system'`
- **表单无处提交。** 在页面中处理 `onSubmit`，并调用 `event.preventDefault()`
- **不能请求其他主机。** 把页面要显示的数据写在页面里

### 在 Claude Docs 文档中 {#in-a-claude-doc}

Claude Docs 文档有自己固定的外观：正文和图表不能使用 Soroe UI 的组件或颜色。文字写在文档里，会动的部分（可排序的表格、表单、
仪表盘）用 Soroe UI 做成 Artifact，再显示在文档中。把 Artifact 的链接单独放在一个段落里，并加上 `live=1`：

```md
[Orders this week](https://claude.ai/artifact/…?live=1)
```

Artifact 会在文档中链接的下方运行。Safari、iPhone、iPad 和导出的文件只显示链接。阅读文档的人也需要有打开该 Artifact 的权限。

### 让 Claude 使用它 {#tell-claude-to-use-it}

Claude 本身并不了解 Soroe UI。请把下面这段文字放进你的请求、项目指令或技能中：

```md
Build this page with Soroe UI (@soroe/ui), in one HTML file without a build step.

- Start from the page in https://github.com/aozame-io/soroe/blob/main/docs/ui/artifacts.md: the same
  stylesheet links (styles and typeface) and import map, with exact versions, and Preact's `h()`
  instead of JSX.
- The components and their props, with a comment on each, are in
  https://cdn.jsdelivr.net/npm/@soroe/ui@0.0.5/preact.d.ts. Read it before using a component, and use
  no prop that is not in it.
- Use the components for everything they cover (layout with Stack, Grid and Card; Heading; Button;
  FormField with TextField, Select, Switch; DataTable; Tabs; Dialog; Notice; Stat; Badge) and write
  no CSS for them. For what is left, use the `--soroe-` variables: no colors or sizes of your own.
- One UiProvider around everything. Its theme is
  `document.documentElement.dataset.theme ?? 'system'`.
```

## 这种方式做不到的事 {#what-does-not-work-this-way}

- **React。** 上面的页面用的是 Preact，它体积小，并且以浏览器可直接加载的文件发布。React 请配合打包工具使用
- **离线。** 页面每次打开都需要 CDN
- **类型。** 没有任何东西检查你写的 props。写错的 prop 会被忽略，不会报错

<!-- translated from: 8a256e067a4c -->
