# 组件命名与层级

侧边栏是由故事标题构成的树。标题是用斜杠分隔的路径：`Design System/Forms/TextField` 会把 TextField 组件放在 Design System 区域的 Forms
分组中。

## 显式标题 {#explicit-titles}

在 meta 上设置 `title`：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Design System/Actions/Button',
  component: Button,
  args: { label: 'Button' },
} satisfies Meta<typeof Button>;

export default meta;
export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

标题必须是字符串字面量，因为建立索引时不会运行故事文件。

## 自动标题 {#automatic-titles}

没有 `title` 时，会像 Storybook 一样使用文件路径：即相对于所匹配的 `stories` 条目的文件夹的路径（对于 `'src/**/*.stories.tsx'` 这样的
glob，是第一个通配符之前的部分，这里为 `src/`），去掉 `.stories.*` 后缀，并保留各部分的大小写。与所在文件夹同名的文件，或名为 `index` 的
文件，使用文件夹的名称：

```text
src/components/Card.stories.tsx          → components/Card
src/components/Card/Card.stories.tsx     → components/Card
src/components/Button/index.stories.tsx  → components/Button
```

侧边栏按原样显示各部分（`components`，而不是 `Components`）；需要其他写法时请设置 `title`。要给某个文件夹的标题加上共同的前缀，可以像
Storybook 一样，用对象形式书写 `stories` 条目：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: [
    { directory: 'src/components', files: '**/*.stories.tsx', titlePrefix: 'Design System' },
  ],
});
```

这样 `src/components/Button.stories.tsx` 的标题就是 `Design System/Button`。写在文件中的标题也会加上前缀（`title: 'Button'` 变为
`Design System/Button`），MDX 页面的 `<Meta title>` 同样如此。`files` 默认为 `'**/*.@(mdx|stories.@(js|jsx|mjs|ts|tsx))'`。标题由第一个匹配该
文件的条目决定。

## 故事名称 {#story-names}

故事名称来自导出名，按单词拆分：`Primary` 为“Primary”，`WithLongLabel` 为“With Long Label”。可以用 `name` 另行指定：

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserList } from './UserList';

const meta = { component: UserList } satisfies Meta<typeof UserList>;
export default meta;

export const Empty: StoryObj<typeof meta> = {
  name: 'No users yet',
  args: { users: [] },
};
```

## id 与 URL {#ids-and-urls}

每个故事都有一个 id，由标题和导出名转为小写并用短横线连接而成：`design-system-actions-button--primary`。侧边栏链接和 `?path=/story/<id>`
形式的 URL 都使用它。用 `name` 改名不会改变 id，但修改导出名或标题会改变。移动组件时如果要保持 URL 不变，请在 meta 上设置 `id`。

id 的规则与 Storybook 一致，包括非 ASCII 导出名的处理，因此现有链接仍然有效。

## 根、分组与顺序 {#roots-groups-and-order}

标题的第一段是**根**。根可以显示为区域标题，也可以显示为普通文件夹（`sidebar.showRoots`），侧边栏的顺序可以用 `storySort` 设置。两者都在
[侧边栏与 URL](../configure/sidebar-and-urls.md)中说明。

与 Storybook 一样，只有一个文档页的组件，以及只有一个与组件同名的故事的组件（`Components/Button` 中的 `Button`），在侧边栏中不单独占一层，
而是直接显示为该页面或故事。

<!-- translated from: ec355be5b47f -->
