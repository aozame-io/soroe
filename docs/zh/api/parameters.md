# Parameters

Soroe 及其自带插件读取的所有 parameters。parameters 按预览、meta、故事的顺序深合并（[Parameters](../writing-stories/parameters.md)）。

| 参数                                                     | 值                                                                                   | 页面                                                                                    |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `layout`                                                 | `'padded'`（默认）、`'centered'`、`'fullscreen'`                                     | [故事布局](../configure/story-layout.md)                                                |
| `htmlLang`                                               | 语言标签，例如 `'de'`：故事的 `lang`                                                 | [语言](#language)                                                                       |
| `docs.lang`                                              | 语言标签：文档页面中说明文字的 `lang`                                                | [语言](#language)                                                                       |
| `docs.canvas.withToolbar`                                | `true` 在文档页面的故事上方添加缩放和重新加载按钮                                    | [Doc blocks](../writing-docs/doc-blocks.md)                                             |
| `actions.argTypesRegex`                                  | 字符串形式的正则表达式                                                               | [操作](../essentials/actions.md)                                                        |
| `actions.expandLevel`                                    | 记录的调用一开始展开几层（默认 `1`）                                                 | [操作](../essentials/actions.md#opening-the-arguments)                                  |
| `backgrounds.options`                                    | `{ [id]: { name, value } }`                                                          | [Backgrounds](../essentials/backgrounds.md)                                             |
| `backgrounds.grid`                                       | `{ cellSize?, cellAmount?, opacity?, offsetX?, offsetY?, disable? }`                 | [Backgrounds](../essentials/backgrounds.md)                                             |
| `backgrounds.disable`                                    | `true` 移除该工具                                                                    | [Backgrounds](../essentials/backgrounds.md)                                             |
| `viewport.options`                                       | `{ [id]: { name, styles: { width, height }, type, group, device } }`                 | [视口](../essentials/viewport.md)                                                       |
| `viewport.disable`                                       | `true` 移除该工具                                                                    | [视口](../essentials/viewport.md)                                                       |
| `controls`                                               | `{ expanded, sort, include, exclude, matchers, … }`                                  | [控件](../essentials/controls.md#configuring-the-panel)                                 |
| `highlight.disable`                                      | `true` 关闭高亮                                                                      | [Highlight](../essentials/highlight.md)                                                 |
| `a11y.test`                                              | `'todo'`（默认）、`'error'`、`'off'`                                                 | [无障碍测试](../writing-tests/accessibility-testing.md)                                 |
| `a11y.rules`                                             | `{ [ruleId]: { enabled } }`                                                          | [无障碍测试](../writing-tests/accessibility-testing.md)                                 |
| `a11y.config`、`a11y.options`、`a11y.context`            | 传给 axe-core 的设置、运行选项和检查范围                                             | [无障碍测试](../writing-tests/accessibility-testing.md)                                 |
| `a11y.disable`                                           | `true` 跳过检查                                                                      | [无障碍测试](../writing-tests/accessibility-testing.md)                                 |
| `test.mockReset`、`test.clearMocks`、`test.restoreMocks` | 每个故事之前如何重置间谍函数                                                         | [交互测试](../writing-tests/interaction-testing.md#mocks-between-stories)               |
| `test.dangerouslyIgnoreUnhandledErrors`                  | `true`：`play` 期间未被捕获的错误不会使故事失败                                      | [交互测试](../writing-tests/interaction-testing.md#unhandled-errors)                    |
| `docs.description.component`、`docs.description.story`   | Markdown                                                                             | [Autodocs](../writing-docs/autodocs.md)                                                 |
| `docs.source`                                            | `{ code, type, transform, language, format, dark }`                                  | [“代码”面板](../writing-docs/code-panel.md)                                             |
| `docs.canvas.sourceState`                                | `'shown'`、`'hidden'`、`'none'`                                                      | [Autodocs](../writing-docs/autodocs.md)                                                 |
| `docs.story`                                             | `{ inline, height }`                                                                 | [Autodocs](../writing-docs/autodocs.md#customizing-the-page)                            |
| `docs.codePanel`                                         | `false` 隐藏“代码”标签页                                                             | [“代码”面板](../writing-docs/code-panel.md#hiding-the-tab)                              |
| `docs.theme`                                             | `@soroe/soroe/theming` 的主题                                                        | [界面主题](../configure/theming.md)                                                     |
| `docs.disable`                                           | `true` 使故事不出现在文档页中                                                        | [Autodocs](../writing-docs/autodocs.md)                                                 |
| `docs.controls`                                          | args 表的 `{ include, exclude, sort }`                                               | [Autodocs](../writing-docs/autodocs.md#args-table)                                      |
| `docs.argTypes`                                          | `<ArgTypes>` 块的 `{ include, exclude, sort }`                                       | [文档块](../writing-docs/doc-blocks.md)                                                 |
| `docs.extractArgTypes`                                   | `(component) => argTypes`，代替 docgen                                               | [子组件](../writing-stories/stories-for-multiple-components.md#subcomponents)           |
| `docs.page`、`docs.container`、`docs.components`         | 用 React 编写的自定义页面模板、容器和组件（需要兼容插件）                            | [文档块](../writing-docs/doc-blocks.md#your-own-blocks-in-react)                        |
| `docs.subtitle`                                          | 文档页标题下方的文字                                                                 | [文档块](../writing-docs/doc-blocks.md)                                                 |
| `componentSubtitle`                                      | 与 `docs.subtitle` 相同的文字，是 Storybook 的旧名称；两者都有时使用它               | [文档块](../writing-docs/doc-blocks.md)                                                 |
| `docs.toc`                                               | `true` 或 `{ headingSelector, title, … }`：在页面旁边显示目录                        | [文档块](../writing-docs/doc-blocks.md)                                                 |
| `docs.translate`                                         | `(text, context) => string \| undefined`：用读者的语言显示标题、名称和说明           | [Autodocs](../writing-docs/autodocs.md#in-more-than-one-language)                       |
| `visual`                                                 | `{ modes, viewports, mask, ignoreSelectors, delay, threshold, maxDiffPixels, … }`    | [视觉测试](../writing-tests/visual-testing.md)                                          |
| `chromatic`                                              | 同样会读取，优先级低于 `visual`（`modes`、`diffThreshold`、`disableSnapshot` 等）    | [视觉测试](../writing-tests/visual-testing.md#coming-from-chromatic)                    |
| `msw`                                                    | `{ handlers }` 或数组（msw 插件）                                                    | [模拟网络请求](../writing-stories/mocking-data-and-modules/mocking-network-requests.md) |
| `i18n`                                                   | `{ locales, defaultLocale, dir }`                                                    | [区域设置](../addons/bundled/i18n.md)                                                   |
| `locale`                                                 | 显示该故事时目录切换到的区域设置                                                     | [区域设置](../addons/bundled/i18n.md)                                                   |
| `themes`                                                 | `{ themeOverride, disable }`                                                         | [主题](../essentials/themes.md)                                                         |
| `pseudo`                                                 | `{ hover, focus, …, rootSelector }`                                                  | [伪类状态](../addons/bundled/pseudo-states.md)                                          |
| `design`                                                 | `{ type, url, name, accessToken }` 或数组                                            | [设计稿](../addons/bundled/design.md)                                                   |
| `darkMode`                                               | `{ current, dark, light, darkClass, lightClass, classTarget, stylePreview }`         | [深色模式](../addons/bundled/dark-mode.md)                                              |
| `reactRouter`                                            | `{ routing, location, navigationHistory, hydrationData, future, fallback, disable }` | [React Router](../addons/bundled/react-router.md#parameters)                            |
| `devtools.disable`                                       | `true` 会隐藏 DevTools 的工具和面板                                                  | [DevTools](../addons/bundled/devtools.md)                                               |
| `nextjs`                                                 | `{ appDirectory, navigation, router, image }`                                        | [Next.js](../get-started/frameworks/nextjs.md)                                          |
| `nuxt`                                                   | `{ route, fetch, state, cookies, runtimeConfig, appConfig }`                         | [Nuxt](../get-started/frameworks/nuxt.md)                                               |
| `tanstack.router`                                        | 显示故事的路由，以及它的 params 和加载器数据                                         | [TanStack Router 和 Start](../get-started/frameworks/tanstack-react.md)                 |

## 语言 {#language}

故事所在的页面标记为英语（`<html lang="en">`）。当故事显示其他语言的文字时，用 `parameters.htmlLang` 写明语言，这样屏幕阅读器能正确朗读，
浏览器也会选用合适的字体和断行规则。与 Storybook 相同，它会成为故事根元素的 `lang` 属性，在文档页面中则加在每个故事上。

`parameters.docs.lang` 用于你为组件写的文字：文档页面中组件、故事和 args 的说明都会带上 `lang`。Soroe 自己添加的文字仍使用界面语言。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  // The descriptions of this component are written in Japanese
  parameters: { docs: { lang: 'ja' } },
} satisfies Meta<typeof Button>;
export default meta;

export const German: StoryObj<typeof meta> = {
  args: { label: 'Speichern' },
  parameters: { htmlLang: 'de' },
};
```

<!-- translated from: c41caae739b4 -->
