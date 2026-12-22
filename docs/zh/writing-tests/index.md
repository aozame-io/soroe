# 如何测试 UI

每个故事本身就是一个小小的测试用例：它把组件设置为某个特定状态。Soroe 以几种方式把故事变成测试，它们都基于同一批故事，因此准备代码只需写
一次。

| 测试                                     | 检查内容                                  |
| ---------------------------------------- | ----------------------------------------- |
| 渲染（冒烟）测试                         | 故事渲染时不抛出异常                      |
| [交互测试](./interaction-testing.md)     | 通过故事的 play 函数和 `.test()` 检查行为 |
| [无障碍测试](./accessibility-testing.md) | 对渲染后的故事应用 axe-core 规则          |
| [视觉测试](./visual-testing.md)          | 将截图与已批准的基准图逐像素比较          |

[测试覆盖率](./test-coverage.md)显示故事运行了你的哪些代码。

## 测试在哪里运行 {#where-tests-run}

- **在目录中**：开发时，“交互”和“无障碍”面板会显示所选故事的结果。
- **`soroe test`**：构建目录，并在无头 Chrome 中运行所有故事，包括 play 函数、`.test()`、a11y 检查，以及可选的截图。这是用于 CI 的命令
  （[在 CI 中测试](./in-ci.md)）。
- **Vitest 或 bun test**：每个故事成为现有单元测试中的一个测试用例（[Vitest 和 bun test](./integrations/vitest.md)）。
- **你自己的测试**：通过[可移植故事](./integrations/stories-in-unit-tests.md)把故事导入任何测试。

带有 `!test` 标签的故事在任何地方都会被排除。

**与 Storybook 的区别**：即使没有错误，`soroe test` 也会让没有渲染出任何内容的故事失败（故事根元素中没有元素或文字，也没有像 portal 那样向
`<body>` 添加内容）。这样可以发现渲染器悄悄地什么都没画出来的情况。对于有意留空的故事，请加上 `!test` 标签。

## 尚未支持 {#not-yet-supported}

- 在侧边栏中从目录运行 Vitest 的测试小组件。请改为在终端中运行 `soroe test` 或 Vitest。

<!-- translated from: cb0684d4d7f3 -->
