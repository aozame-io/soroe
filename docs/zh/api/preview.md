# 预览

预览文件（`.soroe/preview.ts` 或 `.tsx`）在画布中先于所有故事运行。它的默认导出包含应用于每个故事的注解，它的导入（全局 CSS、polyfill）则成为画布
打包结果的一部分。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import '../src/global.css';

const preview: Preview = {
  parameters: { layout: 'centered' },
  args: {},
  argTypes: {},
  globalTypes: {
    locale: { description: 'Language', toolbar: { title: 'Locale', items: ['en', 'fr'] } },
  },
  initialGlobals: { locale: 'en' },
  decorators: [(Story) => <Story />],
  loaders: [async () => ({})],
  beforeAll: () => undefined,
  beforeEach: () => undefined,
  afterEach: () => undefined,
  tags: ['autodocs'],
};

export default preview;
```

```css file=src/global.css
body {
  margin: 0;
}
```

```ts file=src/css.d.ts
declare module '*.css';
```

| 导出                      | 含义                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------- |
| `parameters`              | 应用于所有故事的 [parameters](../writing-stories/parameters.md)                             |
| `args`、`argTypes`        | 应用于所有故事的 args 和 argTypes                                                           |
| `decorators`              | 最外层的[装饰器](../writing-stories/decorators.md)                                          |
| `loaders`                 | 应用于所有故事的[加载器](../writing-stories/loaders.md)                                     |
| `globalTypes`             | [globals](../essentials/toolbars-and-globals.md) 和工具栏菜单                               |
| `initialGlobals`          | 打开目录时 globals 的值                                                                     |
| `beforeAll`               | 在第一个故事之前运行一次；可以返回清理函数                                                  |
| `beforeEach`、`afterEach` | 在每个故事前后运行（[交互测试](../writing-tests/interaction-testing.md#setup-and-cleanup)） |
| `tags`                    | 应用于所有故事的[标签](../writing-stories/tags.md)                                          |
| `render`                  | 默认的 render 函数                                                                          |

同样的注解也可以用具名导出代替默认对象。使用工厂写法时，请导出 `definePreview({ … })`（参见 [CSF Factories](../writing-stories/csf-factories.md)）。

该文件中的 `sb.mock(import('…'))` 调用会注册[模块模拟](../writing-stories/mocking-data-and-modules/mocking-modules.md)。

<!-- translated from: 8679d7afce3f -->
