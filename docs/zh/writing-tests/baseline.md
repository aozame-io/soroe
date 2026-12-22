# Baseline 检查

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）。_

[Baseline](https://web.dev/baseline) 说明一项 Web 平台功能在各浏览器中的支持程度。Baseline 插件会检查当前故事的 HTML 和 CSS，以及它背后的
JavaScript，并列出用户的浏览器可能不支持的功能。

| 状态     | 含义                               |
| -------- | ---------------------------------- |
| 有限     | 至少有一个主要浏览器不支持         |
| 新近可用 | 主要浏览器都已支持，但不足 30 个月 |
| 广泛可用 | 主要浏览器都已支持 30 个月或更久   |

![Baseline 面板把 text-wrap: pretty 列为“有限”，把 @supports 中的 corner-shape 列为“已有应对”](../../images/baseline.png)

```sh
bun add -d @soroe/addon-baseline
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-baseline'],
});
```

## Baseline 面板 {#the-baseline-panel}

打开面板时才会检查故事，因此面板关闭期间没有任何开销。面板最多有三个列表：

- **未达到目标的 HTML 和 CSS**：可能需要修改的内容。**在画布中显示**会框出使用该功能的元素，id 则链接到它在
  [webstatus.dev](https://webstatus.dev/) 上的页面。
- **未达到目标，但已有应对**：位于 `@supports` 中，或在前面已写有同一属性的旧值。
- **此故事所导入文件中的 JavaScript**：仅供参考。

只要故事中有元素匹配选择器，规则就会计入，与元素当前的状态无关：即使指针不在按钮上，`.button:hover` 也会计入。

## 选择目标 {#choosing-the-target}

`parameters.baseline` 可以为项目、组件或单个故事设置：

| 键        | 含义                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------ |
| `target`  | `'widely'`（默认）、`'newly'` 或年份：`2024` 接受在 2024 年底之前进入 Baseline 的功能            |
| `test`    | `'todo'`（默认）只在面板中报告，`'error'` 还会让故事在 `soroe test` 中失败，`'off'` 不做任何检查 |
| `ignore`  | 仍然接受的功能 id，与面板中显示的相同                                                            |
| `disable` | 设为 `true` 时关闭检查，与 `test: 'off'` 相同                                                    |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    baseline: { target: 2024, test: 'error', ignore: ['accent-color'] },
  },
};

export default preview;
```

许多功能即使浏览器不支持也可以放心使用：没有 `text-wrap: pretty` 时，文本只是换行稍欠美观。开启 `test: 'error'` 之前，请先查看面板找到了什么，并把
可以接受的功能写入 `ignore`。

Vitest 和 bun test 不运行此检查，因为没有构建好的目录可供读取数据。

## 无法发现的内容 {#what-it-cant-see}

- **JavaScript** 从故事文件直接或间接导入的源文件中读取。不检查依赖包，也不检查源代码中看不出类型的值的方法：能找到 `new CloseWatcher()` 和
  `document.startViewTransition()`，但找不到 `element.showPopover()`。文件中已做检测的功能（`if ('startViewTransition' in document)`）不会列出。
  由于这些限制，JavaScript 从不会让测试失败。
- 不报告 `??=` 之类的**语法**，它会变成什么由应用的构建目标决定。
- **用 `insertRule` 添加的 CSS**（一些 CSS-in-JS 库在生产构建中采用这种方式）：浏览器已经丢弃了它不认识的声明。
- **带厂商前缀的属性**、自定义属性和 `cursor` 的值会有意跳过。

对于 JavaScript 以及没有故事的代码，linter 能发现更多问题：[`@eslint/css`](https://github.com/eslint/css) 和
[`stylelint-plugin-use-baseline`](https://github.com/ryo-manba/stylelint-plugin-use-baseline) 也有针对 Baseline 的规则。

**与 Storybook 的区别**：Storybook 自身没有这样的检查。

<!-- translated from: 43f706967c04 -->
