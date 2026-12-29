# Autodocs

给组件的故事加上 `autodocs` 标签，Soroe 就会为它生成文档页。该页面在侧边栏中排在组件下的第一位，名为“Docs”。

![生成的文档页：组件名称、第一个故事以及 args 表](../../images/zh/autodocs.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

/**
 * Buttons start an action. Use **one** primary button per view.
 *
 * - Secondary buttons for neutral actions
 * - Disabled buttons only when the reason is visible nearby
 */
const meta = {
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button' },
  argTypes: {
    size: { description: 'How much room the button takes', options: ['small', 'medium', 'large'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {
  parameters: { docs: { description: { story: 'For everything that is not the main action.' } } },
};
```

要为每个组件生成页面，请在预览文件中添加该标签（`tags: ['autodocs']`），并在不需要的文件中写 `tags: ['!autodocs']`。

## 页面内容 {#what-the-page-contains}

从上到下依次为：

1. 组件的标题
2. 组件的说明：meta 上方的 JSDoc 注释，或 `parameters.docs.description.component`
3. 渲染后的第一个故事，带有“显示代码”开关
4. 该故事的 args 表，带有控件：更改值会重新渲染故事
5. 其余所有故事，每个都包含名称、JSDoc 注释（或 `parameters.docs.description.story`）、渲染后的故事及其源代码

注释用 Markdown 编写，从源文件中读取，无需运行文件。

## 显示哪些故事 {#which-stories-are-shown}

以下故事不会出现在页面上：

- 测试（用 `.test()` 编写）
- 在 play 函数中使用 `mount` 的故事（需要 play 函数才能渲染）
- 设置了 `parameters.docs.disable: true` 的故事
- 带有在 `soroe.config.ts` 中配置了 `hideFromAutodocs` 的标签的故事

如果文件中的部分故事自身带有 `autodocs` 标签，则只显示这些故事。

文档页会依次渲染各个故事，因此模块模拟和请求处理程序会依次应用于每个故事。

## Args 表 {#args-table}

表中列出每个 arg 的说明、类型和默认值，并按 `table.category` 分组。这些信息来自组件的 props（[docgen](#docgen)）、`argTypes`
以及 args 本身。推断的信息不够时，请用 `argTypes.<name>.description` 和
`table: { type: { summary }, defaultValue: { summary } }` 补充。用 `table: { disable: true }` 隐藏某一行。

这里的控件与[“控件”面板](../essentials/controls.md)相同。编辑会改变故事、“显示代码”中的代码，以及页面上显示该故事的其他所有位置。行中的按钮
恢复该 arg，表头中的按钮恢复全部。编辑只在此页面内有效，不会写入 URL。显示在独立 iframe 中的故事（`docs.story.inline: false`）不会随之改变。

_文档页上的控件是 0.1.0-alpha.1 之后新增的（[更新内容](../whats-new.md)）。_

`parameters.docs.controls` 可以用 `include`、`exclude`（名称或正则表达式）和 `sort`（`'alpha'`、`'requiredFirst'`）调整表格。如果 meta
中有 `subcomponents`，表格会为每个组件显示一个标签页（[子组件](../writing-stories/stories-for-multiple-components.md#subcomponents)）。

## Docgen {#docgen}

与 Storybook 一样，meta 的 `component`（以及 `subcomponents`）的 props 会成为 argTypes：类型、是否必填、JSDoc 说明（与 TypeScript 的
读取方式相同，取第一个 `@tag` 之前的文字）和默认值（来自解构，否则来自 `@default` 标签）。它们用于 args 表和“控件”面板（JSDoc 中写了 `@ignore` 的 prop 不会列出）；meta
没有说明时，组件自身的 JSDoc 会作为页面的说明。写在故事、meta 或预览中的 `argTypes` 优先。

meta 没有 `component` 时，按照 Storybook 的规则选择：在故事文件导入的 JSX 组件中，选取名称包含在标题中的那个（`title: 'Button'` 对应
`<Button>`，`title: 'Radio'` 也对应 `<Radio.Group>`）；如果有多个匹配，则取最外层的。由包导出的组件（`node_modules` 中的设计系统）
同样支持 docgen，信息读取自包的类型声明（`.d.ts`）：支持普通函数、`FC` / `forwardRef` / `memo` 类型、多态和工厂组件类型，以及
`Radio.Group` 这样的静态成员。与 Storybook 一样，如果某个包类型一次带来超过 30 个 props（DOM 属性、样式 props），除非该类型就是
组件自身的 props 类型，否则会省略这些 props；`ref` 不会列出。开发服务器在故事首次需要时才读取包组件的声明（其余的在空闲时读取），
因此不会拖慢启动。

| 渲染器                  | 读取来源                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React、Preact、hono/jsx | 构建时读取组件源代码：函数、箭头函数、`FC<P>`、`memo` 和 `forwardRef` 组件；`type` / `interface` 形式的 props（包括 `&`、`Omit`、`Pick`、`Partial` 和导入的类型）；解构默认值                                                                                                               |
| Vue                     | `<script setup>`：`defineProps<T>()`、`withDefaults`、解构默认值、`defineEmits`（“events”分类）、`defineModel`（一个 prop 及其 `update:` 事件）、`defineSlots<T>()` 和模板中 `<slot>` 标签的插槽（“slots”），以及 `defineExpose` 暴露的内容（“exposed”）；其他情况读取运行时的 `props` 选项 |
| Svelte                  | `$props()`：其 TypeScript 类型或 JSDoc 的 `@type` / `@typedef`、默认值和 `$bindable`；不使用 runes 时，读取 `export let` 形式的 props、派发和转发的事件以及插槽。说明取自 `<!-- @component -->` 注释                                                                                        |
| Lit、自定义元素         | 标签对应的类：`@property()` 或 `static properties`、字段、方法、派发的事件、基类和 mixin，以及类的 JSDoc（`@slot`、`@csspart`、`@cssprop`、`@cssstate`、`@fires`、`@attr`）                                                                                                                 |
| HTML                    | 与 Storybook 一样，不读取                                                                                                                                                                                                                                                                   |

使用 `renderer: 'lit'` 时，按标签名（meta 的 `component` 和 `subcomponents`）查找元素：先在项目的
[Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) 中查找（框架选项 `customElementsManifest`
指定的文件，否则是 `package.json` 的 `customElements` 指定的文件），然后查找故事文件导入的源文件，最后查找预览文件导入的源文件。各行的分组与 Storybook 相同：属性（attributes）、属性（properties）、事件、方法、插槽、CSS 自定义属性、
part 和 state。这些 arg 名称会设置元素的对应部分，参见 [Lit](../get-started/frameworks/lit.md#args)。

```ts file=soroe.config.ts project=manifest
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'lit', options: { customElementsManifest: './dist/custom-elements.json' } },
});
```

预览文件通过 `setCustomElementsManifest()` 传入的清单优先于以上所有来源。Storybook 11 已弃用该调用，改用上面的选项，Soroe 也是如此：
`@soroe/soroe` 仍然导出它，是为了让还在调用它的预览文件继续运行。

类型直接从源代码文本中读取，不运行 TypeScript 类型检查器，因此泛型和条件类型以名称显示，而不会展开（Storybook 显示
`Partial<Record<…>>` 的地方会显示 `ClassNames<ButtonFactory>`），项目组件从包中继承的 props（例如 `React.ButtonHTMLAttributes`）会被
省略。开发服务器在启动时读取 docgen，修改 props 类型后需要重启才能在表中看到变化。与 Storybook 的 `main.ts` 一样，在
`soroe.config.ts` 中写 `typescript: { reactDocgen: false }` 可以关闭 docgen。

## 自定义页面 {#customizing-the-page}

| 参数                         | 效果                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `docs.description.component` | 替换组件的说明                                                                             |
| `docs.description.story`     | 替换故事的说明                                                                             |
| `docs.source`                | 源代码的显示方式（[“代码”面板](./code-panel.md)）                                          |
| `docs.canvas.sourceState`    | `'shown'` 展开“显示代码”，`'none'` 将其移除（`'hidden'` 表示折叠）                         |
| `docs.story.inline`          | `false` 在独立的 iframe 中渲染故事（默认 `true`）                                          |
| `docs.story.height`          | 故事的最小高度，或其 iframe 的高度（默认 `100px`）                                         |
| `docs.theme`                 | 页面主题，例如 `@soroe/soroe/theming` 的 `themes.dark`；不设置时与目录界面一样为浅色或深色 |
| `docs.disable`               | 从页面中去掉故事                                                                           |
| `docs.controls`              | args 表的 `include`、`exclude`、`sort`                                                     |
| `docs.argTypes`              | MDX 中 `<ArgTypes>` 块的相同设置                                                           |
| `docs.extractArgTypes`       | 代替 docgen，返回组件的 argTypes                                                           |
| `docs.toc`                   | 页面旁边的目录（[文档块](./doc-blocks.md)）                                                |
| `docs.translate`             | 用读者的语言显示标题、名称和说明（[见下文](#in-more-than-one-language)）                   |

要自己编写页面，请创建一个 MDX 文件，用 `<Meta of={…} />` 指向同一批故事（[MDX](./mdx.md)）。它会替换生成的页面。

自定义页面模板（`parameters.docs.page`）可以与 React 块一起使用，参见[文档块](./doc-blocks.md#your-own-blocks-in-react)。

需要整个页面的故事请使用 iframe，例如 `position: fixed` 的浮层、媒体查询，或会影响文档页的样式：

```tsx file=src/components/Button.stories.tsx project=iframe
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { docs: { story: { inline: false, height: '300px' } } },
} satisfies Meta<typeof Button>;
export default meta;

export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

<!-- translated from: 9a09269ddc0c -->

## 使用多种语言 {#in-more-than-one-language}

_0.1.0-alpha.5 之后新增（[更新内容](../whats-new.md)）。Storybook 没有类似功能。_

`parameters.docs.translate` 可以把文档页面中的文字替换为工具栏所选语言的文字。切换语言时，页面会重新绘制。返回 `undefined` 则保留原文：

```ts file=.soroe/preview.ts project=translate
import type { Preview } from '@soroe/soroe';

const JAPANESE: Record<string, string> = {
  'component components-button': 'A button, in Japanese',
  'story components-button--disabled': 'Its disabled state, in Japanese',
};

export default {
  parameters: {
    docs: {
      translate: (
        { kind, id }: { kind: string; id: string },
        { globals }: { globals: Record<string, unknown> },
      ) => (globals['locale'] === 'ja' ? JAPANESE[`${kind} ${id}`] : undefined),
    },
  },
} satisfies Preview;
```

第一个参数包含以下值：

| 键     | 值                                                                                                                                                                                                                                      |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kind` | `'title'`（标题的一部分）、`'name'`（故事名称）、`'subtitle'`、`'component'`、`'story'`、`'arg'`（各自的说明）、`'option'`（`control.labels` 中的标签）、`'category'`（`table.category` 或 `table.subcategory`）、`'toc'`（目录的标题） |
| `id`   | 组件的 id、故事的 id；参数为 `components-button--size`，选项为 `components-button--size--small`，分类为 `components-button--size--category`（或 `--subcategory`），`'toc'` 则为文档页的 id                                              |
| `text` | 没有译文时显示的文字。来自注释的说明是 HTML，因此请用 `id` 查找译文                                                                                                                                                                     |

说明请以 Markdown 返回，可以使用 `**粗体**`、`` `代码` ``、链接和列表；参数表中不支持列表。“控件”面板也会显示翻译后的参数说明、标签和分类。

侧边栏请参阅[自定义标签](../configure/sidebar-and-urls.md#custom-labels)，MDX 页面请参阅[多种语言的页面](./mdx.md#pages-in-more-than-one-language)。

<!-- translated from: 098d9704ee00 -->
