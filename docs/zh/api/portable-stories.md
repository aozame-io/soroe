# 可移植故事

`@soroe/soroe` 中用于在目录之外使用故事的函数，通常用于单元测试。带有完整示例的指南见
[在单元测试中使用故事](../writing-tests/integrations/stories-in-unit-tests.md)。

## `composeStories(module, options?)` {#composestories-module-options}

接收故事模块（`import * as stories from './Button.stories'`），返回一个对象，其中每个故事导出对应一个合成后的故事。

## `composeStory(story, meta, options?)` {#composestory-story-meta-options}

用故事的 meta 合成单个故事。

两者共有的选项：

| 选项            | 含义                                                           |
| --------------- | -------------------------------------------------------------- |
| `defaultRender` | 没有 `render` 的故事所用的渲染函数，从 `soroe/<renderer>` 导入 |
| `preview`       | 本次调用使用的项目注解，代替全局注解                           |
| `exportName`    | （`composeStory`）导出名，用于 id 和名称                       |

合成后的故事是函数 `(extraArgs?) => renderResult`，带有以下属性：`id`、`storyName`、`args`、`argTypes`、`parameters`、`tags` 和
`play({ canvasElement, args? })`。

## `setProjectAnnotations(preview)` {#setprojectannotations-preview}

将预览文件的注解应用于之后的所有 `composeStories` 调用。传入数组可以包含插件的预览模块：`setProjectAnnotations([addonPreview, preview])`。
`definePreview()` 的结果可以原样传入。

**尚未支持**：可移植故事的 `story.run()`、`story.load()`，以及完整的 play 上下文（`canvas`、`userEvent`、`mount`）。

<!-- translated from: dd8793a63dd2 -->
