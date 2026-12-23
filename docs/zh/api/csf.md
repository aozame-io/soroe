# CSF

默认导出（meta）和故事对象的字段。类型为 `@soroe/soroe` 的 `Meta`、`StoryObj` 和 `Story`。

## Meta {#meta}

| 字段                                                                                                              | 含义                                       |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `title`                                                                                                           | 侧边栏路径。默认由文件路径决定             |
| `component`                                                                                                       | 故事所渲染和记录的组件                     |
| `subcomponents`                                                                                                   | 相关组件，在文档页的 args 表中显示为标签页 |
| `id`                                                                                                              | 在故事 id 中代替标题，使 URL 保持不变      |
| `includeStories`、`excludeStories`                                                                                | 导出名（数组）或正则表达式                 |
| `args`、`argTypes`、`parameters`、`decorators`、`loaders`、`beforeEach`、`afterEach`、`render`、`tags`、`globals` | 由文件中的所有故事共用                     |
| `play`                                                                                                            | 用于没有 play 函数的故事                   |

## 故事 {#story}

| 字段                                               | 含义                                    |
| -------------------------------------------------- | --------------------------------------- |
| `name`                                             | 显示名称。默认由导出名决定              |
| `args`、`argTypes`、`parameters`                   | 合并到 meta 和预览的内容之上            |
| `decorators`、`loaders`、`beforeEach`、`afterEach` | 添加到 meta 和预览的内容中              |
| `render`                                           | `(args, context) => …`                  |
| `play`                                             | `(context) => Promise<void>`            |
| `tags`                                             | 添加到继承的标签中；`!tag` 移除一个标签 |
| `globals`                                          | 为该故事固定的 globals                  |

支持 CSF 2 的函数故事（`export const A = (args) => …` 和 `A.args = …`）。工厂写法参见 [CSF Factories](../writing-stories/csf-factories.md)。

## 静态分析 {#static-analysis}

建立索引时不会运行故事文件。要让侧边栏识别，以下内容必须写成字面量：`title`、`id`、`tags`、`name`、`includeStories` 和 `excludeStories`。其他内容都可以通过计算
得出。

<!-- translated from: 387e510817b8 -->
