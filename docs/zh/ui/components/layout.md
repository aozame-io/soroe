# 布局（Layout）

_在 0.0.3 之后添加（[新内容](../../whats-new.md)）。_

## 横向和纵向排列 {#beside-and-below}

`Stack` 把内容纵向排列，加上 `row` 则横向排列。组件自身都没有外边距，所以间距始终由这里决定。

```tsx file=src/PageHead.tsx live
import { Button, Heading, Muted, Stack } from '@soroe/ui/react';

export default function PageHead() {
  return (
    <Stack row align="between">
      <Stack gap="s">
        <Heading level={1}>Orders</Heading>
        <Muted>24 since Monday</Muted>
      </Stack>
      <Button tone="primary">New order</Button>
    </Stack>
  );
}
```

空间不足时，横向排列会换到下一行，所以在手机上也能正常使用。

<!-- props: Stack -->

## 分列 {#columns}

`Grid` 会放下尽可能多的列。`Card` 是把相关内容框在一起的盒子。

```tsx file=src/Products.tsx live
import { Card, Grid, Heading, Stack } from '@soroe/ui/react';

const PRODUCTS = [
  { name: 'House blend', price: '$12' },
  { name: 'Dark roast', price: '$14' },
  { name: 'Decaf', price: '$13' },
];

export default function Products() {
  return (
    <Grid column="s">
      {PRODUCTS.map(({ name, price }) => (
        <Card key={name}>
          <Stack gap="s">
            <Heading level={3}>{name}</Heading>
            {price}
          </Stack>
        </Card>
      ))}
    </Grid>
  );
}
```

<!-- props: Grid Card -->

## 标题和线条 {#headings-and-lines}

`Heading` 的大小由 `level` 决定。请根据它在页面中的位置选择级别，而不是想要的大小。每个页面一个 `level={1}`，并且不要跳级。

`Separator` 是两部分之间的线。很多时候留白或标题效果更好。

<!-- props: Heading -->

## 辅助文字 {#supporting-text}

`Muted` 用于补充旁边文字的文字。`VisuallyHidden` 只由屏幕阅读器朗读，不会显示。当眼睛可以从位置或图片看出意思时，用它来写成文字。

<!-- props: VisuallyHidden -->

## 图标 {#icons}

```tsx file=src/Icons.tsx live
import { Icon, Stack } from '@soroe/ui/react';

const heart = {
  svg: '<path d="M8 13.5 2.7 8.3a3.2 3.2 0 0 1 4.5-4.5l.8.8.8-.8a3.2 3.2 0 0 1 4.5 4.5Z"/>',
};

export default function Icons() {
  return (
    <Stack row>
      <Icon name="search" />
      <Icon name="cog" size="l" />
      <Icon name={heart} />
    </Stack>
  );
}
```

- 图标的颜色与周围文字相同，对屏幕阅读器没有名称。名称来自旁边的文字，或 `IconButton` 的 `label`
- 要使用自己的图标，请传入 `{ svg }`：16×16 的 `<svg>` 内部的内容，用线条绘制。它会原样进入页面，所以绝不要放入来自用户的内容
- 所有内置图标都在 [Soroe UI 目录](https://aozame-io.github.io/soroe/demo/ui/)中。它们是为 Soroe 的界面绘制的，所以常见图标请使用 [`@soroe/icons`](../icons.md)

<!-- props: Icon -->

<!-- translated from: cd7de718bddf -->
