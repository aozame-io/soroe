# 图标

`@soroe/icons` 提供应用中常用的图标，每个图标是一个组件。应用只包含所导入的图标，每个约 0.1 KB，没有依赖、样式或设置。不使用 Soroe UI 的应用也可以使用。

```sh
bun add @soroe/icons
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

## 大小、颜色和线条 {#size-color-and-line}

不做任何设置时，图标会跟随周围的文字。要一次更改多个图标，请在外层元素（例如你的主题）上使用 CSS。只更改一个时，请使用它的属性：

| 属性          | 省略时                     | 更改元素内的所有图标  |
| ------------- | -------------------------- | --------------------- |
| `size`        | 与文字一样大（`1em`）      | `font-size`           |
| `color`       | 文字的颜色                 | `color`               |
| `strokeWidth` | 1.3（以 16×16 的网格为准） | `--soroe-icon-stroke` |

```tsx file=src/Ratings.tsx live
import { HeartIcon, StarIcon } from '@soroe/icons/react';

export default function Ratings() {
  return (
    <p style={{ fontSize: 24, color: 'teal' }}>
      <StarIcon /> <StarIcon fill="currentColor" /> <StarIcon size={40} strokeWidth={0.8} />{' '}
      <HeartIcon label="Favorite" color="crimson" />
    </p>
  );
}
```

让整个应用的线条更粗：

```css
:root {
  --soroe-icon-stroke: 1.5;
}
```

深色模式和其他主题不需要额外设置：图标随文字一起变化，不会重新渲染。传入的其他内容（`className`、`style`、`id` 等）都会加到 `<svg>` 上。

要填充闭合的形状（例如选中的星形），请传入 `fill="currentColor"` 或 `tone={1}`。在从右向左阅读的语言中，箭头不会自动翻转，请在 CSS 中配合 `:dir(rtl)` 使用 `scale: -1 1`。

## 样式 {#styles}

每个图标都有线条、实心、双色调和锐角四种样式。双色调、锐角和线条粗细只是加在同一个图标上的 CSS，所以主题可以改变整个应用，也不会多出图形。实心图标是为填充而重新绘制的，所以要换一个导入。

| 样式   | 只改一个图标                                                 | 更改元素内的所有图标                                     |
| ------ | ------------------------------------------------------------ | -------------------------------------------------------- |
| 线条   | 保持原样                                                     |                                                          |
| 双色调 | `tone={0.2}`                                                 | `--soroe-icon-tone: 0.2`                                 |
| 锐角   |                                                              | `--soroe-icon-cap: square` 和 `--soroe-icon-join: miter` |
| 细或粗 | `strokeWidth`                                                | `--soroe-icon-stroke`                                    |
| 实心   | `StarSolidIcon`，或 `@soroe/icons/react/solid` 的 `StarIcon` | 导入                                                     |

```tsx file=src/Styles.tsx live
import { BellIcon, BellSolidIcon, StarIcon, StarSolidIcon } from '@soroe/icons/react';

export default function Styles() {
  return (
    <p style={{ fontSize: 24 }}>
      <BellIcon /> <BellIcon tone={0.2} /> <BellSolidIcon /> <StarIcon /> <StarIcon tone={0.2} />{' '}
      <StarSolidIcon />
    </p>
  );
}
```

样式可以组合。下面的写法让页面某一部分的图标变成双色调加锐角：

```css
.brand {
  --soroe-icon-tone: 0.2;
  --soroe-icon-cap: square;
  --soroe-icon-join: miter;
}
```

- **双色调**会给图标的闭合形状淡淡地填色，浓度从 0（不填）到 1（填满）。像箭头这样只有线条的图标保持不变
- **实心**图标的名字相同，只是多了 `Solid`。全部使用实心图标的应用，从 `@soroe/icons/react/solid` 按原来的名字导入即可，其他都不用改。图标内部的细节会变成镂空，只有线条的图标线条会更粗：1.6，可以用 `--soroe-icon-solid-stroke` 更改
- **应用只会包含它导入的内容**，每种样式都一样：实心图标不会带上线条图标，其他样式用的是同一个图形

## 无障碍 {#accessibility}

- **文字旁边的图标**不需要任何设置。文字已经说明了意思，所以屏幕阅读器会跳过它
- **只有图标的按钮**，名称写在按钮上，而不是图标上：`<IconButton icon={<TrashIcon />} label="Delete" />`，自己的 `<button>` 则使用 `aria-label`
- **单独表达意思的图标**（例如表示收藏的星形）需要 `label`。请写含义而不是外观：写“收藏”，而不是“星形”
- **颜色**：需要让人看懂的图标，与背景的对比度至少为 3:1（WCAG 1.4.11）。不要只用颜色表达意思
- **细线**不容易看清。在 16px 时，`strokeWidth` 小于 1 的线条比一个像素还细，请只用于大图标
- **高对比度**：当系统替换颜色时，无论 `color` 是什么，图标都会使用文字的颜色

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

<!-- translated from: a65f063e3ccc -->
