# 反馈（Feedback）

_在 0.0.3 之后添加（[新内容](../../whats-new.md)）。_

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

## 会消失的消息 {#a-message-that-goes-away}

`Toast` 告知某件事已完成。请把它显示在浮于页面之上的 `NoticeArea` 中：

```tsx file=src/Archive.tsx live=160
import { Button, NoticeArea, Stack, Toast } from '@soroe/ui/react';
import { useState } from 'react';

export default function Archive() {
  const [archived, setArchived] = useState(false);
  return (
    <>
      <Stack row>
        <Button onClick={() => setArchived(true)}>Archive</Button>
      </Stack>
      <NoticeArea>
        {archived ? (
          <Toast
            actions={<Button onClick={() => setArchived(false)}>Undo</Button>}
            closeLabel="Close"
            onClose={() => setArchived(false)}
          >
            The order is archived.
          </Toast>
        ) : null}
      </NoticeArea>
    </>
  );
}
```

- 应用中放一个 `NoticeArea`，为空时也保留在页面上。屏幕阅读器只朗读出现在它已知区域中的内容
- 指针或焦点在消息上时，计时会停止
- 带有 `actions` 或 `tone="danger"` 时，会一直显示到被关闭。没有人能保证在 6 秒内够到按钮
- 用户之后还需要的内容，也要写在页面里

<!-- props: Toast NoticeArea -->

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

<!-- props: Progress Spinner Skeleton -->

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

`Dot` 只是颜色，所以旁边始终要有文字。

<!-- props: Badge Dot -->

## 空状态和错误 {#nothing-or-an-error}

`Empty` 放在本应是列表的位置。请说明这里会有什么，以及如何得到它。`ErrorBox` 完整显示技术信息，包括换行。对不写代码的人来说，用 `Notice` 写一句通俗的话更好。

```tsx file=src/NoOrders.tsx live
import { Button, Empty, ErrorBox, Stack } from '@soroe/ui/react';

export default function NoOrders() {
  return (
    <Stack>
      <Empty>
        <p>No orders yet. They show here as soon as someone buys something.</p>
        <Button>Open the shop</Button>
      </Empty>
      <ErrorBox>{'TypeError: price is undefined\n    at total (cart.ts:12)'}</ErrorBox>
    </Stack>
  );
}
```

<!-- props: Empty ErrorBox -->

<!-- translated from: d13b1b2970ab -->
