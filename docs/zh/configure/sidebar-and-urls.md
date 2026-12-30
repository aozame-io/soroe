# 侧边栏与 URL

## 宽度 {#width}

拖动侧边栏的右边缘可以调整其宽度。一直拖到最左侧时，侧边栏会隐藏；此时点击工具栏最前面的侧边栏按钮，或从窗口左边缘向右拖动，都可以重新显示。如果工具栏也已隐藏，窗口左边缘会改为出现一个按钮。侧边栏的边缘也支持键盘操作：用 Tab 键聚焦后，按 ← 和 →
调整（同时按 Shift 则步幅更大），按 Home 隐藏侧边栏，按 End 调到最宽。宽度保存在浏览器中。在有人拖动之前，宽度为[功能与行为](./features-and-behavior.md)中的
`navSize`。

## 根 {#roots}

每个标题的第一段是根。默认情况下，根显示为区域标题，其组件列在下方。可以在 `.soroe/manager.ts` 中将根显示为普通文件夹，或让其中一些默认折叠：

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: {
    showRoots: false,
    collapsedRoots: ['guides'],
  },
});
```

## 顺序 {#order}

条目按文件被找到的顺序排列：先按 `stories` 中各模式的顺序，同一模式内按文件路径，同一文件内的故事按书写顺序（文档页排在最前）。只由 `docs` 找到的页面排在所有这些之后，因此欢迎页在设置顺序之前会出现在末尾。在 `soroe.config.ts` 中设置
`storySort` 可以排序，它接受的值与 Storybook 的 `options.storySort` 相同，排序方式也相同：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySort: {
    // Introduction first, then Components (Button first inside it), then the rest
    order: ['Introduction', 'Components', ['Button', '*'], '*'],
    method: 'alphabetical',
  },
});
```

- `order` 列出标题，用嵌套数组表示其子级，用 `'*'` 表示所有未列出的标题。紧跟在 `'*'` 之后的数组用于排列每个未列出标题的子级。也可以只给出数组
  （`storySort: ['Introduction', '*']`）。
- `method` 为 `'configure'`（文件顺序，默认）或 `'alphabetical'`。按字母顺序时，数字按数值比较（`Item 2` 在 `Item 10` 之前），且不区分大小写。
- `locales` 设置按字母顺序比较名称时使用的语言（例如 `'ru-RU'`）。
- `includeNames: true` 时，标题下的故事也按名称排序；否则保持文件中的顺序。
- 标题排在其下嵌套的标题之前（`Forms` 在 `Forms/Input` 之前）。
- 在侧边栏中，没有分组的顶层标题（`Introduction`）排在显示为标题栏的分组之前，与 Storybook 相同。
- 也可以改为传入比较两个索引条目的函数 `(a, b) => number`。

与 Storybook 11.1 相同，`storySorts` 可以写多个这样的排序方式。后面的排序方式只决定前面的排序方式视为相等的条目的顺序。下面的配置把
`Introduction` 放在最前，其余按字母顺序排列：

```ts file=soroe.config.ts project=sorts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  storySorts: [{ order: ['Introduction'] }, { method: 'alphabetical' }],
});
```

两个选项都设置时，`storySort` 排在最前。`storySorts` 也可以是函数，它接收已有的排序方式并返回完整的列表：
`(existing) => [{ order: ['Introduction'] }, ...existing]`。

## 自定义标签 {#custom-labels}

`sidebar.renderLabel({ id, name, type })` 返回条目所显示的文本，例如可以去掉用于排序的数字前缀：

```ts file=.soroe/manager.ts project=labels
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => name.replace(/^\d+-/u, '') },
});
```

全局变量改变时会重新绘制标签，因此标签可以跟随工具栏的语言：

```ts nocheck
import { addons } from '@soroe/soroe/manager';

const JAPANESE = { Components: 'コンポーネント', Disabled: '使用不可' };
let locale = () => undefined;

addons.setConfig({
  sidebar: { renderLabel: ({ name }) => (locale() === 'ja' ? JAPANESE[name] : undefined) },
});
addons.register('acme/labels', (api) => {
  locale = () => api.getGlobals().locale;
});
```

## URL {#urls}

| URL                                                                                     | 打开的内容                                                                                         |
| --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `?path=/story/<story id>`                                                               | 故事                                                                                               |
| `?path=/docs/<docs id>`                                                                 | 文档页                                                                                             |
| `?path=/grid/`、`?path=/grid/<分组>`                                                    | [并排显示所有组件](../get-started/browse-stories.md#see-components-side-by-side)，或只显示某个分组 |
| `?path=/settings/about`、`/settings/shortcuts`、`/settings/language`、`/settings/theme` | 设置菜单中的各个页面                                                                               |
| `&args=key:value;…`                                                                     | 更改过的 args（[格式](../writing-stories/args.md#args-in-the-url)）                                |
| `&globals=key:value;…`                                                                  | 更改过的 globals                                                                                   |
| `&tags=a;!b`                                                                            | 侧边栏的标签筛选                                                                                   |
| `&statuses=new;!related`                                                                | 侧边栏的状态筛选                                                                                   |
| `&compare=slider`                                                                       | 故事[更改前后的比较](../sharing/compare.md)：`slider`、`side` 或 `diff`                            |

id 遵循 Storybook 的规则（参见[组件命名](../writing-stories/naming-components-and-hierarchy.md#ids-and-urls)），因此链接可以在两个工具之间通用。只对单次访问更改布局的
参数见[嵌入](../sharing/embed.md#embedding-the-catalog-with-a-reduced-ui)。

## 隐藏条目 {#hiding-entries}

没有 `dev` 标签的故事不会列出，带有配置了 `hideFromSidebar` 的标签的条目则始终隐藏（参见[标签](../writing-stories/tags.md)）。

<!-- translated from: 823d3d5dc374 -->
