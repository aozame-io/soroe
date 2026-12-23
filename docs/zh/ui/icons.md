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

每个图标都有线条、实心、双色调和锐角四种样式。它们都只是加在同一个图标上的 CSS，所以在主题的一处就能改变整个应用的图标，也可以只让一个图标不同。

| 样式   | 更改元素内的所有图标                                     | 只改一个图标  |
| ------ | -------------------------------------------------------- | ------------- |
| 线条   | 保持原样                                                 |               |
| 实心   | `--soroe-icon-solid: 1`                                  | `solid`       |
| 双色调 | `--soroe-icon-tone: 0.2`                                 | `tone={0.2}`  |
| 锐角   | `--soroe-icon-cap: square` 和 `--soroe-icon-join: miter` |               |
| 细或粗 | `--soroe-icon-stroke`                                    | `strokeWidth` |

```tsx file=src/Styles.tsx live
import { BellIcon, StarIcon } from '@soroe/icons/react';

export default function Styles() {
  return (
    <p style={{ fontSize: 24 }}>
      <BellIcon /> <BellIcon tone={0.2} /> <BellIcon solid /> <StarIcon /> <StarIcon tone={0.2} />{' '}
      <StarIcon solid />
    </p>
  );
}
```

变量可以写在任何元素上，里面的图标都会跟随。下面的写法让应用的图标全部变成实心，只有页面的某一部分是双色调加锐角：

```css
:root {
  --soroe-icon-solid: 1;
}

.brand {
  --soroe-icon-solid: 0;
  --soroe-icon-tone: 0.2;
  --soroe-icon-cap: square;
  --soroe-icon-join: miter;
}
```

使用 Soroe UI 时，[主题](./theming.md#your-own-colors)的 `iconStyle`（`'line'`、`'solid'` 或 `'duotone'`）、`iconCorners` 和 `iconStroke` 做的是同一件事，组件内部的图标也会跟随：`<UiProvider tokens={{ iconStyle: 'solid' }}>`。

- **实心**也可以用来表示状态，比如当前所在的标签页或收藏：写 `<StarIcon solid={isFavorite} />`，或者在选中的标签页上写 `--soroe-icon-solid: 1`。图标内部的细节会变成镂空，线条会加粗 0.3，这样像箭头这种只有线条的图标，和旁边填充的图标看起来一样重。在实心主题里想让某一个图标保持线条，写 `solid={false}`
- **双色调**会给图标的闭合形状淡淡地填色，浓度从 0（不填）到 1（填满）。只有线条的图标保持不变
- **应用只会包含它导入的图标。**为实心重新绘制过的图标（198 个中的 76 个）会带上两个图形，每个大约多 0.1 kB。全部使用实心图标的应用可以不带线条的图形：从 `@soroe/icons/react/solid` 按原来的名字导入，或者按名字选 `StarSolidIcon`。这两种始终是实心，线条粗细为 1.6（`--soroe-icon-solid-stroke`）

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

<!-- translated from: 3119a903a830 -->
