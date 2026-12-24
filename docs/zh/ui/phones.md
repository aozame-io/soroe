# 手机和平板

_0.0.5 之后新增（[更新内容](../whats-new.md)）_

组件不用改就能用手指操作。本页说明组件在手机上自己会做什么，以及你的页面需要做什么。

## 组件做什么 {#what-the-components-do}

- **更容易按**：在用手指操作的设备上（`pointer: coarse`），按钮、输入框和行的高度是 36px，而不是 28px。
  接了鼠标的平板保持较小的尺寸
- **输入框不会被放大**：手机上的 Safari 在文字小于 16px 的输入框获得焦点时会放大页面，并且不会还原。
  在触屏设备上，输入框的文字是 16px
- **窄窗口**：任何组件都不会超出 320px 宽的窗口。`AppLayout` 在 760px 以下把菜单收进 `Drawer`
- **表格**：行名称的列保持可读的宽度，其他列[横向滚动](./components/data.md#tables-on-a-phone)时始终可见
- **设备的边缘**：`Drawer`、轻提示和 `AppLayout` 的横条会避开刘海和返回主屏幕的横条，
  见[下文](#the-edges-of-the-device)

## 从底部出现的面板 {#a-sheet-from-the-bottom}

`<Drawer side="bottom">` 从窗口底部出现，那里是拇指够得到的地方。高度随内容而定，太长的内容在面板里滚动。

```tsx file=src/SortSheet.tsx live=320
import { Button, Drawer, NavList } from '@soroe/ui/react';

export default function SortSheet() {
  return (
    <>
      <Button opens="sort">Sort…</Button>
      <Drawer id="sort" title="Sort the orders" side="bottom">
        <NavList
          label="Sort the orders"
          items={[
            { title: 'Newest first', href: '?sort=new', current: true },
            { title: 'Oldest first', href: '?sort=old' },
            { title: 'By total', href: '?sort=total' },
          ]}
        />
      </Drawer>
    </>
  );
}
```

- 用关闭按钮、Escape 或把手柄往下拉都可以关闭。往下拉超过高度的十分之三就会关闭，拉得再慢也一样；
  只拉一点并停住，或者往上拉，它会回到原位。快速往下一划也会关闭
- 下拉是给手指的额外操作。面板里不要放只能靠滑动完成的操作
- 面板里的输入框获得焦点时，面板会留在屏幕键盘的上方
- 在宽窗口中，它最宽 560px，位于中间。在桌面上，`Dialog` 或 `Popover` 往往更合适

## 底部的主要页面 {#the-main-pages-at-the-bottom}

手机应用把几个主要页面放在底部的栏里，那里是拇指够得到的地方。把 `BottomNav` 作为 `tabs` 传给 `AppLayout`：

```tsx file=src/PhoneShop.tsx live=420
import { BagIcon, ReceiptIcon, UserIcon } from '@soroe/icons/react';
import { AppLayout, BottomNav, Heading, NavList, Stack } from '@soroe/ui/react';

const PAGES = [
  { title: 'Orders', href: '/orders', icon: <ReceiptIcon /> },
  { title: 'Products', href: '/products', icon: <BagIcon /> },
  { title: 'Account', href: '/account', icon: <UserIcon /> },
];

export default function PhoneShop() {
  return (
    <AppLayout
      title="Order 1042"
      back={{ href: '/orders', label: 'Back to the orders' }}
      nav={<NavList label="Pages" items={PAGES} />}
      tabs={<BottomNav label="Main pages" items={PAGES} />}
    >
      <Stack>
        <Heading level={1}>Order 1042</Heading>
        <p>Two flat whites, to go.</p>
      </Stack>
    </AppLayout>
  );
}
```

- 这条栏只在窄窗口（760px 以下）显示，页面滚动时留在底部。宽窗口在侧边显示 `nav`，所以同样的页面也要放进 `nav`
- 放两到五个，每个有一个图标和一两个词。再多就放不下了：它们应该放进菜单按钮后面的 `nav`
- 它们是链接。用 `current` 标出当前显示的页面
- `back` 会在顶部栏的开头放一个链接，用于位于另一个页面之下的页面。它的 `label` 写明去哪里

<!-- props: BottomNav -->

## 行背后的操作 {#actions-behind-a-row}

手机应用把对列表中一行的操作放在这一行的背后：用手指把行推到一边就会出现。`SwipeActions` 就是这样的行：

```tsx file=src/Inbox.tsx live=260
import { ArchiveIcon, TrashIcon } from '@soroe/icons/react';
import { SwipeActions } from '@soroe/ui/react';
import { useState } from 'react';

export default function Inbox() {
  const [mails, setMails] = useState(['Invoice for May', 'Lunch on Friday?', 'Your ticket']);
  const take = (mail: string) => setMails(mails.filter((one) => one !== mail));
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
      {mails.map((mail) => (
        <li key={mail} style={{ borderBottom: '1px solid var(--soroe-border)' }}>
          <SwipeActions
            label={`Actions for ${mail}`}
            actions={[
              { label: 'Archive', icon: <ArchiveIcon />, onPress: () => take(mail) },
              { label: 'Delete', icon: <TrashIcon />, tone: 'danger', onPress: () => take(mail) },
            ]}
          >
            <div style={{ padding: 'var(--soroe-space-l) var(--soroe-space-m)' }}>{mail}</div>
          </SwipeActions>
        </li>
      ))}
    </ul>
  );
}
```

- 把行推向行首的方向会显示操作，推回去则隐藏。上下移动时页面照常滚动
- 行尾的按钮也能显示操作，按 Escape 行回到原位。所以鼠标、键盘和屏幕阅读器不需要滑动。`label` 是这个按钮的名称：
  请写明是哪一行的操作
- 一到三个操作，每个都带文字。最后一个在边上，最先够得着
- `onPress` 立刻执行。不能撤销的事，先用 [`ConfirmDialog`](./components/overlays.md#ask-before-you-delete) 询问，
  或者先执行并在 `Toast` 里提供“撤销”
- 滑到底也不会自动执行操作：只是显示它们

<!-- props: SwipeActions -->

## 自己决定高度 {#your-own-height}

[令牌](./theming.md#your-own-colors)的 `controlHeight` 在所有设备上都是同一个高度。只想改触屏设备的高度时，
在 CSS 里设置变量：

```css
@media (pointer: coarse) {
  :root {
    --soroe-control-s: 40px;
    --soroe-control-m: 44px;
    --soroe-control-l: 48px;
    --soroe-control-xl: 56px;
  }
}
```

## 设备的边缘 {#the-edges-of-the-device}

手机会用刘海、圆角和返回主屏幕的横条遮住页面的一部分。只有视口这样写时，页面才能画到那里：

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

这样写之后，组件不会把要读或要按的内容放在这些地方。你自己放在边缘的横条和按钮，可以用这四个变量取得被遮住的宽度：

```css
.my-bar {
  padding-bottom: calc(8px + var(--soroe-safe-bottom));
}
```

| 变量                  | 被遮住的地方             |
| --------------------- | ------------------------ |
| `--soroe-safe-top`    | 上边                     |
| `--soroe-safe-bottom` | 下边                     |
| `--soroe-safe-start`  | 手机横放时，行开始的一侧 |
| `--soroe-safe-end`    | 行结束的一侧             |

没有 `viewport-fit=cover` 时它们都是 0，浏览器会让整个页面避开这些地方。

## 检查了什么 {#what-is-checked}

所有组件的故事都在 iPhone 的尺寸下看过并量过，使用的是 Linux 上的 Chrome 和 Safari 的引擎 WebKit。

**尚未检查：** 真正的 iPhone 和 Android 手机。没有真机就无法试设备的边缘和屏幕键盘。

<!-- translated from: 55232da8fb2d -->
