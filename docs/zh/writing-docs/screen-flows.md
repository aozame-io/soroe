# 页面流程图（Screen flows）

_已在当前源代码中，尚未发布到 npm。_

flow 插件把一个功能的各个页面如何相连画成图。方框里是真正的故事，因此页面改了，图也会跟着变。

![从商店到订单的流程图，包含邮箱填错时的分支](../../images/screen-flow.png)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-flow'],
});
```

## 编写流程图 {#write-a-flow}

在 `src/` 中放一个 `*.flow.json` 文件，侧边栏里就会多出一个页面。标题是 `<epic>/UX Flow`；写了 `title` 时，以它为准：

```json
{
  "epic": "Order",
  "scenarios": [{ "id": "buy", "label": "Buy coffee" }],
  "nodes": [
    {
      "id": "shop",
      "data": {
        "label": "Shop",
        "stories": [{ "id": "pages-shop--default" }],
        "scenarios": ["buy"]
      }
    },
    {
      "id": "valid",
      "data": { "label": "Valid email?", "kind": "decision", "scenarios": ["buy"] }
    },
    { "id": "cancel", "data": { "label": "Cancel", "noStoryReason": "Planned for May" } }
  ],
  "edges": [
    { "id": "pay", "source": "shop", "target": "valid", "label": "Pay" },
    { "id": "stop", "source": "valid", "target": "cancel", "label": "No" }
  ]
}
```

页面（`nodes`）和页面之间的跳转（`edges`）会自动从左到右排列。

| 节点 `data` 中的键 | 含义                                                        |
| ------------------ | ----------------------------------------------------------- |
| `label`            | 页面的名称，显示在方框上方                                  |
| `stories`          | 展示该页面的故事的 id。多于一个时，可以用方框上方的菜单切换 |
| `kind`             | `'decision'` 画成没有故事的菱形：应用不显示页面就做出的分支 |
| `noStoryReason`    | 还没有故事时，显示在方框里的文字                            |
| `scenarios`        | 经过这里的 `scenarios` 的 id                                |

故事的 id 是其地址中 `/story/` 后面的部分。id 写错时，方框里会有提示；跳转到不存在的节点时，构建目录时会报告。

## 查看流程图 {#read-a-flow}

- 点击一个页面，即可打开它的故事。
- 点击场景按钮后，该场景不经过的部分会变淡。连接该场景中两个页面的跳转算作经过；如果跳转的 `data` 中有自己的 `scenarios`，则以它为准。
- 图下方的**跳转列表**用文字列出每一个箭头。

故事会跟随工具栏的设置，例如主题和语言。play 函数会逐个依次运行，因此故事也可以展示操作几步之后的页面。

## 页面大小 {#screen-size}

每个故事都画在 390 × 720（手机大小）的窗口里。用 `x-screen` 修改，可以写给整个文件，也可以写在某个节点的 `data` 中：

```json
{ "epic": "Order", "x-screen": { "width": 1280, "height": 800 }, "nodes": [], "edges": [] }
```

## 其他文件夹 {#other-folders}

`flowGlob` 指定文件的位置，从项目根目录算起。默认是 `src/**/*.flow.json`：

```ts nocheck
addons: [{ name: '@soroe/addon-flow', options: { flowGlob: 'flows/*.flow.json' } }];
```

**与 Storybook 的区别**：Storybook 本身没有这样的页面。文件格式与插件
[Story Flow](https://github.com/zigbang/storybook-addon-story-flow) 相同，因此同一个文件两边都能用。它的功能中，覆盖率颜色、标签、状态、触发元素高亮和布局编辑在这里没有。

<!-- translated from: ded5240e2b44 -->
