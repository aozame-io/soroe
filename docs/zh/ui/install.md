# 安装 Soroe UI

Soroe UI 是预发布版本，所以请安装 `alpha` 版：

```sh
bun add @soroe/ui@alpha
```

也可以使用 npm、pnpm 和 Yarn：`npm install @soroe/ui@alpha`。

每个框架有各自的入口，请只从你使用的那个导入：

- `@soroe/ui/react`：React 19 或更高版本
- `@soroe/ui/preact`：Preact 11 或更高版本
- `@soroe/ui/hono`：Hono 5 或更高版本

## 设置应用 {#set-up-your-app}

在 `<body>` 内用一个 `UiProvider` 包住整个应用：

```tsx file=src/main.tsx
import { UiProvider } from '@soroe/ui/react';
import { createRoot } from 'react-dom/client';

import './app.css';
import Hello from './Hello';

createRoot(document.querySelector('#root')!).render(
  <UiProvider locale="en-US">
    <Hello />
  </UiProvider>,
);
```

应用的[语言和地区](./languages.md)以及[主题](./theming.md#light-and-dark)也传给它。不传时，组件使用英文和浅色主题。

样式随组件一起引入：打包工具只会加入你用到的组件的样式。由 Hono 在服务器上绘制页面时，`UiProvider` 会把样式写进页面。

<!-- props: UiProvider -->

页面本身可以使用 [`AppLayout`](./components/layout.md#the-page-around-an-app)，它带有顶部栏和侧边的页面列表，也会设置文字和背景。不使用它时，请写在你自己的 CSS 中：

```css file=src/app.css
body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

组件的样式都在级联层 `soroe` 中。层以外的 CSS 无论选择器是什么都会优先，所以修改样式从不需要 `!important`。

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

React 组件带有 `'use client'`，所以服务器组件可以直接渲染这些组件。不过，函数不能从服务器组件传给客户端组件，`onClick` 以及 `FormField` 和 `Tooltip` 作为子元素接收的函数也是如此。请把它们放到以 `'use client'` 开头的你自己的文件里。

所以 `UiProvider` 也放在自己的文件 `app/providers.tsx` 中。传入 `navigate` 后，组件中的链接切换页面时不会重新加载：

```tsx nocheck
'use client';

import { Toasts, UiProvider } from '@soroe/ui/react';
import { useRouter } from 'next/navigation';

export function Providers({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  return (
    <UiProvider navigate={router.push}>
      <Toasts>{children}</Toasts>
    </UiProvider>
  );
}
```

请把它放在根布局 `app/layout.tsx` 中：

```tsx nocheck
import './app.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
```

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

在服务器上，Hono 把组件变成 HTML，`UiProvider` 则加上它们的样式：

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { Button, Dialog, DialogActions, Heading, UiProvider } from '@soroe/ui/hono';
import { Hono } from 'hono';

const app = new Hono();

app.get('/', (c) =>
  c.html(
    <html lang="en">
      <head>
        <title>Report</title>
      </head>
      <body>
        <UiProvider>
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
        </UiProvider>
      </body>
    </html>,
  ),
);

export default app;
```

如果 Content-Security-Policy 较严格，请传入 `style-src` 的 nonce：`<UiProvider nonce={nonce}>`。

这个页面没有客户端 JavaScript，但对话框仍然可以打开和关闭，因为这由浏览器完成。`Disclosure`、`Accordion`、链接和普通的表单控件也一样。`ComboBox`、`Calendar`、`DatePicker` 等有状态的组件则需要在浏览器中使用 `hono/jsx/dom`。

与其他框架有两点不同：

- hono/jsx 的 `hydrateRoot` 会重新绘制服务器发送的内容，在那之前打开的对话框或输入的文字会丢失。请把可交互的部分拆小，各自使用一个根节点
- 服务器不会把 `Select` 的 `value` 写进 HTML。请改为在 `<option>` 上写 `selected`
- 在 hono/jsx 中，无论在服务器还是浏览器，`defaultValue` 和 `defaultChecked` 都不起作用：字段一开始是空的或未选中。请使用 `value` 和 `checked`

## 不经过打包工具的页面 {#pages-without-a-bundler}

如果 React 或 Preact 只在服务器上绘制，也没有面向浏览器的打包工具，就没有东西带来样式。请在那里链接 `@soroe/ui/styles.css`，它把全部样式放在一个文件中。其他页面不要链接它，否则样式会加载两次。

## 浏览器 {#browsers}

打开对话框的按钮使用浏览器的 `command` 和 `commandfor` 属性。主要浏览器从以下版本开始支持：

- Chrome 和 Edge 135（2025 年 4 月）
- Firefox 144（2025 年 10 月）
- Safari 26.2（2025 年 12 月）

对于更早的浏览器，请在应用之前加载 invoker commands 的 polyfill，或者自己调用 `showModal()` 打开对话框。

自动测试只在 Chrome 中运行。

## 确认是否生效 {#check-that-it-works}

渲染一个 `Button`。如果它看起来是浏览器的原生按钮，说明缺少样式：使用 Hono 时请检查 `UiProvider`，其他情况请检查打包工具能否处理包所导入的 CSS。如果深色主题下页面仍是白色，说明缺少 `body` 的规则。

<!-- translated from: 84fb0daf2728 -->
