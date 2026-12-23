# 导航（Navigation）

所有链接都是真正的 `<a href>` 元素，所以可以在新标签页中打开，也能与任何路由库配合。把路由库中切换页面的函数传给 `UiProvider`，所有链接就都不会重新加载页面：

```tsx nocheck
<UiProvider navigate={router.push}>
```

指向其他网站、在新标签页中打开或带有 `rel="external"` 的链接仍由浏览器处理。Next.js 中的写法见[安装](../install.md#nextjs-and-server-components)。

## 链接 {#links}

```tsx file=src/Links.tsx live
import { Link, Stack } from '@soroe/ui/react';

export default function Links() {
  return (
    <Stack>
      <p>
        Read the <Link href="#terms">terms</Link> before you order.
      </p>
      <Link href="https://aozame-io.github.io/soroe/" target="_blank">
        Soroe (new tab)
      </Link>
    </Stack>
  );
}
```

<!-- props: Link -->

## 应用的页面 {#the-pages-of-an-app}

`NavList` 显示各个页面，页面之下还可以有页面。请用 `current` 标记当前打开的页面。

```tsx file=src/MainMenu.tsx live
import { FileTextIcon, SettingsIcon } from '@soroe/icons/react';
import { NavList } from '@soroe/ui/react';

export default function MainMenu() {
  return (
    <NavList
      label="Main menu"
      items={[
        { title: 'Orders', href: '#orders', icon: <FileTextIcon />, current: true },
        {
          title: 'Settings',
          href: '#settings',
          icon: <SettingsIcon />,
          items: [
            { title: 'Shop', href: '#settings-shop' },
            { title: 'Members', href: '#settings-members' },
          ],
        },
      ]}
    />
  );
}
```

如果内容之前有菜单，请在页面最前面放 `<SkipLink to="content">Skip to content</SkipLink>`，并在 `<main>` 上写 `id="content"`。它只在使用键盘时可见。

位置较窄时，加上 `compact` 就只显示图标。标题仍是图标的名称和提示，下一级的页面不显示。在会收起页面列表的
[`AppLayout`](./layout.md#a-side-panel-at-the-end) 中，它会自动变成这种形式。

<!-- props: NavList NavItem SkipLink -->

## 当前位置 {#where-the-page-is}

```tsx file=src/Crumbs.tsx live
import { Breadcrumbs } from '@soroe/ui/react';

export default function Crumbs() {
  return (
    <Breadcrumbs
      label="Breadcrumbs"
      items={[
        { title: 'Shop', href: '#shop' },
        { title: 'Orders', href: '#orders' },
        { title: 'Order 1042' },
      ]}
    />
  );
}
```

层级多于 `max` 时，中间的层级会折叠成一个列出它们的按钮：`max={3}` 会显示最上层、按钮和最后两级。

<!-- props: Breadcrumbs -->

## 长列表的分页 {#pages-of-a-long-list}

`href` 生成每一页的地址，所以链接在 JavaScript 加载之前就能使用。传入 `onChange` 后，由应用自己切换页面。

```tsx file=src/Pages.tsx live
import { Pagination } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pages() {
  const [page, setPage] = useState(4);
  return (
    <Pagination
      label="Pages"
      page={page}
      count={12}
      href={(to) => `?page=${to}`}
      onChange={setPage}
    />
  );
}
```

Next.js 的服务器组件不能传递函数，请写成 `href="?page={page}"`。

<!-- props: Pagination -->

## 步骤 {#steps}

```tsx file=src/Checkout.tsx live
import { Steps } from '@soroe/ui/react';

export default function Checkout() {
  return (
    <Steps
      label="Checkout"
      current="pay"
      items={[
        { id: 'address', title: 'Address' },
        { id: 'pay', title: 'Payment' },
        { id: 'check', title: 'Check' },
      ]}
    />
  );
}
```

<!-- props: Steps -->

## 同一页面的不同视图 {#views-of-one-page}

`Tabs` 的 `id` 与 `TabPanel` 的 `tabs` 相同，这样视图就与它的标签关联起来：

```tsx file=src/OrderTabs.tsx live
import { Stack, TabPanel, Tabs } from '@soroe/ui/react';
import { useState } from 'react';

const VIEWS = [
  { id: 'items', title: 'Items' },
  { id: 'history', title: 'History' },
] as const;

export default function OrderTabs() {
  const [view, setView] = useState<'items' | 'history'>('items');
  return (
    <Stack>
      <Tabs id="order" label="Order" items={VIEWS} selected={view} onSelect={setView} />
      <TabPanel tabs="order" selected={view}>
        {view === 'items' ? 'Two coffees and a cake' : 'Ordered on December 22'}
      </TabPanel>
    </Stack>
  );
}
```

如果每个视图都应该有自己的地址，那它们就是页面，请使用 `NavList`。

带有 `disabled: true` 的项目仍在这一行中，但不能选择，方向键会跳过它。

<!-- props: Tabs TabPanel -->

## 展开和收起 {#open-and-close}

`Disclosure` 隐藏只有部分读者需要的细节。`Accordion` 把几个放在一起。使用相同的 `name` 时，浏览器只让其中一个保持打开。两者都不需要 JavaScript。

```tsx file=src/Questions.tsx live
import { Accordion, Disclosure } from '@soroe/ui/react';

export default function Questions() {
  return (
    <Accordion>
      <Disclosure title="When will it arrive?" name="questions" open>
        In 2 to 3 days.
      </Disclosure>
      <Disclosure title="Can I send it back?" name="questions">
        Yes, within 30 days.
      </Disclosure>
    </Accordion>
  );
}
```

<!-- props: Disclosure -->

<!-- translated from: 0628d0f70fca -->
