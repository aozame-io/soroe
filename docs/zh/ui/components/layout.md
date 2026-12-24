# 布局（Layout）

## 应用的框架 {#the-page-around-an-app}

`AppLayout` 包住整个应用，在 `UiProvider` 内放一个即可。它带来背景、文字、顶部栏和侧边的页面列表，所以不写任何 CSS 就能开始一个应用。

```tsx file=src/Shop.tsx live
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
- 面向手机，可以把放在底部的主要页面栏传给 `tabs`，把回到上一级的链接传给 `back`，见[手机和平板](../phones.md#the-main-pages-at-the-bottom)

### 末端一侧的侧边栏 {#a-side-panel-at-the-end}

`aside` 会放在内容旁边、窗口的末端一侧（从左到右书写的语言中是右侧）：所选行的详情、设置、页面的标题列表、聊天等。`asideLabel` 是它的名称，
供它的按钮和屏幕阅读器使用。

```tsx file=src/Orders.tsx live
import { AppLayout, Button, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '#orders', current: true },
  { title: 'Products', href: '#products' },
];

export default function Orders() {
  return (
    <AppLayout
      title="Coffee shop"
      nav={<NavList label="Pages" items={PAGES} />}
      aside={
        <Stack>
          <Heading level={2}>Order 1042</Heading>
          <p>Two bags of the house blend.</p>
          <Button>Print the label</Button>
        </Stack>
      }
      asideLabel="Details"
      asideResizable
    >
      <Heading level={1}>Orders</Heading>
    </AppLayout>
  );
}
```

- 顶部栏末端的按钮可以关闭和重新打开侧边栏。关闭期间，空出的位置归内容使用
- 加上 `asideResizable` 后，可以拖动侧边栏的边缘，在 240px 到 640px 之间改变宽度。用键盘时：按 Tab 移到边缘，再按方向键、Home 或 End
- 在窄窗口中，侧边栏放进由同一个按钮打开的 `Drawer`
- 要由应用来打开（例如点击某一行时），请自己保存 `asideOpen`，并在 `onAsideOpenChange` 中修改。在窄窗口中，同一个值会打开 `Drawer`。宽度也可以用 `asideWidth` 和 `onAsideWidthChange` 同样地保存，以便下次访问时使用
- 加上 `navCollapsible` 后，菜单按钮在宽窗口中也会出现。按下它会隐藏页面列表，再按一次则恢复。用 `navCollapsible="rail"` 时，它不隐藏页面列表，而是把它收成一列图标：请给 `NavList` 的每一项加上 `icon`，标题会成为图标的名称和提示
- 加上 `navResizable` 后，页面列表的边缘也可以同样地拖动，在 180px 到 480px 之间改变宽度；用 `navWidth` 和 `onNavWidthChange` 保存宽度
- 在宽窗口中关闭和打开需要浏览器里的 JavaScript。只用 hono 在服务器上渲染时，请在服务器上决定 `asideOpen`，例如根据网址决定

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

## 用可拖动的线分开 {#two-parts-with-a-line-to-drag}

`Splitter` 在两个部分之间放一条线，用户拖动它可以让其中一部分更宽：例如列表和其中选中的内容，编辑器和预览。`value` 是第一部分所占的百分比，由应用保存。

```tsx file=src/Mailbox.tsx live
import { Splitter } from '@soroe/ui/react';
import { useState } from 'react';

export default function Mailbox() {
  const [share, setShare] = useState(35);
  return (
    <Splitter
      label="Messages"
      value={share}
      onChange={setShare}
      min={20}
      max={60}
      style={{ height: '200px' }}
      first={<p>The list of messages</p>}
      second={<p>The message that is chosen</p>}
    />
  );
}
```

这条线可以获得焦点：方向键移动它，Home 和 End 分别移到 `min` 和 `max`。`label` 用它调整的那部分来命名。加上 `vertical` 后两个部分上下排列，这时需要给它一个高度。窄屏幕上放不下两个部分，请改为一次只显示一个。

<!-- props: Splitter -->

## 卡片的各部分 {#the-parts-of-a-card}

`title`、`actions`、`footer` 把 `Card` 常见的部分放在固定的位置。加上 `level` 后，标题成为标题元素。

```tsx file=src/Members.tsx live
import { Badge, Button, Card } from '@soroe/ui/react';

export default function Members() {
  return (
    <Card
      title="Members"
      level={2}
      actions={
        <>
          <Badge>3</Badge>
          <Button size="s">Invite…</Button>
        </>
      }
      footer="Changed 2 days ago"
    >
      Everyone here can edit this project.
    </Card>
  );
}
```

<!-- props: Card -->

## 保持形状的盒子 {#a-box-that-keeps-its-shape}

`AspectRatio` 在任何宽度下都保持图片、视频或地图的形状，内容加载出来时页面不会跳动。里面的内容会填满盒子，超出的部分被裁掉。

```tsx file=src/Cover.tsx live
import { AspectRatio } from '@soroe/ui/react';

export default function Cover() {
  return (
    <div style={{ maxWidth: 320 }}>
      <AspectRatio ratio={16 / 9}>
        <svg viewBox="0 0 40 40" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Hills">
          <rect width="40" height="40" fill="#bcd7f5" />
          <path d="M0 30 Q10 16 20 28 T40 24 V40 H0Z" fill="#3f8f6b" />
        </svg>
      </AspectRatio>
    </div>
  );
}
```

<!-- props: AspectRatio -->

## 标题和线条 {#headings-and-lines}

`Heading` 的大小由 `level` 决定。请根据它在页面中的位置选择级别，而不是想要的大小。每个页面一个 `level={1}`，并且不要跳级。

`Separator` 是两部分之间的线。很多时候留白或标题效果更好。在其中放入文字
（`<Separator>or</Separator>`），它就成了做同一件事的两种方式之间的分隔。

<!-- props: Heading -->

## 辅助文字 {#supporting-text}

`Muted` 用于补充旁边文字的文字。`VisuallyHidden` 只由屏幕阅读器朗读，不会显示。当眼睛可以从位置或图片看出意思时，用它来写成文字。

<!-- props: VisuallyHidden -->

## 图标 {#icons}

图标在单独的包 `@soroe/icons` 中。列表以及在组件中的用法请看[图标](../icons.md)。

<!-- translated from: dc65634a4042 -->
