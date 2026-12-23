# 知らせる（Feedback）

## ページの中のお知らせ {#a-message-in-the-page}

`Notice` は、見落としてほしくない文を関係のある場所に出します。時間がたっても消えません。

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

欄 1 つの誤りには[`FormField`](../forms.md) の `error` を使ってください。

<!-- props: Notice -->

## 消えるお知らせ {#a-message-that-goes-away}

トーストは終わったことを伝えます。`UiProvider` の中に `Toasts` を置いてアプリを囲むと、中のどこからでも `useToast` で出せます。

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

- 読み上げソフトがお知らせを読み上げます。フォーカスは動きません
- ポインターかフォーカスが乗っている間は、消えるまでの時間が止まります
- `action` があるときと `tone="danger"` のときは、閉じるまで消えません。6 秒でボタンにたどり着ける人ばかりではないからです
- あとで必要になることは、ページにも書いてください

お知らせの一覧を自分で持ちたいときは、`NoticeArea` の中に 1 つずつ `Toast` を出します。`NoticeArea` はアプリに 1 つ置き、空の間も
消さずにおきます。読み上げソフトが読むのは、前からページにある場所に現れたものだけです。

<!-- props: ToastOptions Toast NoticeArea -->

## 待っているとき {#waiting}

- `Progress`: どこまで進んだかが分かる
- `Spinner`: どこまで進んだかが分からない。1 秒かからないなら、何も出さないほうがよいです
- `Skeleton`: ページやその一部を読み込んでいて、形が分かっている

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

## どれだけあるか {#how-much-there-is}

`Meter` は、保存容量のように上限のある量を表します。読み上げられるのは `text` なので、色で伝えていることも `text` に書いてください。

```tsx file=src/Storage.tsx live
import { Meter } from '@soroe/ui/react';

export default function Storage() {
  return (
    <Meter label="Storage" value={4.6} max={5} text="4.6 of 5 GB, almost full" tone="warning" />
  );
}
```

<!-- props: Meter -->

## 状態を一言で {#a-state-in-a-word}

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

`Dot` は色だけなので、必ず隣に言葉を置きます。

<!-- props: Badge Dot -->

## 空のときとエラー {#nothing-or-an-error}

`Empty` は、一覧に何も無いときに代わりに置きます。何が出る場所なのか、どうすれば出るのかを書いてください。`ErrorBox` は、技術的なメッセージを改行も含めて全部
見せます。コードを書かない人には `Notice` に分かりやすい文で書くほうがよいです。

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

<!-- translated from: aa942cbdd630 -->
