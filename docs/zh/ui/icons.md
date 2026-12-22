# 图标

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

`@soroe/icons` 提供应用中常用的图标，每个图标是一个组件。应用只包含所导入的图标，每个约 0.1 KB，没有依赖、样式或设置。不使用 Soroe UI 的应用也可以使用。

```sh
bun add @soroe/icons@alpha
```

```tsx file=src/Signature.tsx live
import { CheckIcon, HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Signature() {
  return (
    <>
      <p>
        <CheckIcon /> Saved
      </p>
      <p style={{ fontSize: 24, color: 'crimson' }}>
        <HeartIcon /> With love
      </p>
      <p>
        <StarIcon label="Favorite" size={32} strokeWidth={1} />
      </p>
    </>
  );
}
```

Preact 请从 `@soroe/icons/preact` 导入，hono/jsx 请从 `@soroe/icons/hono` 导入。React 的服务器组件也可以绘制图标，这时不会向浏览器发送图标的 JavaScript。

- 图标的大小和颜色与周围文字相同。只有在不合适的地方才需要传入 `size`（像素或 CSS 长度）
- 屏幕阅读器会跳过图标，因为旁边的文字已经说明了意思。没有文字时，请给图标加上 `label`，或使用自带 `label` 的 [`IconButton`](./components/buttons.md)
- `strokeWidth` 是线条的粗细，省略时为 1.3。传入的其他内容（`className`、`style`、`id` 等）都会加到 `<svg>` 上

## 在 Soroe UI 中使用 {#in-soroe-ui}

名为 `icon` 的属性接受元素。大小由组件决定，所以不要写 `size`。

```tsx file=src/InUi.tsx live
import { SaveIcon, SearchIcon, SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, NavList, Stack } from '@soroe/ui/react';

export default function InUi() {
  return (
    <Stack>
      <Stack row>
        <Button>
          <SaveIcon /> Save
        </Button>
        <IconButton icon={<SettingsIcon />} label="Settings" />
      </Stack>
      <NavList label="Pages" items={[{ title: 'Search', href: '#search', icon: <SearchIcon /> }]} />
    </Stack>
  );
}
```

其他图标集的图标也可以用同样的方式传入（`icon={<Star />}`），大小相同。

## 所有图标 {#all-icons}

按下图标即可复制导入它的那一行代码。

<div class="soroe-github-only">

列表显示在[网站](https://aozame-io.github.io/soroe/zh/ui/icons)上，在 GitHub 上查看本文件时不会显示。

</div>

<IconList />

每个图标的类型都是 `Icon`，可用于自己的列表或属性：

```tsx file=src/Links.tsx live
import { HomeIcon, MailIcon, SettingsIcon, type Icon } from '@soroe/icons/react';

const LINKS: { text: string; icon: Icon }[] = [
  { text: 'Home', icon: HomeIcon },
  { text: 'Messages', icon: MailIcon },
  { text: 'Settings', icon: SettingsIcon },
];

export default function Links() {
  return LINKS.map(({ text, icon: Picture }) => (
    <p key={text}>
      <Picture /> {text}
    </p>
  ));
}
```

<!-- translated from: 39c5d6e7f9ed -->
