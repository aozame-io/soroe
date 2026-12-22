# 可移植故事

`@soroe/soroe` 中用于在目录之外使用故事的函数，通常用于单元测试。带有完整示例的指南见
[在单元测试中使用故事](../writing-tests/integrations/stories-in-unit-tests.md)。

## `composeStories(module, options?)` {#composestoriesmodule-options}

接收故事模块（`import * as stories from './Button.stories'`），返回一个对象，其中每个故事导出对应一个合成后的故事。

## `composeStory(story, meta, options?)` {#composestorystory-meta-options}

用故事的 meta 合成单个故事。

两者共有的选项：

| 选项            | 含义                                                                            |
| --------------- | ------------------------------------------------------------------------------- |
| `renderer`      | 渲染器模块（`import * as renderer from '@soroe/soroe/react'`），供 `run()` 使用 |
| `defaultRender` | 没有 `render` 的故事所用的渲染函数，`renderer` 中已包含                         |
| `preview`       | 本次调用使用的项目注解，代替全局注解                                            |
| `exportName`    | （`composeStory`）导出名，用于 id 和名称                                        |

合成后的故事是函数 `(extraArgs?) => renderResult`，带有以下属性：`id`、`storyName`、`args`、`argTypes`、`parameters`、`globals`、
`tags`、`run`、`load` 和 `play`。

## 运行故事 {#running-a-story}

_0.1.0-alpha.1 之后新增（[更新内容](../whats-new.md)）。_

`await story.run(context?)` 像目录一样运行整个故事：加载器、`beforeEach`、渲染、play 函数、`afterEach`，以及 `parameters.a11y.test` 为
`'error'` 时的无障碍检查。play 函数能得到它在目录中得到的一切（`canvas`、`userEvent`、`mount`、`step` 等）。其中任何一步失败，`run()` 都会
reject。

- 需要 DOM（浏览器、happy-dom 或 jsdom）和 `renderer`。
- 故事渲染到 `<body>` 中的新元素，或你传入的 `canvasElement`。它会保留到下一次 `run()` 或 `load()`，因此可以接着编写断言。
- `context` 替换故事上下文的一部分。与 Storybook 一样，`args` 会替换故事的全部 args；只改一个时，请传入
  `{ args: { ...Primary.args, label: 'Other' } }`。

如果用自己的测试工具渲染，请使用：

- `await story.load()` 运行加载器和 `beforeEach`；之后渲染的组件会得到加载好的数据。
- `await story.play({ canvasElement })` 针对你渲染到的元素（默认为 `<body>`）运行 play 函数。没有 play 函数的故事中，它是 `undefined`。

## `setProjectAnnotations(preview, options?)` {#setprojectannotationspreview-options}

将预览文件的注解应用于之后的所有 `composeStories` 调用。传入数组可以包含插件的预览模块：`setProjectAnnotations([addonPreview, preview])`。
`definePreview()` 的结果可以原样传入。
`options.renderer` 是之后合成或运行的所有故事的渲染器。返回合成后的注解，例如可用来调用其中的 `beforeAll`。

<!-- translated from: 344bbd798e73 -->
