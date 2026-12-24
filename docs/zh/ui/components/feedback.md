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

## 页面之间 {#between-pages}

`PageProgress` 是应用切换到另一个页面期间，沿窗口顶部移动的线。在布局中只放一个，并把路由的状态传给 `busy`：
React Router 中是 `useNavigation().state !== 'idle'`。

```tsx file=src/Layout.tsx
import { PageProgress } from '@soroe/ui/react';
import type { ReactNode } from 'react';

export default function Layout({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <>
      <PageProgress busy={busy} label="Loading the page" />
      {children}
    </>
  );
}
```

它过 0.3 秒才出现，所以很快打开的页面什么也不显示。没有人知道进行到哪里，所以它不显示比例。下一个页面到达之前，请保留之前的页面。

<!-- props: PageProgress -->

## 下载 {#downloads}

`useDownloads` 获取文件，让浏览器保存，并记录每个文件的进度。`DownloadList` 显示它们，带有停止、重试和移除的按钮。

```tsx file=src/Report.tsx
import { Button, DownloadList, Stack, useDownloads } from '@soroe/ui/react';

export default function Report() {
  const { items, start, cancel, retry, remove } = useDownloads();
  return (
    <Stack gap="l">
      <Button onClick={() => start('/reports/2026.pdf', 'Report 2026.pdf')}>Download</Button>
      <DownloadList
        label="Downloads"
        items={items}
        onCancel={cancel}
        onRetry={retry}
        onRemove={remove}
      />
    </Stack>
  );
}
```

- 进度条需要知道大小，由服务器通过 `Content-Length` 给出。没有给出，或响应在途中被压缩时，圆环会转动，并用文字显示已收到的数据量
- 要发送请求头或正文，请给 `start` 传入函数：`(signal) => fetch(url, { method: 'POST', body, signal })`。不传 `signal` 就无法停止
- 写了 `onArrive`，就会收到文件而不是保存它。`describeError` 说明文件没有到达的原因，服务器拒绝时会收到 `Response`
- 请在应用的上层调用 `useDownloads`：调用它的组件消失时，下载也会停止
- 文件在全部到达之前保存在内存中。几百 MB 的文件请用带 `download` 的链接，浏览器会自己显示进度

`DownloadStatus` 在一排按钮这样的狭窄位置只显示一项下载。如果应用用自己的方式获取文件，`readFile` 会读取 `Response` 并告知已收到多少，`saveFile`
会保存结果。也可以把自己的 `items` 传给组件，不知道大小时省略 `progress`，到达后传入 `done` 会显示对勾。

<!-- props: DownloadList DownloadStatus Download -->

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

## 组件内部的加载与失败 {#loading-and-failing-inside-a-component}

来自服务器的内容有四种状态：还在路上、失败、没有、已经到达。请在内容所在的位置说明每一种状态，并让页面的其他部分照常可用。

- `Loading` 放在内容将要出现的位置。它等 0.3 秒才显示，所以很快返回的结果不会闪烁。屏幕阅读器会立即读出
- `LoadError` 说明哪些内容没有加载成功，并给出重试按钮。请用用户的话写明什么失败了，而不是状态码
- `Skeleton` 用于形状已知的部分。它不会向屏幕阅读器传达任何内容，所以要和 `Loading` 或 `aria-busy` 一起使用

```tsx file=src/Members.tsx live=220
import { Card, LoadError, Loading } from '@soroe/ui/react';
import { useState } from 'react';

export default function Members() {
  const [state, setState] = useState<'loading' | 'failed'>('failed');
  const again = () => {
    setState('loading');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Card title="Members">
      {state === 'loading' ? (
        <Loading block>Loading the members</Loading>
      ) : (
        <LoadError block onRetry={again}>
          The members could not be loaded.
        </LoadError>
      )}
    </Card>
  );
}
```

<!-- props: Loading LoadError -->

显示所取内容的组件接受相同的 prop，所以不需要在它们外面再包一层：

- `loading`：`true`，或者要说的文字。`error`：给用户看的句子。`onRetry`：在错误旁边显示 `Try again`
- 还没有任何内容时，这一行代替内容显示。已经有内容时，内容保持原样，这一行跟在后面：更多内容到来之前，不会移除或淡化任何内容
- 错误排在加载中之前：重试时请去掉错误。`empty` 只在既没有加载也没有出错时显示
- `Try again` 消失后，键盘焦点会先移到加载中的提示，再移到到达的内容。如果应用自己移动了焦点，则以应用为准
- 组件会设置 `aria-busy`，并把文字向屏幕阅读器说一次。在 `ComboBox`、`RichSelect` 和 `CommandPalette` 中，焦点留在输入框里，方向键没有选中任何项时按 Enter 即可重试

```tsx file=src/MemberList.tsx
import { ListBox, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

type Props = { members: ListItem[] | undefined; failed: boolean; reload: () => void };

export function MemberList({ members, failed, reload }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ListBox
      label="Members"
      items={members ?? []}
      selected={selected}
      onSelect={setSelected}
      loading={members === undefined && !failed}
      error={failed ? 'The members could not be loaded.' : undefined}
      onRetry={reload}
      empty="No members yet"
    />
  );
}
```

在所有组件中，同一个名称表示同一件事：

