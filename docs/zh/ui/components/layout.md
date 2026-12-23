# 布局（Layout）

## 应用的框架 {#the-page-around-an-app}

`AppLayout` 包住整个应用，在 `UiProvider` 内放一个即可。它带来背景、文字、顶部栏和侧边的页面列表，所以不写任何 CSS 就能开始一个应用。

```tsx file=src/Shop.tsx live=420
import { AppLayout, Button, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '#orders', current: true },
  { title: 'Products', href: '#products' },
  { title: 'Settings', href: '#settings' },
];

export default function Shop() {
  return (
    <AppLayout
      title="Coffee shop"
      actions={<Button size="s">Sign out</Button>}
      nav={<NavList label="Pages" items={PAGES} />}
    >
      <Stack>
        <Heading level={1}>Orders</Heading>
        <p>Nothing to send today.</p>
      </Stack>
    </AppLayout>
  );
}
```

- 在窄窗口中，页面列表会收进菜单按钮。点击其中的链接后菜单会关闭
- 你的内容位于 `<main>` 中。第一次按 Tab 键时，会出现跳到那里的链接
- `width="s"` 和 `center` 可以把一个小东西放在中间，例如登录表单。不写 `title`、`actions` 和 `nav` 时，不会出现顶部栏

<!-- props: AppLayout -->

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

图标在单独的包 `@soroe/icons` 中。列表以及在组件中的用法请看[图标](../icons.md)。

<!-- translated from: 5299c495046f -->
