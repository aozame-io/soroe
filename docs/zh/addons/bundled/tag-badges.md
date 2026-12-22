# 标签徽章

tag-badges 插件以徽章形式显示[标签](../../writing-stories/tags.md)：在侧边栏中显示在条目旁边，在工具栏中显示所打开的故事或文档页的标签。它读取的配置与
社区插件 `storybook-addon-tag-badges` 相同。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/tag-badges'] });
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

function Button({ label }: { label: string }) {
  return <button type="button">{label}</button>;
}

const meta = {
  component: Button,
  args: { label: 'Button' },
  tags: ['version:1.2.0', 'new'],
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Legacy: Story = { tags: ['deprecated'] };
```

## 默认徽章 {#default-badges}

| 标签                                  | 徽章                                         |
| ------------------------------------- | -------------------------------------------- |
| `new`                                 | New                                          |
| `alpha`、`beta`、`rc`、`experimental` | Alpha、Beta、Release candidate、Experimental |
| `deprecated`                          | Deprecated                                   |
| `outdated`                            | Outdated                                     |
| `danger`                              | Danger                                       |
| `code-only`                           | Code Only                                    |
| `version:*`、`v:*`                    | 版本（1.0 以下为青绿色）                     |

组件或分组所拥有的标签，是其所有故事、文档页和测试共有的标签。侧边栏为每个条目显示一个徽章，即配置顺序中的第一个。故事、文档页或测试不会重复其组件
已经显示的徽章；组件和分组则始终显示自己的徽章。工具栏会显示所打开条目的全部徽章。

## 自定义徽章 {#custom-badges}

在 `.soroe/manager.ts` 中设置 `tagBadges`。请把自己的条目放在默认条目之前：每个标签使用第一个与之匹配的条目。

```ts file=.soroe/manager.ts
import {
  defaultConfig,
  type TagBadgeParameters,
} from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  tagBadges: [
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: getTagSuffix(tag) ?? 'unknown',
        style: getTagSuffix(tag) === 'done' ? 'green' : 'orange',
        tooltip: { title: 'Design status', desc: 'Where the design stands' },
      }),
      display: { sidebar: [{ type: 'component', skipInherited: false }], toolbar: true },
    },
    ...defaultConfig,
  ] satisfies TagBadgeParameters,
  tagBadgesOptions: { compactSidebar: true },
});
```

- `tags`：字符串（完全匹配）、`RegExp`，或用 `{ prefix }` / `{ suffix }` 匹配第一个 `:` 之前或之后的部分。`prefix` / `suffix` 中的字符串必须与整个部分
  一致。
- `badge`：`{ text, shortText?, style?, tooltip? }`，或接收 `{ tag, entry, context, getTagParts, getTagPrefix, getTagSuffix }` 并返回该对象的函数。
  `style` 是预设名（`grey`、`green`、`turquoise`、`blue`、`purple`、`pink`、`red`、`orange`、`yellow`），或驼峰命名的 CSS 属性；`borderColor` 会绘制内侧的
  边框。
- `display`：徽章在哪里显示，以及对哪些条目类型（`group`、`component`、`docs`、`story`、`test`）显示。`sidebar` 接受 `true`、`false` 或
  `{ type, skipInherited }`；`toolbar` 和 `mdx` 接受 `true`、`false` 或类型。
- `tagBadgesOptions.compactSidebar`：侧边栏徽章变为 40 px 宽、显示 `shortText` 的小标签，完整文本显示在工具提示中。
- `tagBadgesOptions.legacyTagIntersection`（默认 `true`）：组件或分组显示其下所有内容（包括文档页和测试）共有的标签。设为 `false`
  时，显示 Storybook 11 赋予它的标签，即其故事共有的标签。

侧边栏徽章由侧边栏选项 `renderLabel` 和 `renderAriaLabel` 生成；如果你的管理器文件没有设置自己的 `renderLabel`，插件会设置它们。要在自己的
`renderLabel` 中保留徽章，请在其中调用 `manager-helpers` 的 `renderLabel` / `renderAriaLabel`。

## 工具提示 {#tooltips}

_0.0.2 之后新增（[更新内容](../../whats-new.md)）。_

带有 `tooltip` 的徽章在工具栏和 MDX 页面中是一个按钮。字符串会在徽章被悬停或获得焦点时显示。对象则在点击时打开，包含 `title`、`desc` 和 `links`，其中
`links` 是 `{ title, href?, onClick? }` 的列表。侧边栏徽章没有工具提示。

```ts nocheck
tooltip: {
  title: 'Design status',
  desc: 'Where the design stands',
  links: [{ title: 'Open the board', href: 'https://example.com/board' }],
}
```

## 在 MDX 页面中 {#in-mdx-pages}

_0.0.2 之后新增（[更新内容](../../whats-new.md)）。_

`MDXBadges` 显示故事文件或某个故事的标签徽章，`CustomBadge` 显示你自己的徽章：

```mdx file=src/components/Button.mdx
import { Meta } from '@soroe/soroe/blocks';
import { CustomBadge, MDXBadges } from '@soroe/soroe/addons/tag-badges/manager-helpers';
import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

# Button <MDXBadges of={ButtonStories} />

## Legacy <MDXBadges of={ButtonStories.Legacy} />

<CustomBadge text="Draft" style="turquoise" />
```

没有 `of` 时，`MDXBadges` 使用页面所关联的文件。`display` 的 `mdx` 条件接受 `component`（故事文件）和 `story`。徽章来自持有配置的目录界面，因此单独打开的
页面（`iframe.html`）不会显示徽章，只有 `onClick` 的链接也会被省略。

<!-- translated from: 45a2d303c852 -->