| 发生了什么                                 | 位置                                                                                                                                                                                                                                                                          | 做法                                            |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 内容还在路上                               | `ListBox`、`RichSelect`、`ComboBox`、`MultiSelect`、`CommandPalette`、`DataGrid`、`Tree`、`TreeSelect`、`Board`、`Schedule`、`List`、`DataTable`、`VirtualList`、`TrackList`、`ChatMessages`、`ConversationList`、`BarChart`、`LineChart`、`DonutChart`、`BarList`、`Heatmap` | `loading`                                       |
| 内容还在路上                               | 卡片、面板、你自己的布局                                                                                                                                                                                                                                                      | `Loading`，也可以加上 `Skeleton`                |
| 内容没有加载成功                           | 与上面相同的组件                                                                                                                                                                                                                                                              | `error` 和 `onRetry`                            |
| 内容没有加载成功                           | 卡片、面板、你自己的布局                                                                                                                                                                                                                                                      | `LoadError`                                     |
| 页面无法显示                               | 整个页面，或其中很大的一部分                                                                                                                                                                                                                                                  | `ErrorPage`                                     |
| 应用正在前往另一个页面                     | 窗口顶部                                                                                                                                                                                                                                                                      | `PageProgress`                                  |
| 什么都没有                                 | `ListBox`、`DataGrid`、`DataTable`                                                                                                                                                                                                                                            | `empty`，通常放一个 `Empty`                     |
| 什么都没找到                               | `ComboBox`、`MultiSelect`、`CommandPalette`                                                                                                                                                                                                                                   | `countText`                                     |
| 用户的操作正在进行                         | `Button`、`IconButton`、`Switch`、`InlineEdit`、`ConfirmDialog`、`DropZone`                                                                                                                                                                                                   | `busy`                                          |
| 用户的操作正在进行                         | 表单、页面的一部分                                                                                                                                                                                                                                                            | `BusyArea`                                      |
| 消息正在发送，或没有发出                   | `ChatMessage`                                                                                                                                                                                                                                                                 | `busy`、`error` 和 `onRetry`                    |
| 文件正在发送，或没有发出                   | `UploadList`、`ChatAttachment`                                                                                                                                                                                                                                                | `busy` 和 `progress`、`error` 和 `onRetry`      |
| 文件正在下载，或没有到达                   | `DownloadList`、`DownloadStatus`                                                                                                                                                                                                                                              | `busy` 加 `progress`，`error` 加 `onRetry`      |
| 用户的操作失败了                           | 操作位置的旁边                                                                                                                                                                                                                                                                | 带 `alert` 的 `Notice`，或提示消息              |
| 值有误                                     | 输入框、`FormField`、`Fieldset`                                                                                                                                                                                                                                               | 输入框上的 `invalid`，句子用 `error`            |
| 图片没有到达                               | `Avatar`                                                                                                                                                                                                                                                                      | 什么都不用做：会显示首字母                      |
| 图片没有到达                               | `Image`                                                                                                                                                                                                                                                                       | `fallback` 和 `onRetry`                         |
| 树中某个文件夹的内容还在路上，或没有获取到 | `Tree`、`TreeSelect`                                                                                                                                                                                                                                                          | 项目的 `loading` 和 `error`，以及 `onRetryItem` |
| 后续的项目还在路上                         | `List`、`DataTable`、`VirtualList`                                                                                                                                                                                                                                            | `onLoadMore`，`loading` 和 `error` 相同         |

`loading` 不用于用户的操作，`busy` 不用于获取内容。有两个组件用自己的方式显示加载：还没有任何卡片的 `Board` 会在每一列显示一张卡片的形状；`Schedule`
把文字放在标题旁边，这样日期的排列不会移动。

内容由你自己编写的组件不接受这些 prop：`Card`、`Tabs`、`Accordion`、`Dialog`、`Table`、`DataList`、`Timeline`、`Stat`。请在里面放一个 `Loading`、
`LoadError` 或 `Skeleton`。`Skeleton` 不会被朗读，所以在旁边放一个带 `status` 的 `VisuallyHidden` 来说出文字。

## 正在保存的表单 {#a-form-that-is-being-saved}

用户的操作正在进行时，表单必须保持原样：再按一次不能发送两次，这时做的修改要么丢失，要么只发送一半。用 `BusyArea` 包住表单，或包住页面中需要等待的部分。

- 设置了 `busy` 时，区域内不能点击、输入或粘贴。与 `disabled` 不同，焦点留在按下的按钮上，已输入的内容会保留，Tab 仍然可以向前移动
- `label` 说明正在做什么。屏幕阅读器会立即读到，画面上 0.3 秒后才显示，所以马上结束的操作什么也不显示。带 `busy` 的 `Button` 已经说明时可以省略
- 结束后要告知结果：成功时用提示消息，失败时在表单旁边用带 `alert` 的 `Notice`。失败后一切都可以再次使用，已输入的内容也还在
- 传入 `onCancel` 会显示一个停止按钮，它是区域内唯一还能使用的东西
- `page` 会像对话框那样停住整个页面，结束后把焦点还回去。只用于付款这类不能被打断的操作；只要可以停止，就传入 `onCancel`：按 Escape 等于按下该按钮

```tsx file=src/ProfileForm.tsx live=260
import { BusyArea, Button, FormField, Notice, Stack, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProfileForm() {
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing');
  const save = () => {
    setState('saving');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Stack gap="l">
      <BusyArea busy={state === 'saving'} label="Saving">
        <Stack gap="l">
          <FormField label="Name">
            {(control) => <TextField {...control} defaultValue="Aoki" />}
          </FormField>
          <Button tone="primary" busy={state === 'saving'} onClick={save}>
            Save
          </Button>
        </Stack>
      </BusyArea>
      {state === 'failed' ? (
        <Notice tone="danger" alert>
          It could not be saved. Your changes are still here: try again.
        </Notice>
      ) : null}
    </Stack>
  );
}
```

<!-- props: BusyArea -->

`BusyArea` 停住的是用户在页面中的操作，并不会停住请求。如果表单还能用其他方式发送（例如从另一个窗口），服务器仍然需要拒绝第二份。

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

<!-- translated from: 319d49bd7e06 -->
