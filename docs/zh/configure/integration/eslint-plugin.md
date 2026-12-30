# ESLint 插件

`@soroe/eslint-plugin` 检查故事文件中会导致目录出错的问题：缺少默认导出、`play` 函数忘记 `await`、索引器无法读取的 `title` 等。它的规则和配置与 Storybook 的
`eslint-plugin-storybook` 相同，前缀为 `@soroe/` 而不是 `storybook/`，可用于 [ESLint](https://eslint.org/)、
[oxlint](https://oxc.rs/docs/guide/usage/linter) 和 `bun lint`。它没有任何依赖。

```sh
bun add -d @soroe/eslint-plugin
```

## ESLint {#eslint}

在 `eslint.config.js` 中添加一个配置。各配置应用于 `*.stories.*` 和 `*.story.*` 文件，`no-uninstalled-addons` 则应用于 `soroe.config.*`：

```js nocheck
import soroe from '@soroe/eslint-plugin';

export default [
  // your other configs
  ...soroe.configs['flat/recommended'],
];
```

要更改规则，请在其后为故事文件添加一个配置块：

```js nocheck
export default [
  ...soroe.configs['flat/recommended'],
  {
    files: ['**/*.stories.@(ts|tsx|js|jsx|mjs|cjs)'],
    rules: {
      '@soroe/hierarchy-separator': 'error',
      '@soroe/default-exports': 'off',
    },
  },
];
```

| 配置                                                     | 规则                                                           |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| `flat/recommended`                                       | 下面标有 ✅ 的所有规则                                         |
| `flat/csf`                                               | CSF 规则                                                       |
| `flat/csf-strict`                                        | `flat/csf` 加上 `no-stories-of` 和 `no-title-property-in-meta` |
| `flat/addon-interactions`                                | play 函数规则                                                  |
| `recommended`、`csf`、`csf-strict`、`addon-interactions` | 内容相同，用于 `.eslintrc`（ESLint 9）                         |

与 Storybook 的配置一样，这些配置还会对故事文件关闭 `react-hooks/rules-of-hooks` 和 `import-x/no-anonymous-default-export`，因为 `render` 函数不是组件。

## oxlint 和 bun lint {#oxlint-and-bun-lint}

两者都通过 `.oxlintrc.json` 中的 `jsPlugins` 加载插件。它们的 `files` 模式使用花括号，而不是 ESLint 的 `@(…)`：

```jsonc
{
  "jsPlugins": ["@soroe/eslint-plugin"],
  "overrides": [
    {
      "files": ["**/*.stories.{ts,tsx,js,jsx,mjs,cjs}", "**/*.story.{ts,tsx,js,jsx,mjs,cjs}"],
      "rules": {
        "@soroe/await-interactions": "error",
        "@soroe/context-in-play-function": "error",
        "@soroe/default-exports": "error",
        "@soroe/hierarchy-separator": "warn",
        "@soroe/no-redundant-story-name": "warn",
        "@soroe/no-renderer-packages": "error",
        "@soroe/prefer-pascal-case": "warn",
        "@soroe/static-csf-properties": "error",
        "@soroe/story-exports": "error",
        "@soroe/use-storybook-expect": "error",
        "@soroe/use-storybook-testing-library": "error",
      },
    },
    {
      "files": ["soroe.config.{js,cjs,mjs,ts}"],
      "rules": { "@soroe/no-uninstalled-addons": "error" },
    },
  ],
}
```

这就是展开写出的 `flat/recommended`。请照常运行 `oxlint` 或 `bun lint`。

## 规则 {#rules}

✅ = 包含在 `recommended` 中。🔧 = 可以用 `--fix` 修复。💡 = 编辑器会提供修改建议。

| 规则                                                              | 报告内容                                                         | ✅  | 🔧 💡 |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | --- | ----- |
| [`await-interactions`](#await-interactions)                       | 没有 await 的 `userEvent`、`expect`、`waitFor` 或 `findBy*` 调用 | ✅  | 🔧 💡 |
| [`context-in-play-function`](#context-in-play-function)           | 调用 `Other.play()` 时没有传入上下文                             | ✅  |       |
| [`csf-component`](#csf-component)                                 | 没有 `component` 的 meta                                         |     |       |
| [`default-exports`](#default-exports)                             | 没有默认导出（meta）的故事文件                                   | ✅  | 🔧 💡 |
| [`hierarchy-separator`](#hierarchy-separator)                     | `title` 中用 `\|` 代替了 `/`                                     | ✅  | 🔧 💡 |
| [`meta-satisfies-type`](#meta-satisfies-type)                     | 用 `as Meta` 或 `const meta: Meta` 代替了 `satisfies Meta`       |     | 🔧    |
| [`no-redundant-story-name`](#no-redundant-story-name)             | `name` 与根据导出名生成的名称相同                                | ✅  | 💡    |
| [`no-renderer-packages`](#no-renderer-packages)                   | 从 `@storybook/react` 等渲染器包导入                             | ✅  |       |
| [`no-stories-of`](#no-stories-of)                                 | `storiesOf`                                                      |     |       |
| [`no-title-property-in-meta`](#no-title-property-in-meta)         | meta 中的任何 `title`（用于只使用自动标题的项目）                |     | 💡    |
| [`no-uninstalled-addons`](#no-uninstalled-addons)                 | `soroe.config.*` 中的插件不在 `package.json` 中                  | ✅  |       |
| [`prefer-pascal-case`](#prefer-pascal-case)                       | 不是 PascalCase 的故事导出                                       | ✅  | 💡    |
| [`static-csf-properties`](#static-csf-properties)                 | 索引器无法读取的 `title`、`id`、`tags`、`includeStories`         | ✅  | 💡    |
| [`story-exports`](#story-exports)                                 | 没有故事的故事文件                                               | ✅  |       |
| [`use-storybook-expect`](#use-storybook-expect)                   | 不是从 `@soroe/soroe/test` 导入的 `expect`                       | ✅  |       |
| [`use-storybook-testing-library`](#use-storybook-testing-library) | 从 `@testing-library/*` 导入                                     | ✅  | 🔧 💡 |

`@soroe/soroe/test`、`storybook/test` 和 `@storybook/test` 都视为测试库，因此为 Storybook 编写的故事无需改动即可通过。

### await-interactions {#await-interactions}

`userEvent.*`、`expect(…).toX()`、`waitFor`、`waitForElementToBeRemoved`、`canvas.findBy*` 和 `Other.play()` 返回 Promise。没有 `await` 时，play 函数会先于它们结束，
断言失败也会丢失。自动修复会添加 `await`，并将函数改为 `async`。返回了 Promise 的调用不受影响，不是来自测试库的 `userEvent` 也不受影响。

### context-in-play-function {#context-in-play-function}

`await Primary.play(context)` 或 `await Primary.play({ ...context, extra })`：另一个故事的 play 函数需要当前故事的画布、args 和 `userEvent`。

### csf-component {#csf-component}

Autodocs 和控件从 `component` 读取组件。仅包含在 `csf` 和 `csf-strict` 中。

### default-exports {#default-exports}

meta 就是默认导出。CSF Factories 文件（`preview.meta()`）不需要默认导出。如果文件从 `./Button` 导入了 `Button`，自动修复会添加 `export default { component: Button }`。

### hierarchy-separator {#hierarchy-separator}

标题以 `/` 分隔。自动修复会替换 `|`。

### meta-satisfies-type {#meta-satisfies-type}

不包含在任何配置中。`satisfies Meta<typeof Button>` 会保留 `args` 的字面量类型，从而据此检查故事；`as` 和类型注解则会把类型放宽。

### no-redundant-story-name {#no-redundant-story-name}

`export const PrimaryButton = { name: 'Primary Button' }` 即使没有 `name` 也会显示相同的名称。对 `meta.story({ name })` 和 `Primary.storyName = '…'` 同样有效。

### no-renderer-packages {#no-renderer-packages}

在 Soroe 中，`Meta`、`StoryObj` 和 `Preview` 来自 `@soroe/soroe`（[从 Storybook 迁移](../../migration.md)）。

### no-stories-of {#no-stories-of}

`storiesOf` 在 Storybook 8 中已移除，Soroe 则从未提供。

### no-title-property-in-meta {#no-title-property-in-meta}

用于只使用[自动标题](../../writing-stories/naming-components-and-hierarchy.md#automatic-titles)的项目。

### no-uninstalled-addons {#no-uninstalled-addons}

读取 `soroe.config.*` 中的 `addons`（`defineConfig({ addons })`、普通对象或 `export const addons`），并检查每个包是否在 `./package.json` 的 `dependencies` 和
`devDependencies` 中。本地路径会被跳过。选项：

```jsonc
{
  "@soroe/no-uninstalled-addons": [
    "error",
    { "packageJsonLocation": "../../package.json", "ignore": ["my-addon"] },
  ],
}
```

### prefer-pascal-case {#prefer-pascal-case}

故事的导出名与组件一样使用 PascalCase。被 `excludeStories` 排除的导出，或以 `_` 开头的导出，不是故事。

### static-csf-properties {#static-csf-properties}

Soroe 建立索引时不会运行故事文件，因此以下内容必须直接写出：

- `title` 和 `id`：字符串字面量
- `tags`（meta 和故事）：字符串字面量数组
- `includeStories` / `excludeStories`：字符串字面量数组或正则表达式字面量

它还会报告以下情况：这些属性可能被之后的展开（`...base`）覆盖；`.meta()` 接收的不是对象；`preview` 不是从预览文件导入的；通过赋值设置故事标签
（`Primary.tags = […]`）。

**与 Storybook 的区别**：Storybook 的索引器还会识别顶层 `const`（`title: TITLE`）、`includeStories` 中的单个字符串，以及 `Primary.tags = [...]`。Soroe 的索引器目前还
不支持，因此该规则会报告它们。

### story-exports {#story-exports}

故事文件至少需要一个故事。如果它们全部被 `includeStories` / `excludeStories` 过滤掉，消息中会加以说明。

### use-storybook-expect {#use-storybook-expect}

“交互”面板所记录的是 `@soroe/soroe/test` 的 `expect`。

### use-storybook-testing-library {#use-storybook-testing-library}

`@soroe/soroe/test` 包含 Testing Library 的查询方法、`userEvent` 和 `waitFor`，并已针对“交互”面板进行插桩。自动修复会改写导入，并把默认导入改为具名导入。

## 与 eslint-plugin-storybook 的区别 {#differences-from-eslint-plugin-storybook}

- 前缀为 `@soroe/`；规则名称、配置、选项和消息都相同，只是 Storybook 中写作 `storybook/test` 的地方为 `@soroe/soroe/test`。
- `no-uninstalled-addons` 检查 `soroe.config.*` 而不是 `.storybook/main.*`，并按包名比较，因此安装了 `@soroe/soroe` 就视为已安装 `@soroe/soroe/addons/themes`。
- `await-interactions` 在所有故事文件中报告。Storybook 的规则只在文件的最后一个导入从其测试库引入 `userEvent` 或 `expect` 时运行。
- `static-csf-properties` 以 Soroe 的索引器为准（见上文）。
- 与 Storybook 一样，不对 MDX 文件进行 lint。

<!-- translated from: 02585bd76289 -->
