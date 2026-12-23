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

## 長めの知らせ {#a-longer-message}

1 文より長い知らせには `title` を付けます。`onClose` を渡すと閉じるボタンが出るので、押されたら使う側で知らせを消します。先に解決が要る知らせには
渡しません。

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

`Skeleton` は文字の行の形です。`shape="circle"` は顔写真やアイコン、`shape="box"` は絵の代わりになります（例: `<Skeleton shape="box" height="120px" />`）。

`Progress` に `text` を渡すと、ラベルと言葉で書いた値がバーの上に出ます（`<Progress label="Upload" value={3} max={8} text="3 of 8" />`）。

<!-- props: Progress Spinner Skeleton -->

## 輪で見せる進み具合 {#progress-as-a-ring}

`ProgressCircle` はカードや行のように棒を置く幅が無い所で使う `Progress` です。大きいものは真ん中に数文字を書けます。この文字は目で見るための
もので、読み上げソフトには値そのものが伝わります。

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

`Dot` は色だけなので、必ず隣に言葉を置きます。`Badge` の `icon` は言葉の前にアイコンを置きます（`<Badge tone="success" icon={<CheckIcon />}>`）。

<!-- props: Badge Dot -->

## 空のときとエラー {#nothing-or-an-error}

`Empty` は、一覧に何も無いときに代わりに置きます。何が出る場所なのか、どうすれば出るのかを書いてください。`title` には何が無いのかを、文には理由かすることを書き、
それをするボタンは `actions` に置きます。上に出す `icon` は目で見るためだけのものです。`ErrorBox` は、技術的なメッセージを改行も含めて全部
見せます。コードを書かない人には `Notice` に分かりやすい文で書くほうがよいです。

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

## 出せないページ {#a-page-that-cannot-be-shown}

`ErrorPage` は、ページ全体を出せないときに代わりに出します。アドレスの先に何も無い、読む人に見る権限が無い、サーバーが失敗した、接続が切れた、
といった場合です。`kind` で絵と文が決まり、文は `UiProvider` の言語で出ます。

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

- `notFound`（404）: アドレスの先に何も無い
- `forbidden`（403）: サインインしているが、このページを見る権限が無い
- `signedOut`（401）: セッションが終わった
- `serverError`（500）: サーバーが失敗した。`kind` を渡さないとこれになる
- `maintenance`（503）: しばらくの間、わざと閉じている
- `offline`: 端末がネットワークにつながっていない
- `busy`（429）: 一度に来るリクエストが多すぎる
- `loadFailed`: ページに要るものが届かなかった

自分で `title` と文を書くと、`kind` の文の代わりに出ます。何が起きたかを読む人の言葉で書き、次に何をすればよいかを続けます。読む人のせいには
しません。`actions` には必ず出口を置いてください。やり直す、戻る、サインインするなどです。題の上の `code` と、`details` の技術的なメッセージは、
エラーを報告する人と調べる人のためのものです。`details` は誰かが開くまで畳んであります。

<!-- props: ErrorPage -->

## ページの一部が失敗したとき {#a-part-of-a-page-that-failed}

一部だけが失敗したなら、ページのほかの所は動いています。ほかの所は残し、失敗した部分の場所に `compact` の `ErrorPage` を置きます。題の `level` は
ページの題より 1 つ下にします。`alert` を付けると、出たときに読み上げソフトが読み上げます。使う人の操作のあとに出るときに付けてください。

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

`ErrorArt` は絵だけの部品で、自分で組むレイアウトに使います（`<ErrorArt kind="offline" />`）。読み上げソフトには何も伝えないので、横に文を
置いてください。

<!-- props: ErrorArt -->

## JavaScript の要らないエラーページ {#an-error-page-without-javascript}

500 のページはアプリ自体が動かないときに送られ、オフラインのページは何も読み込めないときに出ます。どちらも、ほかに何も要らない 1 枚の HTML
ファイルでなければなりません。`ErrorPage` はクライアントの JavaScript を使わないので、ビルドのときにそのファイルを書き出せます。
[hono/jsx](../install.md#honojsx) なら `UiProvider` がスタイルをページに入れます。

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

`fill` を付けると、ページが画面の高さいっぱいになり、背景も塗られます。`theme="system"` は、JavaScript 無しで端末のライト・ダークの設定に
従います。ファイルは全部の部品のスタイルを含むので、100 KB ほどになります。500 のときはサーバーがこのファイルを送り、オフラインのときのためには
サービスワーカーに持たせておきます。

<!-- translated from: df67e7a39cd6 -->
