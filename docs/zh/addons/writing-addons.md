# 编写插件

本指南将构建一个插件，它包含一个框出故事中所有元素的工具栏按钮，以及一个显示元素数量的面板。它具备插件可以拥有的两个部分：

- **管理器**部分在目录界面中运行，添加按钮和面板。
- **预览**部分在画布中与故事一起运行，负责绘制边框。

两者通过 **globals**（按钮的状态）和**事件**（元素数量）通信。

用以下命令可以生成同样的骨架：

```sh
bunx soroe init addon element-count
```

它会写入 `addons/element-count/`，其中三个文件与下面的非常相似，无需修改就能通过 lint（包括 hook 规则）和类型检查。

## 常量 {#constants}

两个部分共用 id、键和事件名称：

```ts file=addons/element-count/constants.ts
export const ADDON_ID = 'element-count';
export const TOOL_ID = `${ADDON_ID}/tool`;
export const PANEL_ID = `${ADDON_ID}/panel`;
/** `parameters.elementCount`: a note shown in the panel. */
export const PARAM_KEY = 'elementCount';
/** Global toggled by the toolbar button. */
export const GLOBAL_KEY = 'elementCountOutline';
export const EVENTS = { RESULT: `${ADDON_ID}/result` };
```

## 管理器 {#manager}

`render` 函数返回 DOM。`h(tag, attributes, ...children)` 用于构建 DOM，`toolButton` 等辅助函数与内置工具的外观一致。hook 遵循 React 的规则：请在名称以大写
字母开头的函数中调用，并且每次顺序都要相同。

```ts file=addons/element-count/manager.ts
import {
  addons,
  h,
  toolButton,
  types,
  useAddonState,
  useChannel,
  useGlobals,
  useParameter,
} from '@soroe/soroe/manager';

import { ADDON_ID, EVENTS, GLOBAL_KEY, PANEL_ID, PARAM_KEY, TOOL_ID } from './constants';

function Tool(): HTMLElement {
  const [globals, updateGlobals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  return toolButton({
    icon: 'outline',
    label: 'Outline elements',
    onClick: () => updateGlobals({ [GLOBAL_KEY]: !active }),
    pressed: active,
  });
}

function Panel(): HTMLElement {
  const note = useParameter<string>(PARAM_KEY, 'No note for this story.');
  const [count, setCount] = useAddonState<number>(ADDON_ID, 0);
  useChannel({ [EVENTS.RESULT]: (n: number) => setCount(n) });
  return h(
    'div',
    { style: 'padding: 12px' },
    h('p', null, String(note)),
    h('p', null, `Elements in the canvas: ${String(count)}`),
  );
}

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'Outline elements',
    match: ({ viewMode }) => viewMode === 'story',
    render: () => Tool(),
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: 'Element count',
    paramKey: PARAM_KEY,
    render: () => Panel(),
  });
});
```

`render` 所依赖的状态（所选故事、args、globals 等）发生变化时，它会再次运行。返回同一个元素会保留该元素，返回新元素则会替换旧元素。自身持有状态的元素
（例如正在输入的文本框）应当在 `render` 之外只创建一次，并每次都返回它。

## 预览 {#preview}

预览部分导出的内容与预览文件相同。装饰器响应 globals 的变化，并回报元素数量：

```ts file=addons/element-count/preview.ts
import type { Decorator } from '@soroe/soroe';
import { addons, useEffect, useGlobals } from '@soroe/soroe/preview-api';

import { EVENTS, GLOBAL_KEY } from './constants';

const CLASS = 'element-count-outline';
const style = document.createElement('style');
style.textContent = `.${CLASS} * { outline: 1px solid rgb(0 120 212 / 60%); }`;
document.head.append(style);

const channel = addons.getChannel();

const WithOutline: Decorator = (Story, { canvasElement }) => {
  const [globals] = useGlobals();
  const active = globals[GLOBAL_KEY] === true;
  useEffect(() => {
    canvasElement.classList.toggle(CLASS, active);
    channel.emit(EVENTS.RESULT, canvasElement.querySelectorAll('*').length);
    return () => canvasElement.classList.remove(CLASS);
  }, [active, canvasElement]);
  return Story();
};

export const decorators = [WithOutline];
export const initialGlobals = { [GLOBAL_KEY]: false };
```

## 注册并使用 {#register-and-use-it}

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/element-count'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { elementCount: 'A button is a single element.' },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

## 作为包发布 {#publishing-it-as-a-package}

用 `exports` 公开这两个部分。TypeScript 可以原样发布，由 Soroe 用 Bun 打包。

```json
{
  "name": "acme-addon-element-count",
  "type": "module",
  "exports": { "./manager": "./src/manager.ts", "./preview": "./src/preview.ts" },
  "peerDependencies": { "@soroe/soroe": "*" }
}
```

如果插件接受选项，请添加 `./preset` 导出（[编写预设](./writing-presets.md)）。

## 同时支持 Storybook {#supporting-storybook-too}

预览部分可以与该插件的 Storybook 版本共用：装饰器、parameters、globals、hook 和事件名称都相同，不同的只有导入路径（`storybook/preview-api` 和
`@soroe/soroe/preview-api`）。在管理器一侧，注册、hook 和 API 也相同，只有渲染不同（Storybook 是 React 元素，这里是 DOM）。请把 id 和键放在共用的常量文件
中，并分别编写两个 `render` 层。

<!-- translated from: d13c1af65fec -->
