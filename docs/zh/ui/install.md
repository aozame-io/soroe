# 安装 Soroe UI

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

Soroe UI 是预发布版本，所以请安装 `alpha` 版：

```sh
bun add @soroe/ui@alpha
```

也可以使用 npm、pnpm 和 Yarn：`npm install @soroe/ui@alpha`。

每个框架有各自的入口，请只从你使用的那个导入：

- `@soroe/ui/react`：React 19 或更高版本
- `@soroe/ui/preact`：Preact 11 或更高版本
- `@soroe/ui/hono`：Hono 5 或更高版本
- `@soroe/ui/styles.css`：样式，所有框架通用

## 添加样式 {#add-the-styles}

样式表只需加载一次。组件不会设置页面的文字和背景，请在同一处写上：

```css file=src/app.css
@import url('@soroe/ui/styles.css');

body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

如果打包工具支持从代码中导入 CSS（Bun、Vite、Next.js），也可以写 `import '@soroe/ui/styles.css'`。

所有样式都在级联层 `soroe` 中。层以外的 CSS 无论选择器是什么都会优先，所以修改样式从不需要 `!important`。

## React {#react}

```tsx file=src/Hello.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Stack row>
        <Button tone="primary" onClick={() => setSaved(true)}>
          Save
        </Button>
      </Stack>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

### Next.js 和服务器组件 {#nextjs-and-server-components}

React 入口带有 `'use client'`，所以服务器组件可以直接渲染这些组件。不过，函数不能从服务器组件传给客户端组件，`onClick` 以及 `FormField` 和 `Tooltip` 作为子元素接收的函数也是如此。请把它们放到以 `'use client'` 开头的你自己的文件里。

请在根布局 `app/layout.tsx` 中导入样式表。

## Preact {#preact}

组件和属性完全相同，只是入口不同：

```tsx nocheck
import { Button, Notice, Stack } from '@soroe/ui/preact';
import { useState } from 'preact/hooks';

export function Hello() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack>
      <Button tone="primary" onClick={() => setSaved(true)}>
        Save
      </Button>
      {saved ? <Notice tone="success">Everything is saved.</Notice> : null}
    </Stack>
  );
}
```

不需要 `preact/compat`。请用 `onInput` 监听输入：在 Preact 中，`onChange` 要等用户离开输入框才会触发。

## hono/jsx {#honojsx}

在服务器上，Hono 把组件变成 HTML。类名是固定的，所以页面只需要样式表：

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/styles.css', () => {
  return new Response(Bun.file(Bun.fileURLToPath(import.meta.resolve('@soroe/ui/styles.css'))));
});

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body>
        <Heading level={1}>Report</Heading>
        <Button opens="delete">Delete…</Button>
        <Dialog id="delete" title="Delete the report?">
          <form method="post" action="/delete">
            <DialogActions>
              <Button closes="delete">Cancel</Button>
              <Button type="submit" tone="danger">
                Delete
              </Button>
            </DialogActions>
          </form>
        </Dialog>
      </body>
    </html>,
  ),
);

export default app;
```

这个页面没有客户端 JavaScript，但对话框仍然可以打开和关闭，因为这由浏览器完成。`Disclosure`、`Accordion`、链接和普通的表单控件也一样。`ComboBox`、`Calendar` 等有状态的组件则需要在浏览器中使用 `hono/jsx/dom`。

与其他框架有两点不同：

- hono/jsx 的 `hydrateRoot` 会重新绘制服务器发送的内容，在那之前打开的对话框或输入的文字会丢失。请把可交互的部分拆小，各自使用一个根节点
- 服务器不会把 `Select` 的 `value` 写进 HTML。请改为在 `<option>` 上写 `selected`

## 浏览器 {#browsers}

打开对话框的按钮使用浏览器的 `command` 和 `commandfor` 属性。主要浏览器从以下版本开始支持：

- Chrome 和 Edge 135（2025 年 4 月）
- Firefox 144（2025 年 10 月）
- Safari 26.2（2025 年 12 月）

对于更早的浏览器，请在应用之前加载 invoker commands 的 polyfill，或者自己调用 `showModal()` 打开对话框。

自动测试只在 Chrome 中运行。

## 确认是否生效 {#check-that-it-works}

渲染一个 `Button`。如果它看起来是浏览器的原生按钮，说明没有加载样式表。如果深色主题下页面仍是白色，说明缺少 `body` 的规则。

<!-- translated from: 8cae9fab5ace -->
