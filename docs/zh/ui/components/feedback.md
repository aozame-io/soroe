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

## 无法显示的页面 {#a-page-that-cannot-be-shown}

整个页面无法显示时，用 `ErrorPage` 代替：地址没有对应的内容、读者无权查看、服务器出错、连接断开。`kind` 决定插图和文字，文字按 `UiProvider` 的语言显示。

```tsx file=src/Missing.tsx live=420
import { ButtonLink, ErrorPage } from '@soroe/ui/react';

export default function Missing() {
  return (
    <ErrorPage
      kind="notFound"
      code="404"
      actions={
        <ButtonLink href="/" tone="primary">
          Back to the start
        </ButtonLink>
      }
    />
  );
}
```

- `notFound`（404）：地址没有对应的内容
- `forbidden`（403）：读者已登录，但无权查看这个页面
- `signedOut`（401）：会话已结束
- `serverError`（500）：服务器出错。不传 `kind` 时就是它
- `maintenance`（503）：有意关闭一段时间
- `offline`：设备没有连接网络
- `busy`（429）：同时到来的请求太多
- `loadFailed`：页面需要的内容没有送达

您自己写的 `title` 和文字会代替 `kind` 的文字。用读者的话说明发生了什么，再说明接下来该做什么，不要责怪读者。一定要在 `actions` 中给出一个出口：重试、返回、登录。
标题上方的 `code` 和 `details` 中的技术信息，是给报告错误和排查错误的人看的。`details` 在有人展开之前保持折叠。

<!-- props: ErrorPage -->

## 页面的一部分失败时 {#a-part-of-a-page-that-failed}

只有一部分失败时，页面的其他地方仍然可用。保留其他地方，在失败部分的位置放一个 `compact` 的 `ErrorPage`。它的标题 `level` 比页面的标题低一级。
加上 `alert` 后，它出现时屏幕阅读器会读出来：当它出现在用户的操作之后时使用。

```tsx file=src/OrdersFailed.tsx live=300
import { Button, Card, ErrorPage } from '@soroe/ui/react';

export default function OrdersFailed() {
  return (
    <Card>
      <ErrorPage
        kind="loadFailed"
        compact
        level={2}
        title="The orders could not be loaded"
        actions={<Button>Try again</Button>}
        details="GET /api/orders 502"
      />
    </Card>
  );
}
```

`ErrorArt` 只有插图，用于您自己的布局：`<ErrorArt kind="offline" />`。它不会向屏幕阅读器传达任何内容，所以要把文字放在旁边。

<!-- props: ErrorArt -->

## 不需要 JavaScript 的错误页面 {#an-error-page-without-javascript}

500 的页面是在应用本身出问题时发送的，离线的页面是在什么都加载不了时显示的。两者都必须是不依赖其他任何东西的单个 HTML 文件。`ErrorPage` 不使用客户端
JavaScript，所以可以在构建时写出这样的文件：使用 [hono/jsx](../install.md#honojsx) 时，`UiProvider` 会把样式写进页面。

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { ButtonLink, ErrorPage, UiProvider } from '@soroe/ui/hono';

const page = (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Offline</title>
    </head>
    <body style="margin:0">
      <UiProvider theme="system">
        <ErrorPage kind="offline" fill actions={<ButtonLink href="">Try again</ButtonLink>} />
      </UiProvider>
    </body>
  </html>
);

await Bun.write('public/offline.html', `<!doctype html>${page.toString()}`);
```

加上 `fill` 后，页面和窗口一样高，并且会绘制背景。`theme="system"` 不需要 JavaScript 就能跟随设备的浅色或深色设置。这个文件包含所有组件的样式，
大约 100 KB。出现 500 时让服务器发送它，并让 Service Worker 保存它，以便设备离线时使用。

<!-- translated from: df67e7a39cd6 -->
