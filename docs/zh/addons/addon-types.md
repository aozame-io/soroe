# 插件类型

管理器插件是在 `addons.register()` 中用 `addons.add(id, { type, … })` 注册的 UI 元素。

| 类型                      | 显示位置                            | 必填字段                 |
| ------------------------- | ----------------------------------- | ------------------------ |
| `types.PANEL`             | 插件面板的标签页                    | `title`、`render`        |
| `types.TOOL`              | 工具栏左侧                          | `title`、`render`        |
| `types.TOOLEXTRA`         | 工具栏右侧                          | `title`、`render`        |
| `types.experimental_PAGE` | UI 的整页，通过 `?path=/<url>` 打开 | `url`、`title`、`render` |

所有类型都接受的字段：

- `match({ storyId, viewMode, path })`：仅当返回 true 时才显示该元素
- `paramKey`：对于 `parameters[paramKey].disable` 为 true 的故事，隐藏该元素
- `disabled`：布尔值，或接收故事 parameters 的函数

面板的 `title` 可以是返回 DOM 的函数，用来显示数量或徽章。

```ts file=addons/inspector/manager.ts
import { addons, h, toolButton, types, useStorybookApi } from '@soroe/soroe/manager';

function CopyIdTool(): HTMLElement {
  const api = useStorybookApi();
  return toolButton({
    icon: 'copy',
    label: 'Copy the story id',
    onClick: () => {
      void navigator.clipboard.writeText(api.getCurrentStoryData()?.id ?? '');
    },
  });
}

addons.register('acme/inspector', () => {
  addons.add('acme/inspector/tool', {
    type: types.TOOLEXTRA,
    title: 'Copy the story id',
    render: () => CopyIdTool(),
  });
  addons.add('acme/inspector/page', {
    type: types.experimental_PAGE,
    url: '/inspector',
    title: 'Inspector',
    render: () => h('main', { style: 'padding: 24px' }, h('h1', null, 'Inspector')),
  });
});
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['./addons/inspector'] });
```

**不支持**：`types.TAB`（每个故事的画布旁的标签页）。请使用 `experimental_PAGE`。

<!-- translated from: 3e52327518b6 -->
