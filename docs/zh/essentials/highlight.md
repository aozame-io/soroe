# Highlight

Highlight 在渲染后的故事中的元素周围绘制边框。“无障碍”面板用它显示存在问题的元素，插件也可以用它指出任何元素。它的事件 API 与 Storybook 的
`storybook/highlight` 相同，由 `@soroe/soroe/highlight` 导出。

```ts file=src/highlightButtons.ts
import { HIGHLIGHT, REMOVE_HIGHLIGHT, SCROLL_INTO_VIEW } from '@soroe/soroe/highlight';
import { addons } from '@soroe/soroe/preview-api';

const channel = addons.getChannel();

export function showButtons(): void {
  channel.emit(HIGHLIGHT, {
    id: 'my-addon/buttons',
    selectors: ['button'],
    styles: { outline: '2px solid orange' },
  });
  channel.emit(SCROLL_INTO_VIEW, 'button');
}

export function hideButtons(): void {
  channel.emit(REMOVE_HIGHLIGHT, 'my-addon/buttons');
}
```

| 事件                   | 传递的数据                                                                             |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `HIGHLIGHT`            | `{ id, selectors, styles?, hoverStyles?, focusStyles?, keyframes?, priority?, menu? }` |
| `REMOVE_HIGHLIGHT`     | 要移除的 `id`                                                                          |
| `RESET_HIGHLIGHT`      | 无：移除所有高亮                                                                       |
| `SCROLL_INTO_VIEW`     | 选择器                                                                                 |
| `HIGHLIGHT_MENU_CLICK` | 选择 `clickable` 的菜单项时发回                                                        |

`menu` 会在点击带边框的元素时显示一个弹出框，其中包含你自己的菜单项。高亮绘制在顶层（top layer），位于对话框和弹出框之上，选择其他故事时会移除。

使用键盘时，按 Tab 移到带有菜单的高亮元素，按 Enter 或空格键打开菜单，按 Escape 关闭。

用 `parameters.highlight.disable` 对部分故事关闭，或用 `features: { highlight: false }` 全部关闭。

<!-- translated from: 3a25703c44a5 -->
