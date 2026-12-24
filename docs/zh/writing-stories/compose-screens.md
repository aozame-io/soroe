# 搭建页面（Compose screens）

_当前源码中已有，但尚未发布到 npm。_

compose 插件用你已有的故事拼出一个页面：从列表中添加，拖到合适的位置，修改属性。页面保存为一个文件，这个文件就是目录中的一个故事。

![由三张卡片和一个列表组成的页面，下方是搭建面板](../../images/zh/compose-screens.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-compose'],
});
```

它适用于用 React、Preact 或 hono/jsx 渲染的目录。

## 开始一个页面 {#start-a-screen}

在 `src/` 中放一个内容为 `{}` 的 `*.screen.json` 文件。侧边栏中会多出一个名为 **Screen** 的故事，标题和故事文件一样由所在位置决定（`src/pages/weekly.screen.json` 就是 pages/weekly），写了 `title` 则以它为准。打开这个故事和它的**搭建**面板：

- **组件**列出布局（纵向排列、横向排列、网格、标题、文本）和侧边栏中的所有故事。点击即可添加：如果选中的部件可以容纳其他部件，就加到它里面，否则加到它后面。也可以拖到画布上，会有一条线标出位置。
- 在画布上，点击可以选中部件，拖动可以把它移到别处。
- **页面内容**按嵌套关系列出各个部件。可以把部件拖到其他部件之间，或拖到能容纳部件的部件上。它的按钮可以把选中的部件前移、后移、移到外层、移入前一项，或者删除。
- **属性**为选中部件中每个有控件的属性提供一个输入框。“重置”会把属性恢复为故事中的值。
- **代码**以 JSX 显示这个页面，可以复制到应用的页面中。

所有按钮都可以用键盘操作。在列表中的部件上，按上下方向键可以移动它，按 `Delete` 会将其删除。

搭建面板打开时，在画布上点击是选中部件，而不是按下它。打开其他面板后，这个页面就和普通的故事一样。

布局只有纵向、横向和网格，不能按坐标自由摆放，因为那样摆出的页面在稍小的窗口中就会错乱。可以用视口工具查看页面如何换行。

## 什么是部件 {#what-a-part-is}

一个部件就是一个故事，按故事文件所写的方式渲染：它的 args、装饰器、加载器、`beforeEach`，以及用 `parameters.msw` 模拟的请求。页面只保存你改过的属性，所以故事变了，部件也跟着变。故事中有两样不会用到：play 函数，以及预览文件中的装饰器，后者只包裹整个页面一次。

带有自己的 `render` 函数的故事是一幅固定的画面：可以放置，但没有可改的属性。

如果组件接收非文本的 `children`，这个部件就可以容纳其他部件。目录无法判断时（没有类型，或 children 用了别的名字），请在故事中说明：

```tsx file=src/components/Card.stories.tsx project=card
import type { Meta, StoryObj } from '@soroe/soroe';

import { Card } from './Card';

const meta = {
  component: Card,
  args: { title: 'Orders' },
  parameters: { compose: { container: true } },
} satisfies Meta<typeof Card>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
```

```tsx file=src/components/Card.tsx project=card
import type { ReactNode } from 'react';

export function Card({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
```

`container: false` 则相反。内部的部件作为 `children` 传入。

## 文件 {#the-file}

```json
{
  "title": "Pages/Weekly",
  "root": {
    "layout": "column",
    "props": { "padding": 24 },
    "children": [
      { "layout": "heading", "props": { "text": "This week" } },
      {
        "layout": "grid",
        "children": [
          { "story": "components-statcard--up" },
          { "story": "components-statcard--down", "props": { "label": "Orders" } }
        ]
      }
    ]
  }
}
```

| 键         | 含义                                                       |
| ---------- | ---------------------------------------------------------- |
| `title`    | 页面在侧边栏中的位置。不写则由文件所在位置决定             |
| `root`     | 最外层的部件。不写则是一个空的纵向布局                     |
| `story`    | 故事的 id：地址中 `/story/` 之后的部分                     |
| `layout`   | 代替 `story`：`column`、`row`、`grid`、`heading` 或 `text` |
| `props`    | 与故事的 args 或布局的默认值不同的部分                     |
| `children` | 内部的部件，用于布局或可以容纳部件的故事                   |

| 布局      | 属性（默认值）                                                         |
| --------- | ---------------------------------------------------------------------- |
| `column`  | `gap`（16）、`padding`（0）、`align`（`stretch`）                      |
| `row`     | `gap`（16）、`align`（`center`）、`justify`（`start`）。会换行         |
| `grid`    | `columns`（3）、`gap`（16）、`minWidth`（200）：列会变得更窄时减少列数 |
| `heading` | `text`、`level`（2）                                                   |
| `text`    | `text`                                                                 |

这个文件既可以用面板写，也可以手写，或由 AI 代理来写。保存的内容读回来时，是同样的部件、同样的属性、同样的顺序。已不存在的故事会在它的位置上说明，有错误的文件会在目录启动时连同文件名一起报告。

文件在 `src/**/*.screen.json` 中查找，可以用 `screenGlob` 修改：

```ts file=soroe.config.ts project=glob
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@soroe/addon-compose', options: { screenGlob: 'screens/**/*.screen.json' } }],
});
```

## 保存 {#save}

**保存**把页面写入它的文件；在此之前面板会显示**有未保存的更改**。**另存为新页面**接受 `Pages/Weekly` 这样的名称，在当前打开的文件旁边写入 `weekly.screen.json`。它绝不会覆盖已有的文件。

只有开发服务器会写文件。在构建好的目录中，面板仍然可以搭建页面，**复制页面文件**会给出 JSON，由你自己保存。

## 撤销 {#steps-back}

**撤销**和**重做**（`Ctrl+Z`，加 `Shift` 为重做）可以逐步回退每一次更改，直到页面刚打开时的样子。只要目录保持打开，每个页面都会保留自己的操作记录，查看其他故事时也是如此。当文件在面板之外发生变化时（`git pull`、手动编辑），面板会显示文件的内容，而你之前的页面就在上一步。

## 测试 {#tests}

页面就是故事，所以 `soroe test`、视觉测试和无障碍检查会像对待其他故事一样覆盖它。它带有 `screen` 标签，不会出现在文档页面中，也不会出现在告知 AI 代理的组件列表中。

<!-- translated from: 7d436df8dbdc -->
