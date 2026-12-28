# 图钉备注（Pin notes）

_0.1.0-alpha.5 之后新增（[更新内容](../../whats-new.md)）。_

pin-notes 插件用于查看设计：指向故事中的元素，写下需要更改的内容，然后将所有备注复制为 Markdown，交给 pull request、issue 或 AI 代理。

![画布中卡片上的编号图钉，以及备注面板：备注、所在的元素和“复制为 Markdown”按钮](../../../images/zh/pin-notes.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/pin-notes'] });
```

**与 Storybook 的区别**：Storybook 没有这样的插件。以前的 `@storybook/addon-notes` 显示的是写在故事文件中的文字；这种用途请使用[文档页](../../writing-docs/index.md)。

## 编写备注 {#writing-a-note}

1. 按下工具栏中的**添加备注**按钮（快捷键 `N`）。
2. 点击一个元素。使用键盘时，用 `Tab` 移动到该元素并按 `Enter`。按 `Escape` 取消。故事不会收到这次点击。
3. 在**备注**面板中写下内容，然后按**添加**或 `Ctrl`/`⌘` + `Enter`。

该元素上会出现带有备注编号的图钉。面板列出所有故事的备注，当前故事的排在最前。点击其他故事的名称即可打开该故事。

## 交付备注 {#handing-the-notes-on}

**复制为 Markdown** 会复制所有故事的备注。每条都会说明它针对哪个元素、当时画布的大小，并附上带有当时 args 和 globals 的故事链接：

```md
### Button / Primary

`src/Button.stories.tsx`

1. The text is hard to read. Use the darker blue.
   - Element: `button.acme-btn` “Save”, `#storybook-root > button`
   - Canvas: 375×667, [Open the story](https://example.com/?path=/story/button--primary&globals=theme:dark)
```

链接使用你正在查看的目录的地址。如果希望其他人也能打开，请在他们能访问的目录中编写备注，而不是在 `localhost` 上。

## 限制 {#limits}

- 备注按目录的地址保存在你的浏览器中。在你交付之前，其他人看不到。备注没有回复功能，请在粘贴的地方讨论。
- 图钉按元素在故事中的位置查找元素：如果有唯一的 `id` 或 `data-testid` 就使用它，否则使用元素的排列顺序。标记更改后，图钉可能会落在其他元素上。找不到元素时，图钉会隐藏。
- 只能指向当前故事中的元素，不能指向文档页，也不能指向[比较](../../sharing/compare.md)中的另一个版本。

<!-- translated from: 772deff1aa55 -->
