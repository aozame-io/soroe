# 知らせる（Feedback）

_0.0.3 より後に追加（[新着情報](../../whats-new.md)）。_

## ページの中のお知らせ {#a-message-in-the-page}

`Notice` は、見落としてほしくない文を、関係のある場所に出します。消えません。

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

欄 1 つの誤りには、[`FormField`](../forms.md) の `error` を使ってください。

<!-- props: Notice -->

## 消えるお知らせ {#a-message-that-goes-away}

`Toast` は、終わったことを伝えます。ページの上に浮かぶ `NoticeArea` の中に出します。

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

- `NoticeArea` はアプリに 1 つ置き、空の間もそのままにしておきます。読み上げソフトが読むのは、前から知っている場所に現れたものだけです
- ポインターかフォーカスが乗っている間は、時間が止まります
- `actions` があるときと `tone="danger"` のときは、閉じるまで消えません。6 秒でボタンにたどり着ける人ばかりではないからです
- あとで要ることは、ページにも書いてください

<!-- props: Toast NoticeArea -->

## 待っているとき {#waiting}

- `Progress`: どこまで進んだかが分かる
- `Spinner`: 分からない。1 秒かからないなら、何も出さないほうがよいです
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

`Meter` は、保存容量のように終わりのある量を表します。読み上げられるのは `text` なので、色が伝えていることも書いてください。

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

`Empty` は、一覧の代わりに置きます。何が出る場所なのか、どうすれば出るのかを書いてください。`ErrorBox` は、技術的なメッセージを改行も含めて全部
見せます。コードを書かない人には、`Notice` に分かりやすい文で書くほうがよいです。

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
