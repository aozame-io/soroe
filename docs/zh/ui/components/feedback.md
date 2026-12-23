# 反馈（Feedback）

## 页面中的消息 {#a-message-in-the-page}

`Notice` 是用户不应错过的一句话，显示在与它相关的位置，不会消失。

```tsx file=src/Notices.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';

export default function Notices() {
  return (
    <Stack>
      <Notice>The shop is closed on Monday.</Notice>
      <Notice tone="success">Your order is on its way.</Notice>
      <Notice tone="warning" actions={<Button>Renew</Button>}>
        Your card expires this month.
      </Notice>
      <Notice tone="danger">The payment did not go through. Try another card.</Notice>
    </Stack>
  );
}
```

单个字段的错误请使用 [`FormField`](../forms.md) 的 `error`。

<!-- props: Notice -->

## 较长的提示 {#a-longer-message}

内容超过一句话时加上 `title`。传入 `onClose` 后会显示关闭按钮，按下时由你移除提示。必须先解决的问题不要传。

```tsx file=src/PlanEnds.tsx live
import { Notice } from '@soroe/ui/react';
import { useState } from 'react';

export default function PlanEnds() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <Notice tone="warning" title="Your plan ends in 3 days" onClose={() => setShown(false)}>
      After that, new members cannot be invited. What is already there stays as it is.
    </Notice>
  );
}
```

<!-- props: Notice -->

## 会消失的消息 {#a-message-that-goes-away}

轻提示（toast）告知某件事已完成。在 `UiProvider` 内用 `Toasts` 包住应用，就可以在其中任何地方调用 `useToast`：

```tsx file=src/Archive.tsx live=160
import { Button, Toasts, useToast } from '@soroe/ui/react';

function ArchiveButton() {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast('The order is archived.', {
          tone: 'success',
          action: { label: 'Undo', onPress: () => toast('The order is back.') },
        })
      }
    >
      Archive
    </Button>
  );
}

export default function Archive() {
  return (
    <Toasts>
      <ArchiveButton />
    </Toasts>
  );
}
```

- 屏幕阅读器会朗读它，焦点不会移动
- 指针或焦点在消息上时，计时会停止
- 带有 `action` 或 `tone="danger"` 时，会一直显示到被关闭。没有人能保证在 6 秒内够到按钮
- 用户之后还需要的内容，也要写在页面里

如果想自己保存消息列表，请在 `NoticeArea` 中为每条消息显示一个 `Toast`。应用中放一个 `NoticeArea`，为空时也保留在页面上：屏幕阅读器只朗读出现在它已知区域中的内容。

<!-- props: ToastOptions Toast NoticeArea -->

## 等待 {#waiting}

- `Progress`：你知道完成了多少
- `Spinner`：你不知道。如果不到一秒，最好什么都不显示
- `Skeleton`：页面或其中一部分正在加载，而你知道它的形状

```tsx file=src/Waiting.tsx live
import { Card, Progress, Skeleton, Spinner, Stack, VisuallyHidden } from '@soroe/ui/react';

export default function Waiting() {
  return (
    <Stack>
      <Progress label="Upload" value={3} max={8} />
      <Stack row gap="s">
        <Spinner /> Searching…
      </Stack>
      <Card aria-busy="true">
        <VisuallyHidden>Loading the order</VisuallyHidden>
        <Skeleton lines={3} />
      </Card>
    </Stack>
  );
}
```

`Skeleton` 默认是文字行。`shape="circle"` 代表头像或图标，`shape="box"` 代表图片：`<Skeleton shape="box" height="120px" />`。

给 `Progress` 传入 `text` 后，标签和用文字表示的数值会显示在进度条上方：`<Progress label="Upload" value={3} max={8} text="3 of 8" />`。

<!-- props: Progress Spinner Skeleton -->

## 环形进度 {#progress-as-a-ring}

`ProgressCircle` 是用于卡片或行内这类放不下进度条的地方的 `Progress`。大号的中间可以写几个字符。这些字符是给眼睛看的，
屏幕阅读器得到的是数值本身。

```tsx file=src/Uploading.tsx live
import { ProgressCircle, Stack } from '@soroe/ui/react';

export default function Uploading() {
  return (
    <Stack row gap="xl">
      <Stack row gap="s">
        <ProgressCircle label="Upload" value={7} max={10} /> 7 of 10 files
      </Stack>
      <ProgressCircle label="Upload" value={7} max={10} size="l">
        70%
      </ProgressCircle>
    </Stack>
  );
}
```

<!-- props: ProgressCircle -->

## 有多少 {#how-much-there-is}

`Meter` 用来度量有上限的东西，如存储空间。朗读的是 `text`，所以请把颜色表达的意思也写进去：

```tsx file=src/Storage.tsx live
import { Meter } from '@soroe/ui/react';

export default function Storage() {
  return (
    <Meter label="Storage" value={4.6} max={5} text="4.6 of 5 GB, almost full" tone="warning" />
  );
}
```

<!-- props: Meter -->

## 用一个词表示状态 {#a-state-in-a-word}

```tsx file=src/States.tsx live
import { Badge, Dot, Stack } from '@soroe/ui/react';

export default function States() {
  return (
    <Stack row>
      <Badge>Draft</Badge>
      <Badge tone="success">Paid</Badge>
      <Badge tone="warning">Waiting</Badge>
      <Badge tone="danger">Refused</Badge>
      <span>
        <Dot tone="success" /> Online
      </span>
    </Stack>
  );
}
```

`Dot` 只是颜色，所以旁边始终要有文字。`Badge` 的 `icon` 会在文字前放一个图标：`<Badge tone="success" icon={<CheckIcon />}>`。

<!-- props: Badge Dot -->

## 空状态和错误 {#nothing-or-an-error}

`Empty` 放在本应是列表的位置。请说明这里会有什么，以及如何得到它：`title` 写缺少什么，正文写原因或该怎么做，执行这个操作的按钮放在 `actions` 中。
上方的 `icon` 只是给眼睛看的。`ErrorBox` 完整显示技术信息，包括换行。对不写代码的人来说，用 `Notice` 写一句通俗的话更好。

```tsx file=src/NoOrders.tsx live
import { Button, Empty, ErrorBox, Stack } from '@soroe/ui/react';

export default function NoOrders() {
  return (
    <Stack>
      <Empty title="No orders yet" actions={<Button>Open the shop</Button>}>
        They show here as soon as someone buys something.
      </Empty>
      <ErrorBox>{'TypeError: price is undefined\n    at total (cart.ts:12)'}</ErrorBox>
    </Stack>
  );
}
```

<!-- props: Empty ErrorBox -->

<!-- translated from: 78f18f89c074 -->
