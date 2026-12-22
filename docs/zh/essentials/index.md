# 基本功能

这些功能是内置的，并且默认启用。每一项都可以在 `soroe.config.ts` 中用 `features` 关闭（键与 Storybook 的 `features` 相同）：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { measure: false, outline: false },
});
```

| 功能                                           | `features` 的键      | 位置                                                              |
| ---------------------------------------------- | -------------------- | ----------------------------------------------------------------- |
| [操作](./actions.md)                           | `actions`            | “操作”面板                                                        |
| [Backgrounds](./backgrounds.md)                | `backgrounds`        | 工具栏                                                            |
| [颜色拾取器](./color-picker.md)                | `colorPicker`        | 工具栏                                                            |
| [控件](./controls.md)                          | `controls`           | “控件”面板                                                        |
| [Highlight](./highlight.md)                    | `highlight`          | 供插件和 a11y 使用的 API                                          |
| 交互                                           | `interactions`       | “交互”面板（[交互测试](../writing-tests/interaction-testing.md)） |
| [Measure 与 Outline](./measure-and-outline.md) | `measure`、`outline` | 工具栏                                                            |
| [工具栏与 globals](./toolbars-and-globals.md)  | `toolbars`           | 工具栏                                                            |
| [视口](./viewport.md)                          | `viewport`           | 工具栏                                                            |

[主题](./themes.md)在 Storybook 中属于 essentials，但是单独的包；在这里它是可选插件，与其他[自带插件](../addons/index.md#bundled-addons)一样需要在 `addons` 中列出。

<!-- translated from: 511ee3076880 -->
