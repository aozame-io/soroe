# 测试覆盖率

`soroe test --coverage` 统计故事运行了你代码中的哪些行和函数。它的作用与 Storybook 的 test-runner 配合 `@storybook/addon-coverage` 相同，但不会对
代码插桩：故事运行时由 Chrome 记录覆盖率（V8 precise coverage），再通过构建的 source map 把每个计数对应到你的源文件。

```sh
bunx soroe test --coverage
```

该命令会输出一张表，并在 `coverage/storybook/` 中写入两份报告：

| 文件                      | 格式                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `lcov.info`               | LCOV，可由 Codecov、Coveralls、SonarQube 和编辑器插件读取                                 |
| `coverage-storybook.json` | Istanbul JSON，与 Storybook 的 test-runner 写出的文件相同；`nyc report` 可将其转换为 HTML |

用 `--coverage-directory <dir>` 选择其他文件夹。

## 在目录中 {#in-the-catalog}

_0.1.0-alpha.1 之后新增（[更新内容](../whats-new.md)）。_

在开发服务器的[测试小组件](./index.md#the-testing-widget)中开启**覆盖率**，然后运行全部测试。小组件会显示已运行的行所占的比例（与 Storybook 一样，低于 50% 为红色，低于 80% 为黄色），并提供报告
（`/coverage/index.html`）的链接，可以查看每个文件的各行。监听模式以及只测试部分故事时，不测量覆盖率。

## 统计哪些文件 {#which-files-count}

默认统计故事加载的所有项目文件，但不包括 `node_modules`、故事、MDX 页面、测试和模拟（`__tests__`、`__mocks__`、`*.test.*`、`*.spec.*`），以及
`.soroe/` 和 `.storybook/` 文件夹。与 Storybook 一样，可以用 `@storybook/addon-coverage` 的 `istanbul.include` 和 `istanbul.exclude` 选项缩小范围。该
插件是内置的，因此不必安装对应的包：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [
    {
      name: '@storybook/addon-coverage',
      options: { istanbul: { include: ['src/**'], exclude: ['src/generated/**'] } },
    },
  ],
});
```

模式是相对于项目根目录的 glob。`exclude` 会替换默认列表。

## 与 Storybook 的区别 {#differs-from-storybook}

- 统计行和函数，不统计分支和语句（V8 统计的是范围，而不是 Istanbul 的语句）。在 JSON 中每一行算作一条语句，`branchMap` 为空。
- 被自动模拟替换的模块算作未运行，因为故事不会加载真实的文件。
- 插件的其他 `istanbul` 选项（`extension`、`cwd`、`nycrcPath` 等）会被忽略。

## 尚未支持 {#not-yet-supported}

- 来自 `@soroe/soroe/vitest` 或 `@soroe/soroe/bun-test` 的覆盖率：请使用它们各自的覆盖率功能（`vitest --coverage`、`bun test --coverage`）。

<!-- translated from: 9887fda25c59 -->
